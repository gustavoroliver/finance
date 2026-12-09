import { z } from 'zod';
import { CreditCardId, InvoiceId, TransactionId } from '../domain/shared/ids.ts';
import { localDateField, parsedText, yearMonthField } from './fields.ts';

export const suggestInvoiceRequest = z.strictObject({ creditCardId: parsedText(CreditCardId), purchaseDate: localDateField });

export const invoiceIdRequest = z.strictObject({ invoiceId: parsedText(InvoiceId) });

export const payInvoiceRequest = z.strictObject({ invoiceId: parsedText(InvoiceId), paymentDate: localDateField });

export const listInvoicesByCardRequest = z.strictObject({ creditCardId: parsedText(CreditCardId), from: yearMonthField });

/** Fatura de destino do adiantamento de parcelas: o cartão e a competência mostrada (cartoes-e-faturas §2.5). */
export const advanceableInstallmentsRequest = z.strictObject({ creditCardId: parsedText(CreditCardId), period: yearMonthField });

/**
 * Adiantar parcelas (cartoes-e-faturas §2.5): ao menos uma, porque confirmar sem nenhuma marcada
 * não teria o que fazer. O teto é o maior parcelamento (360x) — mais que isso não sai de uma
 * escolha na tela.
 */
export const advanceInstallmentsRequest = z.strictObject({
    creditCardId: parsedText(CreditCardId),
    period: yearMonthField,
    transactionIds: z.array(parsedText(TransactionId)).min(1).max(360),
});
