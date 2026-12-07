using System.Collections.Concurrent;
using System.Diagnostics;
using System.Drawing.Imaging;
using System.Text.Json.Nodes;
using FlaUI.Core;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Capturing;
using FlaUI.Core.Definitions;
using FlaUI.UIA3;

namespace Iter.Ponte;

/// <summary>Apps abertos pelo Iter e acesso à UI Automation. Uma instância por ponte.</summary>
public sealed class Sessao : IDisposable
{
    private const int MaxNos = 600;
    private const int MaxProfundidade = 12;

    private readonly UIA3Automation _automacao = new();
    private readonly ConcurrentDictionary<int, Application> _apps = new();
    private ObservadorDeCliques? _observador;

    /// <summary>Abre o executável. Se ele tiver janela, espera aparecer (serviços podem não ter).</summary>
    public object AbrirApp(string caminho, int esperaMs)
    {
        if (!File.Exists(caminho)) throw new FileNotFoundException($"Executável não encontrado: {caminho}");

        var info = new ProcessStartInfo(caminho)
        {
            UseShellExecute = false,
            WorkingDirectory = Path.GetDirectoryName(caminho) ?? "",
            // Serviços escrevem log no console: sem isso o texto cairia no stdout da ponte, que é o canal do protocolo.
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        var processo = Process.Start(info) ?? throw new InvalidOperationException($"Não consegui abrir {caminho}");
        processo.OutputDataReceived += (_, _) => { };
        processo.ErrorDataReceived += (_, _) => { };
        processo.BeginOutputReadLine();
        processo.BeginErrorReadLine();
        var app = Application.Attach(processo);
        _apps[app.ProcessId] = app;

        var limite = DateTime.UtcNow.AddMilliseconds(esperaMs);
        Window? janela = null;
        while (DateTime.UtcNow < limite && !app.HasExited)
        {
            janela = JanelaAtual(app.ProcessId);
            if (janela is not null) break;
            Thread.Sleep(200);
        }

        return new { pid = app.ProcessId, temJanela = janela is not null, janela = janela is null ? null : Resumo(janela) };
    }

    public void FecharApp(int pid)
    {
        if (!_apps.TryRemove(pid, out var app)) return;
        if (!app.HasExited) app.Close();
        if (!app.HasExited) app.Kill();
        app.Dispose();
    }

    /// <summary>Print da janela do processo + árvore de controles. O print vai para um arquivo PNG.</summary>
    public object Capturar(int pid, string arquivoPng) =>
        ComRepeticao(() => CapturarUmaVez(pid, arquivoPng));

    private object CapturarUmaVez(int pid, string arquivoPng)
    {
        var janela = JanelaAtual(pid) ?? throw new InvalidOperationException($"O processo {pid} não tem janela visível.");

        Directory.CreateDirectory(Path.GetDirectoryName(arquivoPng) ?? ".");
        janela.SetForeground();
        Thread.Sleep(300); // o print é uma cópia da região da tela: a janela precisa estar na frente e desenhada
        using (var imagem = Capture.Element(janela))
            imagem.Bitmap.Save(arquivoPng, ImageFormat.Png);

        int contados = 0;
        var arvore = Montar(janela, 0, ref contados);
        return new
        {
            pid,
            form = Chave(janela),
            titulo = Nome(janela),
            arquivoPng,
            totalControles = contados,
            arvore,
        };
    }

    /// <summary>Diagnóstico: janelas de topo do processo, visíveis ou não.</summary>
    public object Janelas(int pid) => JanelasDeTopo()
        .Where(f => Seguro(() => f.Properties.ProcessId.ValueOrDefault == pid))
        .Select(f => new { form = Id(f), titulo = Nome(f), foraDaTela = f.Properties.IsOffscreen.ValueOrDefault })
        .ToArray();

    /// <summary>
    /// Janela mais à frente entre as dos apps abertos pelo Iter (ordem Z), ou null se nenhuma estiver visível.
    /// Serve para perceber quando o usuário passou para outra tela.
    /// </summary>
    public object? JanelaEmFoco()
    {
        var pids = _apps.Keys.ToHashSet();
        foreach (var filho in JanelasDeTopo())
        {
            var achou = Seguro(() =>
                pids.Contains(filho.Properties.ProcessId.ValueOrDefault) && EhJanelaDeTela(filho));
            if (!achou) continue;
            return Seguro(() => (object?)new { pid = filho.Properties.ProcessId.ValueOrDefault, form = Chave(filho), titulo = Nome(filho) });
        }
        return null;
    }

    /// <summary>
    /// Clica no controle do app com o mouse de verdade. Procura em todas as janelas do processo (menus suspensos
    /// são janelas à parte), primeiro por AutomationId e depois pelo nome. Espera o controle aparecer.
    /// </summary>
    public object ClicarElemento(int pid, string automationId, string nome, int esperaMs)
    {
        var limite = DateTime.UtcNow.AddMilliseconds(esperaMs);
        while (true)
        {
            var alvo = ProcurarControle(pid, automationId, nome);
            if (alvo is not null)
            {
                alvo.Click();
                return new { clicou = true, automationId = Id(alvo), nome = Nome(alvo) };
            }
            if (DateTime.UtcNow >= limite)
            {
                var descricao = string.IsNullOrEmpty(nome) ? automationId : nome;
                throw new InvalidOperationException($"Não achei o controle \"{descricao}\" na tela.");
            }
            Thread.Sleep(300);
        }
    }

    private AutomationElement? ProcurarControle(int pid, string automationId, string nome)
    {
        var janelas = JanelasDeTopo().Where(j => Seguro(() => j.Properties.ProcessId.ValueOrDefault == pid)).ToList();
        foreach (var janela in janelas)
        {
            if (automationId.Length > 0)
            {
                var porId = Seguro(() => janela.FindAllDescendants(c => c.ByAutomationId(automationId)))?.FirstOrDefault(Visivel);
                if (porId is not null) return porId;
            }
            if (nome.Length > 0)
            {
                var porNome = Seguro(() => janela.FindAllDescendants(c => c.ByName(nome)))?.FirstOrDefault(Visivel);
                if (porNome is not null) return porNome;
            }
        }
        return null;
    }

    private static bool Visivel(AutomationElement e) => !Seguro(() => e.Properties.IsOffscreen.ValueOrDefault);

    public object IniciarObservacao()
    {
        _observador ??= new ObservadorDeCliques(_automacao, () => _apps.Keys.ToHashSet());
        _observador.Iniciar();
        return new { };
    }

    public object PararObservacao()
    {
        _observador?.Parar();
        return new { };
    }

    public object LerCliques() => _observador?.Ler() ?? [];

    /// <summary>Janela de topo do processo que está mais à frente (ordem Z da área de trabalho).</summary>
    public Window? JanelaAtual(int pid)
    {
        foreach (var filho in JanelasDeTopo())
        {
            if (!Seguro(() => filho.Properties.ProcessId.ValueOrDefault == pid && EhJanelaDeTela(filho))) continue;
            return filho.AsWindow();
        }
        return null;
    }

    /// <summary>
    /// Preenche usuário e senha na janela atual do processo e clica em Entrar.
    /// Heurística genérica: campo de senha = Edit com IsPassword; usuário = Edit de texto anterior a ele;
    /// botão = AutomationId/nome com entrar, login ou ok. Os ids podem ser forçados.
    /// A senha só existe aqui dentro: nunca é registrada.
    /// </summary>
    public object FazerLogin(int pid, string usuario, string senha, string? usuarioId, string? senhaId, string? botaoId, int esperaMs)
    {
        // Sistemas grandes mostram uma tela de abertura antes do login: espera aparecer uma janela com campo de senha.
        Window? janela = null;
        AutomationElement[] campos = [];
        var prazo = DateTime.UtcNow.AddMilliseconds(Math.Max(esperaMs, 60_000));
        while (true)
        {
            janela = JanelaAtual(pid);
            if (janela is not null)
            {
                campos = Descendentes(janela, ControlType.Edit);
                if (senhaId is not null ? campos.Any(c => Id(c) == senhaId) : campos.Any(c => c.Properties.IsPassword.ValueOrDefault)) break;
            }
            if (DateTime.UtcNow >= prazo) break;
            Thread.Sleep(500);
        }
        if (janela is null) throw new InvalidOperationException("Não há janela de login visível.");
        var formLogin = Chave(janela);

        var campoSenha = (senhaId is not null
                ? campos.FirstOrDefault(c => Id(c) == senhaId)
                : campos.FirstOrDefault(c => c.Properties.IsPassword.ValueOrDefault))
            ?? throw new InvalidOperationException($"Não achei o campo de senha na tela {formLogin}.");
        var campoUsuario = (usuarioId is not null
                ? campos.FirstOrDefault(c => Id(c) == usuarioId)
                : campos.TakeWhile(c => c != campoSenha).LastOrDefault(c => !c.Properties.IsPassword.ValueOrDefault)
                  ?? campos.FirstOrDefault(c => !c.Properties.IsPassword.ValueOrDefault))
            ?? throw new InvalidOperationException($"Não achei o campo de usuário na tela {formLogin}.");

        var botoes = Descendentes(janela, ControlType.Button);
        var botao = (botaoId is not null
                ? botoes.FirstOrDefault(b => Id(b) == botaoId)
                : botoes.FirstOrDefault(b => PareceEntrar(b)))
            ?? throw new InvalidOperationException($"Não achei o botão de entrar na tela {formLogin}.");

        campoUsuario.AsTextBox().Text = usuario;
        campoSenha.AsTextBox().Text = senha;
        botao.Click(); // clique real do mouse: o Invoke da UIA fica esperando o handler e pode travar o app

        // Deu certo quando a janela da frente deixa de ser a do login.
        var limite = DateTime.UtcNow.AddMilliseconds(esperaMs);
        while (DateTime.UtcNow < limite)
        {
            Thread.Sleep(250);
            var atual = JanelaAtual(pid);
            if (atual is not null && Chave(atual) != formLogin)
                return new { entrou = true, form = Chave(atual), titulo = Nome(atual) };
        }
        throw new InvalidOperationException("O login não saiu da tela de login (usuário ou senha inválidos?).");
    }

    private static bool PareceEntrar(AutomationElement botao)
    {
        var texto = (Id(botao) + " " + Nome(botao)).ToLowerInvariant();
        return texto.Contains("entrar") || texto.Contains("login") || texto.Contains("logar") || texto.Contains("ok");
    }

    /// <summary>Procura um controle na janela por AutomationId ou por tipo.</summary>
    public static AutomationElement[] Descendentes(Window janela, ControlType tipo) =>
        janela.FindAllDescendants(c => c.ByControlType(tipo));

    /// <summary>
    /// Janela de uma tela de verdade: visível e com id ou título. Menus suspensos, dicas e outras janelas
    /// auxiliares do WinForms não têm nenhum dos dois e não podem ser tratadas como tela.
    /// </summary>
    private static bool EhJanelaDeTela(AutomationElement janela)
    {
        if (Seguro(() => janela.Properties.IsOffscreen.ValueOrDefault)) return false;
        return Id(janela).Length > 0 || Nome(janela).Length > 0;
    }

    private static object Resumo(Window janela) => new { form = Chave(janela), titulo = Nome(janela) };

    // Nem todo elemento suporta todas as propriedades da UIA (o acesso direto lança exceção): leitura sempre tolerante.
    private static string Id(AutomationElement e) => Seguro(() => e.Properties.AutomationId.ValueOrDefault ?? "") ?? "";
    private static string Nome(AutomationElement e) => Seguro(() => e.Properties.Name.ValueOrDefault ?? "") ?? "";

    /// <summary>
    /// A UIA falha (COMException, "element not available", "event unable to invoke subscribers") quando a janela
    /// some ou muda no meio da leitura. Isso é normal numa troca de tela: trata como "não deu para ler agora".
    /// </summary>
    private static T? Seguro<T>(Func<T> leitura)
    {
        try { return leitura(); }
        catch (Exception e) when (e is System.Runtime.InteropServices.COMException or FlaUI.Core.Exceptions.FlaUIException or InvalidOperationException or TimeoutException)
        { return default; }
    }

    private AutomationElement[] JanelasDeTopo() => Seguro(() => _automacao.GetDesktop().FindAllChildren()) ?? [];

    /// <summary>Repete uma leitura que falha por a tela estar em transição, até 5 vezes.</summary>
    private static T ComRepeticao<T>(Func<T> acao)
    {
        for (var tentativa = 1; ; tentativa++)
        {
            try { return acao(); }
            catch (Exception e) when (tentativa < 5 && e is System.Runtime.InteropServices.COMException or FlaUI.Core.Exceptions.FlaUIException or InvalidOperationException)
            { Thread.Sleep(600); }
        }
    }
    /// <summary>Identifica a tela: o AutomationId (o Name do form) ou, se não houver, o título.</summary>
    private static string Chave(AutomationElement e) => Id(e) is { Length: > 0 } id ? id : Nome(e);

    private static JsonObject Montar(AutomationElement elemento, int nivel, ref int contados)
    {
        contados++;
        var prop = elemento.Properties;
        var retangulo = prop.BoundingRectangle.ValueOrDefault;
        var no = new JsonObject
        {
            ["tipo"] = elemento.ControlType.ToString(),
            ["automationId"] = prop.AutomationId.ValueOrDefault ?? "",
            ["nome"] = prop.Name.ValueOrDefault ?? "",
            ["habilitado"] = prop.IsEnabled.ValueOrDefault,
            ["x"] = (int)retangulo.X,
            ["y"] = (int)retangulo.Y,
            ["largura"] = (int)retangulo.Width,
            ["altura"] = (int)retangulo.Height,
        };
        if (prop.IsPassword.ValueOrDefault) no["senha"] = true;

        if (nivel >= MaxProfundidade) return no;
        var filhos = new JsonArray();
        foreach (var filho in Seguro(() => elemento.FindAllChildren()) ?? [])
        {
            if (contados >= MaxNos) break;
            try { filhos.Add(Montar(filho, nivel + 1, ref contados)); }
            catch (System.Runtime.InteropServices.COMException) { /* controle sumiu durante a leitura: pula */ }
        }
        if (filhos.Count > 0) no["filhos"] = filhos;
        return no;
    }

    public void Dispose()
    {
        foreach (var pid in _apps.Keys.ToList()) FecharApp(pid);
        _observador?.Dispose();
        _automacao.Dispose();
    }
}
