-- =============================================================================
-- 0011_category_icons.sql
--
-- Ícone da categoria (categorias-e-tags §2.5; banco-de-dados §4.8).
--
-- Regra de negócio (Categorias): toda categoria tem um ícone, escolhido de um
-- conjunto fechado (`CATEGORY_ICONS` no núcleo), para que a lista e os seletores
-- se leiam de relance. A coluna guarda a chave em texto, e não um código, para
-- que o dado continue legível no banco e no lote de sincronização. Não há `CHECK`
-- com a lista de chaves: o SQLite só altera um `CHECK` recriando a tabela, e
-- cada ícone novo pediria essa recriação; quem recusa a chave desconhecida é o
-- núcleo, e a leitura de uma chave que esta versão não conhece cai em `other`.
--
-- As categorias com o nome de uma sugestão do primeiro uso recebem o ícone da
-- sugestão; as demais ficam com `other`. As linhas mantêm o `updated_at`, como
-- na 0010: a migration roda igual em todo aparelho, fora da captura da
-- sincronização (sincronizacao §3.4).
-- =============================================================================

ALTER TABLE transaction_categories ADD COLUMN icon TEXT NOT NULL DEFAULT 'other'
    CONSTRAINT ck_transaction_categories_icon CHECK (length(icon) BETWEEN 1 AND 30);

UPDATE transaction_categories
SET icon = CASE lower(name)
    WHEN 'moradia' THEN 'home'
    WHEN 'alimentação' THEN 'food'
    WHEN 'transporte' THEN 'transport'
    WHEN 'assinaturas' THEN 'subscriptions'
    WHEN 'compras' THEN 'shopping'
    WHEN 'saúde' THEN 'health'
    WHEN 'renda' THEN 'income'
    WHEN 'investimentos' THEN 'investments'
    ELSE 'other'
END;
