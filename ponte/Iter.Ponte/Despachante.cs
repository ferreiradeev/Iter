using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Unicode;

namespace Iter.Ponte;

/// <summary>
/// Lê um pedido JSON ({"id":1,"acao":"ping",...}) e devolve a resposta
/// ({"id":1,"ok":true,"dados":...} ou {"id":1,"ok":false,"erro":"..."}).
/// </summary>
public sealed class Despachante
{
    private static readonly JsonSerializerOptions OpcoesJson = new(JsonSerializerDefaults.Web)
    {
        Encoder = JavaScriptEncoder.Create(UnicodeRanges.All),
    };

    private readonly Dictionary<string, Func<JsonObject, object?>> _acoes;

    private readonly Sessao _sessao;

    public Despachante(Sessao sessao)
    {
        _sessao = sessao;
        _acoes = new(StringComparer.Ordinal)
        {
            ["abrirApp"] = p => _sessao.AbrirApp(Texto(p, "caminho"), Inteiro(p, "esperaMs", 15000)),
            ["fecharApp"] = p =>
            {
                _sessao.FecharApp(Inteiro(p, "pid"));
                return new { };
            },
            ["fazerLogin"] = p => _sessao.FazerLogin(
                Inteiro(p, "pid"), Texto(p, "usuario"), Texto(p, "senha"),
                p["usuarioId"]?.GetValue<string>(), p["senhaId"]?.GetValue<string>(), p["botaoId"]?.GetValue<string>(),
                Inteiro(p, "esperaMs", 60000)),
            ["clicarElemento"] = p => _sessao.ClicarElemento(
                Inteiro(p, "pid"), p["automationId"]?.GetValue<string>() ?? "", p["nome"]?.GetValue<string>() ?? "",
                Inteiro(p, "esperaMs", 10000)),
            ["janelaEmFoco"] = _ => _sessao.JanelaEmFoco(),
            ["observarCliques"] = _ => _sessao.IniciarObservacao(),
            ["pararCliques"] = _ => _sessao.PararObservacao(),
            ["lerCliques"] = _ => _sessao.LerCliques(),
            ["janelas"] = p => _sessao.Janelas(Inteiro(p, "pid")),
            ["capturar"] = p => _sessao.Capturar(Inteiro(p, "pid"), Texto(p, "arquivoPng")),
            ["ping"] = _ => new
            {
                versao = Assembly.GetExecutingAssembly().GetName().Version?.ToString(3) ?? "0.0.0",
                dotnet = RuntimeInformation.FrameworkDescription,
            },
        };
    }

    private static string Texto(JsonObject p, string nome) =>
        p[nome]?.GetValue<string>() ?? throw new InvalidOperationException($"Falta o parâmetro \"{nome}\".");

    private static int Inteiro(JsonObject p, string nome, int? padrao = null) =>
        p[nome]?.GetValue<int>() ?? padrao ?? throw new InvalidOperationException($"Falta o parâmetro \"{nome}\".");

    public string Processar(string linha)
    {
        int id = 0;
        try
        {
            var pedido = JsonNode.Parse(linha)?.AsObject()
                ?? throw new InvalidOperationException("Pedido vazio.");
            id = pedido["id"]?.GetValue<int>() ?? 0;
            var acao = pedido["acao"]?.GetValue<string>()
                ?? throw new InvalidOperationException("Pedido sem \"acao\".");

            if (!_acoes.TryGetValue(acao, out var executar))
                throw new InvalidOperationException($"Ação desconhecida: {acao}");

            return JsonSerializer.Serialize(new { id, ok = true, dados = executar(pedido) }, OpcoesJson);
        }
        catch (Exception erro)
        {
            Console.Error.WriteLine(erro);
            return JsonSerializer.Serialize(new { id, ok = false, erro = erro.Message }, OpcoesJson);
        }
    }
}
