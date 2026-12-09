import {
    formatMoney,
    overviewAccounts,
    overviewCardRows,
    pendingBadge,
    useAccounts,
    useCreditCards,
    useNextInvoices,
    useOverviewPending,
    type OverviewAccountRow,
    type OverviewCardRow,
} from '@finance/client';
import { useRouter } from 'expo-router';
import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useActiveProfile } from '../shell/ActiveProfile.tsx';
import { ProfileButton } from '../shell/ProfileSheet.tsx';
import { invoiceRoute, pendingTransactionsRoute, ROUTES } from '../shell/routes.ts';
import { Screen } from '../shell/Screen.tsx';
import { ScreenHeader } from '../shell/ScreenHeader.tsx';
import { useReferenceMonth } from '../shell/useReferenceMonth.ts';
import { AppText } from '../ui/AppText.tsx';
import { EmptyState, QueryView } from '../ui/states.tsx';

/**
 * Título de bloco do Início, com o link "Ver todas" que leva à lista completa.
 *
 * @param props.title Título do bloco.
 * @param props.link Rótulo do link à direita.
 * @param props.onLink Ação do link.
 * @return A linha do título.
 */
function BlockTitle({ title, link, onLink }: { readonly title: string; readonly link?: string; readonly onLink?: () => void }): ReactNode {
    return (
        <View className="flex-row items-center justify-between">
            <AppText accessibilityRole="header" className="text-13 font-semibold text-muted">{title}</AppText>
            {link !== undefined && onLink !== undefined && (
                <Pressable accessibilityRole="link" onPress={onLink} className="min-h-11 justify-center px-1">
                    <AppText className="text-13 text-accent">{link}</AppText>
                </Pressable>
            )}
        </View>
    );
}

/**
 * Selo de atrasados no topo do Início (visao-do-mes §6): só o resumo, sem a lista — a lista
 * ocupava a tela inicial inteira. O texto vem do `pendingBadge` do `client`, o mesmo do desktop; o
 * toque leva a Transações já filtrada pelos pendentes, onde cada um se marca como pago.
 *
 * @param props.profileId Perfil ativo.
 * @return O selo.
 */
function PendingSection({ profileId }: { readonly profileId: string }): ReactNode {
    const pending = useOverviewPending({ profileId });
    const router = useRouter();
    return (
        <QueryView query={pending} loadingLabel="Abrindo os atrasados…">
            {(data) => {
                const badge = pendingBadge(data);
                const text = `${badge.tone === 'warn' ? '⚠' : '✓'} ${badge.title}${badge.detail === null ? '' : ` · ${badge.detail}`}`;
                return (
                    <Pressable
                        accessibilityRole="link"
                        accessibilityLabel={`${text}. Ver os pendentes em Transações`}
                        onPress={() => {
                            router.push(pendingTransactionsRoute());
                        }}
                        className={`min-h-11 flex-row flex-wrap items-center gap-1.5 self-start rounded-full border px-3 py-1.5 ${badge.tone === 'warn' ? 'border-warn-ink bg-warn-bg' : 'border-ok-ink bg-ok-bg'}`}
                    >
                        <AppText className={`text-13 font-medium ${badge.tone === 'warn' ? 'text-warn-ink' : 'text-ok-ink'}`}>{text} ›</AppText>
                    </Pressable>
                );
            }}
        </QueryView>
    );
}

/**
 * Uma conta no Início: nome, consolidado e, embaixo, o previsto com peso menor
 * (desktop §7.5). A conta zerada aparece esmaecida.
 *
 * @param props.row Conta já formatada pelo `overviewAccounts`.
 * @param props.first Se é a primeira do grupo.
 * @param props.onPress Abre a conta.
 * @return A linha.
 */
function AccountItem({ row, first, onPress }: { readonly row: OverviewAccountRow; readonly first: boolean; readonly onPress: () => void }): ReactNode {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${row.name}, ${row.consolidated}${row.projected === null ? '' : `, previsto ${row.projected}`}`}
            onPress={onPress}
            className={`min-h-13 flex-row items-center justify-between gap-2.5 px-3.5 py-2.75 active:bg-line2 ${first ? '' : 'border-t border-line2'} ${row.empty ? 'opacity-50' : ''}`}
        >
            <AppText className="min-w-0 flex-1" numberOfLines={1}>{row.name}</AppText>
            <View className="items-end">
                <AppText className="font-semibold">{row.consolidated}</AppText>
                {row.projected !== null && <AppText className="text-12 text-muted">previsto {row.projected}</AppText>}
            </View>
        </Pressable>
    );
}

/**
 * Um cartão no Início: nome, a situação da fatura do mês (em aberto, paga) e o valor.
 *
 * @param props.row Cartão já formatado pelo `overviewCardRows`.
 * @param props.first Se é o primeiro do grupo.
 * @param props.onPress Abre a fatura do mês do cartão.
 * @return A linha.
 */
function CardItem({ row, first, onPress }: { readonly row: OverviewCardRow; readonly first: boolean; readonly onPress: () => void }): ReactNode {
    const month = row.invoices[0];
    const status = month?.status ?? null;
    const statusText = month === undefined ? '' : status === null ? month.label : `${status.text} · ${month.label}`;
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${row.name}, ${statusText}, ${month?.amount ?? ''}`}
            onPress={onPress}
            className={`min-h-13 flex-row items-center justify-between gap-2.5 px-3.5 py-2.75 active:bg-line2 ${first ? '' : 'border-t border-line2'}`}
        >
            <View className="min-w-0 flex-1">
                <AppText numberOfLines={1}>{row.name}</AppText>
                <AppText className={`text-12 ${status === null ? 'text-muted' : status.tone === 'warn' ? 'text-warn-ink' : 'text-ok-ink'}`}>{statusText}</AppText>
            </View>
            <AppText className="font-semibold">{month?.amount ?? ''}</AppText>
        </Pressable>
    );
}

/**
 * Início (visao-do-mes §6): o selo de atrasados no topo, o saldo
 * consolidado com o previsto do fim do mês, as contas — as de fora do total à parte — e a fatura
 * do mês de cada cartão. Todos os números vêm dos view-models do desktop (`overviewAccounts`,
 * `overviewCardRows`) e do mesmo total da tela Contas, para os apps nunca discordarem.
 *
 * @return A tela.
 */
export function HomeScreen(): ReactNode {
    const { profile } = useActiveProfile();
    const { period } = useReferenceMonth();
    const router = useRouter();
    const accounts = useAccounts({ profileId: profile.id, period });
    const creditCards = useCreditCards({ profileId: profile.id, period });
    const next = useNextInvoices({ profileId: profile.id });

    return (
        <Screen header={<ScreenHeader left={<ProfileButton />} />} withMonth withNewTransaction>
            <PendingSection profileId={profile.id} />
            <QueryView query={accounts} loadingLabel="Abrindo as contas…">
                {(list) => {
                    const summary = overviewAccounts(list);
                    /** @return Leva à aba Contas. */
                    const openAccounts = (): void => {
                        router.push(ROUTES.accounts);
                    };
                    return (
                        <>
                            <View className="gap-2.5 rounded-14 border border-line bg-surface p-4">
                                <View className="gap-0.5">
                                    <AppText className="text-13 text-muted">Saldo consolidado</AppText>
                                    <AppText className="text-28 font-semibold">{formatMoney(list.total.consolidated)}</AppText>
                                </View>
                                <View className="flex-row items-baseline justify-between border-t border-line2 pt-2.5">
                                    <AppText className="text-13 text-muted">Previsto fim do mês</AppText>
                                    <AppText className="text-16 text-ink2">{formatMoney(list.total.projected)}</AppText>
                                </View>
                            </View>
                            <View className="gap-1.5">
                                <BlockTitle title="Contas" link="Ver todas" onLink={openAccounts} />
                                {summary.inTotal.length === 0 ? (
                                    <EmptyState title="Nenhuma conta no saldo" />
                                ) : (
                                    <View className="overflow-hidden rounded-12 border border-line bg-surface">
                                        {summary.inTotal.map((row, index) => <AccountItem key={row.accountId} row={row} first={index === 0} onPress={openAccounts} />)}
                                    </View>
                                )}
                            </View>
                            {summary.outsideTotal.length > 0 && (
                                <View className="gap-1.5">
                                    <BlockTitle title="Fora do saldo total" />
                                    <View className="overflow-hidden rounded-12 border border-line bg-surface">
                                        {summary.outsideTotal.map((row, index) => <AccountItem key={row.accountId} row={row} first={index === 0} onPress={openAccounts} />)}
                                    </View>
                                </View>
                            )}
                        </>
                    );
                }}
            </QueryView>
            <QueryView query={creditCards} loadingLabel="Abrindo os cartões…">
                {(list) => {
                    if (list.creditCards.length === 0) {
                        return null;
                    }
                    const rows = overviewCardRows(list, accounts.data?.accounts ?? [], next.data ?? null);
                    /** @return Leva à aba Cartões. */
                    const openCards = (): void => {
                        router.push(ROUTES.cards);
                    };
                    return (
                        <View className="gap-1.5">
                            <BlockTitle title="Cartões · fatura do mês" link="Ver todos" onLink={openCards} />
                            <View className="overflow-hidden rounded-12 border border-line bg-surface">
                                {rows.map((row, index) => (
                                    <CardItem
                                        key={row.creditCardId}
                                        row={row}
                                        first={index === 0}
                                        onPress={() => {
                                            router.push(invoiceRoute(row.creditCardId, null));
                                        }}
                                    />
                                ))}
                            </View>
                        </View>
                    );
                }}
            </QueryView>
        </Screen>
    );
}
