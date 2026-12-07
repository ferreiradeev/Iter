using System.Collections.Concurrent;
using System.Runtime.InteropServices;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Definitions;
using FlaUI.UIA3;

namespace Iter.Ponte;

/// <summary>
/// Registra os cliques esquerdos do usuário e descobre em qual controle de qual form ele clicou.
/// Usa um hook global do mouse (só observa: não altera nem bloqueia nada). O hook roda ANTES do clique
/// chegar ao app, então o controle é resolvido ali mesmo: depois do clique ele pode já ter sumido
/// (botão que fecha a tela, item de menu).
/// </summary>
public sealed class ObservadorDeCliques : IDisposable
{
    public sealed record Clique(long Quando, int Pid, string Form, string Tipo, string AutomationId, string Nome);

    private const int WH_MOUSE_LL = 14;
    private const int WM_LBUTTONDOWN = 0x0201;
    private const uint WM_QUIT = 0x0012;

    private delegate nint ProcHook(int codigo, nint wParam, nint lParam);

    private readonly UIA3Automation _automacao;
    private readonly Func<IReadOnlySet<int>> _pidsObservados;
    private readonly ConcurrentQueue<Clique> _resolvidos = new();
    private readonly ProcHook _proc;
    private Thread? _threadHook;
    private uint _idThreadHook;
    private nint _hook;

    public ObservadorDeCliques(UIA3Automation automacao, Func<IReadOnlySet<int>> pidsObservados)
    {
        _automacao = automacao;
        _pidsObservados = pidsObservados;
        _proc = Callback; // referência fixa: o delegate não pode ser coletado enquanto o hook existe
    }

    public bool Ativo => _threadHook is not null;

    public void Iniciar()
    {
        if (Ativo) return;
        var pronto = new ManualResetEventSlim();
        _threadHook = new Thread(() =>
        {
            _idThreadHook = GetCurrentThreadId();
            _hook = SetWindowsHookEx(WH_MOUSE_LL, _proc, GetModuleHandle(null), 0);
            pronto.Set();
            // O hook de baixo nível só funciona em thread com laço de mensagens.
            while (GetMessage(out var mensagem, 0, 0, 0) > 0)
            {
                TranslateMessage(ref mensagem);
                DispatchMessage(ref mensagem);
            }
            if (_hook != 0) UnhookWindowsHookEx(_hook);
        })
        { IsBackground = true, Name = "iter-hook-mouse" };
        _threadHook.Start();
        pronto.Wait();
        if (_hook == 0) throw new InvalidOperationException("Não consegui observar o mouse (SetWindowsHookEx falhou).");

    }

    /// <summary>Desliga o hook do mouse: ele só deve existir enquanto o usuário está gravando.</summary>
    public void Parar()
    {
        if (!Ativo) return;
        if (_idThreadHook != 0) PostThreadMessage(_idThreadHook, WM_QUIT, 0, 0);
        _threadHook?.Join(2000);
        _threadHook = null;
        _idThreadHook = 0;
        _hook = 0;
        while (_resolvidos.TryDequeue(out _)) { }
    }

    /// <summary>Cliques ainda não lidos, do mais antigo ao mais novo.</summary>
    public Clique[] Ler()
    {
        var lista = new List<Clique>();
        while (_resolvidos.TryDequeue(out var c)) lista.Add(c);
        return lista.ToArray();
    }

    private nint Callback(int codigo, nint wParam, nint lParam)
    {
        if (codigo >= 0 && wParam == WM_LBUTTONDOWN)
        {
            try
            {
                var dados = Marshal.PtrToStructure<DadosMouse>(lParam);
                Registrar(dados.X, dados.Y);
            }
            catch (Exception erro)
            {
                // O controle pode não ser legível (janela fechando, sem UIA). O clique do usuário segue normal.
                Console.Error.WriteLine($"[cliques] não consegui ler o controle clicado: {erro.Message}");
            }
        }
        return CallNextHookEx(_hook, codigo, wParam, lParam);
    }

    private void Registrar(int x, int y)
    {
        // Filtro barato: só vale o clique numa janela de um app aberto pelo Iter.
        var janela = WindowFromPoint(new Ponto { X = x, Y = y });
        if (janela == 0) return;
        GetWindowThreadProcessId(janela, out var pidJanela);
        if (!_pidsObservados().Contains((int)pidJanela)) return;

        var elemento = _automacao.FromPoint(new System.Drawing.Point(x, y));
        if (elemento is null) return;

        // Folhas como o texto dentro de um botão não têm id: sobe até achar o controle que tem.
        var alvo = elemento;
        for (var i = 0; i < 4 && string.IsNullOrEmpty(alvo.Properties.AutomationId.ValueOrDefault)
                                 && string.IsNullOrEmpty(alvo.Properties.Name.ValueOrDefault); i++)
            alvo = alvo.Parent ?? alvo;

        _resolvidos.Enqueue(new Clique(
            Environment.TickCount64, (int)pidJanela, FormDe(elemento),
            alvo.ControlType.ToString(),
            alvo.Properties.AutomationId.ValueOrDefault ?? "",
            alvo.Properties.Name.ValueOrDefault ?? ""));
    }

    private static string FormDe(AutomationElement elemento)
    {
        var atual = elemento;
        for (var i = 0; i < 20 && atual is not null; i++, atual = atual.Parent)
            if (atual.ControlType == ControlType.Window)
                return atual.Properties.AutomationId.ValueOrDefault ?? "";
        return "";
    }

    public void Dispose() => Parar();

    [StructLayout(LayoutKind.Sequential)]
    private struct DadosMouse
    {
        public int X;
        public int Y;
        public uint Dados;
        public uint Flags;
        public uint Tempo;
        public nint Extra;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Ponto
    {
        public int X;
        public int Y;
    }

    [DllImport("user32.dll")]
    private static extern nint WindowFromPoint(Ponto ponto);

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(nint janela, out uint pid);

    [StructLayout(LayoutKind.Sequential)]
    private struct Mensagem
    {
        public nint Janela;
        public uint Id;
        public nint WParam;
        public nint LParam;
        public uint Tempo;
        public int X;
        public int Y;
    }

    [DllImport("user32.dll", SetLastError = true)]
    private static extern nint SetWindowsHookEx(int tipo, ProcHook proc, nint modulo, uint idThread);

    [DllImport("user32.dll")]
    private static extern bool UnhookWindowsHookEx(nint hook);

    [DllImport("user32.dll")]
    private static extern nint CallNextHookEx(nint hook, int codigo, nint wParam, nint lParam);

    [DllImport("user32.dll")]
    private static extern int GetMessage(out Mensagem mensagem, nint janela, uint min, uint max);

    [DllImport("user32.dll")]
    private static extern bool TranslateMessage(ref Mensagem mensagem);

    [DllImport("user32.dll")]
    private static extern nint DispatchMessage(ref Mensagem mensagem);

    [DllImport("user32.dll")]
    private static extern bool PostThreadMessage(uint idThread, uint mensagem, nint wParam, nint lParam);

    [DllImport("kernel32.dll")]
    private static extern uint GetCurrentThreadId();

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]
    private static extern nint GetModuleHandle(string? nome);
}
