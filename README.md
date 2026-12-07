# Iter

Agente de testes com IA para apps desktop .NET (WinForms). Visão, arquitetura e decisões: [claude.md](claude.md).

## Estrutura

```
iter/
├── apps/painel/            # Electron + React (electron-vite)
├── packages/nucleo/        # agente, mapeamento, banco, gravação
├── packages/compartilhado/ # tipos TypeScript comuns (domínio + protocolo da ponte)
└── ponte/Iter.Ponte/       # C# .NET 10: Roslyn + FlaUI, JSON por stdin/stdout
```

## Primeiros passos (Windows)

Requisitos: Node.js 24 LTS, SDK do .NET 10, Git.

```powershell
# Na rede da empresa: o Node passa a confiar nos certificados do Windows
# (sem isso, o download do Electron, do FFmpeg e do SQLite falha com SELF_SIGNED_CERT_IN_CHAIN)
$env:NODE_USE_SYSTEM_CA = '1'

npm install
npm run build          # pacotes TS + ponte .NET
npm run ping-ponte -w @iter/nucleo   # testa Núcleo → Ponte
npm run dev            # abre o painel
```

O `better-sqlite3` é compilado para o Node. Antes de usar o banco dentro do Electron, rode `npm run rebuild -w @iter/painel`.

## Protocolo da ponte

Uma linha JSON por mensagem. O stdout é só do protocolo e os logs vão para o stderr.

```
→ {"id":1,"acao":"ping"}
← {"id":1,"ok":true,"dados":{"versao":"0.1.0","dotnet":".NET 10.0.8"}}
← {"id":2,"ok":false,"erro":"Ação desconhecida: xyz"}
```

Para criar uma ação nova, registre-a em [Despachante.cs](ponte/Iter.Ponte/Despachante.cs) e chame com `ponte.enviar('acao', {...})` no núcleo.
