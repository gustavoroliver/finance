import { describe, expect, it } from 'vitest';
import type { CoreOutput } from '../../src/index.ts';
import { TestWorld } from '../support/TestWorld.ts';

/** Cenário do adiantamento: um cartão que fecha no dia 3 e vence no dia 10, com uma compra em 12x. */
interface Scenario {
    readonly world: TestWorld;
    readonly profileId: string;
    readonly accountId: string;
    readonly creditCardId: string;
    readonly base: { readonly profileId: string; readonly subCategoryId: string };
    /** As 12 parcelas do notebook, da 1ª (fatura de nov/2026) à 12ª (fatura de out/2027). */
    readonly notebook: readonly CoreOutput<'transactions.get'>[];
}

/**
 * Monta o cenário num mundo em que "hoje" é 15/10/2026. O notebook, comprado em 06/10 por
 * R$ 1.200,00 em 12x, cai da fatura de novembro (06/10 é depois do fechamento de 03/10) à de
 * outubro de 2027, uma parcela de R$ 100,00 por fatura.
 *
 * @return O cenário, com as parcelas na ordem do número.
 */
async function setup(): Promise<Scenario> {
    const world = new TestWorld('2026-10-15');
    const profileId = world.profile();
    const accountId = world.account(profileId, { openingBalance: 5000 });
    const creditCardId = world.creditCard(profileId, accountId, 3, 10);
    const base = { profileId, subCategoryId: world.subCategory(profileId) };
    const first = await world.create(base, {
        source: { kind: 'creditCard', creditCardId },
        name: 'Notebook',
        value: 1200,
        dueDate: '2026-10-06',
        repeat: { kind: 'installments', frequency: 'monthly', installments: 12, valueType: 'total' },
    });
    const occurrences = await world.ok('recurrences.occurrences', { recurrenceId: first.recurrenceId ?? '' });
    return { world, profileId, accountId, creditCardId, base, notebook: occurrences };
}

/**
 * @param scenario Cenário.
 * @param occurrence Número da parcela, de 1 a 12.
 * @return O id da parcela.
 * @throws {Error} Quando o número não existe — o teste montou o cenário errado.
 */
function installment(scenario: Scenario, occurrence: number): string {
    const found = scenario.notebook.find((transaction) => transaction.occurrence === occurrence);
    if (found === undefined) {
        throw new Error(`parcela ${String(occurrence)} não existe`);
    }
    return found.id;
}

describe('adiantar parcelas (cartoes-e-faturas §2.5)', () => {
    it('lista as compras parceladas com parcelas em faturas em aberto depois da mostrada', async () => {
        const s = await setup();
        const { world, creditCardId, base } = s;
        // Ficam fora: a série fixa, a compra avulsa lançada adiante e a parcela de uma fatura paga.
        await world.create(base, { source: { kind: 'creditCard', creditCardId }, name: 'Streaming', value: 40, dueDate: '2026-10-06', repeat: { kind: 'fixed', frequency: 'monthly', endAt: null } });
        await world.create(base, { source: { kind: 'creditCard', creditCardId }, name: 'Passagem', value: 900, dueDate: '2026-12-20' });
        await world.payInvoice(creditCardId, '2027-02', '2026-10-15');

        const advance = await world.ok('invoices.advanceableInstallments', { creditCardId, period: '2026-11' });

        expect(advance.target).toMatchObject({ period: '2026-11', closingDate: '2026-11-03', dueDate: '2026-11-10' });
        expect(advance.purchases).toHaveLength(1);
        const [purchase] = advance.purchases;
        expect(purchase).toMatchObject({ name: 'Notebook', installmentCount: 12 });
        // A 1ª está na própria fatura de novembro e a 4ª na fatura paga de fevereiro.
        expect(purchase?.installments.map((item) => item.occurrence)).toEqual([2, 3, 5, 6, 7, 8, 9, 10, 11, 12]);
        expect(purchase?.installments.at(-1)).toMatchObject({ invoicePeriod: '2027-10', amount: { amount: 100 } });
    });

    it('leva as parcelas marcadas para a fatura mostrada, sem mudar data, valor nem número', async () => {
        const s = await setup();
        const { world, accountId, creditCardId } = s;
        const novemberBefore = world.statementRow(accountId, '2026-11');

        const invoice = await world.ok('invoices.advanceInstallments', { creditCardId, period: '2026-11', transactionIds: [installment(s, 12), installment(s, 11)] });

        expect(invoice.period).toBe('2026-11');
        expect(invoice.amountDue).toEqualMoney('300');
        expect(world.invoiceRow(creditCardId, '2027-10')?.balance).toEqualMoney('0');
        expect(world.invoiceRow(creditCardId, '2027-09')?.balance).toEqualMoney('0');
        const last = await world.ok('transactions.get', { id: installment(s, 12) });
        expect(last).toMatchObject({ occurrence: 12, dueDate: '2027-09-06', container: { kind: 'invoice', period: '2026-11' } });
        expect(last.value).toEqualMoney('100');
        // A fatura de novembro vence em 10/11: o previsto da conta pagadora cai as duas parcelas a mais.
        expect(world.statementRow(accountId, '2026-11')?.projectedClosing.amount).toBe((novemberBefore?.projectedClosing.amount ?? 0) - 200);

        const after = await world.ok('invoices.advanceableInstallments', { creditCardId, period: '2026-11' });
        expect(after.purchases[0]?.installments.map((item) => item.occurrence)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    it('cria a fatura de destino quando nada caiu nela ainda', async () => {
        const s = await setup();
        const { world, creditCardId } = s;
        const listed = await world.ok('invoices.advanceableInstallments', { creditCardId, period: '2026-10' });
        expect(listed.target.invoice).toBeNull();
        expect(listed.purchases[0]?.installments).toHaveLength(12);

        const invoice = await world.ok('invoices.advanceInstallments', { creditCardId, period: '2026-10', transactionIds: [installment(s, 12)] });

        expect(invoice).toMatchObject({ period: '2026-10', status: 'open' });
        expect(invoice.amountDue).toEqualMoney('100');
    });

    it('recusa a fatura de destino paga e a parcela que não é adiantável, sem gravar nada', async () => {
        const s = await setup();
        const { world, creditCardId } = s;
        await world.payInvoice(creditCardId, '2026-12', '2026-10-15');

        const paidTarget = await world.failure('invoices.advanceInstallments', { creditCardId, period: '2026-12', transactionIds: [installment(s, 12)] });
        expect(paidTarget.details).toMatchObject({ rule: 'invoice-already-paid' });

        // A 1ª está na própria fatura de novembro; a 2ª, na fatura paga de dezembro.
        for (const occurrence of [1, 2]) {
            const refused = await world.failure('invoices.advanceInstallments', { creditCardId, period: '2026-11', transactionIds: [installment(s, 12), installment(s, occurrence)] });
            expect(refused.details).toMatchObject({ rule: 'installment-not-advanceable', transactionId: installment(s, occurrence) });
        }
        expect(world.invoiceRow(creditCardId, '2027-10')?.balance).toEqualMoney('-100');

        const empty = await world.failure('invoices.advanceInstallments', { creditCardId, period: '2026-11', transactionIds: [] });
        expect(empty.code).toBe('VALIDATION_FAILED');
    });

    it('a parcela adiantada continua na fatura nova quando a série é editada sem trocar a fatura', async () => {
        const s = await setup();
        const { world, creditCardId } = s;
        await world.ok('invoices.advanceInstallments', { creditCardId, period: '2026-11', transactionIds: [installment(s, 12)] });

        const first = await world.ok('transactions.get', { id: installment(s, 1) });
        await world.edit(first, { name: 'Notebook novo', scope: 'all' });

        const last = await world.ok('transactions.get', { id: installment(s, 12) });
        expect(last).toMatchObject({ name: 'Notebook novo', container: { period: '2026-11' } });
    });
});
