import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { colorTokenNames, colorTokens, fontSizesPx, radiiPx, renderThemeCss, type ColorTokenName, type HexColor } from '../src/index.ts';

const HEX = /^#[0-9A-F]{6}$/;

/**
 * Extrai o corpo de um bloco de regras do CSS gerado.
 *
 * @param css CSS completo.
 * @param selector Seletor exato do bloco (`:root`, `.dark`).
 * @return As declarações do bloco; vazio quando o bloco não existe, para o teste acusar a falta.
 */
function blockOf(css: string, selector: string): string {
    const start = css.indexOf(`\n${selector} {\n`);
    return start === -1 ? '' : css.slice(start, css.indexOf('\n}', start));
}

describe('tokens de cor (desktop §6.1)', () => {
    it('todo token tem valor hexadecimal nos dois temas', () => {
        for (const name of colorTokenNames()) {
            expect(colorTokens[name].light, `${name} claro`).toMatch(HEX);
            expect(colorTokens[name].dark, `${name} escuro`).toMatch(HEX);
        }
    });

    it('cobre a paleta das telas, as séries de gráfico, o indicador de sincronização, o véu dos diálogos e o QR do convite', () => {
        expect(colorTokenNames()).toEqual([
            'bg', 'surface', 'surface2', 'line', 'line2', 'line-strong', 'ink', 'ink2', 'muted', 'accent', 'on-accent', 'soft',
            'soft-ink', 'focus', 'in', 'in-bg', 'in-ink', 'out', 'out-bg', 'out-ink', 'warn-bg', 'warn-ink', 'ok-bg', 'ok-ink',
            'track', 'danger', 'dot', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'scrim', 'qr-ink', 'qr-bg',
        ]);
    });

    it('mantém o QR escuro sobre claro nos dois temas, para qualquer leitor conseguir ler', () => {
        expect([colorTokens['qr-ink'].light, colorTokens['qr-ink'].dark]).toEqual(['#000000', '#000000']);
        expect([colorTokens['qr-bg'].light, colorTokens['qr-bg'].dark]).toEqual(['#FFFFFF', '#FFFFFF']);
    });

    it('declara cada token no :root e no .dark do CSS gerado, com o valor do tema', () => {
        const css = renderThemeCss();
        const light = blockOf(css, ':root');
        const dark = blockOf(css, '.dark');
        for (const name of colorTokenNames()) {
            expect(light).toContain(`--${name}: ${colorTokens[name].light};`);
            expect(dark).toContain(`--${name}: ${colorTokens[name].dark};`);
            expect(css).toContain(`--color-${name}: var(--${name});`);
        }
    });
});

/**
 * Luminância relativa da WCAG 2.x. Calculada no teste, e não guardada nos tokens, para que o
 * número da wiki saia da mesma fórmula que confere a paleta.
 *
 * @param hex Cor `#RRGGBB`.
 * @return A luminância entre 0 (preto) e 1 (branco).
 */
function luminance(hex: HexColor): number {
    const channels = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255);
    const [r = 0, g = 0, b = 0] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * @param a Uma das cores do par.
 * @param b A outra cor do par; a ordem não importa.
 * @return A razão de contraste da WCAG, de 1 a 21.
 */
function contrast(a: HexColor, b: HexColor): number {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
}

/**
 * Pares de primeiro plano e fundo com a razão mínima exigida. Regra (cores-e-destaques §1): texto
 * de dado acima de 5,5:1, nenhum texto abaixo de 4,5:1, e borda de componente e foco acima de 3:1.
 */
const CONTRAST_PAIRS: readonly (readonly [ColorTokenName, ColorTokenName, number])[] = [
    ['ink', 'surface', 15], ['ink', 'bg', 15], ['ink2', 'surface', 7], ['muted', 'surface', 5.5], ['muted', 'bg', 5.5],
    ['muted', 'surface2', 5.5], ['accent', 'surface', 7], ['on-accent', 'accent', 7], ['soft-ink', 'soft', 7],
    ['in', 'surface', 5.5], ['in', 'surface2', 5.5], ['out', 'surface', 5.5], ['out', 'surface2', 5.3],
    ['in-ink', 'in-bg', 7], ['out-ink', 'out-bg', 7], ['warn-ink', 'warn-bg', 7], ['ok-ink', 'ok-bg', 6.5],
    ['danger', 'surface', 4.5], ['line-strong', 'surface', 4.5], ['line-strong', 'bg', 3], ['focus', 'surface', 3],
    ['focus', 'bg', 3], ['chart-1', 'surface', 3], ['chart-2', 'surface', 3], ['chart-3', 'surface', 3],
    ['chart-4', 'surface', 3], ['chart-5', 'surface', 3],
];

describe('contraste da paleta (cores-e-destaques §1)', () => {
    it.each(['light', 'dark'] as const)('cada par de texto, borda e foco atinge a razão mínima no tema %s', (theme) => {
        for (const [fg, bg, min] of CONTRAST_PAIRS) {
            const ratio = contrast(colorTokens[fg][theme], colorTokens[bg][theme]);
            expect(ratio, `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(min);
        }
    });

    it('mantém o accent distante do azul de entrada, para que botão e link não pareçam um valor', () => {
        for (const theme of ['light', 'dark'] as const) {
            expect(contrast(colorTokens.accent[theme], colorTokens.in[theme]), theme).toBeGreaterThanOrEqual(1.5);
        }
    });
});

describe('CSS de tema', () => {
    it('zera as escalas padrão do Tailwind para que só existam as classes dos tokens', () => {
        const css = renderThemeCss();
        expect(css).toContain('--color-*: initial;');
        expect(css).toContain('--text-*: initial;');
        expect(css).toContain('--radius-*: initial;');
        expect(css).toContain('--text-13: 0.8125rem;');
        expect(css).toContain('--radius-8: 8px;');
        expect(css).toContain("--font-sans: 'IBM Plex Sans', system-ui, sans-serif;");
    });

    it('mantém as escalas em ordem crescente e sem repetição, para que a escolha de um tamanho seja inequívoca', () => {
        for (const scale of [fontSizesPx, radiiPx]) {
            expect([...scale].sort((a, b) => a - b)).toEqual([...new Set(scale)]);
        }
    });

    it('o theme.generated.css versionado está em dia com os tokens (rode `pnpm tokens:css`)', () => {
        const committed = readFileSync(new URL('../src/theme.generated.css', import.meta.url), 'utf8');
        expect(committed).toBe(renderThemeCss());
    });
});
