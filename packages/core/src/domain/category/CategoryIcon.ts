/**
 * Chaves dos ícones de categoria, na ordem em que o seletor os mostra.
 * Regra de negócio (Categorias, categorias-e-tags §2.5): o ícone vem deste conjunto fechado, e
 * não de um desenho livre, para que o desktop e o celular tenham cada um o seu desenho para cada
 * chave e a categoria apareça igual nos dois.
 */
export const CATEGORY_ICONS = [
    'home',
    'food',
    'groceries',
    'transport',
    'fuel',
    'subscriptions',
    'shopping',
    'health',
    'income',
    'investments',
    'education',
    'leisure',
    'travel',
    'pets',
    'gifts',
    'bills',
    'phone',
    'taxes',
    'children',
    'sports',
    'personalCare',
    'work',
    'other',
] as const;

export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

/** Ícone da categoria criada sem escolha e da que tinha uma chave desconhecida no banco. */
export const DEFAULT_CATEGORY_ICON: CategoryIcon = 'other';

/**
 * Lê a chave gravada no banco. Não lança para chave desconhecida, ao contrário do pedido de uma
 * tela: dois aparelhos sincronizam com a mesma versão de schema, mas não necessariamente com a
 * mesma versão do app, e uma chave que só a versão mais nova conhece não pode impedir a outra de
 * abrir a lista de categorias.
 *
 * @param raw Texto da coluna `icon`.
 * @return A chave, ou `DEFAULT_CATEGORY_ICON` quando esta versão não a conhece.
 */
export function readCategoryIcon(raw: string): CategoryIcon {
    return CATEGORY_ICONS.find((icon) => icon === raw) ?? DEFAULT_CATEGORY_ICON;
}
