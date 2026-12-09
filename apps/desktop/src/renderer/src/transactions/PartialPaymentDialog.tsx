import {
    formatMoney,
    partialPaymentLimit,
    partialPaymentWording,
    readTransactionPartialPaymentForm,
    reportRejection,
    TRANSACTION_PARTIAL_PAYMENT_FIELDS,
    type TransactionPartialPaymentFormValues,
    useCoreMutation,
} from '@finance/client';
import type { TransactionResponse } from '@finance/core';
import { useState, type ReactNode } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { toast } from 'sonner';
import { FormDialog } from '@/components/entityUi';
import { Field, fieldAria, toFieldErrors } from '@/components/form';
import { Input } from '@/components/ui/input';
import { currentDate } from '@/shell/referenceMonth';

/**
 * Pagar só uma parte de um lançamento em aberto (transacoes §2.4): o valor pago e a data.
 * Regra de negócio (Transações): a parte paga vira um lançamento próprio, já pago, no extrato do
 * mês do pagamento, e o lançamento fica com o restante, ainda pendente — a descrição do diálogo diz
 * isso antes de confirmar, para o usuário não procurar um "valor pago" na linha original.
 *
 * @param props.transaction Lançamento em aberto de uma conta.
 * @param props.onClose Fecha o diálogo, depois de lançar ou ao desistir.
 * @return O diálogo.
 */
export function PartialPaymentDialog({ transaction, onClose }: { readonly transaction: TransactionResponse; readonly onClose: () => void }): ReactNode {
    const limit = partialPaymentLimit(transaction.value);
    const wording = partialPaymentWording(transaction.type);
    /**
     * Valida pelo `readTransactionPartialPaymentForm`, que aplica o schema de
     * `transactions.payPartially`; os valores seguem para o envio, que relê a entrada pronta.
     *
     * @param values Valores dos campos.
     * @return Os mesmos valores, ou o erro de cada campo no formato do react-hook-form.
     */
    const resolver: Resolver<TransactionPartialPaymentFormValues> = (values) => {
        const result = readTransactionPartialPaymentForm(values, transaction);
        return result.ok ? { values, errors: {} } : { values: {}, errors: toFieldErrors<TransactionPartialPaymentFormValues>(TRANSACTION_PARTIAL_PAYMENT_FIELDS, result.errors) };
    };
    const form = useForm<TransactionPartialPaymentFormValues>({ defaultValues: { amount: '', paymentDate: currentDate(new Date()) }, resolver });
    const payPartially = useCoreMutation('transactions.payPartially');
    const [generalError, setGeneralError] = useState<string | null>(null);
    const { errors } = form.formState;

    const submit = form.handleSubmit(async (values) => {
        const result = readTransactionPartialPaymentForm(values, transaction);
        if (!result.ok) {
            return;
        }
        setGeneralError(null);
        try {
            const payment = await payPartially.mutateAsync(result.input);
            toast.success(`${formatMoney(payment.value, 'absolute')} de “${transaction.name}” registrado; o restante continua pendente.`);
            onClose();
        } catch (error) {
            reportRejection(
                error,
                { amount: 'amount', paymentDate: 'paymentDate' } as const,
                (field, message) => {
                    form.setError(field, { type: 'core', message });
                },
                setGeneralError,
            );
        }
    });

    return (
        <FormDialog
            open
            onClose={onClose}
            title={`${wording.action} de “${transaction.name}”`}
            description={`A parte paga vira um lançamento pago na data escolhida, e “${transaction.name}” fica pendente com o restante. Total do lançamento: ${formatMoney(limit, 'absolute')}.`}
            submitLabel="Registrar pagamento"
            pending={payPartially.isPending}
            error={generalError}
            onSubmit={(event) => {
                void submit(event);
            }}
        >
            <div className="grid grid-cols-2 items-start gap-3">
                <Field id="partial-amount" label={`${wording.amount} (${limit.currency})`} error={errors.amount}>
                    <Input
                        id="partial-amount"
                        inputMode="decimal"
                        placeholder={formatMoney({ amount: 0, currency: limit.currency })}
                        className="text-right tabular-nums"
                        autoFocus
                        {...fieldAria('partial-amount', errors.amount)}
                        {...form.register('amount')}
                    />
                </Field>
                <Field id="partial-date" label="Data do pagamento" error={errors.paymentDate}>
                    <Input id="partial-date" type="date" className="tabular-nums" {...fieldAria('partial-date', errors.paymentDate)} {...form.register('paymentDate')} />
                </Field>
            </div>
        </FormDialog>
    );
}
