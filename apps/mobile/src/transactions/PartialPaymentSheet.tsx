import {
    currentDate,
    formatMoney,
    partialPaymentLimit,
    partialPaymentWording,
    readTransactionPartialPaymentForm,
    reportRejection,
    TRANSACTION_PARTIAL_PAYMENT_FIELDS,
    useCoreMutation,
    type TransactionPartialPaymentFormValues,
} from '@finance/client';
import type { TransactionResponse } from '@finance/core';
import { useState, type ReactNode } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { AppText } from '../ui/AppText.tsx';
import { Button } from '../ui/Button.tsx';
import { FormGroup, FormRow, RowInput, toFieldErrors } from '../ui/form.tsx';
import { RowDate } from '../ui/pickers.tsx';
import { Sheet } from '../ui/Sheet.tsx';

/**
 * Pagar ou receber só uma parte de um lançamento em aberto (transacoes §2.4): o valor e a data,
 * como no diálogo do desktop.
 * Regra de negócio (Transações): a parte vira um lançamento próprio, já pago, no extrato do mês
 * do pagamento, e o lançamento fica com o restante, pendente — a folha diz isso antes de
 * confirmar, para o usuário não procurar um "valor pago" no lançamento original.
 *
 * @param props.transaction Lançamento em aberto de uma conta.
 * @param props.onClose Fecha a folha, depois de registrar ou ao desistir.
 * @return A folha.
 */
export function PartialPaymentSheet({ transaction, onClose }: { readonly transaction: TransactionResponse; readonly onClose: () => void }): ReactNode {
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

    /** Valida e registra a parte; a recusa do núcleo vai para o campo que ela aponta. */
    const submit = (): void => {
        void form.handleSubmit(async (values) => {
            const result = readTransactionPartialPaymentForm(values, transaction);
            if (!result.ok) {
                return;
            }
            setGeneralError(null);
            try {
                await payPartially.mutateAsync(result.input);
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
        })();
    };

    return (
        <Sheet open title={`${wording.action} de “${transaction.name}”`} onClose={onClose}>
            <AppText className="text-13 text-ink2">
                A parte vira um lançamento pago na data escolhida, e “{transaction.name}” fica pendente com o restante. Total do lançamento: {formatMoney(limit, 'absolute')}.
            </AppText>
            <FormGroup>
                <FormRow first label={`${wording.amount} (${limit.currency})`} error={errors.amount?.message}>
                    <Controller
                        control={form.control}
                        name="amount"
                        render={({ field }) => (
                            <RowInput
                                label={wording.amount}
                                error={errors.amount?.message}
                                placeholder={formatMoney({ amount: 0, currency: limit.currency })}
                                keyboardType="numeric"
                                value={field.value}
                                onChangeText={field.onChange}
                                onBlur={field.onBlur}
                            />
                        )}
                    />
                </FormRow>
                <FormRow label="Data do pagamento" error={errors.paymentDate?.message}>
                    <Controller control={form.control} name="paymentDate" render={({ field }) => <RowDate label="Data do pagamento" value={field.value} onChange={field.onChange} />} />
                </FormRow>
            </FormGroup>
            {generalError !== null && (
                <AppText accessibilityRole="alert" className="text-13 text-danger">
                    {generalError}
                </AppText>
            )}
            <Button label="Registrar" busy={payPartially.isPending} onPress={submit} />
        </Sheet>
    );
}
