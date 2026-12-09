import type { CoreInput, MoneyResponse, TransactionResponse } from '@finance/core';
import { payPartiallyRequest } from '@finance/core/requests';
import { formatMoney } from '../format/money.ts';
import { parseMoneyInput } from '../format/parseMoneyInput.ts';
import { collectIssues, type FieldTarget, type FormErrors, moneyInputMessage } from './formIssues.ts';

/*
 * Formulário de pagar uma parte de um lançamento (transacoes §2.4). Valida com o schema de
 * `transactions.payPartially`, para que a mensagem da tela e a recusa do núcleo nunca discordem
 * (desktop §3.5).
 */

/** Valores do formulário de pagamento parcial do lançamento, como estão nos campos. */
export interface TransactionPartialPaymentFormValues {
    /** Valor pago, digitado em pt-BR, sem sinal. */
    readonly amount: string;
    /** `YYYY-MM-DD`; vazio enquanto nada foi escolhido. */
    readonly paymentDate: string;
}

/** Campo do formulário de pagamento parcial do lançamento. */
export type TransactionPartialPaymentField = keyof TransactionPartialPaymentFormValues;

/** Todos os campos, na ordem do diálogo; o teste confere que nenhum ficou de fora. */
export const TRANSACTION_PARTIAL_PAYMENT_FIELDS = ['amount', 'paymentDate'] as const satisfies readonly TransactionPartialPaymentField[];

/** Resultado da leitura do formulário: a entrada da rota, ou os erros. */
export type TransactionPartialPaymentFormResult =
    | { readonly ok: true; readonly input: CoreInput<'transactions.payPartially'> }
    | { readonly ok: false; readonly errors: FormErrors<TransactionPartialPaymentField> };

/** Campo da tela de cada caminho do `payPartiallyRequest` que o formulário preenche. */
const FIELD_BY_PATH: Readonly<Record<string, FieldTarget<TransactionPartialPaymentField>>> = {
    amount: { field: 'amount', label: 'o valor pago', kind: 'money' },
    paymentDate: { field: 'paymentDate', label: 'a data do pagamento', kind: 'choice' },
};

/** Data válida no formato, usada só para validar os outros campos sem data. */
const PLACEHOLDER_DATE = '2000-01-01';

/**
 * Regra de negócio (Transações, transacoes §2.4): quem pode pagar só uma parte. O lançamento em
 * aberto de uma conta do perfil aberto; a compra no cartão é paga pela fatura, que tem o próprio
 * parcial, e a transferência recebida de outro perfil é de lá.
 *
 * @param transaction Lançamento da linha.
 * @param profileId Perfil aberto.
 * @return `true` quando a ação "Pagar parte" vale para o lançamento.
 */
export function canPayPartially(transaction: TransactionResponse, profileId: string): boolean {
    return transaction.profileId === profileId && transaction.container.kind === 'statement' && !transaction.paid;
}

/**
 * Textos da ação pelo tipo: receita se recebe, despesa e transferência se pagam — o mesmo
 * cuidado de "Marcar como recebido" no detalhe do celular.
 *
 * @param type Tipo do lançamento.
 * @return O nome da ação e o rótulo do campo de valor.
 */
export function partialPaymentWording(type: TransactionResponse['type']): { readonly action: string; readonly amount: string } {
    return type === 'income' ? { action: 'Receber uma parte', amount: 'Valor recebido' } : { action: 'Pagar uma parte', amount: 'Valor pago' };
}

/**
 * @param value Valor do lançamento.
 * @return O valor em módulo, o teto do que se pode pagar em parte; a devolução (negativa) também
 * é paga em parte, e o núcleo aplica o sinal.
 */
export function partialPaymentLimit(value: MoneyResponse): MoneyResponse {
    return { amount: Math.abs(value.amount), currency: value.currency };
}

/**
 * Lê o pagamento parcial de um lançamento.
 * Regra de negócio (Transações, transacoes §2.4): o valor pago é maior que zero e **menor** que o
 * do lançamento; pagar tudo é "Marcar como pago", que não deixa um restante zerado em aberto. A
 * data do pagamento é obrigatória porque decide o extrato da parte paga.
 *
 * @param values Valores dos campos.
 * @param transaction Lançamento a pagar em parte.
 * @return A entrada de `transactions.payPartially`, ou a mensagem de cada campo com problema.
 * @throws {Error} Quando o schema aponta um caminho que o formulário não tem.
 */
export function readTransactionPartialPaymentForm(values: TransactionPartialPaymentFormValues, transaction: TransactionResponse): TransactionPartialPaymentFormResult {
    const limit = partialPaymentLimit(transaction.value);
    const amount = parseMoneyInput(values.amount, limit.currency);
    const initial: FormErrors<TransactionPartialPaymentField> = {};
    if (!amount.ok) {
        initial.amount = moneyInputMessage(amount.reason, limit.currency, 'nonNegative') ?? 'Informe o valor pago.';
    } else if (amount.amount <= 0) {
        initial.amount = 'Use um valor maior que zero.';
    } else if (amount.amount >= limit.amount) {
        initial.amount = `O lançamento é de ${formatMoney(limit, 'absolute')}; para pagar tudo, marque como pago.`;
    }
    if (values.paymentDate.trim() === '') {
        initial.paymentDate = 'Informe a data do pagamento.';
    }
    const input: CoreInput<'transactions.payPartially'> = {
        id: transaction.id,
        amount: amount.ok ? amount.amount : 0,
        paymentDate: values.paymentDate.trim() === '' ? PLACEHOLDER_DATE : values.paymentDate,
    };
    // Os campos com problema já têm a frase acima; o schema valida o resto com um valor neutro no
    // lugar, para que os erros de todos os campos apareçam no mesmo envio.
    const parsed = payPartiallyRequest.safeParse(input);
    if (parsed.success && Object.keys(initial).length === 0) {
        return { ok: true, input };
    }
    return { ok: false, errors: collectIssues(parsed.success ? [] : parsed.error.issues, FIELD_BY_PATH, limit.currency, initial) };
}
