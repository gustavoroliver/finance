# Cores, temas e destaques

Esquema de cores dos dois apps e as regras para aplicá-lo: que token usar em cada papel, como
destacar um dado, como desenhar gráficos, formulários e foco, e o que muda entre os temas claro e
escuro. O foco é a **legibilidade dos dados financeiros**: o número precisa ser lido por quem
enxerga pouco, por quem não distingue cores e em qualquer um dos dois temas.

> **Situação:** vigente ([decisoes §95](../decisoes.md#adr-95)). Os valores estão em
> [`tokens.ts`](../../../packages/tokens/src/tokens.ts), e os campos, o foco e as séries de gráfico
> das telas já usam os tokens novos. A textura listrada da §6.2 vale para gráficos de entrada ×
> saída; os gráficos atuais (relatórios personalizados e divisão por sócio) são categóricos e não a
> usam. As demais regras orientam telas novas e as alterações das existentes.

Complementa as convenções de UI ([desktop §7](desktop.md#7-convenções-de-ui-vigentes)), que
continuam valendo, e o mecanismo dos tokens ([desktop §6](desktop.md#6-tokens-e-tema)).

## 1. Princípios

1. **Contraste acima do mínimo.** Texto principal acima de 15:1; nenhum texto abaixo de 4,5:1
   (WCAG AA), e os textos de dado (valores, datas, categorias) acima de 5,5:1 nos dois temas.
2. **Cor nunca sozinha.** Todo significado transmitido por cor tem um segundo canal: sinal
   (`+`/`−`), seta, rótulo escrito, forma ou textura. Vale para entrada e saída, situação, erro e
   séries de gráfico ([desktop §7.3](desktop.md#73-entrada-e-saída-sem-depender-só-da-cor)).
3. **O número é o destaque.** A hierarquia vem de tamanho e peso do valor, não de cor de fundo.
   Cor de fundo forte é exceção, reservada a um único elemento por tela (§5.2).
4. **Bordas que se veem.** Borda de componente interativo (campo, seletor, botão secundário) tem
   pelo menos 3:1 contra o fundo (WCAG 1.4.11); borda decorativa de cartão pode ser suave.
5. **Foco sempre visível.** Anel de foco próprio, de 2 a 3 px, com contraste de pelo menos 3:1 no
   fundo em que aparece.
6. **Um token por papel.** Duas cores iguais em papéis diferentes continuam sendo tokens
   diferentes (`in` e `focus` no tema claro), para que um possa mudar sem arrastar o outro.

## 2. Paleta

Valores em hexadecimal; a razão de contraste é calculada pela fórmula da WCAG 2.x sobre o fundo
indicado (`surface`, salvo menção). Os tokens novos estão marcados com **(novo)**.

### 2.1 Neutros

| Token | Claro | Escuro | Papel | Contraste (claro / escuro) |
|---|---|---|---|---|
| `bg` | `#F4F6F9` | `#0E1218` | Fundo da janela | — |
| `surface` | `#FFFFFF` | `#161B23` | Painéis, cartões, barras | — |
| `surface2` | `#F8F9FB` | `#1F2630` | Cabeçalho de tabela, hover, superfície secundária | — |
| `line` | `#CDD3DB` | `#3A4452` | Borda decorativa de cartão e painel | — |
| `line2` | `#E3E7ED` | `#262E39` | Divisória interna (linhas de tabela) | — |
| `line-strong` **(novo)** | `#6B7480` | `#8B97A6` | Borda de campo, seletor e botão secundário | 4,7:1 / 5,8:1 |
| `ink` | `#12161C` | `#F4F6F8` | Texto principal e valores | 18,2:1 / 16,0:1 |
| `ink2` | `#3B4552` | `#C9D1DB` | Texto secundário (previsto, categoria) | 9,7:1 / 11,2:1 |
| `muted` | `#566070` | `#A5B0BE` | Rótulos e texto de apoio | 6,4:1 / 7,9:1 |
| `track` | `#E3E7ED` | `#2A323D` | Trilho de barras de progresso e etiquetas neutras | — |

### 2.2 Marca, ação e seleção

| Token | Claro | Escuro | Papel | Contraste (claro / escuro) |
|---|---|---|---|---|
| `accent` | `#17325C` | `#DCE6F7` | Ação principal, link, item ativo, marcador de seleção | 12,8:1 / 13,8:1 |
| `on-accent` | `#FFFFFF` | `#0E1218` | Texto e ícone sobre `accent` | 12,8:1 / 14,9:1 |
| `soft` | `#E4EAF3` | `#24324A` | Fundo de item selecionado | — |
| `soft-ink` | `#17325C` | `#DCE7F7` | Texto sobre `soft` | 10,5:1 / 10,3:1 |
| `focus` **(novo)** | `#0A5BB5` | `#FFD166` | Anel de foco do teclado | 6,6:1 / 12,0:1 |

`accent` é um azul-marinho no claro e um azul muito claro no escuro: nos dois temas ele fica
**bem mais escuro (ou mais claro) que o azul de entrada**, para que botão e link não se confundam
com um valor de entrada. No escuro, o foco é amarelo porque é a cor que mais se destaca de um fundo
quase preto sem competir com nenhum dado.

### 2.3 Entrada e saída

| Token | Claro | Escuro | Papel | Contraste (claro / escuro) |
|---|---|---|---|---|
| `in` | `#0A5BB5` | `#7DB8FF` | Valor de entrada (sempre com `+`) | 6,6:1 / 8,4:1 |
| `in-bg` **(novo)** | `#E4EFFC` | `#14283F` | Fundo de etiqueta, ícone ou opção de entrada | — |
| `in-ink` **(novo)** | `#084A93` | `#A9D0FF` | Texto e ícone sobre `in-bg` | 7,5:1 / 9,4:1 |
| `out` | `#B3430A` | `#FFA066` | Valor de saída (sempre com `−`) | 5,6:1 / 8,6:1 |
| `out-bg` **(novo)** | `#FDEBDF` | `#3A2312` | Fundo de etiqueta, ícone ou opção de saída | — |
| `out-ink` **(novo)** | `#8A3207` | `#FFC199` | Texto e ícone sobre `out-bg` | 7,1:1 / 9,3:1 |

Azul e laranja, e não verde e vermelho, porque é o par que continua distinguível nos tipos mais
comuns de daltonismo (deuteranopia e protanopia). **Limitação conhecida:** `in` e `out` têm
luminância parecida entre si (1,2:1 no claro). Em escala de cinza ou com baixa visão eles se
distinguem pelo sinal, pela seta e, nos gráficos, pela textura (§6.2), nunca só pela cor.

### 2.4 Situação e erro

| Token | Claro | Escuro | Papel | Contraste (claro / escuro) |
|---|---|---|---|---|
| `warn-bg` | `#FFF1D6` | `#3A2C10` | Fundo de aviso (fatura em aberto, pendente, atrasado) | — |
| `warn-ink` | `#5C3D00` | `#F2D38F` | Texto de aviso | 8,9:1 / 9,4:1 sobre `warn-bg` |
| `ok-bg` | `#E2F1E8` | `#16302A` | Fundo de situação concluída (fatura paga) | — |
| `ok-ink` | `#1E5A3F` | `#8FD9B4` | Texto de situação concluída | 6,9:1 / 8,6:1 sobre `ok-bg` |
| `danger` | `#A3122E` | `#FF8FA3` | Ação destrutiva e erro de validação | 7,8:1 / 8,0:1 |
| `dot` | `#2E7D5B` | `#5BC08F` | Indicador de sincronização | 5,0:1 / 7,7:1 |

`danger` é carmim, e não laranja-avermelhado, para se afastar de `out`: uma despesa não é um erro.
Mesmo assim os dois têm luminância próxima, por isso erro vem **sempre** com ícone e mensagem
escrita (§7.3).

### 2.5 Séries de gráfico

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `chart-1` **(novo)** | `#17325C` | `#C7D7F2` | 1ª série categórica |
| `chart-2` **(novo)** | `#0F7C78` | `#4FC1B8` | 2ª série |
| `chart-3` **(novo)** | `#9A6B00` | `#F2C14E` | 3ª série |
| `chart-4` **(novo)** | `#7B4FB8` | `#C3A3F0` | 4ª série |
| `chart-5` **(novo)** | `#6B7480` | `#A5B0BE` | 5ª série e "Outros" |

Todas com pelo menos 4,6:1 sobre `surface` nos dois temas (acima dos 3:1 exigidos para objetos
gráficos). As séries categóricas **não usam `in` nem `out`**: essas duas cores significam entrada
e saída e só aparecem em gráfico quando a série é de fato entrada ou saída (§6.1).

### 2.6 Utilitários

| Token | Claro | Escuro | Papel |
|---|---|---|---|
| `scrim` | `#12161C` | `#000000` | Véu atrás de diálogos e painéis, sempre com opacidade |
| `qr-ink` | `#000000` | `#000000` | Módulos do QR code (escuro sobre claro nos dois temas) |
| `qr-bg` | `#FFFFFF` | `#FFFFFF` | Fundo e margem do QR code |

## 3. Tipografia e números

A fonte continua sendo a IBM Plex Sans, com os pesos 400, 500 e 600 e algarismos tabulares
([desktop §7.4](desktop.md#74-sinal-tipográfico-e-algarismos-tabulares)). A Atkinson Hyperlegible,
usada no protótipo aprovado, **não foi adotada**: a troca de fonte não faz parte do esquema de
cores, e algarismos tabulares são requisito das tabelas de valores.

- **Tamanho mínimo:** 12 px para rótulos curtos (cabeçalho de tabela, legenda de eixo), 13 px para
  texto corrido e 15 px para valores em lista e tabela.
- **Valores-chave** (totais da Visão geral, saldo de conta, total de fatura): 26 a 30 px, peso 600,
  cor `ink`, `in` ou `out` conforme o significado.
- **Texto sobre cor:** só os pares da paleta (`on-accent` sobre `accent`, `*-ink` sobre `*-bg`,
  `soft-ink` sobre `soft`). Nunca `muted` sobre um fundo colorido.

## 4. Entrada e saída

1. **Valor:** cor `in` ou `out` + sinal (`formatMoney(..., 'always')`). O zero fica em `ink`, sem
   sinal.
2. **Saldos e totais** que podem ser positivos ou negativos ficam em `ink` com o `−` quando
   negativos (`formatMoney(..., 'negative')`): saldo não é entrada nem saída.
3. **Ícone ou etiqueta de tipo** (resumo do mês, opção do formulário, filtro): fundo `in-bg`/`out-bg`
   com texto e ícone `in-ink`/`out-ink`, seta para cima na entrada e para baixo na saída.
4. **Transferência:** `ink2` com o símbolo `⇄`; nunca `in` ou `out`.
5. **Valor com riscado ou opacidade** (lançamento cancelado, previsto): reduza o peso ou use `ink2`;
   não use opacidade abaixo de 100% em texto de valor, porque ela derruba o contraste.

## 5. Destaques

### 5.1 Hierarquia

| Nível | Como | Exemplo |
|---|---|---|
| 1. Valor-chave | Tamanho 26–30 px, peso 600 | Entradas, saídas e resultado do mês |
| 2. Dado de linha | 15 px, peso 500/600, alinhado à direita | Valor na lista de transações |
| 3. Contexto | 13 px, `ink2` | Categoria, conta, saldo previsto |
| 4. Apoio | 12–13 px, `muted` | Rótulo de campo, comparação com o mês anterior |

### 5.2 Fundo forte (`accent`)

- **No máximo um elemento por tela** com fundo `accent`: a ação principal (botão "Nova
  transação", "Salvar") ou, na Visão geral, o cartão do resultado do mês. Dois blocos fortes
  competem e nenhum se destaca.
- Item ativo do menu lateral: `soft` com texto `soft-ink`, peso 600 e o marcador lateral de 3 px em
  `accent` (o padrão atual das listas). Fundo `accent` cheio no menu só se a tela não tiver outra
  ação principal.

### 5.3 Seleção e estado

- **Item selecionado em lista:** `soft` + `soft-ink` + marcador lateral `accent` de 3 px. O
  marcador é o segundo canal: quem não percebe a diferença entre `surface` e `soft` vê a barra.
- **Hover:** `surface2`. Nunca use `soft` no hover, para não confundir passar o mouse com
  selecionar.
- **Etiquetas de situação:** `warn-*` (pendente, em aberto, atrasado) e `ok-*` (pago, concluído),
  sempre com o texto da situação; o ícone é opcional, o texto não.
- **Mês de referência:** fica em `ink` peso 600, com borda `line-strong`; ele é o contexto de
  todos os números da tela ([desktop §7.2](desktop.md#72-mês-de-referência-fixo)).

### 5.4 O que não é destaque

- Gradiente, sombra colorida, borda lateral colorida em cartão e texto em caixa-alta para dar
  ênfase.
- Cor de entrada/saída em título ou rótulo que não seja um valor.
- Vermelho (`danger`) para despesa alta: despesa é `out`; alerta de orçamento usa `warn-*` com
  texto.

## 6. Gráficos

### 6.1 Cores das séries

- Série de **entrada** usa `in`; série de **saída** usa `out`; série de **saldo ou resultado** usa
  `accent` (ou `ink2` quando houver muitas séries).
- Séries **categóricas** (categorias, contas, sócios) usam `chart-1` a `chart-5` na ordem; a
  partir da sexta, agrupe em "Outros" com `chart-5`.
- Grade em `line2`, eixo e linha do zero em `line-strong`, rótulos de eixo em `muted` 12 px.
- Cursor do tooltip e faixas de destaque (mês-base do relatório) em `track` e `soft`.

### 6.2 Segundo canal

- **Entrada × saída em barras:** a barra de saída leva textura listrada (padrão SVG a 45°,
  listras de 3 px de `out` intercaladas com `surface`) e contorno `out`; a de entrada é lisa. A
  legenda repete a textura na amostra.
- **Linhas:** séries diferentes também diferem no traço (contínuo, tracejado, pontilhado) ou no
  marcador (círculo, quadrado, triângulo).
- **Rótulo direto** do valor sobre a barra ou no fim da linha sempre que couber, com halo de 3 a
  4 px em `surface` para não colidir com a grade.
- **Tabela equivalente:** todo gráfico continua com a alternância Gráfico/Tabela
  ([desktop §5](desktop.md#5-bibliotecas-do-renderer)).

### 6.3 Barras de proporção

Ranking de categorias e progresso de meta: trilho `track` de 8 a 12 px com preenchimento na cor da
série, **sempre** com o valor e o percentual escritos ao lado. Diga na própria tela quando a barra
é relativa à maior categoria e não ao total.

## 7. Formulários e foco

### 7.1 Campos

- Fundo `surface` (claro) ou `bg` (escuro), borda de 1 a 2 px em `line-strong`, texto `ink`,
  placeholder `muted`.
- Rótulo sempre visível, acima do campo, em `ink` peso 500 ou 600; placeholder não substitui
  rótulo.
- Altura mínima de 40 px no desktop e 44 px no celular.

### 7.2 Foco

- Anel `focus` de 2 px com afastamento de 2 px (`ring-2 ring-focus ring-offset-2
  ring-offset-surface`), em todo elemento focável pelo teclado, via `:focus-visible`.
- Não substitua o anel por mudança de cor de borda: a borda sozinha não tem contraste suficiente
  para ser percebida como foco.

### 7.3 Erro e ajuda

- Erro de validação: borda `danger`, ícone de alerta e mensagem em `danger` logo abaixo do campo,
  ligada por `aria-describedby`. A mensagem diz o que corrigir ("Informe um valor maior que
  zero"), não só "Inválido".
- Texto de ajuda em `muted`, abaixo do campo.

### 7.4 Escolha de tipo (entrada/saída)

A opção escolhida recebe fundo `in-bg`/`out-bg`, borda de 2 px e texto em `in-ink`/`out-ink`, além
do ícone de seta; a não escolhida fica com borda `line-strong`. O botão de salvar pode repetir o
tipo no texto ("Salvar saída").

## 8. Temas

### 8.1 Claro e escuro

- Os dois temas têm os **mesmos tokens com os mesmos papéis**; uma tela nunca testa o tema para
  escolher cor ([desktop §7.1](desktop.md#71-tema-claro-e-escuro)).
- O escuro não é o claro invertido: o fundo é um cinza-azulado quase preto (`#0E1218`), nunca
  `#000000`, para reduzir o halo de texto claro; as cores de dado ficam mais claras e menos
  saturadas para manter o contraste sem ofuscar.
- A elevação no escuro vem da superfície mais clara (`bg` → `surface` → `surface2`), não de
  sombra.

### 8.2 Opacidade

Opacidade só em véu (`scrim/50`), hover sobre superfície (`surface2/50`) e anel de foco. Nunca em
texto, valor ou borda de campo: a cor resultante deixa de ter o contraste calculado na paleta.

### 8.3 Alto contraste (futuro)

Um terceiro tema de alto contraste cabe no mesmo mecanismo (mais um bloco de variáveis), mas não
faz parte desta entrega. Se entrar, os papéis dos tokens continuam os mesmos.

## 9. Como implementar

### 9.1 Mudar ou criar um token

1. Edite `colorTokens` em [`tokens.ts`](../../../packages/tokens/src/tokens.ts): valor claro, valor
   escuro e papel. O tipo recusa token sem os dois temas.
2. Rode `pnpm tokens:css` para regenerar `theme.generated.css` e o preset do NativeWind; o teste do
   pacote acusa CSS desatualizado.
3. Confira o contraste do par em `CONTRAST_PAIRS`, no
   [teste dos tokens](../../../packages/tokens/test/tokens.test.ts): todo par de texto, borda e foco
   da paleta tem razão mínima declarada e testada nos dois temas.
4. Atualize a tabela desta página no mesmo commit.

### 9.2 Usar nas telas

- Só classes de token: `bg-surface`, `text-ink`, `border-line-strong`, `ring-focus`,
  `bg-in-bg text-in-ink`. Cor literal, cor arbitrária e paleta padrão do Tailwind são recusadas pelo
  [`tokensOnly.test.ts`](../../../apps/desktop/test/tokensOnly.test.ts)
  ([desktop §6.4](desktop.md#64-só-tokens-no-renderer)).
- Em SVG e Recharts, use a variável: `fill="var(--color-out)"`, `stroke="var(--color-line2)"`.
- No celular, as mesmas classes pelo preset do NativeWind ([celular §6](mobile.md#6-estilo-nativewind-e-tokens)).

### 9.3 Escolher o token

| Preciso de… | Use |
|---|---|
| Texto principal ou valor neutro | `text-ink` |
| Categoria, conta, saldo previsto | `text-ink2` |
| Rótulo, legenda, data secundária | `text-muted` |
| Valor de entrada / saída | `text-in` / `text-out` + sinal |
| Etiqueta ou ícone de entrada / saída | `bg-in-bg text-in-ink` / `bg-out-bg text-out-ink` |
| Botão principal | `bg-accent text-on-accent` |
| Link | `text-accent` sublinhado |
| Item selecionado | `bg-soft text-soft-ink` + marcador `accent` |
| Borda de campo ou botão secundário | `border-line-strong` |
| Borda de cartão | `border-line` |
| Linha de tabela | `border-line2` |
| Foco | `ring-focus` |
| Pendente / pago | `bg-warn-bg text-warn-ink` / `bg-ok-bg text-ok-ink` |
| Erro, excluir | `text-danger`, `border-danger` |
| Série de gráfico categórica | `chart-1` … `chart-5` |

## 10. Checklist de revisão de tela

- [ ] Todo valor de entrada/saída tem sinal, e nenhum significado depende só da cor.
- [ ] Nenhum texto usa opacidade nem fica abaixo de 12 px.
- [ ] Campos, seletores e botões secundários com borda `line-strong`.
- [ ] Foco visível com `ring-focus` em todo elemento focável.
- [ ] No máximo um elemento com fundo `accent` na tela.
- [ ] Gráfico com rótulos diretos, textura na saída e alternância para tabela.
- [ ] Tela conferida nos temas claro e escuro.
