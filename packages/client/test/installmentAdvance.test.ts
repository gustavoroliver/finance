import { describe, expect, it } from 'vitest';
import { buildInstallmentAdvance, toggleAdvanceInstallment, toggleAdvancePurchase } from '../src/index.ts';
import { ClientWorld } from './support/ClientWorld.ts';

/*
 * Diálogo "Adiantar parcelas" (cartoes-e-faturas §2.5), sobre o núcleo de verdade: o Roxinho do
 * cenário fecha dia 3 e vence dia 10, e o Supermercado de R$ 487,32 de 06/10 caiu na fatura de
 * novembro. Uma cadeira de R$ 300,00 em 3x, comprada no mesmo dia, cai em novembro, dezembro e
 * janeiro.
 */

/**
 * @return O núcleo com a cadeira parcelada e o cartão do cenário.
 */
async function withChair(): Promise<{ readonly world: ClientWorld; readonly creditCardId: string }> {
    const world = new ClientWorld();
    const s = await world.seed();
    await world.ok('transactions.create', {
        profileId: s.profileId,
        subCategoryId: s.subCategoryId,
        type: 'expense',
        source: { kind: 'creditCard', creditCardId: s.creditCardId },
        name: 'Cadeira',
        value: 300,
        dueDate: '2026-10-06',
        repeat: { kind: 'installments', frequency: 'monthly', installments: 3, valueType: 'total' },
    });
    return { world, creditCardId: s.creditCardId };
}

describe('adiantar parcelas (cartoes-e-faturas §2.5)', () => {
    it('mostra as parcelas futuras de cada compra e o total da fatura antes → depois', async () => {
        const { world, creditCardId } = await withChair();
        const data = await world.ok('invoices.advanceableInstallments', { creditCardId, period: '2026-11' });

        const empty = buildInstallmentAdvance(data, new Set());
        // Os ids vêm do gerador do núcleo; o que a tela mostra é o resto.
        expect(empty.purchases.map(({ name, detail, allSelected, options }) => ({ name, detail, allSelected, options: options.map(({ label, invoiceText, amountText, selected }) => ({ label, invoiceText, amountText, selected })) }))).toEqual([
            {
                name: 'Cadeira',
                detail: '2 parcelas futuras de 3',
                allSelected: false,
                options: [
                    { label: '2/3', invoiceText: 'fatura de dez/2026', amountText: 'R$ 100,00', selected: false },
                    { label: '3/3', invoiceText: 'fatura de jan/2027', amountText: 'R$ 100,00', selected: false },
                ],
            },
        ]);
        expect(empty.summary).toEqual({ count: 0, text: 'Marque as parcelas que vão para a fatura de nov/2026.', totalChange: null, submitLabel: 'Adiantar parcelas' });

        const last = empty.purchases[0]?.options[1]?.transactionId ?? '';
        const one = buildInstallmentAdvance(data, toggleAdvanceInstallment(new Set(), last));
        expect(one.purchases[0]?.detail).toBe('2 parcelas futuras de 3 · 1 marcada');
        expect(one.summary).toEqual({
            count: 1,
            text: '1 parcela (R$ 100,00) vai para a fatura de nov/2026.',
            totalChange: 'Total da fatura: R$ 587,32 → R$ 687,32',
            submitLabel: 'Adiantar 1 parcela',
        });
    });

    it('marca e desmarca a compra inteira', async () => {
        const { world, creditCardId } = await withChair();
        const data = await world.ok('invoices.advanceableInstallments', { creditCardId, period: '2026-11' });
        const [purchase] = buildInstallmentAdvance(data, new Set()).purchases;
        if (purchase === undefined) {
            throw new Error('a cadeira não foi listada');
        }

        const all = toggleAdvancePurchase(new Set(), purchase);
        const marked = buildInstallmentAdvance(data, all);
        expect(marked.purchases[0]?.allSelected).toBe(true);
        expect(marked.summary.text).toBe('2 parcelas (R$ 200,00) vão para a fatura de nov/2026.');

        const none = toggleAdvancePurchase(all, marked.purchases[0] ?? purchase);
        expect(none.size).toBe(0);
    });

    it('a fatura sem lançamentos começa do zero, e confirmar leva as marcadas para ela', async () => {
        const { world, creditCardId } = await withChair();
        const data = await world.ok('invoices.advanceableInstallments', { creditCardId, period: '2026-10' });
        const ids = data.purchases[0]?.installments.map((item) => item.transactionId) ?? [];
        expect(ids).toHaveLength(3);
        expect(buildInstallmentAdvance(data, new Set(ids.slice(0, 1))).summary.totalChange).toBe('Total da fatura: R$ 0,00 → R$ 100,00');

        const invoice = await world.ok('invoices.advanceInstallments', { creditCardId, period: '2026-10', transactionIds: ids.slice(0, 1) });
        expect(invoice.amountDue).toEqual({ amount: 100, currency: 'BRL' });
    });
});
