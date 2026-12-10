import type { CategoryIcon } from './CategoryIcon.ts';

/** Uma categoria sugerida e as subcategorias que vêm com ela. */
export interface SuggestedCategory {
    readonly name: string;
    /** O mesmo que a migration `0011` deu às categorias antigas com este nome. */
    readonly icon: CategoryIcon;
    readonly subCategories: readonly string[];
}

/**
 * Categorias criadas no primeiro uso, a lista de categorias-e-tags §2.2. Existem porque
 * toda transação precisa de uma subcategoria (banco-de-dados §4.13): um perfil recém-criado
 * sem nenhuma não consegue lançar nada, e o primeiro uso terminaria num formulário que não
 * salva. São só sugestões — o usuário renomeia ou exclui à vontade.
 */
export const SUGGESTED_CATEGORIES: readonly SuggestedCategory[] = [
    { name: 'Moradia', icon: 'home', subCategories: ['Aluguel', 'Condomínio', 'Energia'] },
    { name: 'Alimentação', icon: 'food', subCategories: ['Mercado', 'Restaurantes', 'Delivery'] },
    { name: 'Transporte', icon: 'transport', subCategories: ['Combustível', 'App de transporte'] },
    { name: 'Assinaturas', icon: 'subscriptions', subCategories: ['Streaming', 'Software'] },
    { name: 'Compras', icon: 'shopping', subCategories: ['Eletrônicos', 'Vestuário'] },
    { name: 'Saúde', icon: 'health', subCategories: ['Farmácia', 'Plano'] },
    { name: 'Renda', icon: 'income', subCategories: ['Salário', 'Freelance'] },
    { name: 'Investimentos', icon: 'investments', subCategories: ['Aporte'] },
];
