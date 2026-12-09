import type { TransactionResponse } from '@finance/core';
import { describe, expect, it } from 'vitest';
import { canPayPartially, readTransactionPartialPaymentForm, TRANSACTION_PARTIAL_PAYMENT_FIELDS, type TransactionPartialPaymentFormValues } from '../src/index.ts';

const PROFILE = '77777777-7777-4777-8777-777777777777';
const RENT = '88888888-8888-4888-8888-888888888888';

/**
 * @param overrides Campos que o teste fixa.
 * @return O aluguel de R$ 1.000,00 em aberto numa conta, como o núcleo o devolve.
 */
function rent(overrides: Partial<TransactionResponse> = {}): TransactionResponse {
    /**
     * Evita repetir a moeda em cada campo de dinheiro da fixture.
     *
     * @param amount Valor com sinal, como o núcleo o devolve.
     * @return O valor em reais no formato da resposta.
     */
    const brl = (amount: number): TransactionResponse['value'] => ({ amount, currency: 'BRL' });
    return {
        id: RENT,
        profileId: PROFILE,
        type: 'expense',
        container: { kind: 'statement', statementId: '99999999-9999-4999-8999-999999999999', accountId: '11111111-1111-4111-8111-111111111111', period: '2026-10' },
        subCategoryId: '55555555-5555-4555-8555-555555555555',
        destinationAccountId: null,
        partnerId: null,
        goalId: null,
        goalWithdrawal: false,
        recurrenceId: null,
        occurrence: null,
        partialOfId: null,
        name: 'Aluguel',
        description: null,
        value: brl(1000),
        charges: brl(0),
        originCurrency: 'BRL',
        conversionRate: 1,
        dueDate: '2026-10-20',
        paid: false,
        paymentDate: null,
        originEffect: brl(-1000),
        destinationEffect: null,
        tagIds: [],
        ...overrides,
    };
}

/**
 * @param changes Campos que o teste muda.
 * @return Um pagamento de R$ 400,00 em 08/10, com as mudanças.
 */
function values(changes: Partial<TransactionPartialPaymentFormValues> = {}): TransactionPartialPaymentFormValues {
    return { amount: '400,00', paymentDate: '2026-10-08', ...changes };
}

describe('pagamento parcial de lançamento (transacoes §2.4)', () => {
    it('monta a entrada da rota com o valor sem sinal', () => {
        expect(readTransactionPartialPaymentForm(values(), rent())).toEqual({ ok: true, input: { id: RENT, amount: 400, paymentDate: '2026-10-08' } });
    });

    it('o valor é maior que zero e menor que o do lançamento, também na devolução', () => {
        /**
         * @param amount Valor digitado.
         * @param transaction Lançamento pago em parte.
         * @return A mensagem do campo de valor, ou `undefined` quando ele passa.
         */
        const amountError = (amount: string, transaction = rent()): string | undefined => {
            const result = readTransactionPartialPaymentForm(values({ amount }), transaction);
            return result.ok ? undefined : result.errors.amount;
        };
        expect(amountError('')).toBe('Informe o valor pago.');
        expect(amountError('0')).toBe('Use um valor maior que zero.');
        expect(amountError('1.000,00')).toBe('O lançamento é de R$ 1.000,00; para pagar tudo, marque como pago.');
        expect(amountError('999,99')).toBeUndefined();
        expect(amountError('30,00', rent({ type: 'income', value: { amount: -100, currency: 'BRL' } }))).toBeUndefined();
    });

    it('todos os campos com problema aparecem no mesmo envio', () => {
        const result = readTransactionPartialPaymentForm({ amount: '', paymentDate: '' }, rent());
        expect(result).toEqual({ ok: false, errors: { amount: 'Informe o valor pago.', paymentDate: 'Informe a data do pagamento.' } });
        expect(Object.keys(result.ok ? {} : result.errors).sort()).toEqual([...TRANSACTION_PARTIAL_PAYMENT_FIELDS].sort());
    });

    it('só o lançamento em aberto de uma conta do perfil aberto é pago em parte', () => {
        expect(canPayPartially(rent(), PROFILE)).toBe(true);
        expect(canPayPartially(rent({ paid: true, paymentDate: '2026-10-08' }), PROFILE)).toBe(false);
        expect(canPayPartially(rent(), 'outro-perfil')).toBe(false);
        expect(canPayPartially(rent({ container: { kind: 'invoice', invoiceId: RENT, creditCardId: RENT, period: '2026-10' } }), PROFILE)).toBe(false);
    });
});
