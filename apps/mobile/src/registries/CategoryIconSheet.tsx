import { CATEGORY_ICON_OPTIONS, describeError, useCoreMutation } from '@finance/client';
import type { CategoryBranchResponse, CategoryIcon } from '@finance/core';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ErrorText } from '../ui/form.tsx';
import { CategoryGlyph } from '../ui/Icon.tsx';
import { Sheet } from '../ui/Sheet.tsx';

/**
 * Ícone da categoria num quadrado `soft`, como na lista do desktop. Decorativo: o nome da
 * categoria, ao lado, é o que o leitor de tela anuncia.
 *
 * @param props.icon Chave do ícone.
 * @param props.large Tamanho do cabeçalho do detalhe, em vez do da lista.
 * @return O quadrado com o ícone.
 */
export function CategoryBadge({ icon, large = false }: { readonly icon: CategoryIcon; readonly large?: boolean }): ReactNode {
    return (
        <View className={`items-center justify-center rounded-8 bg-soft ${large ? 'size-11' : 'size-8'}`}>
            <CategoryGlyph icon={icon} size={large ? 22 : 16} />
        </View>
    );
}

/**
 * Folha com a grade de ícones da categoria. A escolha é gravada ao tocar, sem botão de salvar,
 * porque é um toque só e não pede confirmação; o nome atual vai junto porque
 * `categories.update` sempre recebe o nome. A folha só fecha quando o núcleo aceita, para que uma
 * recusa apareça aqui e não se perca.
 * Regra de negócio (Categorias, categorias-e-tags §2.5): o ícone vem do conjunto fechado do núcleo.
 *
 * @param props.category Categoria cujo ícone muda.
 * @param props.onClose Fecha a folha.
 * @return A folha.
 */
export function CategoryIconSheet({ category, onClose }: { readonly category: CategoryBranchResponse; readonly onClose: () => void }): ReactNode {
    const update = useCoreMutation('categories.update');
    return (
        <Sheet open title="Ícone da categoria" onClose={onClose}>
            <View accessibilityRole="radiogroup" accessibilityLabel="Ícone da categoria" className="flex-row flex-wrap justify-center gap-2">
                {CATEGORY_ICON_OPTIONS.map((option) => {
                    const selected = option.value === category.icon;
                    return (
                        <Pressable
                            key={option.value}
                            accessibilityRole="radio"
                            accessibilityState={{ selected }}
                            accessibilityLabel={option.label}
                            disabled={update.isPending}
                            onPress={() => {
                                if (selected) {
                                    onClose();
                                    return;
                                }
                                update.mutate({ id: category.id, name: category.name, icon: option.value }, { onSuccess: onClose });
                            }}
                            className={`size-12 items-center justify-center rounded-10 ${selected ? 'border-2 border-accent bg-soft' : 'border border-line bg-surface active:bg-line2'}`}
                        >
                            <CategoryGlyph icon={option.value} size={22} tone={selected ? 'soft-ink' : 'ink2'} />
                        </Pressable>
                    );
                })}
            </View>
            {update.error !== null && <ErrorText>{describeError(update.error.error).message}</ErrorText>}
        </Sheet>
    );
}
