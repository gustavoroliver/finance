import type { AdvanceablePurchase, InstallmentAdvanceView } from '../../services/invoice/InvoiceViews.ts';
import { toMoneyResponse, type MoneyResponse } from '../shared/MoneyResponse.ts';
import { toInvoiceCycleResponse, type InvoiceCycleResponse } from './InvoiceCycleResponse.ts';

/** Uma parcela que pode vir para a fatura mostrada. */
export interface AdvanceableInstallmentResponse {
    readonly transactionId: string;
    /** Número da parcela na série (a 1ª é 1), o "11" de "11/12". */
    readonly occurrence: number;
    /** Competência `YYYY-MM` da fatura em que a parcela está hoje. */
    readonly invoicePeriod: string;
    /**
     * Quanto a parcela soma à fatura: o oposto do efeito na conta, positivo numa compra — o
     * mesmo sinal da linha na tabela da fatura (cartoes-e-faturas §2.3).
     */
    readonly amount: MoneyResponse;
}

/** Uma compra parcelada com as parcelas que podem ser adiantadas. */
export interface AdvanceablePurchaseResponse {
    readonly recurrenceId: string;
    /** Nome da compra no modelo da série, sem o "3/12". */
    readonly name: string;
    /** Quantidade de parcelas da série, o "12" de "11/12". */
    readonly installmentCount: number;
    /** As parcelas em faturas em aberto depois da mostrada, pelo número. */
    readonly installments: readonly AdvanceableInstallmentResponse[];
}

/** A fatura de destino do adiantamento e as compras que têm parcelas a adiantar (cartoes-e-faturas §2.5). */
export interface InstallmentAdvanceResponse {
    /** A fatura mostrada, com as datas do ciclo; `invoice` é `null` quando nada caiu nela ainda. */
    readonly target: InvoiceCycleResponse;
    readonly purchases: readonly AdvanceablePurchaseResponse[];
}

/**
 * O valor de cada parcela vai pronto, com o sinal da fatura, porque a regra de sinal por tipo
 * é do domínio (banco-de-dados §4.13) e a tela só soma o que foi marcado.
 *
 * @param view Fatura de destino e compras montadas pelo Service.
 * @return O adiantamento serializável.
 */
export function toInstallmentAdvanceResponse(view: InstallmentAdvanceView): InstallmentAdvanceResponse {
    return { target: toInvoiceCycleResponse(view.target), purchases: view.purchases.map(toPurchaseResponse) };
}

/**
 * @param purchase Série parcelada com as parcelas adiantáveis.
 * @return A compra serializável; a quantidade de parcelas vem dos termos da série, a única fonte
 * do "de 12".
 */
function toPurchaseResponse(purchase: AdvanceablePurchase): AdvanceablePurchaseResponse {
    const { recurrence } = purchase;
    return {
        recurrenceId: recurrence.id,
        name: recurrence.template.name,
        installmentCount: recurrence.terms.kind === 'installments' ? recurrence.terms.installments : purchase.installments.length,
        installments: purchase.installments.map((installment) => ({
            transactionId: installment.id,
            occurrence: installment.occurrence ?? 0,
            invoicePeriod: installment.container.period.toString(),
            amount: toMoneyResponse(installment.originEffect().negate()),
        })),
    };
}
