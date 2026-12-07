# Iter — Design das telas do painel

Especificação das quatro telas do painel do Iter (MVP) e de todos os seus componentes. Serve para implementar o painel em **Electron + React + shadcn/ui + Tailwind CSS** e como registro do design.

Protótipo visual de referência: [Iter – Protótipo do painel](https://claude.ai/artifact/RDa2m44qwBNujSnAqBfVt9).

> Os dados mostrados no protótipo e neste arquivo (nomes de forms como `ClienteForm`, controles como `chkDocumentos`, números de execução, tempos, caminhos de pasta) são **exemplos**. Na implementação, tudo vem do banco e do mapeamento real.

---

## 1. Fundamentos visuais (tokens)

### 1.0 Escala compacta (decisão de 2026-11-13)

Os tamanhos deste documento foram reduzidos para o padrão de apps desktop (texto base de 13px, controles de 32–36px, cards de 20px de padding). Valem as tabelas 1.2 e 1.3 e os itens 1.4, 2.1–2.3 e 3.2–3.4. **Onde as seções 4 a 7 ainda citarem 44px, 40px, 24px de padding ou espaço entre blocos, ou fontes de 14–16px, vale a escala compacta.** Os tokens de cor não mudaram.

### 1.1 Cores

Defina como variáveis CSS no tema do shadcn (`globals.css`) e use pelos nomes semânticos, nunca o hex direto nos componentes.

| Token | Hex | Uso |
| --- | --- | --- |
| `--fundo-app` | `#F6F7F7` | Fundo geral da janela |
| `--superficie` | `#FFFFFF` | Cards, menu lateral, inputs |
| `--superficie-sutil` | `#FAFAFA` | Áreas internas (prévia da tela, fundo do grafo, blocos de código) |
| `--borda` | `#E4E4E7` | Bordas de cards e divisórias |
| `--borda-input` | `#D4D4D8` | Bordas de inputs, selects e botões secundários |
| `--borda-fraca` | `#F0F0F1` | Linhas internas de tabela |
| `--texto` | `#18181B` | Texto principal |
| `--texto-forte-2` | `#3F3F46` | Rótulos, texto de botão secundário, itens de menu inativos |
| `--texto-secundario` | `#52525B` | Descrições e textos de apoio |
| `--texto-sutil` | `#71717A` | Metadados, horários, sobretítulos |
| `--destaque` | `#0F766E` | Cor da marca: botão primário, item ativo, foco, seleção |
| `--destaque-suave` | `#E7F3F1` | Fundo do item ativo do menu e de elementos selecionados |
| `--destaque-texto` | `#0F5F58` | Texto sobre `--destaque-suave`; hover de links |

**Cores de status** (sempre com o mesmo significado, sempre acompanhadas de texto; nunca só cor):

| Status | Fundo | Texto | Ícone / ponto |
| --- | --- | --- | --- |
| Passou / concluído | `#DCFCE7` | `#166534` | `#15803D` |
| Falhou | `#FEE2E2` | `#991B1B` | `#B91C1C` |
| Executando | `#FEF3C7` | `#92400E` | `#B45309` |
| Na fila / pendente | `#F4F4F5` | `#3F3F46` | `#D4D4D8` (contorno) |

Extras: borda de alerta `#FCA5A5` (card de falha, botão "Cancelar execução"); fundo de linha com falha na tabela `#FFFBFB`.

A cor de destaque deve ser **configurável** num único lugar (variável `--destaque`), porque pode mudar. Alternativas testadas no protótipo: `#1D4ED8`, `#7C3AED`, `#C2410C`.

Todas as combinações de texto acima passam contraste 4.5:1 sobre o fundo em que são usadas.

### 1.2 Tipografia

- **Texto:** Inter (pesos 400, 500, 600, 700).
- **Código, IDs e tempos:** JetBrains Mono (400, 500). Use em `AutomationId`, nomes de forms e controles, caminhos de arquivo, horários de passo, números de execução e durações.
- Empacote as fontes localmente no app (o painel é desktop e pode rodar sem internet). Não dependa do Google Fonts em produção.

| Estilo | Tamanho | Peso | Extra |
| --- | --- | --- | --- |
| Título da página (`h1`) | 22px | 700 | `letter-spacing: -0.02em` |
| Título de card (`h2`) | 15px | 600 | |
| Subtítulo de bloco (`h3`) | 12–13px | 600 | cor `--texto-forte-2` |
| Corpo | 13px | 400 | `line-height: 1.5` |
| Corpo de campo de texto | 13px | 400 | `line-height: 1.5` |
| Rótulo de campo | 12px | 500 | cor `--texto-forte-2` (ou `--texto-secundario` em linha) |
| Metadado / sobretítulo | 12px | 400 | cor `--texto-sutil` |
| Badge | 11px | 600 | |
| Mono pequeno | 11px | 400–500 | JetBrains Mono |
| Logo "Iter" | 18px | 700 | `letter-spacing: -0.02em` |

### 1.3 Espaçamento, raios e tamanhos

- Escala de espaçamento em múltiplos de 4: 4, 6, 8, 10, 12, 14, 16, 20, 24, 32, 40.
- Padding de card: **20px** (cards laterais menores: 16px).
- Espaço entre cards / seções: **16px**.
- Raios: cards **12px**; menu, inputs, botões, itens de lista **8px**; caixas internas **10px**; badges e pills **999px**.
- Altura de botões e itens de menu: **36px** (compactos 32px, dentro de tabela 28px). Inputs e selects: **36px**. Fica acima do mínimo de 24px do WCAG 2.2 AA.
- Sombras: não usar, exceto o anel de foco. O visual é plano, com bordas.

### 1.4 Ícones

- Biblioteca: `lucide-react`, traço 2px, tamanho 16px no menu, 14px em botões, 12–14px em indicadores.
- Ícones decorativos com `aria-hidden="true"`. Botão só com ícone precisa de `aria-label`.
- Mapeamento usado no protótipo: Executar → `Play`; Sistemas → `Server` (ou duas barras empilhadas); Mapa de telas → `Network`/`Share2`; Histórico → `Clock`; concluído → `Check`; cadeado das credenciais → `Lock`; adicionar → `Plus`.

### 1.5 Logo

Ícone de "caminho": uma curva em S suave com um ponto em cada ponta, traço na cor `--destaque` (2.2px), 24×24, seguido da palavra **Iter**. Referência SVG (viewBox 24):

```svg
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
  <path d="M4 18c4 0 4-12 8-12s4 12 8 12"/>
  <circle cx="4" cy="18" r="1.6" fill="currentColor"/>
  <circle cx="20" cy="18" r="1.6" fill="currentColor"/>
</svg>
```

### 1.6 Tema escuro

Planejado desde o início: todos os componentes usam os tokens acima, então o tema escuro é só outro conjunto de valores para as mesmas variáveis. Os valores escuros ainda não foram definidos; o MVP pode sair só com o tema claro.

---

## 2. Estrutura do app (layout base)

### 2.1 `AppShell`

Envolve todas as telas.

- Linha flex com a altura da janela (`h-screen`, sem rolagem do documento), fundo `--fundo-app`. **Sem barra de título nativa** (`titleBarStyle: 'hidden'`): o Windows desenha só minimizar, maximizar e fechar, numa faixa de 40px no canto superior direito, nas cores `--fundo-app` e `--texto-forte-2`. A janela tem largura mínima de 900px.
- **Menu lateral** (`Sidebar`): `flex: 1 1 224px` (recolhido: `0 0 60px`).
- **Conteúdo** (`main`): `flex: 999 1 560px; min-width: 0`, padding `24px 32px`, coluna com `gap: 16px`, `max-width: 1240px`.
- **Faixa do topo:** 40px sobre o conteúdo, marcada como área de arrastar (`app-region: drag`, duplo clique maximiza). Nada clicável fica nela. A primeira linha do menu lateral (logo e botão de recolher) também é área de arrastar, e o botão é `no-drag`.
- Só o conteúdo abaixo da faixa rola (`overflow-y-auto`), para os botões da janela nunca cobrirem a página. O menu lateral vai até a borda superior da janela. Como a largura mínima é 900px, o menu não passa para cima da página em janelas estreitas.

### 2.2 `Sidebar`

- `<nav aria-label="Navegação principal">`, fundo `--superficie`, borda direita `--borda`, padding `16px 12px`, coluna com `gap: 16px`.
- **Topo:** logo (ícone + "Iter"), padding horizontal 8px.
- **Itens de menu** (`NavItem`), em coluna com `gap: 4px`, nesta ordem:
  1. Executar
  2. Sistemas
  3. Mapa de telas
  4. Histórico e trilhas
- **Rodapé** (`margin-top: auto`): card "Sistema ativo" com borda `--borda`, raio 10px, padding 12px:
  - "Sistema ativo" (12px, `--texto-sutil`)
  - Nome do sistema (14px, 600)
  - Indicador de conexão da ponte: ponto de 8px + texto 12px, ex.: "Ponte conectada · homologação". Ponto verde `#15803D` = conectada; vermelho `#B91C1C` = desconectada; âmbar `#B45309` = conectando.

### 2.3 `NavItem`

- Link com ícone + texto, `min-height: 36px`, padding `6px 10px`, raio 8px, gap 8px, 13px.
- **Inativo:** peso 500, cor `--texto-forte-2`, sem fundo. Hover: fundo `#F4F4F5`.
- **Ativo:** peso 600, fundo `--destaque-suave`, cor `--destaque-texto`, `aria-current="page"`.

### 2.4 `CabecalhoPagina`

Linha flex com quebra, `justify-content: space-between`, `align-items: flex-end`, gap 16px.

- À esquerda: **sobretítulo** (13px, `--texto-sutil`) e **título `h1`** (28px, 700).
- À direita: ação principal da página ou filtros (varia por tela).

---

## 3. Componentes compartilhados

### 3.1 `Card`

Fundo `--superficie`, borda 1px `--borda`, raio 12px, padding 24px, coluna com gap 16–20px. Título `h2` 16px/600 no topo. Variante **alerta**: borda `#FCA5A5`.

### 3.2 `Button`

Altura mínima 36px (32px em contextos compactos, 28px dentro de tabela), raio 8px, fonte 13px.

| Variante | Visual | Uso |
| --- | --- | --- |
| `primario` | fundo `--destaque`, texto branco, peso 600, sem borda | Ação principal da área (Executar fluxo, Salvar sistema, Repetir) |
| `secundario` | fundo branco, borda `--borda-input`, texto `--texto-forte-2`, peso 500 | Ações de apoio (Limpar, Procurar, Testar login, Pausar) |
| `perigo` | fundo branco, borda `#FCA5A5`, texto `#B91C1C`, peso 600 | Ações destrutivas (Cancelar execução) |
| `link` | só texto `--destaque`, peso 600, 13px | Ações em tabela (Vídeo, Relatório, Ver falha, Acompanhar) |

Botão com ícone: ícone 14px à esquerda, gap 8px. Foco visível: anel de 2px na cor `--destaque` com 2px de afastamento.

### 3.3 Campos de formulário

- Sempre `<label>` ligado ao campo (`for`/`id`). Rótulo acima do campo com gap 6px, ou ao lado em linhas de opções (gap 8px).
- `Input` / `Select`: altura 36px, borda `--borda-input`, raio 8px, padding horizontal 12px (select 10px), 13px.
- `Input` de caminho: fonte JetBrains Mono 12px, com botão `secundario` "Procurar" ao lado (gap 8px), que abre o seletor nativo de arquivo/pasta do Electron.
- `Textarea`: 3 linhas, redimensionável na vertical, 13px, padding `10px 12px`.
- `Checkbox`: 16×16, `accent-color` = `--destaque`, rótulo à direita, linha com altura mínima de 36px.
- Senha: `type="password"`.

### 3.4 `StatusBadge`

Pill (raio 999px), padding `3px 8px` (`4px 10px` na versão maior), 11px/600, `white-space: nowrap`, cores da tabela 1.1. Recebe `status` e mostra sempre o texto: "Passou", "Falhou", "Executando", "Na fila", "Cancelada", "Mapeado". Pode receber um complemento ("Executando · passo 6 de 7").

### 3.5 `IndicadorConclusao`

Bloco de etapa com ícone de check verde 14px + título 13px/600 + descrição 12px `--texto-secundario`, borda `--borda`, raio 10px, padding 12px. Usado nas etapas do mapeamento.

### 3.6 `TextoMono`

Span em JetBrains Mono 12px para IDs e nomes técnicos no meio do texto (ex.: "clicar `gridAtendimentos`, linha 1").

---

## 4. Tela "Executar fluxo" (rota inicial)

**Objetivo:** pedir um fluxo em linguagem natural e acompanhar a execução ao vivo.

### 4.1 Cabeçalho

- Sobretítulo "Executar", título "Testar um fluxo".
- À direita, aviso 13px `--texto-secundario`: "Mouse e teclado ficam com o agente durante a execução".

### 4.2 Card "Pedido"

- Título `h2` "Pedido".
- Rótulo "Descreva o fluxo em linguagem natural" + `Textarea` (placeholder sugerido: "Ex.: abrir um atendimento em aberto, preencher o checklist e salvar").
- Linha de opções (flex com quebra, gap 16px):
  - **Sistema:** `Select` com os sistemas cadastrados (ex.: "Atendimento (homologação)").
  - **Limite de passos:** `Input` numérico, 72px de largura, padrão 40.
  - **Gravar vídeo:** `Checkbox`, marcado por padrão.
  - À direita (`margin-left: auto`): botões `secundario` "Limpar" e `primario` "Executar fluxo" (ícone Play).
- Regras:
  - "Executar fluxo" desabilitado com o pedido vazio, sem sistema ou com a ponte desconectada.
  - Se já houver execução rodando, o botão vira "Adicionar à fila" e a execução entra com status "Na fila".

### 4.3 Área de execução

Duas colunas em linha flex com quebra, gap 24px, alinhadas ao topo:

- Coluna esquerda: `LinhaDoTempo` (`flex: 1 1 420px`).
- Coluna direita: `PreviaTela` + `RaciocinioAgente` + controles (`flex: 1 1 380px`).

Sem nenhuma execução ainda: mostrar no lugar um estado vazio — "Descreva um fluxo acima e clique em Executar fluxo."

### 4.4 `LinhaDoTempo` (componente mais importante do painel)

Card com:

- **Cabeçalho:** à esquerda "Execução #128" (`h2`) e abaixo "Iniciada às 10:42 · 02:14 decorridos" (13px, `--texto-sutil`, tempo atualizado a cada segundo). À direita, `StatusBadge` maior: "Executando · passo 6 de 7".
- **Lista ordenada** (`<ol>`, sem marcadores) de `PassoItem`.

`PassoItem`:

- Linha flex, gap 14px.
- **Coluna do indicador:** círculo de 24px + linha vertical de 2px (`--borda`) até o próximo passo (o último passo não tem linha).
  - Concluído: fundo `#DCFCE7` com check `#15803D`.
  - Executando: fundo `#FEF3C7`, borda 2px `#B45309`, ponto central de 8px `#B45309` (pode pulsar suavemente; respeitar `prefers-reduced-motion`).
  - Pendente: só contorno 2px `#D4D4D8`.
  - Falhou: fundo `#FEE2E2` com X `#B91C1C`.
- **Conteúdo:** título do passo (14px/600; `--texto-secundario` se pendente) e detalhe (13px `--texto-secundario`; `#92400E` se executando; `#991B1B` se falhou). O detalhe mostra a ferramenta e o alvo com `TextoMono`.
- **Tempo** à direita (JetBrains Mono 12px, `--texto-sutil`): instante relativo ao início ("00:48"). Passo pendente não mostra tempo.
- Padding inferior de 16px entre passos.
- Clicar num passo concluído mostra o print daquele momento na `PreviaTela`.
- A lista recebe novos passos ao vivo (eventos do núcleo via IPC) e rola até o passo atual.
- Passos de login mostram "Usuário de teste · senha protegida, não enviada à IA". **Nunca** exibir a senha.

Exemplo de passos (ilustrativo):

| # | Título | Detalhe | Estado |
| --- | --- | --- | --- |
| 1 | Abrir aplicativo | Atendimento.exe iniciado | concluído |
| 2 | Fazer login | Usuário de teste · senha protegida | concluído |
| 3 | Navegar para AtendimentoForm | Menu Atendimento › Atendimentos | concluído |
| 4 | Selecionar atendimento em aberto | clicar `gridAtendimentos`, linha 1 | concluído |
| 5 | Abrir checklist | AtendimentoChecklistForm aberto · AutomationId confirmado | concluído |
| 6 | Preencher observação | digitar `txtObservacao` · executando | executando |
| 7 | Salvar checklist | clicar `btnSalvar` · na fila | pendente |

### 4.5 `PreviaTela`

Card com padding 20px:

- Cabeçalho: "Tela atual" (`h2`) e, à direita, indicador de gravação: ponto vermelho 8px + "Gravando 02:14" (12px/600, `#B91C1C`). Sem gravação: o indicador some.
- Área da prévia: borda `--borda-input`, raio 8px, fundo `--superficie-sutil`. Mostra o **print mais recente** da tela do app, enviado pela ponte.
- **Destaque do alvo:** sobre o print, um retângulo na posição do controle atual (coordenadas do `BoundingRectangle` da UI Automation, escaladas para o tamanho da prévia), com borda 2px `--destaque`, anel externo 4px `--destaque-suave` e uma etiqueta acima com o `AutomationId` (JetBrains Mono 11px, fundo `--destaque`, texto branco, raio 4px).
- Imagem com `alt` descritivo, ex.: "Tela AtendimentoChecklistForm com o campo Observação em destaque".

### 4.6 `RaciocinioAgente`

Card (padding 20px) com título `h3` "Raciocínio do agente" e um parágrafo 14px com a justificativa mais recente do agente para o passo atual. Atualiza a cada passo.

### 4.7 Controles da execução

Dois botões lado a lado, cada um com metade da largura:

- `secundario` "Pausar" (vira "Retomar" quando pausado).
- `perigo` "Cancelar execução": pede confirmação num `Dialog` ("Cancelar a execução #128? O app fica no estado atual.").

---

## 5. Tela "Sistemas"

**Objetivo:** cadastrar o sistema, as credenciais e disparar o mapeamento.

### 5.1 Cabeçalho

Sobretítulo "Configuração", título "Sistemas". À direita, botão `primario` "Cadastrar sistema" (ícone Plus).

### 5.2 Layout

Linha flex com quebra, gap 24px:

- Coluna esquerda: lista de sistemas (`flex: 1 1 280px`).
- Coluna direita: formulário em três cards (`flex: 3 1 520px`, gap 24px).

### 5.3 Lista "Cadastrados"

- Título de seção 13px/600, maiúsculas, `letter-spacing: 0.04em`, `--texto-secundario`.
- `CardSistema` (botão selecionável, `aria-pressed`): fundo branco, raio 12px, padding 16px; **selecionado** com borda 2px `--destaque`, os demais com borda 1px `--borda`. Conteúdo:
  - Linha com nome (15px/600) e `StatusBadge` à direita ("Mapeado", "Não mapeado", "Mapeando", "Erro no mapeamento").
  - Tecnologia e ambiente (13px, `--texto-secundario`), ex.: "WinForms · homologação".
  - "Último mapeamento: hoje, 09:15" (12px, `--texto-sutil`).
- Abaixo, caixa tracejada (borda 1px dashed `--borda-input`, raio 12px, padding 16px, 13px `--texto-sutil`): "No MVP, um sistema por vez. Outros sistemas entram aqui depois."

### 5.4 Card "Dados do sistema"

- Grade de 2 colunas (gap 16px): **Nome** (input) e **Ambiente** (select: Homologação).
- **Executáveis do sistema:** lista ordenada (`ListaExecutaveis`), pois um sistema pode precisar de mais de um executável rodando junto. Cada linha tem o número da ordem, input mono com o caminho, botão "Procurar" (troca aquele caminho), opção "Principal" (rádio, exatamente um) e botões de subir, descer e remover. Abaixo da lista, "Adicionar executáveis" abre o seletor nativo com **seleção múltipla** (filtro `.exe`, ignora repetidos). Os executáveis abrem na ordem da lista; o principal é a janela que o agente controla (login e menu). O primeiro adicionado já vem como principal.
- **Pasta do código-fonte:** input mono + "Procurar" (seletor de pasta).
- **Pasta de vídeos e relatórios:** input mono.
- Validações (mensagem abaixo do campo ou da linha): nenhum executável; executável inexistente ou que não é `.exe`; executável repetido; nenhum principal; pasta sem arquivos `.cs`; nome vazio.

### 5.5 Card "Credenciais de login"

- Título `h2` e, abaixo, linha com ícone de cadeado verde 14px + "Criptografadas no Windows. A senha nunca é enviada à IA." (13px, `--texto-secundario`).
- Grade de 2 colunas: **Usuário de teste** e **Senha** (`password`).
- Ações à direita: `secundario` "Testar login" (abre o app, faz login e fecha, mostrando o resultado num toast) e `primario` "Salvar sistema".
- A senha salva nunca volta para o painel: o campo mostra um valor mascarado fixo, e só é regravada se o usuário digitar uma nova.

### 5.6 Card "Mapeamento"

- Cabeçalho: título "Mapeamento" + resumo da última execução (13px), ex.: "Hoje, 09:15 · só os forms com arquivos alterados foram reprocessados". À direita, botão `secundario` "Mapear de novo".
- Grade de 4 colunas com `IndicadorConclusao` para as etapas: **1. Extrair** (Roslyn lê forms e controles), **2. Montar** (grafo de navegação), **3. Enriquecer** (IA resume cada tela), **4. Salvar** (com hash de cada arquivo).
- Durante o mapeamento, a etapa atual mostra o indicador "executando" (âmbar) e as próximas ficam pendentes. Ao terminar, link "Ver mapa de telas".

---

## 6. Tela "Mapa de telas"

**Objetivo:** por sistema, reunir as gravações que o usuário fez (mapeamentos) e montar fluxos ligando uma gravação à outra.

Conceitos:
- **Mapeamento** = uma gravação supervisionada: o usuário usou o sistema e o Iter registrou cada tela por onde ele passou (print, árvore de controles e o controle em que clicou para chegar lá).
- **Fluxo** = mapeamentos ligados à mão em um grafo, na ordem das setas.

### 6.1 Cabeçalho

Sobretítulo "Base de conhecimento", título "Mapa de telas". Sem controles: as ações ficam no detalhe de cada sistema.

### 6.2 Layout

Acima de tudo, o **cartão da gravação** (só aparece quando há uma em andamento ou com erro). Abaixo, linha flex com quebra, gap 24px: **lista de sistemas** (`flex: 1 1 240px`) e **detalhe do sistema** (`flex: 3 1 520px`). Sem sistemas cadastrados: cartão "Nenhum sistema cadastrado" com link para Sistemas.

- **Lista de sistemas:** um botão por sistema cadastrado (nome, nº de executáveis, "homologação"), borda 2px `--destaque` no selecionado. Abre com o sistema ativo selecionado.

### 6.3 Detalhe do sistema (`DetalheSistema`)

1. **Cabeçalho do sistema:** nome, "N mapeamentos · N fluxos" e dois botões à direita: **Criar fluxo** (secundário, ícone de ramificação; desabilitado com menos de 2 mapeamentos, com a razão em texto) e **Mapear** (primário, ícone de scan; desabilitado enquanto há gravação em andamento).
2. **Card "Mapeamentos":** uma linha por gravação, da mais recente à mais antiga: nome, nº de telas, duração em mono e quando foi feita. Expande (`aria-expanded`) para as telas em ordem, cada uma com a **miniatura do print real**, título, `Name` do form em mono, a ação ("Clicou em Checklist") e o nº de controles. Cada linha tem o selo do último teste ("Passou · teste hoje, 10:42"), o botão **Testar** (play), **Editar** (lápis) e a lixeira com confirmação (apagar também tira o mapeamento dos fluxos). Nas telas expandidas, o ícone do último teste e a mensagem de falha aparecem na tela que falhou.
   - **Testar:** confirmação avisando que mouse e teclado ficam com o Iter e que cliques em Salvar/Excluir gravados também são refeitos. O andamento aparece num cartão no topo (`SessaoTeste`): uma linha por tela com ícone + texto do status (Na fila, Executando, Passou, Falhou, Não executado) e o tempo; "Parar teste" enquanto roda, "Fechar" no resultado. Desabilita Mapear, Testar e Criar fluxo enquanto há gravação ou teste.
   - **Editar** (`DialogoEditarMapeamento`): nome; por tela, miniatura, título, ação, observação, subir, descer e remover. Aviso de que o último teste é apagado ao salvar.
3. **Card "Fluxos":** nome, nº de mapeamentos e de ligações, quando foi criado; botões **Abrir** (edita) e lixeira (com confirmação). Vazio: "Nenhum fluxo ainda...".

### 6.4 Mapear (gravação supervisionada)

- **Diálogo "Mapear <sistema>":** campo "Nome do mapeamento" e o bloco "Como funciona" em 4 passos. "Iniciar gravação" fica desabilitado, com a razão em texto, se: falta o nome, o sistema não tem senha guardada ou a ponte está desconectada.
- **Cartão da gravação**, conforme a etapa:
  1. **Preparando:** mensagem do que o Iter faz agora ("Abrindo X.exe", "Entrando como ...") e o aviso para não usar mouse e teclado ainda.
  2. **Gravando / Gravação pausada:** botões "Descartar" (com confirmação) e "Parar e salvar", e a lista **Telas capturadas (n)** ao vivo, uma linha por tela (título, form em mono, ação, controles, instante).
  3. **Salvando:** enquanto guarda e fecha o sistema.
  4. **Erro:** cartão com borda de alerta e a mensagem (ex.: "Este sistema não tem senha guardada"), botão "Fechar".
- **Mini-barra de gravação:** janela própria de 360x46, **sempre no topo** (acima de qualquer app), no topo e ao centro do monitor principal, sem tirar o foco do sistema testado e arrastável. Ponto vermelho pulsante + "Gravando" (ou "Pausado"/"Salvando"), tempo em mono, contador de telas (`aria-live="polite"`) e os botões "Pausar/Retomar" e "Parar". A pausa congela o relógio e a captura. Ao parar, o painel volta para a frente.
- **Como captura:** o Iter abre os executáveis na ordem, faz o login do usuário de teste (a senha vem do cofre e nunca passa pela IA) e fica observando. Quando a janela da frente muda para outro form (`Name`), tira o print da janela e lê a árvore da UI Automation. O controle em que o usuário clicou vem de um hook global do mouse, ligado só durante a gravação. Itens de menu do WinForms não têm `AutomationId`: o registro usa o texto. Ao parar, os apps abertos pelo Iter são fechados.

### 6.5 Criar fluxo (`EditorFluxo`)

Substitui o detalhe do sistema enquanto está aberto.

- **Cabeçalho:** botão "Voltar", campo "Nome do fluxo" e "Salvar fluxo" (primário). Texto de ajuda sobre como usar.
- **Paleta "Mapeamentos"** (coluna `flex: 1 1 240px`): um item por mapeamento com nome, nº de telas e o primeiro form. "Adicionar" coloca no quadro; o item também pode ser **arrastado** para o quadro. Quem já está no fluxo fica esmaecido ("No fluxo").
- **Quadro "Fluxo"** (`flex: 3 1 520px`, 480px de altura): React Flow com a mesma aparência do resto (grade de pontos, controles). Cada nó (`NoMapeamento`, 220px) mostra nome, nº de telas e o trajeto `PrimeiroForm -> UltimoForm`, com bolinha de **entrada à esquerda** e de **saída à direita**, e um X para tirar. Para ligar: arrastar da bolinha da direita de um até a da esquerda do outro. Seta 2px `#71717A`. Delete remove o nó ou a seta selecionados. Não aceita ligação de um nó nele mesmo nem seta repetida.
- **Salvar** exige nome, pelo menos 2 mapeamentos no quadro e pelo menos 1 ligação. O desenho (posições e setas) é guardado e reaparece ao abrir de novo.

### 6.6 Mapa do código (a voltar com a leitura do código)

O grafo de forms lido do código-fonte (Roslyn) e o painel de detalhe do form ainda existem como componentes (`GrafoNavegacao`, `NoForm`, `DetalheForm`), mas **não aparecem na tela** até a leitura do código estar ligada. Descrição para quando voltarem:

#### Card "Navegação entre forms" (`GrafoNavegacao`)

- Cabeçalho: título `h2` e legenda à direita (12px): linha contínua = "Lido do código"; linha tracejada = "Descoberto explorando".
- Área do grafo: **React Flow** (`@xyflow/react`), borda 1px `#F0F0F1`, raio 8px, fundo `--superficie-sutil` com grade de pontos (`Background` variante dots, espaçamento 16px, cor `--borda`). Com zoom, arrastar e controles do React Flow.
- Layout automático da esquerda para a direita (sugestão: `dagre` ou `elkjs`), começando em `LoginForm`.
- **Nó** (`NoForm`), 170–180×56px, raio 10px, padding `8px 12px`:
  - Nome do form em JetBrains Mono 12px/500 e descrição curta 11px `--texto-secundario`.
  - Normal: fundo branco, borda 1px `--borda-input`.
  - Descoberto explorando: borda 1px **tracejada** `#A1A1AA`.
  - Selecionado: fundo `--destaque-suave`, borda 2px `--destaque`, textos em `--destaque-texto`.
- **Aresta:** linha 2px `#71717A` com seta; tracejada (`5 4`) se descoberta explorando. A aresta que chega ao nó selecionado fica em `--destaque`, 2.5px.
- **Rótulo da aresta:** por onde se navega (11px `--texto-secundario`, fundo do grafo), ex.: "menu Atendimento", "menu Cadastros", ou o controle em mono (`btnChecklist`).
- Clicar num nó seleciona o form e atualiza o painel de detalhe.
- Acessibilidade: o grafo tem um resumo textual (`aria-label`) e a mesma informação está disponível no painel de detalhe.

#### Painel "Form selecionado" (`DetalheForm`)

Card com padding 24px, coluna com gap 20px:

1. **Identificação:** "Form selecionado" (12px `--texto-sutil`), nome do form em mono 15px/600 (quebra em qualquer ponto), origem (12px), ex.: "Lido de AtendimentoChecklistForm.Designer.cs".
2. **Propósito:** `h3` + parágrafo 14px com o resumo gerado pela IA.
3. **Pré-condição:** `h3` + caixa âmbar (fundo `#FEF3C7`, texto `#92400E`, raio 8px, padding `10px 12px`), ex.: "Exige um atendimento selecionado: o construtor recebe `atendimentoId`." Sem pré-condição: "Nenhuma pré-condição encontrada" em `--texto-sutil`.
4. **Caminho:** `h3` + lista numerada com os passos até a tela (ex.: Login → Menu Atendimento › Atendimentos → Selecionar um atendimento → Botão Checklist).
5. **Controles:** `h3` + tabela (rolagem horizontal se precisar) com colunas **AutomationId** (mono 12px), **Tipo** (`--texto-secundario`) e **Texto**. Controles de ação protegida (Salvar, Excluir, Confirmar) recebem a etiqueta "bloqueado na exploração" (pill 11px/600, fundo `#FEE2E2`, texto `#B91C1C`).
6. Botão `primario` largura total: "Testar um fluxo nesta tela" → vai para Executar com o pedido pré-preenchido mencionando o form.

Nenhum form selecionado: estado vazio "Selecione um form no mapa para ver os detalhes."

---

## 7. Tela "Histórico e trilhas"

**Objetivo:** ver resultados, diagnosticar falhas e repetir fluxos aprovados.

### 7.1 Cabeçalho

Sobretítulo "Resultados", título "Histórico e trilhas". À direita, filtros:

- **Status:** select (Todos, Passou, Falhou, Executando, Na fila).
- **Buscar pedido:** input `search` de 220px.

### 7.2 Card "Execuções" (`TabelaExecucoes`)

- Tabela com rolagem horizontal dentro do card (largura mínima 760px), ordenada da **mais recente para a mais antiga**.
- Cabeçalho: 12px/600 `--texto-secundario`, borda inferior `--borda`. Linhas: padding `14px 8px`, borda inferior `--borda-fraca`.

| Coluna | Alinhamento | Conteúdo |
| --- | --- | --- |
| # | esquerda | Número da execução, mono 12px `--texto-secundario` |
| Pedido | esquerda | Texto do pedido (14px), truncado em 2 linhas |
| Status | esquerda | `StatusBadge` |
| Passos | direita | Mono 12px: total, ou "6/7" se executando; "–" na fila |
| Duração | direita | Mono 12px "mm:ss"; "–" na fila |
| Início | esquerda | "Hoje, 10:42" / "Ontem, 17:12" / data, `--texto-secundario`, sem quebra |
| Ações | direita | Varia pelo status (abaixo) |

Ações por status:

- **Na fila:** botão `secundario` compacto (36px) "Remover da fila".
- **Executando:** link "Acompanhar" → tela Executar.
- **Passou:** links "Vídeo" · "Relatório", e opção "Salvar como trilha" se ainda não for trilha.
- **Falhou:** links "Vídeo" · "Ver falha" (abre o `PainelFalha` daquela execução). Linha com fundo `#FFFBFB`.

Clicar na linha abre o relatório completo da execução (a linha do tempo da tela Executar, em modo leitura, com vídeo).

Sem execuções: "Nenhuma execução ainda. Comece pela tela Executar."

### 7.3 Área inferior

Linha flex com quebra, gap 24px, dois cards de `flex: 1 1 360px`:

**`PainelFalha`** (card variante alerta):

- Cabeçalho: "Falha na execução #126" (`h2`) + badge de falha "Passo 6".
- Parágrafo explicando o que aconteceu, ex.: "Ao clicar em `btnSalvar`, o app exibiu a mensagem “Observação obrigatória” e a janela não fechou."
- Bloco esperado × obtido (mono 12px, fundo `--superficie-sutil`, borda `--borda`, raio 8px, padding 12px):
  - `esperado: AtendimentoChecklistForm fechado`
  - `obtido: MessageBox “Observação obrigatória”`
- Ações `secundario` compactas: "Ver print do passo" e "Abrir vídeo em 00:52" (o vídeo abre já no instante da falha).
- Aparece só quando há uma falha selecionada (ou a mais recente).

**`ListaTrilhas`**:

- Título "Trilhas salvas" + subtítulo "Fluxos aprovados que rodam de novo sem a IA" (13px).
- `TrilhaItem`: borda `--borda`, raio 10px, padding 14px; à esquerda o nome (14px/600) e "14 passos · da execução #127" (12px); à direita, botão `primario` compacto "Repetir".
- Repetir uma trilha cria uma nova execução, marcada como "trilha" na tabela.

---

## 8. Estados e comportamentos gerais

- **Ponte desconectada:** banner no topo do conteúdo (fundo `#FEE2E2`, texto `#991B1B`) "A ponte com o Windows não está respondendo." + botão "Reconectar". Ações que dependem da ponte ficam desabilitadas.
- **Carregando:** skeletons (blocos `#F4F4F5`) no formato do conteúdo, nunca spinner de tela cheia.
- **Erros de ação:** toast (`sonner`) no canto inferior direito.
- **Confirmações destrutivas:** sempre em `Dialog` (cancelar execução, remover da fila, excluir sistema).
- **Tempo real:** a tela Executar e a tabela do Histórico atualizam pelos eventos do núcleo (IPC), sem recarregar.
- **Movimento:** transições curtas (150ms) em hover e seleção; nada de animação decorativa; respeitar `prefers-reduced-motion`.
- **Teclado:** tudo navegável por Tab, foco sempre visível, `Enter` no campo de pedido com `Ctrl` executa o fluxo.

---

## 9. Acessibilidade (obrigatório)

- Elementos reais: `<button>`, `<a href>`, `<input>` + `<label>`. Nada de `onClick` em `div`/`span`.
- Status nunca só por cor: sempre texto no badge e ícone diferente no passo.
- Contraste mínimo 4.5:1 para texto (já garantido pelos tokens).
- `aria-current="page"` no item de menu ativo; `aria-pressed` no sistema selecionado; `aria-label` em botões só com ícone.
- Imagens de print com `alt` descritivo.
- Tabelas com `<th scope="col">`.
- Regiões com `aria-labelledby` apontando para o título do card.

---

## 10. Organização sugerida do código do painel

```
apps/painel/src/
├── app/
│   ├── AppShell.tsx
│   ├── Sidebar.tsx
│   └── rotas.tsx                # Executar (inicial), Sistemas, Mapa, Historico
├── telas/
│   ├── Executar/
│   │   ├── ExecutarTela.tsx
│   │   ├── CardPedido.tsx
│   │   ├── LinhaDoTempo.tsx
│   │   ├── PassoItem.tsx
│   │   ├── PreviaTela.tsx
│   │   └── RaciocinioAgente.tsx
│   ├── Sistemas/
│   │   ├── SistemasTela.tsx
│   │   ├── CardSistema.tsx
│   │   ├── FormDadosSistema.tsx
│   │   ├── FormCredenciais.tsx
│   │   └── CardMapeamento.tsx
│   ├── Mapa/
│   │   ├── MapaTela.tsx             # sistemas + detalhe
│   │   ├── DetalheSistema.tsx       # botões, mapeamentos, fluxos
│   │   ├── DialogoMapear.tsx
│   │   ├── SessaoGravacao.tsx
│   │   ├── ListaMapeamentos.tsx
│   │   ├── ListaFluxos.tsx
│   │   ├── EditorFluxo.tsx          # React Flow
│   │   ├── PrintMapeamento.tsx
│   │   └── (GrafoNavegacao, NoForm, DetalheForm: mapa do código, fora da tela por ora)
│   └── Historico/
│       ├── HistoricoTela.tsx
│       ├── TabelaExecucoes.tsx
│       ├── PainelFalha.tsx
│       └── ListaTrilhas.tsx
├── componentes/                 # compartilhados
│   ├── CabecalhoPagina.tsx
│   ├── StatusBadge.tsx
│   ├── IndicadorConclusao.tsx
│   ├── TextoMono.tsx
│   └── ui/                      # componentes do shadcn (button, input, select, dialog...)
└── estilos/
    └── globals.css              # tokens da seção 1 como variáveis CSS
```

### 10.1 Tipos usados pelas telas

Ficam em `packages/compartilhado` e são os mesmos que o núcleo envia pelo IPC.

```ts
export type StatusExecucao = 'na_fila' | 'executando' | 'passou' | 'falhou' | 'cancelada';
export type StatusPasso = 'pendente' | 'executando' | 'concluido' | 'falhou';
export type StatusMapeamento = 'nao_mapeado' | 'mapeando' | 'mapeado' | 'erro';
export type StatusPonte = 'conectada' | 'conectando' | 'desconectada';

export interface Sistema {
  id: string;
  nome: string;
  ambiente: 'homologacao';
  /** Abertos na ordem da lista; exatamente um é o principal. */
  executaveis: { caminho: string; principal: boolean }[];
  pastaCodigoFonte: string;
  pastaSaida: string;
  usuarioTeste: string;          // a senha nunca trafega para o painel
  statusMapeamento: StatusMapeamento;
  ultimoMapeamento?: string;     // ISO
}

export interface Passo {
  ordem: number;
  titulo: string;                // "Abrir checklist"
  detalhe: string;               // "AtendimentoChecklistForm aberto · AutomationId confirmado"
  ferramenta: 'abrirApp' | 'fazerLogin' | 'navegarPara' | 'clicar' | 'digitar' | 'lerTela';
  alvo?: string;                 // AutomationId
  status: StatusPasso;
  instanteMs?: number;           // desde o início da execução
  printUrl?: string;
  alvoRetangulo?: { x: number; y: number; largura: number; altura: number };
  raciocinio?: string;
}

export interface Execucao {
  id: number;
  sistemaId: string;
  pedido: string;
  status: StatusExecucao;
  inicio?: string;               // ISO
  duracaoMs?: number;
  passos: Passo[];
  totalPassosPrevisto?: number;
  videoUrl?: string;
  ehTrilha: boolean;
  falha?: { passo: number; descricao: string; esperado: string; obtido: string; instanteVideoMs: number };
}

export interface FormMapeado {
  nome: string;                  // "AtendimentoChecklistForm"
  descricaoCurta: string;        // "Checklist"
  arquivoOrigem: string;         // "AtendimentoChecklistForm.Designer.cs"
  proposito?: string;            // resumo da IA
  preCondicao?: string;
  caminho: string[];
  controles: { automationId: string; tipo: string; texto: string; protegido: boolean }[];
}

export interface NavegacaoForm {
  de: string;
  para: string;
  via: string;                   // "menu Atendimento" | "btnChecklist"
  origem: 'codigo' | 'exploracao';
}

export interface Trilha {
  id: string;
  nome: string;
  totalPassos: number;
  execucaoOrigemId: number;
}
```

---

## 11. Ordem sugerida de implementação

1. Tokens (`globals.css`), fontes locais e componentes do shadcn (`button`, `input`, `label`, `select`, `checkbox`, `textarea`, `card`, `badge`, `table`, `dialog`, `sonner`).
2. `AppShell`, `Sidebar`, `NavItem`, `CabecalhoPagina`, `StatusBadge`.
3. Tela **Sistemas** (é por onde o uso começa).
4. Tela **Executar**, com dados simulados primeiro; depois ligar aos eventos reais do núcleo.
5. Tela **Histórico e trilhas**.
6. Tela **Mapa de telas** com React Flow.
7. Estados vazios, de carregamento e de erro em todas as telas.