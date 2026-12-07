/**
 * Migrações em ordem. Cada uma roda uma vez (controle por PRAGMA user_version).
 * Nunca editar uma migração já aplicada: criar outra.
 * Listas (pré-condições, caminho, argumentos) ficam em colunas JSON.
 */
export const migracoes: string[] = [
  /* 1 — esquema inicial */ `
  CREATE TABLE sistemas (
    id                 INTEGER PRIMARY KEY,
    nome               TEXT NOT NULL,
    caminho_executavel TEXT NOT NULL,
    pasta_codigo       TEXT NOT NULL,
    ambiente           TEXT NOT NULL DEFAULT 'homologacao' CHECK (ambiente = 'homologacao'),
    usuario_login      TEXT NOT NULL,
    -- senha criptografada pelo safeStorage do Electron; nunca em texto puro
    senha_cifrada      BLOB,
    criado_em          TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE telas (
    id             INTEGER PRIMARY KEY,
    sistema_id     INTEGER NOT NULL REFERENCES sistemas(id) ON DELETE CASCADE,
    nome_classe    TEXT NOT NULL,
    automation_id  TEXT NOT NULL,
    titulo         TEXT,
    arquivo        TEXT NOT NULL,
    pre_condicoes  TEXT NOT NULL DEFAULT '[]',
    resumo         TEXT,
    UNIQUE (sistema_id, nome_classe)
  );

  CREATE TABLE controles (
    id                 INTEGER PRIMARY KEY,
    tela_id            INTEGER NOT NULL REFERENCES telas(id) ON DELETE CASCADE,
    automation_id      TEXT NOT NULL,
    tipo               TEXT NOT NULL,
    texto              TEXT,
    pai_automation_id  TEXT,
    UNIQUE (tela_id, automation_id)
  );

  CREATE TABLE navegacoes (
    id                      INTEGER PRIMARY KEY,
    tela_origem_id          INTEGER NOT NULL REFERENCES telas(id) ON DELETE CASCADE,
    tela_destino_id         INTEGER NOT NULL REFERENCES telas(id) ON DELETE CASCADE,
    controle_automation_id  TEXT,
    caminho                 TEXT NOT NULL DEFAULT '[]',
    metodo                  TEXT,
    origem                  TEXT NOT NULL CHECK (origem IN ('codigo', 'exploracao'))
  );
  CREATE INDEX ix_navegacoes_destino ON navegacoes(tela_destino_id);

  CREATE TABLE trilhas (
    id               INTEGER PRIMARY KEY,
    sistema_id       INTEGER NOT NULL REFERENCES sistemas(id) ON DELETE CASCADE,
    nome             TEXT NOT NULL,
    pedido_original  TEXT NOT NULL,
    passos           TEXT NOT NULL DEFAULT '[]',
    criada_em        TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE execucoes (
    id                 INTEGER PRIMARY KEY,
    sistema_id         INTEGER NOT NULL REFERENCES sistemas(id) ON DELETE CASCADE,
    pedido             TEXT NOT NULL,
    status             TEXT NOT NULL CHECK (status IN ('executando', 'aprovada', 'falhou', 'interrompida')),
    iniciada_em        TEXT NOT NULL DEFAULT (datetime('now')),
    finalizada_em      TEXT,
    caminho_video      TEXT,
    caminho_relatorio  TEXT,
    trilha_id          INTEGER REFERENCES trilhas(id) ON DELETE SET NULL
  );

  CREATE TABLE passos (
    id            INTEGER PRIMARY KEY,
    execucao_id   INTEGER NOT NULL REFERENCES execucoes(id) ON DELETE CASCADE,
    ordem         INTEGER NOT NULL,
    ferramenta    TEXT NOT NULL,
    argumentos    TEXT NOT NULL DEFAULT '{}',
    ok            INTEGER NOT NULL,
    resultado     TEXT,
    caminho_print TEXT,
    executado_em  TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (execucao_id, ordem)
  );
  `,
  /* 2 — vários executáveis por sistema (ordenados, um principal) */ `
  CREATE TABLE executaveis (
    id          INTEGER PRIMARY KEY,
    sistema_id  INTEGER NOT NULL REFERENCES sistemas(id) ON DELETE CASCADE,
    caminho     TEXT NOT NULL,
    principal   INTEGER NOT NULL DEFAULT 0 CHECK (principal IN (0, 1)),
    ordem       INTEGER NOT NULL,
    UNIQUE (sistema_id, ordem)
  );
  -- no máximo um principal por sistema
  CREATE UNIQUE INDEX ux_executaveis_principal ON executaveis(sistema_id) WHERE principal = 1;

  -- o executável único que já existia vira o principal
  INSERT INTO executaveis (sistema_id, caminho, principal, ordem)
    SELECT id, caminho_executavel, 1, 0 FROM sistemas;

  ALTER TABLE sistemas DROP COLUMN caminho_executavel;
  `,
  /* 3 — pasta onde ficam vídeos, prints e relatórios do sistema */ `
  ALTER TABLE sistemas ADD COLUMN pasta_saida TEXT NOT NULL DEFAULT '';
  `,
  /* 4 — mapeamentos (gravações) e fluxos montados à mão */ `
  CREATE TABLE mapeamentos (
    id          INTEGER PRIMARY KEY,
    sistema_id  INTEGER NOT NULL REFERENCES sistemas(id) ON DELETE CASCADE,
    nome        TEXT NOT NULL,
    -- pasta dos prints, relativa à pasta de dados: mapeamentos/<pasta>/<ordem>.png
    pasta       TEXT NOT NULL UNIQUE,
    criado_em   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    duracao_ms  INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE mapeamento_telas (
    id               INTEGER PRIMARY KEY,
    mapeamento_id    INTEGER NOT NULL REFERENCES mapeamentos(id) ON DELETE CASCADE,
    ordem            INTEGER NOT NULL,
    form             TEXT NOT NULL,
    titulo           TEXT NOT NULL,
    acao             TEXT NOT NULL,
    controle         TEXT,
    instante_ms      INTEGER NOT NULL,
    total_controles  INTEGER NOT NULL,
    -- árvore de controles da UI Automation naquele momento (JSON)
    arvore           TEXT NOT NULL,
    UNIQUE (mapeamento_id, ordem)
  );

  CREATE TABLE fluxos (
    id          INTEGER PRIMARY KEY,
    sistema_id  INTEGER NOT NULL REFERENCES sistemas(id) ON DELETE CASCADE,
    nome        TEXT NOT NULL,
    criado_em   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    -- {"nos":[{"mapeamentoId","x","y"}],"ligacoes":[{"de","para"}]}
    grafo       TEXT NOT NULL DEFAULT '{"nos":[],"ligacoes":[]}'
  );
  `,
  /* 5 — edição e teste de mapeamentos: cliques gravados, observação, arquivo do print e último teste */ `
  ALTER TABLE mapeamento_telas ADD COLUMN cliques TEXT;
  ALTER TABLE mapeamento_telas ADD COLUMN observacao TEXT NOT NULL DEFAULT '';
  -- nome do PNG na pasta do mapeamento; não depende mais da ordem, que agora pode mudar na edição
  ALTER TABLE mapeamento_telas ADD COLUMN arquivo TEXT;
  UPDATE mapeamento_telas SET arquivo = ordem || '.png';
  ALTER TABLE mapeamentos ADD COLUMN ultimo_teste TEXT;
  `,
];
