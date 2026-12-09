-- =============================================================================
-- 0010_partial_payments.sql
--
-- Pagamento parcial de lançamentos e fim do tipo "investimento"
-- (transacoes §1.1 e §2.4; banco-de-dados §4.13).
--
-- Regra de negócio (Transações): pagar só uma parte de uma receita, despesa ou
-- transferência de conta divide o lançamento. A parte paga vira uma transação
-- nova, já paga, e o original fica com o restante, em aberto. `partial_of_id`
-- liga a parte paga ao original. O saldo nunca lê esse vínculo, que só serve
-- para mostrar de onde a parte veio e para devolver o valor ao original quando
-- a parte paga é excluída. É gravado na criação e não muda depois, como
-- `recurrence_id`. `ON DELETE SET NULL` só alcança a exclusão física, que o app
-- não faz: a parte paga sobrevive ao original excluído.
--
-- Regra de negócio (Transações): o tipo de transação "investimento" (código 4)
-- saiu, porque era uma transferência com menos possibilidades (não cruzava
-- perfis nem alimentava metas). Toda transação, modelo de recorrência e filtro
-- de relatório salvo com o tipo 4 passa a ser transferência. O `CHECK` das
-- colunas de tipo continua aceitando 4 porque o SQLite não altera um `CHECK`
-- sem recriar a tabela; quem recusa o código é o núcleo (`TRANSACTION_TYPE_CODE`).
--
-- As linhas convertidas mantêm o `updated_at`: a migration roda fora da captura
-- da sincronização (sincronizacao §3.4), igual em todo aparelho, e só pares com
-- a mesma versão de schema trocam dados (sincronizacao §3.2).
-- =============================================================================

ALTER TABLE transactions ADD COLUMN partial_of_id TEXT
    CONSTRAINT fk_transactions_partial_of_id REFERENCES transactions (id) ON DELETE SET NULL
    CONSTRAINT ck_transactions_partial_of_id CHECK (partial_of_id IS NULL OR length(partial_of_id) = 36);

CREATE INDEX idx_transactions_partial_of_id ON transactions (partial_of_id);

UPDATE transactions SET type = 3 WHERE type = 4;

UPDATE recurrences SET transaction_type = 3 WHERE transaction_type = 4;

-- O filtro "Tipos" guarda os nomes do domínio; "investment" vira "transference",
-- sem repetir a transferência quando as duas já estavam marcadas.
UPDATE report_definitions
SET definition = json_set(
    definition,
    '$.filter.types',
    (
        SELECT json_group_array(kind)
        FROM (
            SELECT DISTINCT CASE value WHEN 'investment' THEN 'transference' ELSE value END AS kind
            FROM json_each(report_definitions.definition, '$.filter.types')
        )
    )
)
WHERE EXISTS (SELECT 1 FROM json_each(report_definitions.definition, '$.filter.types') WHERE value = 'investment');
