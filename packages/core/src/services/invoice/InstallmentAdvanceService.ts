import type { CreditCard } from '../../domain/creditCard/CreditCard.ts';
import type { Invoice } from '../../domain/invoice/Invoice.ts';
import { BusinessRuleViolation, NotFoundError } from '../../domain/shared/errors.ts';
import type { CreditCardId, RecurrenceId, TransactionId } from '../../domain/shared/ids.ts';
import { compareNames } from '../../domain/shared/textOrder.ts';
import type { YearMonth } from '../../domain/shared/YearMonth.ts';
import type { Transaction } from '../../domain/transaction/Transaction.ts';
import type { CreditCardRepository } from '../../repositories/CreditCardRepository.ts';
import type { InvoiceRepository } from '../../repositories/InvoiceRepository.ts';
import type { RecurrenceRepository } from '../../repositories/RecurrenceRepository.ts';
import type { TransactionRepository } from '../../repositories/TransactionRepository.ts';
import { BalanceImpact } from '../balance/BalanceImpact.ts';
import type { BalanceRecalculationService } from '../balance/BalanceRecalculationService.ts';
import type { ImpactCalculator } from '../balance/ImpactCalculator.ts';
import type { StatementConsolidationService } from '../statement/StatementConsolidationService.ts';
import type { UnitOfWork } from '../UnitOfWork.ts';
import { invoiceCycle } from './InvoiceCycle.ts';
import type { AdvanceablePurchase, InstallmentAdvanceView } from './InvoiceViews.ts';

/**
 * Adiantamento de parcelas: levar parcelas de compras parceladas que estão em faturas futuras
 * para a fatura mostrada na tela, como o banco faz quando o cliente antecipa parcelas.
 * Regra de negócio (Fatura, cartoes-e-faturas §2.5): adiantar é **trocar a fatura** de cada
 * parcela escolhida — a fatura escolhida é a verdade (cartoes-e-faturas §2.2) —, sem mudar data,
 * valor nem o número da parcela na série. Fica fora do `InvoiceService` porque depende das
 * séries e das transações, que pagar e reabrir não usam.
 */
export class InstallmentAdvanceService {
    /**
     * @param unitOfWork As parcelas movidas e o recálculo na mesma transação de banco: a fatura
     * de destino nunca fica com uma parte das parcelas.
     * @param creditCards Cartão das faturas, pelo ciclo que dá as datas da fatura de destino.
     * @param invoices Faturas do cartão: a de destino e as seguintes, de onde as parcelas saem.
     * @param transactions Parcelas das faturas seguintes.
     * @param recurrences Séries das parcelas: só a série parcelada tem parcela a adiantar.
     * @param consolidation Garante a fatura de destino quando nada caiu nela ainda.
     * @param impacts Saldos que cada parcela movida mexe, antes e depois.
     * @param recalculation A rotina única de recálculo.
     */
    public constructor(
        private readonly unitOfWork: UnitOfWork,
        private readonly creditCards: CreditCardRepository,
        private readonly invoices: InvoiceRepository,
        private readonly transactions: TransactionRepository,
        private readonly recurrences: RecurrenceRepository,
        private readonly consolidation: StatementConsolidationService,
        private readonly impacts: ImpactCalculator,
        private readonly recalculation: BalanceRecalculationService,
    ) {}

    /**
     * As compras parceladas do cartão com parcelas que podem vir para a fatura do mês pedido.
     * Regra de negócio (Fatura, cartoes-e-faturas §2.5): entram só as parcelas de séries
     * parceladas que estão em faturas **em aberto depois** da de destino. A fixa fica fora
     * (assinatura não se antecipa), e a fatura paga também: tirar uma parcela dela mudaria o
     * total de um pagamento já feito.
     *
     * @param creditCardId Cartão da fatura mostrada.
     * @param period Competência da fatura de destino.
     * @return A fatura de destino com as datas do ciclo e as compras, por ordem da primeira
     * parcela adiantável e depois do nome; sem compras quando não há o que adiantar.
     * @throws {NotFoundError} Quando o cartão não existe.
     */
    public list(creditCardId: CreditCardId, period: YearMonth): InstallmentAdvanceView {
        return this.unitOfWork.run(() => {
            const creditCard = this.requireCard(creditCardId);
            return {
                target: invoiceCycle(creditCard, period, this.invoices.findByPeriod(creditCardId, period)),
                purchases: this.advanceable(creditCardId, period),
            };
        });
    }

    /**
     * Leva as parcelas escolhidas para a fatura do mês pedido e recalcula os saldos.
     * Regra de negócio (Fatura, cartoes-e-faturas §2.5): cada parcela muda só de fatura — a de
     * origem perde o valor e a de destino ganha, e a conta pagadora é recalculada nos meses de
     * vencimento das duas. A fatura de destino precisa estar em aberto: adiantar para uma fatura
     * paga a reabriria em silêncio, e quem quer isso reabre antes. Uma parcela que não é mais
     * adiantável (paga, já movida, excluída por outro aparelho) recusa tudo, para o usuário não
     * confirmar uma lista diferente da que viu.
     *
     * @param creditCardId Cartão da fatura de destino.
     * @param period Competência da fatura de destino.
     * @param transactionIds Parcelas escolhidas; repetições contam uma vez.
     * @return A fatura de destino, com o total recalculado.
     * @throws {NotFoundError} Quando o cartão não existe.
     * @throws {BusinessRuleViolation} Quando a fatura de destino está paga
     * (`invoice-already-paid`) ou uma parcela não é adiantável (`installment-not-advanceable`).
     */
    public advance(creditCardId: CreditCardId, period: YearMonth, transactionIds: readonly TransactionId[]): Invoice {
        return this.unitOfWork.run(() => {
            const creditCard = this.requireCard(creditCardId);
            if (this.invoices.findByPeriod(creditCardId, period)?.isPaid() === true) {
                throw new BusinessRuleViolation('invoice-already-paid', 'a fatura de destino já está paga; reabra antes de adiantar parcelas', { field: 'period' });
            }
            const eligible = new Map(this.advanceable(creditCardId, period).flatMap((purchase) => purchase.installments.map((installment) => [installment.id, installment] as const)));
            const chosen = [...new Set(transactionIds)].map((id) => {
                const installment = eligible.get(id);
                if (installment === undefined) {
                    throw new BusinessRuleViolation('installment-not-advanceable', 'a parcela não está numa fatura em aberto depois da de destino', { field: 'transactionIds', transactionId: id });
                }
                return installment;
            });
            const target = this.consolidation.ensureInvoice(creditCard, period);
            const container = { kind: 'invoice', invoiceId: target.id, creditCardId: creditCard.id, period: target.period } as const;
            const impact = chosen.reduce((total, installment) => {
                // O impacto de antes é lido antes de gravar, enquanto a parcela ainda pesa na fatura de origem.
                const before = this.impacts.ofTransaction(installment);
                const moved = installment.inInvoice(container);
                this.transactions.update(moved);
                return total.merge(before).merge(this.impacts.ofTransaction(moved));
            }, BalanceImpact.none());
            this.recalculation.apply(impact);
            return this.requireInvoice(target);
        });
    }

    /**
     * @param creditCardId Cartão das faturas.
     * @param period Competência da fatura de destino.
     * @return As compras parceladas com parcelas em faturas em aberto depois da de destino.
     */
    private advanceable(creditCardId: CreditCardId, period: YearMonth): readonly AdvanceablePurchase[] {
        const later = this.invoices.listByCard(creditCardId).filter((invoice) => period.isBefore(invoice.period) && !invoice.isPaid());
        const bySeries = new Map<RecurrenceId, Transaction[]>();
        // A fatura mais próxima de cada compra, que ordena as compras como as faturas aparecem
        // em "Próximas faturas".
        const earliest = new Map<RecurrenceId, YearMonth>();
        for (const invoice of later) {
            for (const transaction of this.transactions.listByInvoice(invoice.id)) {
                const { recurrenceId } = transaction;
                if (recurrenceId !== null) {
                    bySeries.set(recurrenceId, [...(bySeries.get(recurrenceId) ?? []), transaction]);
                    const known = earliest.get(recurrenceId);
                    earliest.set(recurrenceId, known === undefined || invoice.period.isBefore(known) ? invoice.period : known);
                }
            }
        }
        const purchases = [...bySeries].flatMap(([recurrenceId, installments]): (AdvanceablePurchase & { readonly first: YearMonth })[] => {
            const recurrence = this.recurrences.findById(recurrenceId);
            const first = earliest.get(recurrenceId);
            return recurrence === null || recurrence.terms.kind !== 'installments' || first === undefined
                ? []
                : [{ recurrence, first, installments: [...installments].sort((a, b) => (a.occurrence ?? 0) - (b.occurrence ?? 0)) }];
        });
        return purchases
            .sort((a, b) => a.first.compare(b.first) || compareNames(a.recurrence.template.name, b.recurrence.template.name))
            .map(({ recurrence, installments }) => ({ recurrence, installments }));
    }

    /**
     * @param invoice Fatura de destino, garantida antes das escritas.
     * @return A mesma fatura relida, com o total que o recálculo gravou.
     * @throws {NotFoundError} Quando a fatura sumiu, o que só uma falha do recálculo explicaria.
     */
    private requireInvoice(invoice: Invoice): Invoice {
        const fresh = this.invoices.findById(invoice.id);
        if (fresh === null) {
            throw new NotFoundError('Invoice', invoice.id);
        }
        return fresh;
    }

    /**
     * @param creditCardId Cartão procurado.
     * @return O cartão vivo.
     * @throws {NotFoundError} Quando não existe.
     */
    private requireCard(creditCardId: CreditCardId): CreditCard {
        const creditCard = this.creditCards.findById(creditCardId);
        if (creditCard === null) {
            throw new NotFoundError('CreditCard', creditCardId);
        }
        return creditCard;
    }
}

