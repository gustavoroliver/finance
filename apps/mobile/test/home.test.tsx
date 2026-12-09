import { fireEvent, screen, within } from 'expo-router/testing-library';
import { renderApp } from './support/renderApp.tsx';
import { testCore } from './support/renderWithCore.tsx';
import { ok, SCENARIO_PERIOD, SCENARIO_TODAY, seedScenario } from './support/scenario.ts';

jest.mock('expo-file-system', () => ({ Paths: {} }));

describe('Início (visao-do-mes §6)', () => {
    it('mostra só o selo de atrasados, sem a lista, e o toque abre Transações filtrada pelos pendentes', async () => {
        const { core } = testCore(SCENARIO_TODAY);
        await seedScenario(core);
        await renderApp(core, { preferences: { lastPeriod: SCENARIO_PERIOD } });

        const badge = await screen.findByRole('link', { name: /⚠ 2 atrasados.*Ver os pendentes em Transações/ });
        expect(screen.queryByRole('button', { name: 'Marcar como pago: Aluguel' })).toBeNull();

        await fireEvent.press(badge);

        expect(await screen.findByRole('button', { name: 'Filtrar, 1 filtro ativo' })).toBeOnTheScreen();
        expect(await screen.findByRole('button', { name: /^Aluguel, / })).toBeOnTheScreen();
        expect(screen.queryByRole('button', { name: /^Salário, / })).toBeNull();
    });

    it('sem atraso, diz "Nada atrasado"', async () => {
        const { core } = testCore('2026-03-15');
        await ok(core, 'onboarding.start', { profile: { name: 'Pessoal', type: 'personal', currency: 'BRL' }, account: { name: 'Nubank', type: 'checking' } });

        await renderApp(core);

        expect(await screen.findByText(/✓ Nada atrasado/)).toBeOnTheScreen();
    });

    it('saldo consolidado com o previsto, as contas fora do total à parte e a fatura do mês', async () => {
        const { core } = testCore(SCENARIO_TODAY);
        const s = await seedScenario(core);
        await ok(core, 'accounts.update', { id: s.savingsId, name: 'Tesouro', type: 'investment', currencyLabel: null, considerBalance: false, openingBalance: 0 });
        await renderApp(core, { preferences: { lastPeriod: SCENARIO_PERIOD } });

        const accounts = await ok(core, 'accounts.list', { profileId: s.profileId, period: SCENARIO_PERIOD });
        expect(await screen.findByText('Saldo consolidado')).toBeOnTheScreen();
        expect(screen.getByRole('button', { name: /^Nubank, / })).toBeOnTheScreen();
        expect(screen.getByText('Fora do saldo total')).toBeOnTheScreen();
        expect(screen.getByRole('button', { name: /^Tesouro, / })).toBeOnTheScreen();
        expect(accounts.total.consolidated.amount).toBeGreaterThan(0);
        const cards = screen.getByText('Cartões · fatura do mês').parent?.parent;
        expect(cards === null || cards === undefined ? null : within(cards).getByText('Roxinho')).toBeOnTheScreen();
    });
});
