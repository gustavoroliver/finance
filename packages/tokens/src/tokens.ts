/*
 * Tokens de design como dados (desktop §6): a única fonte de cor, tipografia, raio e
 * espaçamento dos dois apps, para que desktop e celular tenham a mesma cara
 * (desktop §7). Nenhuma tela usa valor literal fora daqui. São dados, e não CSS, para que o
 * mesmo conjunto alimente o Tailwind do desktop, o NativeWind do mobile e, se ele falhar, um
 * `StyleSheet` gerado (mobile §6). Os valores de cor, o contraste de cada par e as regras de
 * uso estão em cores-e-destaques.
 */

/** Cor hexadecimal `#RRGGBB`; o tipo impede que um nome de token seja passado no lugar do valor. */
export type HexColor = `#${string}`;

/** Os dois temas que toda tela suporta desde o início (desktop §7.1). */
export type ThemeName = 'light' | 'dark';

/** Um token de cor: o valor em cada tema e para que ele serve. */
export interface ColorToken {
    readonly light: HexColor;
    readonly dark: HexColor;
    /** Papel do token, para quem escolhe a cor de um componente novo. */
    readonly role: string;
}

/**
 * Paleta dos dois apps. Os nomes são os mesmos das variáveis CSS (`--bg`, `--ink`…), para que
 * token, CSS e classe (`bg-surface text-ink`) falem o mesmo vocabulário.
 * `satisfies` em vez de anotação para que o nome de cada token continue literal no tipo
 * `ColorTokenName` e um token novo exija valor nos dois temas.
 */
export const colorTokens = {
    'bg': { light: '#F4F6F9', dark: '#0E1218', role: 'Fundo da janela' },
    'surface': { light: '#FFFFFF', dark: '#161B23', role: 'Painéis, barras e cartões' },
    'surface2': { light: '#F8F9FB', dark: '#1F2630', role: 'Superfície secundária (cabeçalho de tabela, hover)' },
    'line': { light: '#CDD3DB', dark: '#3A4452', role: 'Borda decorativa de cartão e painel' },
    'line2': { light: '#E3E7ED', dark: '#262E39', role: 'Divisórias internas (linhas de tabela)' },
    // Token próprio, e não `line` mais escuro: a borda de componente interativo precisa de 3:1
    // contra o fundo (WCAG 1.4.11), e a borda de cartão com esse contraste pesaria a tela toda.
    'line-strong': { light: '#6B7480', dark: '#8B97A6', role: 'Borda de campo, seletor e botão secundário' },
    'ink': { light: '#12161C', dark: '#F4F6F8', role: 'Texto principal' },
    'ink2': { light: '#3B4552', dark: '#C9D1DB', role: 'Texto secundário (saldo previsto, categoria)' },
    'muted': { light: '#566070', dark: '#A5B0BE', role: 'Rótulos e textos de apoio' },
    // Azul-marinho no claro e azul muito claro no escuro, longe da luminância de `in`, para que
    // botão e link não se confundam com um valor de entrada (cores-e-destaques §2.2).
    'accent': { light: '#17325C', dark: '#DCE6F7', role: 'Ação principal, links e item ativo' },
    'on-accent': { light: '#FFFFFF', dark: '#0E1218', role: 'Texto sobre accent' },
    'soft': { light: '#E4EAF3', dark: '#24324A', role: 'Fundo de item selecionado' },
    'soft-ink': { light: '#17325C', dark: '#DCE7F7', role: 'Texto sobre soft' },
    // Token próprio, e não `accent` translúcido: o anel precisa de 3:1 sobre qualquer superfície,
    // e no escuro o amarelo é o que mais se destaca sem competir com um dado.
    'focus': { light: '#0A5BB5', dark: '#FFD166', role: 'Anel de foco do teclado' },
    'in': { light: '#0A5BB5', dark: '#7DB8FF', role: 'Entrada de dinheiro (sempre junto do sinal +)' },
    'in-bg': { light: '#E4EFFC', dark: '#14283F', role: 'Fundo de etiqueta, ícone ou opção de entrada' },
    'in-ink': { light: '#084A93', dark: '#A9D0FF', role: 'Texto e ícone sobre in-bg' },
    'out': { light: '#B3430A', dark: '#FFA066', role: 'Saída de dinheiro (sempre junto do sinal −)' },
    'out-bg': { light: '#FDEBDF', dark: '#3A2312', role: 'Fundo de etiqueta, ícone ou opção de saída' },
    'out-ink': { light: '#8A3207', dark: '#FFC199', role: 'Texto e ícone sobre out-bg' },
    'warn-bg': { light: '#FFF1D6', dark: '#3A2C10', role: 'Fundo de aviso (fatura em aberto, pendente)' },
    'warn-ink': { light: '#5C3D00', dark: '#F2D38F', role: 'Texto de aviso' },
    'ok-bg': { light: '#E2F1E8', dark: '#16302A', role: 'Fundo de situação concluída (fatura paga)' },
    'ok-ink': { light: '#1E5A3F', dark: '#8FD9B4', role: 'Texto de situação concluída' },
    'track': { light: '#E3E7ED', dark: '#2A323D', role: 'Trilho de barras e etiquetas neutras' },
    // Carmim, e não laranja-avermelhado, para não confundir erro com despesa (`out`).
    'danger': { light: '#A3122E', dark: '#FF8FA3', role: 'Ação destrutiva e erro' },
    'dot': { light: '#2E7D5B', dark: '#5BC08F', role: 'Indicador de sincronização' },
    // Séries categóricas dos gráficos, separadas de `in`/`out` porque essas duas cores significam
    // entrada e saída e não podem pintar uma categoria qualquer (cores-e-destaques §2.5).
    'chart-1': { light: '#17325C', dark: '#C7D7F2', role: '1ª série categórica de gráfico' },
    'chart-2': { light: '#0F7C78', dark: '#4FC1B8', role: '2ª série categórica de gráfico' },
    'chart-3': { light: '#9A6B00', dark: '#F2C14E', role: '3ª série categórica de gráfico' },
    'chart-4': { light: '#7B4FB8', dark: '#C3A3F0', role: '4ª série categórica de gráfico' },
    'chart-5': { light: '#6B7480', dark: '#A5B0BE', role: '5ª série categórica de gráfico e "Outros"' },
    // Token próprio, e não `ink` com opacidade: o véu atrás de diálogo e painel lateral precisa
    // escurecer nos dois temas, e `ink` clarearia o fundo no escuro.
    'scrim': { light: '#12161C', dark: '#000000', role: 'Véu atrás de diálogos e painéis (sempre com opacidade)' },
    // O QR do convite de sincronização fica escuro sobre claro nos dois temas: leitores de QR,
    // inclusive o da câmera do celular, nem sempre leem o código invertido do tema escuro.
    'qr-ink': { light: '#000000', dark: '#000000', role: 'Módulos do QR code do convite' },
    'qr-bg': { light: '#FFFFFF', dark: '#FFFFFF', role: 'Fundo e margem do QR code do convite' },
} as const satisfies Readonly<Record<string, ColorToken>>;

/**
 * Nome de uma cor da paleta. Derivado das chaves em vez de escrito à mão para que o gerador
 * de CSS e o teste dos dois temas não aceitem uma cor que não exista nos dados.
 */
export type ColorTokenName = keyof typeof colorTokens;

/**
 * Famílias de fonte. IBM Plex Sans é a fonte dos dois apps; a Mono aparece só nos códigos de
 * pareamento. A pilha de fallback cobre o primeiro quadro, antes da fonte carregar.
 */
export const fontFamilies = {
    sans: ['IBM Plex Sans', 'system-ui', 'sans-serif'],
    mono: ['IBM Plex Mono', 'monospace'],
} as const satisfies Readonly<Record<string, readonly string[]>>;

/**
 * Escala fechada de tamanhos de fonte, em px, com o nome igual ao valor (`text-13`). As
 * telas usam tamanhos em px que não cabem nos nomes do Tailwind (13, 17, 22): com o número no
 * nome, quem pensa em px acha a classe sem tabela de conversão, e um tamanho fora da lista
 * simplesmente não existe como classe.
 */
export const fontSizesPx = [11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 26, 28, 30] as const;

/**
 * Tamanho de fonte permitido. Fecha o tipo na escala para que um tamanho fora dela falhe na
 * compilação, e não só por não gerar classe.
 */
export type FontSizePx = (typeof fontSizesPx)[number];

/** Pesos usados nas telas: texto, ênfase e títulos/valores. */
export const fontWeights = { normal: 400, medium: 500, semibold: 600 } as const;

/**
 * Escala fechada de raios, em px, com o nome igual ao valor (`rounded-8`), pelo mesmo motivo
 * dos tamanhos de fonte. `full` é o círculo e a pílula (`50%` e `999px` no CSS).
 */
export const radiiPx = [2, 3, 4, 6, 8, 10, 12, 14, 18] as const;

/**
 * Raio permitido. Fecha o tipo na escala pelo mesmo motivo do `FontSizePx`: um raio fora dela
 * falha na compilação.
 */
export type RadiusPx = (typeof radiiPx)[number];

/**
 * Unidade da escala de espaçamento, em px. Todo espaçamento das telas é múltiplo de 1px e
 * quase todo de 2px; com a unidade de 4px do Tailwind, `p-3` é 12px e `py-2.25` é 9px, e o
 * vocabulário continua o mesmo que o shadcn/ui e o NativeWind já usam.
 */
export const spacingUnitPx = 4;

/** Tamanho-base da fonte da raiz, para converter px em rem sem depender do navegador. */
export const rootFontSizePx = 16;
