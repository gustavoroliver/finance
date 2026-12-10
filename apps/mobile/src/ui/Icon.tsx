import type { CategoryIcon } from '@finance/core';
import type { ColorTokenName } from '@finance/tokens';
import type { ReactNode } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { useThemeColor } from '../theme/ThemeRoot.tsx';

/** Os ícones do celular, pelo papel que têm na tela. */
export type IconName =
    | 'home'
    | 'transactions'
    | 'accounts'
    | 'cards'
    | 'more'
    | 'search'
    | 'filter'
    | 'theme'
    | 'close'
    | 'check'
    | 'plus'
    | 'arrowUp'
    | 'arrowDown'
    | 'transfer'
    | 'alert'
    | 'inbox';

/**
 * Desenho de cada ícone (traço de 1.8 numa grade de 24), como SVG para escalar sem perda e
 * pintar com a cor do token; o retângulo do cartão vira caminho porque o `x`/`y`
 * do `Rect` está obsoleto no `react-native-svg`. `Record` sobre a união: um nome novo sem desenho
 * quebra a compilação em vez de aparecer vazio.
 *
 * @param stroke Cor do traço (e do preenchimento, nos ícones preenchidos).
 * @return Os elementos SVG do ícone.
 */
const SHAPES: Readonly<Record<IconName, (stroke: string) => ReactNode>> = {
    home: () => <Path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
    transactions: () => <Path d="M4 6h16M4 12h16M4 18h10" />,
    accounts: () => <Path d="M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18" />,
    cards: () => <Path d="M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18" />,
    more: (stroke) => (
        <>
            <Circle cx="5" cy="12" r="1.5" fill={stroke} />
            <Circle cx="12" cy="12" r="1.5" fill={stroke} />
            <Circle cx="19" cy="12" r="1.5" fill={stroke} />
        </>
    ),
    search: () => (
        <>
            <Circle cx="11" cy="11" r="7" />
            <Path d="M20 20l-4-4" />
        </>
    ),
    filter: () => <Path d="M4 5h16l-6 8v5l-4 2v-7z" />,
    theme: (stroke) => (
        <>
            <Circle cx="12" cy="12" r="8" />
            <Path d="M12 4a8 8 0 0 0 0 16z" fill={stroke} />
        </>
    ),
    close: () => <Path d="M6 6l12 12M18 6L6 18" />,
    check: () => <Path d="M5 12l5 5 9-10" />,
    // O "+" é ícone, e não texto, para ficar do mesmo tamanho e traço dos outros botões redondos.
    plus: () => <Path d="M12 5v14M5 12h14" />,
    // Daqui para baixo, os desenhos vêm do lucide (o mesmo do desktop), para que seta, alerta e
    // caixa vazia sejam iguais nas duas plataformas.
    arrowUp: () => (
        <>
            <Path d="m5 12 7-7 7 7" />
            <Path d="M12 19V5" />
        </>
    ),
    arrowDown: () => (
        <>
            <Path d="M12 5v14" />
            <Path d="m19 12-7 7-7-7" />
        </>
    ),
    transfer: () => (
        <>
            <Path d="M8 3 4 7l4 4" />
            <Path d="M4 7h16" />
            <Path d="m16 21 4-4-4-4" />
            <Path d="M20 17H4" />
        </>
    ),
    alert: () => (
        <>
            <Circle cx="12" cy="12" r="10" />
            <Path d="M12 8L12 12" />
            <Path d="M12 16L12.01 16" />
        </>
    ),
    inbox: () => (
        <>
            <Path d="M22 12L16 12L14 15L10 15L8 12L2 12" />
            <Path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
        </>
    ),

};

/**
 * Desenho de cada ícone de categoria (categorias-e-tags §2.5), copiado do lucide que o desktop usa
 * para a mesma chave, para que a categoria tenha o mesmo ícone nos dois apps. Separado de
 * `SHAPES` porque a chave `home` da categoria (casa) e a da barra inferior (Início) são desenhos
 * diferentes. `Record` sobre a união do núcleo: um ícone novo sem desenho quebra a compilação.
 *
 * @return Os elementos SVG do ícone.
 */
const CATEGORY_SHAPES: Readonly<Record<CategoryIcon, () => ReactNode>> = {
    home: () => (
        <>
            <Path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
            <Path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </>
    ),
    food: () => (
        <>
            <Path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
            <Path d="M7 2v20" />
            <Path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
        </>
    ),
    groceries: () => (
        <>
            <Path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18" />
            <Path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25" />
            <Circle cx="18" cy="20" r="2" />
            <Circle cx="8" cy="20" r="2" />
        </>
    ),
    transport: () => (
        <>
            <Path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
            <Circle cx="7" cy="17" r="2" />
            <Path d="M9 17h6" />
            <Circle cx="17" cy="17" r="2" />
        </>
    ),
    fuel: () => (
        <>
            <Path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0v-6.998a2 2 0 0 0-.59-1.42L18 5" />
            <Path d="M14 21V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v16" />
            <Path d="M2 21h13" />
            <Path d="M3 9h11" />
        </>
    ),
    subscriptions: () => (
        <>
            <Path d="m17 2 4 4-4 4" />
            <Path d="M3 11v-1a4 4 0 0 1 4-4h14" />
            <Path d="m7 22-4-4 4-4" />
            <Path d="M21 13v1a4 4 0 0 1-4 4H3" />
        </>
    ),
    shopping: () => (
        <>
            <Path d="M16 10a4 4 0 0 1-8 0" />
            <Path d="M3.103 6.034h17.794" />
            <Path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z" />
        </>
    ),
    health: () => (
        <>
            <Path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />
            <Path d="M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27" />
        </>
    ),
    income: () => (
        <>
            <Path d="M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2z" />
            <Circle cx="12" cy="12" r="2" />
            <Path d="M6 12h.01M18 12h.01" />
        </>
    ),
    investments: () => (
        <>
            <Path d="M16 7h6v6" />
            <Path d="m22 7-8.5 8.5-5-5L2 17" />
        </>
    ),
    education: () => (
        <>
            <Path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
            <Path d="M22 10v6" />
            <Path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
        </>
    ),
    leisure: () => (
        <>
            <Path d="M6 11L10 11" />
            <Path d="M8 9L8 13" />
            <Path d="M15 12L15.01 12" />
            <Path d="M18 10L18.01 10" />
            <Path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
        </>
    ),
    travel: () => <Path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />,
    pets: () => (
        <>
            <Circle cx="11" cy="4" r="2" />
            <Circle cx="18" cy="8" r="2" />
            <Circle cx="20" cy="16" r="2" />
            <Path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z" />
        </>
    ),
    gifts: () => (
        <>
            <Path d="M12 7v14" />
            <Path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8" />
            <Path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5" />
            <Path d="M4 7h16a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1z" />
        </>
    ),
    bills: () => (
        <>
            <Path d="M12 17V7" />
            <Path d="M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8" />
            <Path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z" />
        </>
    ),
    phone: () => (
        <>
            <Path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-16a2 2 0 0 1 2 -2z" />
            <Path d="M12 18h.01" />
        </>
    ),
    taxes: () => (
        <>
            <Path d="M10 18v-7" />
            <Path d="M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z" />
            <Path d="M14 18v-7" />
            <Path d="M18 18v-7" />
            <Path d="M3 22h18" />
            <Path d="M6 18v-7" />
        </>
    ),
    children: () => (
        <>
            <Path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5" />
            <Path d="M15 12h.01" />
            <Path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1" />
            <Path d="M9 12h.01" />
        </>
    ),
    sports: () => (
        <>
            <Path d="M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z" />
            <Path d="m2.5 21.5 1.4-1.4" />
            <Path d="m20.1 3.9 1.4-1.4" />
            <Path d="M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z" />
            <Path d="m9.6 14.4 4.8-4.8" />
        </>
    ),
    personalCare: () => (
        <>
            <Circle cx="6" cy="6" r="3" />
            <Path d="M8.12 8.12 12 12" />
            <Path d="M20 4 8.12 15.88" />
            <Circle cx="6" cy="18" r="3" />
            <Path d="M14.8 14.8 20 20" />
        </>
    ),
    work: () => (
        <>
            <Path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            <Path d="M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2z" />
        </>
    ),
    other: () => (
        <>
            <Path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z" />
            <Path d="M4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z" />
            <Circle cx="17.5" cy="17.5" r="3.5" />
        </>
    ),

};

/**
 * Ícone do app. Sempre decorativo (escondido do leitor de tela): quem o usa dá o nome acessível
 * ao botão, para que o leitor anuncie a ação, e não o desenho.
 *
 * @param props.name Qual ícone.
 * @param props.size Lado em px; 22 na barra inferior e 18 nos botões do cabeçalho.
 * @param props.tone Token da cor do traço; `ink` por padrão.
 * @return O SVG.
 */
export function Icon({ name, size = 18, tone = 'ink' }: { readonly name: IconName; readonly size?: number; readonly tone?: ColorTokenName }): ReactNode {
    const stroke = useThemeColor(tone);
    return (
        <IconFrame size={size} stroke={stroke}>
            {SHAPES[name](stroke)}
        </IconFrame>
    );
}

/**
 * Ícone de uma categoria. Decorativo como o `Icon`: o nome da categoria, ao lado, é o que o
 * leitor de tela anuncia.
 *
 * @param props.icon Chave do ícone da categoria.
 * @param props.size Lado em px.
 * @param props.tone Token da cor do traço; `soft-ink` por padrão, sobre o quadrado `soft`.
 * @return O SVG.
 */
export function CategoryGlyph({ icon, size = 18, tone = 'soft-ink' }: { readonly icon: CategoryIcon; readonly size?: number; readonly tone?: ColorTokenName }): ReactNode {
    const stroke = useThemeColor(tone);
    return (
        <IconFrame size={size} stroke={stroke}>
            {CATEGORY_SHAPES[icon]()}
        </IconFrame>
    );
}

/**
 * A moldura comum aos ícones: grade de 24, traço de 1.8 e escondida do leitor de tela.
 *
 * @param props.size Lado em px.
 * @param props.stroke Cor já resolvida do traço.
 * @param props.children Os elementos do desenho.
 * @return O SVG.
 */
function IconFrame({ size, stroke, children }: { readonly size: number; readonly stroke: string; readonly children: ReactNode }): ReactNode {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" accessible={false} importantForAccessibility="no-hide-descendants">
            {children}
        </Svg>
    );
}
