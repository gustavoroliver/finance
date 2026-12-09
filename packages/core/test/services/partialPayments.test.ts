import { describe, expect, it } from 'vitest';
import { TestWorld } from '../support/TestWorld.ts';

/**
 * @return Um perfil pessoal com subcategoria e uma conta com saldo inicial de 1.000, num mundo em
 * que "hoje" é 15/03/2026.
 */
function setup(): { world: TestWorld; profileId: string; accountId: string; source: { readonly kind: 'account'; readonly accountId: string }; base: { profileId: string; subCategoryId: string } } {
    const world = new TestWorld('2026-03-15');
    const profileId = world.profile();
    const accountId = world.account(profileId, { openingBalance: 1000 });
    return { world, profileId, accountId, source: { kind: 'account', accountId }, base: { profileId, subCategoryId: world.subCategory(profileId) } };
}

/**
 * @param world Mundo do teste.
 * @return As divergências entre os saldos gravados e os recalculados; vazio quando tudo fecha.
 */
async function drifts(world: TestWorld): Promise<readonly unknown[]> {
    return (await world.ok('integrity.verifyBalances', {})).drifts;
}

describe('pagamento parcial de lançamentos (transacoes §2.4)', () => {
    it('divide a despesa: a parte paga sai da conta na data dela, o restante continua em aberto', async () => {
        const { world, accountId, source, base } = setup();
        const rent = await world.create(base, { source, name: 'Aluguel', value: 1000, dueDate: '2026-03-20', tagIds: [] });

        const payment = await world.ok('transactions.payPartially', { id: rent.id, amount: 400, paymentDate: '2026-03-10' });

        expect(payment).toMatchObject({ name: 'Aluguel', type: 'expense', paid: true, paymentDate: '2026-03-10', dueDate: '2026-03-20', partialOfId: rent.id, recurrenceId: null });
        expect(payment.value).toEqualMoney('400');
        const remaining = await world.ok('transactions.get', { id: rent.id });
        expect(remaining).toMatchObject({ paid: false, paymentDate: null, partialOfId: null });
        expect(remaining.value).toEqualMoney('600');
        expect(world.statementRow(accountId, '2026-03')?.closing).toEqualMoney('600');
        expect(world.statementRow(accountId, '2026-03')?.projectedClosing).toEqualMoney('0');
        expect(await drifts(world)).toEqual([]);
    });

    it('a parte paga da receita em outro mês cai no extrato do pagamento; os encargos ficam no restante', async () => {
        const { world, accountId, source, base } = setup();
        const invoice = await world.create(base, { source, type: 'income', name: 'Projeto', value: 3000, charges: 10, dueDate: '2026-03-25' });

        const payment = await world.ok('transactions.payPartially', { id: invoice.id, amount: 1000, paymentDate: '2026-04-02' });

        expect(payment.charges).toEqualMoney('0');
        const remaining = await world.ok('transactions.get', { id: invoice.id });
        expect(remaining.value).toEqualMoney('2000');
        expect(remaining.charges).toEqualMoney('10');
        // Março: abertura 1.000 + restante previsto (2.000 − 10). Abril: a parte paga entra no consolidado.
        expect(world.statementRow(accountId, '2026-03')?.projectedClosing).toEqualMoney('2990');
        expect(world.statementRow(accountId, '2026-04')?.closing).toEqualMoney('2000');
        expect(await drifts(world)).toEqual([]);
    });

    it('a transferência paga em parte leva só a parte paga à conta de destino', async () => {
        const { world, profileId, source, base } = setup();
        const savings = world.account(profileId, { name: 'Reserva' });
        const transfer = await world.create(base, { source, type: 'transference', destinationAccountId: savings, name: 'Guardar', value: 500, dueDate: '2026-03-20' });

        const payment = await world.ok('transactions.payPartially', { id: transfer.id, amount: 200, paymentDate: '2026-03-12' });

        expect(payment.destinationAccountId).toBe(savings);
        expect(world.statementRow(savings, '2026-03')?.closing).toEqualMoney('200');
        expect(world.statementRow(savings, '2026-03')?.projectedClosing).toEqualMoney('500');
        expect(await drifts(world)).toEqual([]);
    });

    it('a devolução (valor negativo) é paga em parte com o mesmo sinal', async () => {
        const { world, source, base } = setup();
        const refund = await world.create(base, { source, type: 'income', name: 'Devolução', value: -100, dueDate: '2026-03-20' });

        const payment = await world.ok('transactions.payPartially', { id: refund.id, amount: 30, paymentDate: '2026-03-10' });

        expect(payment.value).toEqualMoney('-30');
        expect((await world.ok('transactions.get', { id: refund.id })).value).toEqualMoney('-70');
    });

    it('a ocorrência de uma série é paga em parte sem tirar o número dela da série', async () => {
        const { world, source, base } = setup();
        const first = await world.create(base, { source, name: 'Escola', value: 900, dueDate: '2026-03-20', repeat: { kind: 'fixed', frequency: 'monthly', endAt: null } });

        const payment = await world.ok('transactions.payPartially', { id: first.id, amount: 300, paymentDate: '2026-03-10' });

        expect(payment).toMatchObject({ recurrenceId: null, occurrence: null, partialOfId: first.id });
        expect(await world.ok('transactions.get', { id: first.id })).toMatchObject({ recurrenceId: first.recurrenceId, occurrence: 1 });
    });

    it('recusa lançamento de cartão, lançamento pago e valor que não fica abaixo do total', async () => {
        const { world, profileId, accountId, source, base } = setup();
        const creditCardId = world.creditCard(profileId, accountId, 10, 17);
        const purchase = await world.create(base, { source: { kind: 'creditCard', creditCardId }, value: 100, dueDate: '2026-03-05' });
        const paid = await world.create(base, { source, value: 100, dueDate: '2026-03-05', paymentDate: '2026-03-05' });
        const open = await world.create(base, { source, value: 100, dueDate: '2026-03-05' });

        expect((await world.failure('transactions.payPartially', { id: purchase.id, amount: 10, paymentDate: '2026-03-10' })).details).toMatchObject({ rule: 'partial-payment-requires-account' });
        expect((await world.failure('transactions.payPartially', { id: paid.id, amount: 10, paymentDate: '2026-03-10' })).details).toMatchObject({ rule: 'partial-payment-already-paid' });
        expect((await world.failure('transactions.payPartially', { id: open.id, amount: 100, paymentDate: '2026-03-10' })).details).toMatchObject({ rule: 'partial-payment-amount', field: 'amount' });
        expect((await world.failure('transactions.payPartially', { id: open.id, amount: 0, paymentDate: '2026-03-10' })).code).toBe('VALIDATION_FAILED');
        expect((await world.ok('transactions.get', { id: open.id })).value).toEqualMoney('100');
    });

    it('excluir a parte paga devolve o valor ao lançamento em aberto; pago, ele fica como está', async () => {
        const { world, accountId, source, base } = setup();
        const rent = await world.create(base, { source, value: 1000, dueDate: '2026-03-20' });
        const first = await world.ok('transactions.payPartially', { id: rent.id, amount: 400, paymentDate: '2026-03-10' });
        const second = await world.ok('transactions.payPartially', { id: rent.id, amount: 100, paymentDate: '2026-03-12' });

        await world.ok('transactions.delete', { id: first.id });
        expect((await world.ok('transactions.get', { id: rent.id })).value).toEqualMoney('900');
        expect(world.statementRow(accountId, '2026-03')?.closing).toEqualMoney('900');

        await world.ok('transactions.setPaid', { id: rent.id, paid: true });
        await world.ok('transactions.delete', { id: second.id });
        expect((await world.ok('transactions.get', { id: rent.id })).value).toEqualMoney('900');
        expect(world.statementRow(accountId, '2026-03')?.closing).toEqualMoney('100');
        expect(await drifts(world)).toEqual([]);
    });

    it('excluir a parte paga não devolve o valor ao original que foi levado ao cartão (transacoes §2.4)', async () => {
        const { world, profileId, accountId, source, base } = setup();
        const creditCardId = world.creditCard(profileId, accountId, 10, 17);
        const rent = await world.create(base, { source, value: 100, dueDate: '2026-03-20' });
        const part = await world.ok('transactions.payPartially', { id: rent.id, amount: 40, paymentDate: '2026-03-10' });
        await world.edit(await world.ok('transactions.get', { id: rent.id }), { source: { kind: 'creditCard', creditCardId, invoicePeriod: '2026-04' }, paymentDate: null });

        await world.ok('transactions.delete', { id: part.id });

        expect((await world.ok('transactions.get', { id: rent.id })).value).toEqualMoney('60');
        expect(world.invoiceRow(creditCardId, '2026-04')?.balance).toEqualMoney('-60');
        expect(await drifts(world)).toEqual([]);
    });

    it('arredonda o valor pago antes de dividir, para as partes somarem o total (transacoes §2.4)', async () => {
        const { world, source, base } = setup();
        const rent = await world.create(base, { source, value: 100, dueDate: '2026-03-20' });

        const part = await world.ok('transactions.payPartially', { id: rent.id, amount: 33.335, paymentDate: '2026-03-10' });

        expect(part.value).toEqualMoney('33.34');
        expect((await world.ok('transactions.get', { id: rent.id })).value).toEqualMoney('66.66');
    });
});
