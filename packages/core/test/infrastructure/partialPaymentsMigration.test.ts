import { BetterSqliteDatabase } from '@finance/sqlite-better';
import { describe, expect, it } from 'vitest';
import { openDatabase, type Database } from '../../src/index.ts';
import { embeddedMigrations } from '../../src/infrastructure/migrations/embedded.generated.ts';
import { FixedClock } from '../support/adapters.ts';

const clock = new FixedClock('2026-10-02');
const NOW = '2026-10-02 12:00:00';
const PROFILE = '00000000-0000-4000-8000-000000000001';
const ACCOUNT = '00000000-0000-4000-8000-000000000002';
const SAVINGS = '00000000-0000-4000-8000-000000000003';
const STATEMENT = '00000000-0000-4000-8000-000000000004';
const CATEGORY = '00000000-0000-4000-8000-000000000005';
const SUB_CATEGORY = '00000000-0000-4000-8000-000000000006';
const INVESTMENT = '00000000-0000-4000-8000-000000000007';
const EXPENSE = '00000000-0000-4000-8000-000000000008';
const RECURRENCE = '00000000-0000-4000-8000-000000000009';
const REPORT = '00000000-0000-4000-8000-00000000000a';

/**
 * Banco na versão de antes da 0010, com um investimento, uma despesa, um modelo de recorrência de
 * investimento e um relatório salvo que filtra pelo tipo: os dados que a migration precisa
 * converter sem perder nada. As linhas são gravadas por SQL porque o núcleo atual já não lê a
 * versão 9.
 *
 * @return O banco na versão 9, com os dados.
 */
function databaseBeforePartialPayments(): Database {
    const database: Database = BetterSqliteDatabase.open(':memory:');
    openDatabase(database, { backups: null, clock, migrations: embeddedMigrations.filter((migration) => migration.version < 10) });
    const params = { now: NOW };
    database.run(`INSERT INTO profiles (id, name, type, currency, updated_at) VALUES ('${PROFILE}', 'Pessoal', 1, 'BRL', :now)`, params);
    for (const id of [ACCOUNT, SAVINGS]) {
        database.run(`INSERT INTO accounts (id, profile_id, name, balance, projected_balance, currency, type, updated_at) VALUES ('${id}', '${PROFILE}', 'Conta', 0, 0, 'BRL', 1, :now)`, params);
    }
    database.run(
        `INSERT INTO bank_statements (id, account_id, month, year, opening_balance, closing_balance, projected_opening_balance, projected_closing_balance, updated_at)
        VALUES ('${STATEMENT}', '${ACCOUNT}', 10, 2026, 0, 0, 0, 0, :now)`,
        params,
    );
    database.run(`INSERT INTO transaction_categories (id, profile_id, name, updated_at) VALUES ('${CATEGORY}', '${PROFILE}', 'Casa', :now)`, params);
    database.run(`INSERT INTO transaction_sub_categories (id, category_id, name, updated_at) VALUES ('${SUB_CATEGORY}', '${CATEGORY}', 'Geral', :now)`, params);
    for (const [id, type] of [[INVESTMENT, 4], [EXPENSE, 2]] as const) {
        database.run(
            `INSERT INTO transactions (id, sub_category_id, bank_statement_id, destination_account_id, name, value, currency, due_date, type, updated_at)
            VALUES ('${id}', '${SUB_CATEGORY}', '${STATEMENT}', ${type === 4 ? `'${SAVINGS}'` : 'NULL'}, 'X', 100, 'BRL', '2026-10-05', ${type}, :now)`,
            params,
        );
    }
    database.run(
        `INSERT INTO recurrences (id, profile_id, type, recurrence, starts_on, starts_at, materialized_count, transaction_type, sub_category_id, name, value, charges, currency, conversion_rate, updated_at)
        VALUES ('${RECURRENCE}', '${PROFILE}', 2, 3, '2026-10-05', 1, 0, 4, '${SUB_CATEGORY}', 'Aporte', 100, 0, 'BRL', 1, :now)`,
        params,
    );
    database.run(
        `INSERT INTO report_definitions (id, profile_id, name, definition, updated_at) VALUES ('${REPORT}', '${PROFILE}', 'Movimentos', :definition, :now)`,
        { ...params, definition: JSON.stringify({ version: 1, filter: { types: ['investment', 'transference', 'expense'] }, layout: {} }) },
    );
    return database;
}

describe('migration 0010: pagamento parcial e fim do tipo investimento (transacoes §1.1 e §2.4)', () => {
    it('converte investimentos em transferências, sem tocar nos outros tipos, e cria o vínculo vazio', () => {
        const database = databaseBeforePartialPayments();

        expect(openDatabase(database, { backups: null, clock, migrations: embeddedMigrations.filter((migration) => migration.version <= 10) }).applied).toEqual([10]);

        expect(database.all('SELECT id, type, partial_of_id FROM transactions ORDER BY id')).toEqual([
            { id: INVESTMENT, type: 3, partial_of_id: null },
            { id: EXPENSE, type: 2, partial_of_id: null },
        ]);
        expect(database.get('SELECT transaction_type FROM recurrences')).toEqual({ transaction_type: 3 });
    });

    it('troca o investimento do filtro salvo pela transferência, sem repeti-la', () => {
        const database = databaseBeforePartialPayments();

        openDatabase(database, { backups: null, clock });

        expect(database.all(`SELECT value FROM report_definitions, json_each(definition, '$.filter.types') ORDER BY value`)).toEqual([{ value: 'expense' }, { value: 'transference' }]);
    });
});
