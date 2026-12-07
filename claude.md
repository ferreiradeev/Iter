# Iter — agente de testes com IA para apps desktop .NET

## O que é

O Iter testa apps desktop .NET (WinForms) como uma pessoa faria. O usuário descreve um fluxo em linguagem natural ("abrir um atendimento, preencher o checklist e salvar") e o Iter faz login, navega até as telas, executa as ações, confere cada passo e entrega vídeo + relatório.

Funciona em três momentos:

1. **Configuração** — no painel, o usuário cadastra o sistema: executáveis (um ou mais), pasta do código-fonte, credenciais de login e ambiente.
2. **Mapeamento** ("treinamento") — o Iter lê o código-fonte C# e monta uma base de conhecimento por tela: controles, regras, pré-condições e o grafo de navegação (quem abre quem, e por onde). Não ajusta modelo nenhum: é uma base que a IA consulta.
3. **Execução** — o agente de IA recebe o pedido, consulta a base e executa passo a passo pela UI Automation, gravando a tela.

Fluxos que passam viram **trilhas**: scripts que rodam de novo sem a IA (rápidos, sem custo de API, ideais para regressão). Caminhos descobertos explorando são gravados no mapa.

## Ambiente

- **Tudo roda e é desenvolvido no Windows.** O app .NET, a UI Automation e a tela só existem lá.
- Ferramentas: VS Code (TypeScript + C# Dev Kit), Node.js LTS (com as ferramentas para módulos nativos), SDK do .NET (LTS), Git, Accessibility Insights for Windows ou FlaUInspect para inspecionar a árvore da UI Automation.
- Enquanto um teste roda, mouse e teclado são do agente: não usar a máquina.

## Arquitetura

Quatro peças na mesma máquina Windows:

| Peça | Responsabilidade | Tecnologia |
| --- | --- | --- |
| Painel | Cadastro de sistemas, pedidos de fluxo, resultados | Electron + React |
| Núcleo | Agente de IA, orquestração do mapeamento, gravação, banco | TypeScript (Node.js) |
| Ponte | Tudo que toca .NET/Windows: lê código C# e controla o app | C# (.NET) com Roslyn + FlaUI |
| Provedor de IA | Planeja e decide os passos | API com tool use, atrás da interface `ProvedorIA` |

Conexões:

- Painel → Núcleo: IPC do Electron.
- Núcleo → Ponte: processo filho aberto **uma vez** e mantido vivo, mensagens JSON por stdin/stdout (ex.: `{"acao":"clicar","alvo":"menuAtendimento"}` → `{"ok":true}`).
- Núcleo → IA: HTTP.
- Ponte → App .NET: UI Automation (FlaUI).

### Laço do agente

1. Recebe o pedido + o resumo das telas relevantes (do mapa).
2. Decide **um** passo e chama uma ferramenta: `navegarPara`, `clicar`, `digitar`, `lerTela`.
3. O núcleo executa pela ponte e devolve o estado atual da tela.
4. Repete até concluir, falhar ou atingir o limite de passos.

### Navegação até uma tela

1. Primeiro, pela descrição do usuário.
2. Se travar, o grafo do código indica o form pai e o caminho.
3. Último recurso: exploração com retrocesso (entra num form, procura, volta e tenta outro). Regras: clicar só em elementos de navegação (menus, botões que abrem telas), nunca em Salvar/Excluir/Confirmar; limite de profundidade e tentativas; tratar janelas inesperadas. Caminho descoberto é gravado no mapa.

### Mapeamento do código (WinForms)

- Forms são classes como `AtendimentoChecklistForm.cs` + `AtendimentoChecklistForm.Designer.cs`.
- O `Name` do form e de cada controle (no `.Designer.cs`) vira o `AutomationId` na UI Automation: é assim que se confirma que a tela certa abriu.
- Caminho: achar quem instancia o form (`new AtendimentoChecklistForm(` ou outro padrão de navegação do app) → método que faz isso (ex.: `menuChecklist_Click`) → item de menu/botão ligado a esse método no `.Designer.cs` → hierarquia (`DropDownItems.AddRange`).
- Limpar `&` dos textos de menu (`"&Atendimento"`) antes de comparar com a tela.
- Registrar pré-condições de cada form (ex.: construtor que exige `atendimentoId`).
- Ainda **não sabemos** como este app abre os forms (menu direto, botão em outra tela, serviço de navegação, menu vindo do banco). Isso deve ser descoberto lendo o código-fonte.

### Mapeamento por gravação supervisionada

Segunda fonte do mapa, na tela "Mapa de telas". A tela é por sistema: lista os sistemas cadastrados e, ao selecionar um, mostra os **mapeamentos** (gravações) dele e os **fluxos** montados à mão. Um **mapeamento** é uma gravação em que o usuário demonstra um caminho no sistema:

1. **Mapear:** no sistema selecionado, dá um nome ao mapeamento.
2. **Início:** o Iter abre os executáveis na ordem, faz o login (`fazerLogin`, senha só no núcleo) e entrega o controle ao usuário.
3. **Gravação:** o usuário usa o sistema. A cada tela nova (a janela da frente passa a ser outro form) o Iter captura o **print e a árvore da UI Automation** (o `Name` do form é o `AutomationId` e o nome da classe no código, então o casamento tela↔código é exato) e registra o controle em que o usuário clicou para chegar lá (hook global do mouse na ponte, ligado só durante a gravação). A **mini-barra** (janela própria, sempre no topo, sem tirar o foco do sistema) tem contador, Pausar e Parar.
4. **Salvar:** ao parar, os apps abertos pelo Iter são fechados e o mapeamento é salvo (telas, árvores e prints) no sistema.

**Editar um mapeamento:** muda o nome, o título, a ação e a observação de cada tela, a ordem e quais telas ficam. Print, árvore e `form` não mudam. Os cliques de uma tela removida passam para a próxima que fica, e o último teste é apagado (já não vale).

**Testar um mapeamento (isolado):** botão Testar na lista. O Iter abre o sistema, faz o login e **refaz sozinho todos os cliques gravados** de cada tela (a gravação guarda a sequência inteira, ex.: abrir o menu e depois o item), conferindo se o `form` esperado ficou na frente. Para no primeiro passo que falha, com a mensagem. O resultado fica guardado no mapeamento (`ultimo_teste`) e aparece por tela. Só clica no que foi gravado: se a gravação passou por Salvar/Excluir, o teste também clica (só homologação). **Limites:** o texto digitado pelo usuário não é gravado, então telas que dependem de preenchimento não chegam ao fim; gravações antigas só têm o último clique de cada tela. O controle é achado por `AutomationId` e, se não houver, pelo texto (menus do WinForms não têm id). Gravação e teste não rodam juntos (um mouse só).

**Criar fluxo:** o usuário liga mapeamentos que já existem, arrastando e ligando num grafo (React Flow), e salva o desenho como um **fluxo manual** do sistema.

Observações do WinForms descobertas na prática: itens de menu (`ToolStripMenuItem`) não expõem `AutomationId` na UI Automation, só o texto (o registro usa o texto, sem o `&`); menus suspensos e dicas são janelas sem id nem título e não contam como tela; o clique do login é um clique real do mouse, porque o `Invoke()` da UIA pode travar o app; a ponte precisa ser DPI-aware (manifesto) para as coordenadas e os prints saírem certos com escala de 125%/150%; com a tela do Windows bloqueada, cliques e prints não funcionam (print preto).

Estado atual: **real**, sem dados simulados. Prints ficam em `%APPDATA%\Iter\mapeamentos\<pasta>\<ordem>.png`; o resto fica nas tabelas `mapeamentos`, `mapeamento_telas` e `fluxos`. **Ainda não existe:** a curadoria (cruzar as telas com o código-fonte, com Roslyn + IA) e as dúvidas que a IA faria. Isso depende da leitura do código e do provedor de IA.

Testes: `testes/AppFalso` é um app WinForms mínimo (login `teste`/`123`, menu Atendimento > Checklist) para testar a ponte e a gravação sem o sistema real. `ITER_DADOS` e `ITER_PONTE` trocam a pasta de dados e o executável da ponte (usados em testes).

## Padrões de arquitetura interna

### 1. Hexagonal no núcleo (portas e adaptadores)

O núcleo (domínio + agente) não conhece tecnologia nenhuma: só interfaces. Cada tecnologia é um adaptador.

| Porta (interface) | Adaptador no MVP | Adaptador futuro / de teste |
| --- | --- | --- |
| `ProvedorIA` | API externa com tool use | Modelo local |
| `ControladorDeTela` | Ponte C# com FlaUI | Simulador falso (testes sem abrir o app) |
| `AnalisadorDeCodigo` | Ponte C# com Roslyn | Outra linguagem |
| `Gravador` | FFmpeg | Electron `desktopCapturer` |
| `Repositorio` | SQLite | Outro banco |
| `Cofre` | `safeStorage` do Electron | Gerenciador de credenciais do Windows |

Regra: o código de domínio nunca importa um adaptador diretamente. Os adaptadores são injetados na inicialização. O laço do agente deve ter testes com um `ControladorDeTela` falso.

### 2. Execução como máquina de estados

Estados: `NaFila → AbrindoApp → FazendoLogin → Executando → Concluida | Falhou | Cancelada`.

Cada passo é persistido assim que acontece (ferramenta, argumentos, resultado, print, horário). Disso derivam:
- o **relatório** (leitura do histórico);
- a **trilha** (mesma sequência de passos, repetida sem a IA);
- o **diagnóstico** (em qual passo e por que falhou).

### 3. Ponte com JSON-RPC 2.0

Protocolo entre núcleo e ponte: JSON-RPC 2.0 por stdio. C#: **StreamJsonRpc**. TypeScript: **vscode-jsonrpc**. Tipos das mensagens em `packages/compartilhado`.

### 4. Mapeamento em etapas, incremental

1. **Extrair** — Roslyn (na ponte) gera fatos brutos em JSON: forms, controles, quem abre quem.
2. **Montar** — o núcleo constrói o grafo de navegação.
3. **Enriquecer** — a IA escreve o resumo de cada tela (propósito, regras, pré-condições).
4. **Salvar** — com hash de cada arquivo; na próxima vez, só reprocessa forms cujos arquivos mudaram.

### 5. Regras de execução

- Uma execução por vez, com **fila** (só existe um mouse).
- **Ferramentas tipadas** com esquemas `zod`; as definições enviadas à IA são geradas a partir deles.
- **Camada de proteção:** no modo exploração, bloquear Salvar/Excluir/Confirmar; limite de passos e de tempo por execução.
- O núcleo roda num **`utilityProcess`** do Electron, para o painel não travar.
- Registrar cada chamada à IA com tokens e custo.

## Design system do painel

- **Componentes:** HeroUI v3 (`@heroui/react` + `@heroui/styles`) sobre Tailwind CSS v4. É React Aria por baixo, acessível por padrão, e não precisa de Provider. A API é composta (`Card.Header`, `Card.Content`) e os eventos de clique são `onPress`.
- **Tema:** variáveis do HeroUI sobrescritas em `apps/painel/src/renderer/src/estilos.css` (ex.: `--accent`). O escuro liga com a classe `dark` no `<html>` (`tema.ts`). O `dark:` do Tailwind segue a mesma classe.
- **Ícones:** `lucide-react`.
- **Grafo de navegação:** React Flow (`@xyflow/react`).
- **Alternativa considerada:** Fluent UI (visual nativo do Windows), descartada por ser menos flexível para dashboards.
- **Cores:** base neutra (cinzas) + uma cor de destaque verde-azulada (remete a "caminho").
- **Status, sempre com o mesmo significado:** verde = passou, vermelho = falhou, âmbar = executando, cinza = na fila. No HeroUI: `success`, `danger`, `warning`, `default`.
- **Tipografia:** Inter no texto; JetBrains Mono em logs e `AutomationId` (classe `font-mono`). As fontes são locais, via `@fontsource-variable`, porque a CSP bloqueia CDN.
- **Tema claro e escuro** desde o início.

### Telas principais

| Tela | Componente central |
| --- | --- |
| Sistemas | Lista e formulário de cadastro |
| Mapa | Grafo de telas (React Flow) + detalhe do form selecionado |
| Executar | Campo do pedido, linha do tempo dos passos ao vivo, vídeo ao final |
| Histórico e trilhas | Tabela de execuções com status e botão para repetir a trilha |

O componente mais importante é a **linha do tempo de passos**: cada passo com ícone, descrição, status e o print daquele momento.

## Stack

| Camada | Escolha |
| --- | --- |
| Painel | Electron + React, HeroUI v3 + Tailwind CSS v4, `lucide-react`, React Flow |
| Comunicação núcleo ↔ ponte | JSON-RPC 2.0 por stdio (vscode-jsonrpc + StreamJsonRpc) |
| Validação / ferramentas do agente | `zod` |
| Núcleo | TypeScript, Node.js LTS |
| Ponte | C# .NET, Roslyn (análise de código), FlaUI (UI Automation e mouse) |
| Banco | SQLite com `better-sqlite3`, em `%APPDATA%\Iter\iter.db` (`ITER_DADOS` troca a pasta, para testes) |
| Credenciais | `safeStorage` do Electron (criptografadas, nunca em texto puro). A senha só sai do banco por `obterCredenciais`, para o `fazerLogin` no núcleo; o painel só sabe se há senha (`temSenha`) |
| Gravação | FFmpeg via `ffmpeg-static`, disparado pelo núcleo com `spawn` |
| IA | API com tool use, atrás de `ProvedorIA` (trocável por modelo local) |
| Mouse (reserva) | `@nut-tree-fork/nut-js`, só se o movimento do FlaUI não ficar natural no vídeo |

### Gravação com FFmpeg (Windows)

- `-f gdigrab -framerate 30 -i desktop` (tela inteira) ou `-i "title=Nome da Janela"`.
- `-c:v libx264 -preset veryfast -pix_fmt yuv420p`.
- Encerrar escrevendo `q` no stdin, senão o `.mp4` corrompe.

## Estrutura do repositório

```
iter/
├── apps/painel/            # Electron + React
├── packages/nucleo/        # agente, mapeamento, banco, gravação
├── packages/compartilhado/ # tipos TypeScript comuns
└── ponte/Iter.Ponte/       # C# .NET: Roslyn + FlaUI
```

Tabelas principais: `sistemas`, `telas`, `controles`, `navegacoes`, `execucoes`, `passos`, `trilhas`. Vídeos, prints e relatórios ficam em pastas; o banco guarda o caminho.

## Regras importantes

- **A senha nunca passa pela IA.** `fazerLogin()` roda inteira no núcleo: detecta a tela de login pelo `AutomationId`, digita usuário e senha, clica em Entrar e espera o form principal. Credencial nunca aparece em logs nem em relatórios.
- **Um sistema pode ter vários executáveis** que precisam rodar juntos (ex.: um serviço e a tela principal). Eles abrem na ordem cadastrada, e um deles é o **principal**: a janela que o agente controla (login e menu). Banco: tabela `executaveis` (ordem, `principal`, no máximo um por sistema).
- **Testes sempre no banco de homologação**, nunca em produção (a automação grava dados de verdade).
- **Nada de código específico para um fluxo.** O agente tem que ser genérico.
- O login do app é uma tela própria com usuário e senha. Usar um usuário de teste com permissão para todas as telas testadas (o menu pode variar conforme a permissão).
- Módulos nativos (`better-sqlite3`, e o nut.js se entrar) precisam de `electron-rebuild` para a versão do Electron.
- Atenção à escala de tela do Windows (125%/150%): conferir se as coordenadas da UI Automation batem.
- Identificadores do domínio em português (ex.: `navegarPara`, `fazerLogin`, `ProvedorIA`, tabelas `sistemas`, `telas`).
- Registrar decisões importantes como ADR curto (decisão, por quê, alternativa descartada).

## Decisões registradas

| # | Decisão | Por quê | Alternativa descartada |
| --- | --- | --- | --- |
| 1 | Ponte em C# com Roslyn + FlaUI | Ler C# e controlar app .NET é mais confiável no próprio .NET | PowerShell ou regex em TypeScript |
| 2 | Ponte como processo filho com JSON por stdio | Simples e rápida numa única máquina | Servidor WebSocket remoto |
| 3 | Desenvolver e rodar tudo no Windows | O app, a UI Automation e a tela só existem lá | Fedora (VM) com ponte remota |
| 4 | IA atrás da interface `ProvedorIA` | Política sobre enviar código à API externa ainda pendente | Acoplar a um fornecedor |
| 5 | Senha só no núcleo, via `fazerLogin()` | A credencial nunca vai para a IA nem para logs | Deixar a IA digitar a senha |
| 6 | Testes sempre na homologação | A automação grava dados de verdade | Produção |
| 7 | Recorte enxuto, fluxos genéricos | O MVP prova o agente, não um script de uma tela | Fixar um fluxo |
| 8 | Arquitetura hexagonal no núcleo | Testar o agente sem o app e trocar tecnologias (ex.: IA) trocando só um adaptador | Núcleo chamando as tecnologias diretamente |
| 9 | Execução como máquina de estados com passos persistidos | Relatório, trilha e diagnóstico saem do mesmo histórico | Log solto em arquivo |
| 10 | JSON-RPC 2.0 entre núcleo e ponte | Padrão com bibliotecas prontas nos dois lados | Protocolo JSON próprio |
| 11 | HeroUI v3 + Tailwind v4 no painel (substitui shadcn/ui) | Biblioteca completa e consistente, com acessibilidade do React Aria, sem copiar componentes para o projeto | shadcn/ui, Fluent UI, Mantine |
| 12 | Mapeamento também por gravação supervisionada | Casar telas e código pelo `AutomationId` é exato, e o usuário esclarece o que o código não mostra | Só leitura do código, ou só prints para a IA interpretar |
| 13 | Mapeamento = uma gravação; fluxo = mapeamentos ligados à mão num grafo | O usuário conhece os caminhos do sistema e compõe fluxos maiores a partir de gravações curtas e reaproveitáveis | Uma gravação longa por fluxo, ou fluxos só inferidos pela IA |

## Escopo do MVP

- 1 sistema cadastrado, painel simples.
- Mapeamento pelo código-fonte e por **gravação supervisionada** (o usuário usa o app e o Iter cruza as telas com o código).
- Execução de fluxos genéricos descritos em linguagem natural, com vídeo e relatório.
- **Critério de pronto:** o agente executa 2 ou 3 fluxos diferentes escolhidos na hora, sem nenhum código específico de fluxo, e cada fluxo aprovado pode ser repetido como trilha.

## Pendências

- [ ] Verificar se a política da empresa permite enviar trechos do código para a API de IA.
- [ ] Testar se o movimento de mouse do FlaUI fica natural no vídeo.
- [ ] Ler o código-fonte do app para entender como ele abre os forms.
- [ ] Escolher 2 ou 3 fluxos para validar o MVP quando estiver pronto.

## Próximo passo

Criar o esqueleto do repositório (estrutura acima) e começar pelo mapeamento do código, que é a base de todo o resto.