import { BetterSqliteDatabase } from '@finance/sqlite-better';
import { describe, expect, it } from 'vitest';
import { openDatabase, type Database } from '../../src/index.ts';
import { embeddedMigrations } from '../../src/infrastructure/migrations/embedded.generated.ts';
import { FixedClock } from '../support/adapters.ts';

const clock = new FixedClock('2026-12-10');
const NOW = '2026-12-01 12:00:00';
const PROFILE = '00000000-0000-4000-8000-000000000001';

/**
 * Banco na versão de antes da 0011, com uma categoria de nome sugerido e outra livre: os dois
 * casos da migration. As linhas entram por SQL porque o núcleo atual já não lê a versão 10.
 *
 * @return O banco na versão 10, com as categorias.
 */
function databaseBeforeCategoryIcons(): Database {
    const database: Database = BetterSqliteDatabase.open(':memory:');
    openDatabase(database, { backups: null, clock, migrations: embeddedMigrations.filter((migration) => migration.version < 11) });
    const params = { now: NOW };
    database.run(`INSERT INTO profiles (id, name, type, currency, updated_at) VALUES ('${PROFILE}', 'Pessoal', 1, 'BRL', :now)`, params);
    database.run(`INSERT INTO transaction_categories (id, profile_id, name, updated_at) VALUES ('00000000-0000-4000-8000-000000000002', '${PROFILE}', 'Saúde', :now)`, params);
    database.run(`INSERT INTO transaction_categories (id, profile_id, name, updated_at) VALUES ('00000000-0000-4000-8000-000000000003', '${PROFILE}', 'Viagem', :now)`, params);
    return database;
}

describe('migration 0011: ícone da categoria (categorias-e-tags §2.5)', () => {
    it('dá o ícone da sugestão às categorias de nome sugerido, `other` às demais, sem mexer no updated_at', () => {
        const database = databaseBeforeCategoryIcons();
        openDatabase(database, { backups: null, clock, migrations: embeddedMigrations });

        expect(database.all('SELECT name, icon, updated_at FROM transaction_categories ORDER BY name')).toEqual([
            { name: 'Saúde', icon: 'health', updated_at: NOW },
            { name: 'Viagem', icon: 'other', updated_at: NOW },
        ]);
    });
});
