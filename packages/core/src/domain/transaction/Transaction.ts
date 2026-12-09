import type { Currency } from '../shared/Currency.ts';
import { BusinessRuleViolation, InvalidValueError } from '../shared/errors.ts';
import type { AccountId, GoalId, PartnerId, ProfileId, RecurrenceId, SubCategoryId, TagId, TransactionId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/LocalDate.ts';
import { Money } from '../shared/Money.ts';
import type { InvoiceContainer, TransactionContainer } from './TransactionContainer.ts';
import { destinationEffect, feedsGoal, movesToDestination, originEffect, withdrawsFromGoal, type TransactionType } from './TransactionType.ts';

const NAME_MAX_LENGTH = 100;

/**
 * Proveniência de um valor em moeda estrangeira. Só registro: `value` já chega convertido
 * para a moeda do perfil e **nenhum cálculo multiplica pela taxa** (banco-de-dados §4.13).
 */
export interface OriginCurrency {
    readonly currency: Currency;
    readonly conversionRate: number;
}

/** Campos que o usuário edita numa transação. */
export interface TransactionContent {
    readonly type: TransactionType;
    readonly container: TransactionContainer;
    readonly subCategoryId: SubCategoryId;
    readonly destinationAccountId: AccountId | null;
    readonly partnerId: PartnerId | null;
    readonly goalId: GoalId | null;
    /**
     * A transferência vinculada **retira** dinheiro da meta, que desconta do progresso; `false`
     * guarda (banco-de-dados §4.11). Sem meta é sempre `false`.
     */
    readonly goalWithdrawal: boolean;
    readonly name: string;
    readonly description: string | null;
    /** Sempre na moeda do perfil; o sinal inverte o efeito do tipo (estorno). */
    readonly value: Money;
    /** Juros e tarifas; sempre custo da origem. */
    readonly charges: Money;
    readonly origin: OriginCurrency;
    readonly dueDate: LocalDate;
    /** `null` enquanto a transação está em aberto; preenchida exatamente quando paga. */
    readonly paymentDate: LocalDate | null;
    /** Tags do lançamento, sem repetição; vazio quando não tem nenhuma (banco-de-dados §4.14). */
    readonly tagIds: readonly TagId[];
}

/** Dados completos de uma transação. */
export interface TransactionProps extends TransactionContent {
    readonly id: TransactionId;
    /** Perfil dono, derivado do contêiner; usado para checar posse de toda referência. */
    readonly profileId: ProfileId;
    /** Preenchido só em ocorrências emitidas por uma recorrência; o usuário não edita. */
    readonly recurrenceId: RecurrenceId | null;
    /**
     * Número da ocorrência na série (a 1ª é 1), preenchido exatamente com `recurrenceId`; é a
     * chave do id determinístico da ocorrência (banco-de-dados §4.12).
     */
    readonly occurrence: number | null;
    /**
     * Lançamento de que esta transação é um pagamento parcial (transacoes §2.4); `null` fora
     * disso. Só registro de onde o valor saiu: o saldo nunca lê o vínculo, e o usuário não o edita.
     */
    readonly partialOfId: TransactionId | null;
}

/**
 * Toda movimentação de dinheiro — receita, despesa ou transferência (banco-de-dados §4.13). A entidade guarda os invariantes que relacionam campos da
 * própria linha; o que depende de outras linhas (posse das referências, perfil
 * empresarial) é verificado no ponto de controle da camada Service (banco-de-dados §3.10).
 */
export class Transaction implements TransactionProps {
    public readonly id: TransactionId;
    public readonly profileId: ProfileId;
    public readonly recurrenceId: RecurrenceId | null;
    public readonly occurrence: number | null;
    public readonly partialOfId: TransactionId | null;
    public readonly type: TransactionType;
    public readonly container: TransactionContainer;
    public readonly subCategoryId: SubCategoryId;
    public readonly destinationAccountId: AccountId | null;
    public readonly partnerId: PartnerId | null;
    public readonly goalId: GoalId | null;
    public readonly goalWithdrawal: boolean;
    public readonly name: string;
    public readonly description: string | null;
    public readonly value: Money;
    public readonly charges: Money;
    public readonly origin: OriginCurrency;
    public readonly dueDate: LocalDate;
    public readonly paymentDate: LocalDate | null;
    public readonly tagIds: readonly TagId[];

    /**
     * @param props Dados da transação; privado e congelado para que toda criação e edição
     * passe pelos invariantes de `create` e `revise`.
     */
    private constructor(props: TransactionProps) {
        this.id = props.id;
        this.profileId = props.profileId;
        this.recurrenceId = props.recurrenceId;
        this.occurrence = props.occurrence;
        this.partialOfId = props.partialOfId;
        this.type = props.type;
        this.container = props.container;
        this.subCategoryId = props.subCategoryId;
        this.destinationAccountId = props.destinationAccountId;
        this.partnerId = props.partnerId;
        this.goalId = props.goalId;
        this.goalWithdrawal = props.goalWithdrawal;
        this.name = props.name;
        this.description = props.description;
        this.value = props.value;
        this.charges = props.charges;
        this.origin = props.origin;
        this.dueDate = props.dueDate;
        this.paymentDate = props.paymentDate;
        // Cópia congelada: o array veio de fora e, compartilhado, poderia ser mutado depois.
        this.tagIds = Object.freeze([...props.tagIds]);
        Object.freeze(this);
    }

    /**
     * Cria uma transação nova, validando os invariantes da linha.
     *
     * @param props Dados da transação, com id já gerado pela aplicação (banco-de-dados §3.5).
     * @return A transação.
     * @throws {InvalidValueError} Quando um campo isolado é inválido (nome, taxa).
     * @throws {BusinessRuleViolation} Quando campos se contradizem (destino em receita, meta em despesa).
     */
    public static create(props: TransactionProps): Transaction {
        return new Transaction(Transaction.validated(props));
    }

    /**
     * Reconstitui uma transação persistida, sem revalidar: a linha pode ter perdido o
     * destino por `ON DELETE SET NULL` (banco-de-dados §4.13), estado que não se cria mas
     * que se lê.
     *
     * @param props Dados lidos do banco pelo Repository.
     * @return A transação.
     */
    public static restore(props: TransactionProps): Transaction {
        return new Transaction(props);
    }

    /**
     * Edita os campos do usuário. Identidade, tipo e vínculos com a recorrência e com o lançamento
     * pago em parte não mudam: o id
     * de uma ocorrência é derivado do número dela na série e nunca é recalculado
     * (recorrencias §4.1; sincronizacao §3.7), e o tipo é fixo desde a criação (`assertTypeKept`). O perfil só muda
     * quando a edição move a transação para outro perfil (banco-de-dados §4.13): é ele que diz
     * de quem são as referências do conteúdo novo.
     *
     * @param content Novo conteúdo completo da transação.
     * @param profileId Perfil dono depois da edição; o atual quando a transação não muda de perfil.
     * @return A transação editada.
     * @throws {InvalidValueError} Quando um campo isolado é inválido.
     * @throws {BusinessRuleViolation} Quando campos se contradizem ou o tipo mudou.
     */
    public revise(content: TransactionContent, profileId: ProfileId = this.profileId): Transaction {
        this.assertTypeKept(content.type);
        return new Transaction(Transaction.validated({ ...content, id: this.id, profileId, recurrenceId: this.recurrenceId, occurrence: this.occurrence, partialOfId: this.partialOfId }));
    }

    /**
     * Recusa a troca de tipo numa edição. Fica exposto, e não só dentro de `revise`, porque
     * recomeçar uma série grava a editada de novo pelo modelo da regra nova sem passar por
     * `revise`, e a regra precisa valer também ali.
     * Regra de negócio (Transação, banco-de-dados §4.13): o tipo é fixo desde a criação — uma
     * despesa continua despesa, uma receita continua receita. Trocar o tipo inverte a direção
     * do efeito no saldo, cria ou some com a conta de destino e muda quem pode alimentar uma
     * meta; aceitar isso numa edição deixava vínculos inválidos para trás (meta numa despesa,
     * revisão de 2026-10-08, item 1). Lançar com outro tipo é excluir e lançar de novo.
     *
     * @param type Tipo que a edição pede.
     * @return void
     * @throws {BusinessRuleViolation} Quando o tipo pedido difere do gravado.
     */
    public assertTypeKept(type: TransactionType): void {
        if (type !== this.type) {
            throw new BusinessRuleViolation('transaction-type-locked', `o tipo do lançamento não muda depois de criado (${this.type} → ${type})`, { field: 'type' });
        }
    }

    /**
     * Marca ou desmarca o pagamento sem passar pela edição completa. Recebe o contêiner junto
     * porque, numa transação de conta, a data de pagamento decide o extrato (`cashDate`):
     * pagar em outro mês muda a transação de extrato. Não revalida o conteúdo porque nem a
     * data de pagamento nem o contêiner participam de um invariante da linha; revalidar
     * recusaria marcar como paga uma transferência antiga que perdeu o destino por
     * `ON DELETE SET NULL` (banco-de-dados §4.13).
     *
     * @param paymentDate Data do pagamento, ou `null` para voltar a ficar em aberto.
     * @param container Contêiner resolvido para a nova data pelo Service; numa transação de
     * cartão, a mesma fatura.
     * @return Uma nova transação com a situação trocada.
     */
    public withPaymentDate(paymentDate: LocalDate | null, container: TransactionContainer): Transaction {
        return new Transaction({ ...this.props(), container, paymentDate });
    }

    /**
     * Leva a transação para outra fatura do mesmo cartão, sem a edição completa — o adiantamento
     * de parcelas (cartoes-e-faturas §2.5). Data, valor e vínculo com a série ficam como estão:
     * a parcela 11/12 adiantada continua sendo a 11/12, só que cobrada antes. Não revalida o
     * conteúdo pelo mesmo motivo de `withPaymentDate`: o contêiner não participa de nenhum
     * invariante da linha (banco-de-dados §4.13).
     *
     * @param container Fatura de destino, já garantida pelo Service.
     * @return Uma nova transação na fatura de destino.
     */
    public inInvoice(container: InvoiceContainer): Transaction {
        return this.withPaymentDate(this.paymentDate, container);
    }

    /**
     * Troca só o sócio que pagou, sem a edição completa — a atribuição feita pelo relatório por
     * sócio. Não revalida o conteúdo pelo mesmo motivo de `withPaymentDate`: o sócio não participa
     * de nenhum invariante da linha (banco-de-dados §4.13), e revalidar recusaria atribuir o
     * sócio a uma transferência antiga que perdeu o destino.
     *
     * @param partnerId Sócio que pagou, já conferido pelo Service, ou `null` para tirar a atribuição.
     * @return Uma nova transação com o sócio trocado.
     */
    public withPartner(partnerId: PartnerId | null): Transaction {
        return new Transaction({ ...this.props(), partnerId });
    }

    /**
     * Registra o pagamento de uma parte do lançamento em aberto, dividindo-o em dois.
     * Regra de negócio (Transações, transacoes §2.4): a parte paga vira um lançamento próprio,
     * **já pago**, com a data do pagamento e o mesmo conteúdo (tipo, classificação, tags, destino,
     * meta, sócio, vencimento); este fica com o **restante**, ainda em aberto, e com os encargos.
     * Dividir, e não guardar um "valor pago" na linha, mantém cada lançamento com uma data de caixa
     * só, e nenhum cálculo de saldo ou relatório ganha um caso especial (decisoes, ADR 93). O
     * vencimento igual mantém as duas partes no mesmo mês da lista de Transações; o extrato de cada
     * uma continua sendo o da sua data de caixa. A parte paga fica fora da série: o número da
     * ocorrência continua sendo do restante.
     * Não revalida o conteúdo pelo mesmo motivo de `withPaymentDate`: uma transferência antiga que
     * perdeu o destino por `ON DELETE SET NULL` ainda pode ser paga em parte.
     *
     * @param amount Valor pago, positivo e na moeda do perfil; é arredondado na precisão da moeda
     * antes de dividir, e o sinal do lançamento é aplicado aqui, para que a devolução (receita
     * negativa) também possa ser paga em parte.
     * @param paymentDate Data em que o dinheiro se moveu; decide o extrato da parte paga.
     * @param paymentId Id da parte paga, gerado pela aplicação (banco-de-dados §3.5).
     * @param paymentContainer Extrato do mês da data do pagamento, já garantido pelo Service.
     * @return O restante (este lançamento, com o valor reduzido) e a parte paga, nova.
     * @throws {BusinessRuleViolation} Quando o lançamento é de cartão (`partial-payment-requires-account`),
     * já está pago (`partial-payment-already-paid`) ou o valor não fica abaixo do total (`partial-payment-amount`).
     */
    public payPartially(amount: Money, paymentDate: LocalDate, paymentId: TransactionId, paymentContainer: TransactionContainer): { readonly remaining: Transaction; readonly payment: Transaction } {
        // A compra no cartão é paga pela fatura, que tem o próprio parcial (cartoes-e-faturas §3.3).
        if (this.container.kind !== 'statement') {
            throw new BusinessRuleViolation('partial-payment-requires-account', 'só um lançamento de conta pode ser pago em parte');
        }
        if (this.isPaid()) {
            throw new BusinessRuleViolation('partial-payment-already-paid', 'o lançamento já está pago');
        }
        const total = this.value.isNegative() ? this.value.negate() : this.value;
        // Arredonda antes de dividir: cada parte é gravada arredondada, e arredondar as duas em
        // separado faria a soma passar do total original em um centavo.
        const cents = amount.rounded();
        // Igual ao total seria pagar tudo (o atalho de marcar pago), e deixaria um restante zerado.
        const left = total.subtract(cents).rounded();
        if (cents.isNegative() || cents.isZero() || left.isNegative() || left.isZero()) {
            throw new BusinessRuleViolation('partial-payment-amount', 'o valor pago precisa ser maior que zero e menor que o do lançamento', { field: 'amount' });
        }
        const paid = this.value.isNegative() ? cents.negate() : cents;
        const payment = new Transaction({
            ...this.props(),
            id: paymentId,
            recurrenceId: null,
            occurrence: null,
            partialOfId: this.id,
            container: paymentContainer,
            value: paid,
            charges: Money.zero(this.charges.currency),
            paymentDate,
        });
        return { remaining: new Transaction({ ...this.props(), value: this.value.subtract(paid) }), payment };
    }

    /**
     * Devolve a este lançamento o valor de uma parte paga que está sendo excluída.
     * Regra de negócio (Transações, transacoes §2.4): excluir a parte paga desfaz o pagamento, e
     * o valor volta a ser devido no lançamento de origem — o mesmo efeito de excluir o pagamento
     * parcial de uma fatura (cartoes-e-faturas §3.3).
     *
     * @param payment Parte paga cujo vínculo aponta para este lançamento.
     * @return Este lançamento com o valor da parte somado.
     */
    public absorbPartial(payment: Transaction): Transaction {
        return new Transaction({ ...this.props(), value: this.value.add(payment.value) });
    }

    /**
     * @return Os dados da transação, para as operações que derivam uma nova instância sem
     * revalidar o conteúdo.
     */
    private props(): TransactionProps {
        return {
            id: this.id,
            profileId: this.profileId,
            recurrenceId: this.recurrenceId,
            occurrence: this.occurrence,
            partialOfId: this.partialOfId,
            type: this.type,
            container: this.container,
            subCategoryId: this.subCategoryId,
            destinationAccountId: this.destinationAccountId,
            partnerId: this.partnerId,
            goalId: this.goalId,
            goalWithdrawal: this.goalWithdrawal,
            name: this.name,
            description: this.description,
            value: this.value,
            charges: this.charges,
            origin: this.origin,
            dueDate: this.dueDate,
            paymentDate: this.paymentDate,
            tagIds: this.tagIds,
        };
    }

    /**
     * @return `true` quando a transação já foi paga. Derivado de `paymentDate` para que
     * `paid` e `payment_date` nunca discordem — regra que o banco não garante (banco-de-dados §3.10).
     */
    public isPaid(): boolean {
        return this.paymentDate !== null;
    }

    /**
     * Data em que o dinheiro de fato se move: a do pagamento, ou o vencimento enquanto a
     * transação está em aberto.
     * Regra de negócio (Extrato): a transação de conta cai no extrato do mês desta data — paga,
     * no mês do pagamento; em aberto, no do vencimento. Vale também para a conta de destino da
     * transferência, porque a transferência é uma linha só, com uma data só
     * dos dois lados (banco-de-dados §4.6 e §4.13). Transação de cartão não usa esta data
     * para o contêiner: quem decide é a fatura escolhida (cartoes-e-faturas §2.2).
     *
     * @return A data de pagamento, ou o vencimento quando em aberto.
     */
    public cashDate(): LocalDate {
        return this.paymentDate ?? this.dueDate;
    }

    /**
     * @return O efeito desta transação no saldo do contêiner de origem.
     */
    public originEffect(): Money {
        return originEffect(this.type, this.value, this.charges);
    }

    /**
     * @return O efeito no saldo da conta de destino, ou `null` quando não há destino.
     */
    public destinationEffect(): Money | null {
        return this.destinationAccountId === null ? null : destinationEffect(this.value);
    }

    /**
     * Ponto único dos invariantes da linha, usado por `create` e `revise`.
     *
     * @param props Dados a validar.
     * @return Os mesmos dados, com o nome e a descrição normalizados e as tags sem repetição.
     * @throws {InvalidValueError} Quando um campo isolado é inválido.
     * @throws {BusinessRuleViolation} Quando campos se contradizem.
     */
    private static validated(props: TransactionProps): TransactionProps {
        // O número e a série andam juntos: um sem o outro não identifica a ocorrência.
        if ((props.recurrenceId === null) !== (props.occurrence === null) || (props.occurrence !== null && (!Number.isInteger(props.occurrence) || props.occurrence < 1))) {
            throw new InvalidValueError('occurrence', `número de ocorrência inválido: ${String(props.occurrence)}`);
        }
        const name = props.name.trim();
        if (name.length === 0 || name.length > NAME_MAX_LENGTH) {
            throw new InvalidValueError('name', `o nome precisa ter de 1 a ${NAME_MAX_LENGTH} caracteres`);
        }
        if (!Number.isFinite(props.origin.conversionRate) || props.origin.conversionRate <= 0) {
            throw new InvalidValueError('conversionRate', `a taxa de conversão precisa ser positiva: ${props.origin.conversionRate}`);
        }
        if (!props.value.currency.equals(props.charges.currency)) {
            throw new InvalidValueError('charges', 'valor e encargos precisam estar na moeda do perfil');
        }
        // Regra de negócio (Transferência): a transferência leva dinheiro a uma conta de
        // destino, e só ela tem uma (banco-de-dados §4.13).
        if (movesToDestination(props.type) && props.destinationAccountId === null) {
            throw new BusinessRuleViolation('destination-required', 'transferências precisam de uma conta de destino');
        }
        if (!movesToDestination(props.type) && props.destinationAccountId !== null) {
            throw new BusinessRuleViolation('destination-not-allowed', 'só transferências têm conta de destino');
        }
        // Regra de negócio (Metas): a meta é um valor que se quer guardar, e só receita e
        // transferência levam dinheiro a ela (metas §4). Despesa é gasto e não junta
        // dinheiro para a meta.
        if (props.goalId !== null && !feedsGoal(props.type)) {
            throw new BusinessRuleViolation('goal-requires-saving-type', 'só receitas e transferências podem ser vinculadas a uma meta', { field: 'goalId' });
        }
        // Regra de negócio (Metas, metas §2): só a transferência retira
        // dinheiro da meta; a receita sempre guarda.
        if (props.goalId !== null && props.goalWithdrawal && !withdrawsFromGoal(props.type)) {
            throw new BusinessRuleViolation('goal-withdrawal-requires-transfer', 'só transferências podem retirar dinheiro de uma meta', { field: 'goalWithdrawal' });
        }
        // Uma transferência para a própria conta somaria zero e apareceria duas vezes no
        // extrato; não representa movimento nenhum.
        if (props.container.kind === 'statement' && props.destinationAccountId === props.container.accountId) {
            throw new BusinessRuleViolation('destination-equals-origin', 'a conta de destino precisa ser diferente da conta de origem');
        }
        // A mesma tag duas vezes seria o mesmo vínculo duas vezes, que o índice único do par
        // recusaria com erro de SQL (banco-de-dados §4.14); a repetição é descartada.
        // Sem meta não há de onde retirar: a marca perde o sentido e é descartada, para que tirar a
        // meta de um lançamento de retirada não exija desmarcar a retirada antes.
        return { ...props, name, description: normalizedDescription(props.description), tagIds: [...new Set(props.tagIds)], goalWithdrawal: props.goalId !== null && props.goalWithdrawal };
    }
}

/**
 * Normalização única da descrição de um lançamento, exportada para que o modelo de uma
 * recorrência guarde a descrição do mesmo jeito que as ocorrências que ele emite — uma cópia
 * da regra em outro lugar podia divergir, e o modelo deixaria de bater com as ocorrências.
 *
 * @param description Descrição como veio.
 * @return A descrição aparada, ou `null` quando vazia.
 */
export function normalizedDescription(description: string | null): string | null {
    const trimmed = description?.trim() ?? null;
    return trimmed === '' ? null : trimmed;
}
