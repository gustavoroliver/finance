import { Currency, Money, type AdvanceablePurchaseResponse, type InstallmentAdvanceResponse, type MoneyResponse } from '@finance/core';
import { formatMonthShort } from '../format/dates.ts';
import { formatMoney } from '../format/money.ts';

/*
 * Diálogo "Adiantar parcelas" da fatura (cartoes-e-faturas §2.5), pronto para os dois apps: as
 * compras parceladas com as parcelas futuras, a marca de cada uma e o resumo do que vai para a
 * fatura mostrada. Fica no `client` porque o celular mostra as mesmas frases e a mesma soma.
 */

/** Uma parcela futura, com a marca de que vai para a fatura mostrada. */
export interface AdvanceInstallmentOption {
    readonly transactionId: string;
    /** `11/12`. */
    readonly label: string;
    /** `fatura de set/2027`: onde a parcela está hoje. */
    readonly invoiceText: string;
    /** `R$ 100,00`. */
    readonly amountText: string;
    readonly selected: boolean;
}

/** Uma compra parcelada no diálogo. */
export interface AdvancePurchaseView {
    readonly recurrenceId: string;
    readonly name: string;
    /** `10 parcelas futuras de 12 · 2 marcadas`. */
    readonly detail: string;
    readonly options: readonly AdvanceInstallmentOption[];
    /** Se todas as parcelas futuras da compra estão marcadas: a ação da compra passa a desmarcar. */
    readonly allSelected: boolean;
}

/** O resumo do diálogo, para o usuário ver o que muda antes de confirmar (perfis §5.3). */
export interface InstallmentAdvanceSummary {
    /** Quantas parcelas estão marcadas; zero desabilita a confirmação. */
    readonly count: number;
    /** `2 parcelas (R$ 200,00) vão para a fatura de nov/2026.` ou `Marque as parcelas que vão para a fatura de nov/2026.` */
    readonly text: string;
    /** `Total da fatura: R$ 100,00 → R$ 300,00`; `null` sem parcela marcada. */
    readonly totalChange: string | null;
    /** `Adiantar 2 parcelas`. */
    readonly submitLabel: string;
}

/** O diálogo montado: as compras com as marcas e o resumo. */
export interface InstallmentAdvanceView {
    readonly purchases: readonly AdvancePurchaseView[];
    readonly summary: InstallmentAdvanceSummary;
}

/**
 * Monta o diálogo a partir do que o núcleo listou e das parcelas marcadas.
 * Regra de negócio (Fatura, cartoes-e-faturas §2.5): o usuário marca cada parcela — o banco pode
 * antecipar as últimas ou as próximas, e só quem tem a fatura do banco na mão sabe quais foram.
 * O total novo da fatura é o atual mais o que as parcelas marcadas somam a ela, cada uma com o
 * sinal da tabela da fatura (cartoes-e-faturas §2.3).
 *
 * @param data Saída de `invoices.advanceableInstallments`.
 * @param selected Ids das parcelas marcadas; ids que não estão mais na lista são ignorados.
 * @return As compras com as marcas e o resumo.
 */
export function buildInstallmentAdvance(data: InstallmentAdvanceResponse, selected: ReadonlySet<string>): InstallmentAdvanceView {
    const month = formatMonthShort(data.target.period);
    const purchases = data.purchases.map((purchase) => purchaseView(purchase, selected));
    const chosen = data.purchases.flatMap((purchase) => purchase.installments.filter((item) => selected.has(item.transactionId)));
    const count = chosen.length;
    // Sem fatura e sem parcela listada não há valor nenhum na tela; a moeda reserva só fecha o tipo.
    const currency = Currency.of(data.target.invoice?.balance.currency ?? data.purchases[0]?.installments[0]?.amount.currency ?? 'BRL');
    // O total da tabela da fatura é o oposto do `balance`, que tem o sinal do efeito na conta.
    const before = data.target.invoice === null ? Money.zero(currency) : toMoney(data.target.invoice.balance).negate();
    const added = chosen.reduce((total, item) => total.add(toMoney(item.amount)), Money.zero(currency));
    return {
        purchases,
        summary: {
            count,
            text: count === 0 ? `Marque as parcelas que vão para a fatura de ${month}.` : `${installmentsText(count)} (${formatMoney(toResponse(added))}) ${count === 1 ? 'vai' : 'vão'} para a fatura de ${month}.`,
            totalChange: count === 0 ? null : `Total da fatura: ${formatMoney(toResponse(before))} → ${formatMoney(toResponse(before.add(added)))}`,
            submitLabel: count === 0 ? 'Adiantar parcelas' : `Adiantar ${installmentsText(count)}`,
        },
    };
}

/**
 * Marca ou desmarca uma parcela. Devolve um conjunto novo, e não muta o atual, porque o estado
 * da tela só percebe a mudança por referência.
 *
 * @param selected Parcelas marcadas.
 * @param transactionId Parcela tocada.
 * @return As marcadas depois do toque.
 */
export function toggleAdvanceInstallment(selected: ReadonlySet<string>, transactionId: string): ReadonlySet<string> {
    const next = new Set(selected);
    if (next.has(transactionId)) {
        next.delete(transactionId);
    } else {
        next.add(transactionId);
    }
    return next;
}

/**
 * Marca todas as parcelas futuras de uma compra ou, quando todas já estão marcadas, desmarca
 * todas — o atalho de quem quita a compra inteira de uma vez.
 *
 * @param selected Parcelas marcadas.
 * @param purchase Compra tocada, como o diálogo a mostra.
 * @return As marcadas depois do toque.
 */
export function toggleAdvancePurchase(selected: ReadonlySet<string>, purchase: Pick<AdvancePurchaseView, 'options' | 'allSelected'>): ReadonlySet<string> {
    const next = new Set(selected);
    for (const option of purchase.options) {
        if (purchase.allSelected) {
            next.delete(option.transactionId);
        } else {
            next.add(option.transactionId);
        }
    }
    return next;
}

/**
 * @param purchase Compra listada pelo núcleo.
 * @param selected Parcelas marcadas.
 * @return A compra com a marca de cada parcela.
 */
function purchaseView(purchase: AdvanceablePurchaseResponse, selected: ReadonlySet<string>): AdvancePurchaseView {
    const total = String(purchase.installmentCount);
    const options = purchase.installments.map(
        (item): AdvanceInstallmentOption => ({
            transactionId: item.transactionId,
            label: `${String(item.occurrence)}/${total}`,
            invoiceText: `fatura de ${formatMonthShort(item.invoicePeriod)}`,
            amountText: formatMoney(item.amount),
            selected: selected.has(item.transactionId),
        }),
    );
    const marked = options.filter((option) => option.selected).length;
    const future = options.length === 1 ? `1 parcela futura de ${total}` : `${String(options.length)} parcelas futuras de ${total}`;
    return {
        recurrenceId: purchase.recurrenceId,
        name: purchase.name,
        detail: marked === 0 ? future : `${future} · ${String(marked)} ${marked === 1 ? 'marcada' : 'marcadas'}`,
        options,
        allSelected: options.length > 0 && marked === options.length,
    };
}

/**
 * @param count Quantidade de parcelas.
 * @return `1 parcela` ou `3 parcelas`.
 */
function installmentsText(count: number): string {
    return count === 1 ? '1 parcela' : `${String(count)} parcelas`;
}

/**
 * @param money Valor como veio do núcleo.
 * @return O mesmo valor no `Money` do domínio, para somar sem erro de float.
 */
function toMoney(money: MoneyResponse): Money {
    return Money.of(money.amount, Currency.of(money.currency));
}

/**
 * @param money Valor somado.
 * @return O valor arredondado na precisão da moeda, no formato que os formatadores leem.
 */
function toResponse(money: Money): MoneyResponse {
    return { amount: money.rounded().amount, currency: money.currency.code };
}
