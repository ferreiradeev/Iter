using System.Text;
using Iter.Ponte;

// O stdout é só do protocolo. Qualquer Console.WriteLine perdido vai para o stderr (log).
var saidaProtocolo = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)) { AutoFlush = true };
Console.SetOut(Console.Error);
// detectEncodingFromByteOrderMarks descarta um BOM eventual no começo do stdin.
using var entrada = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false), detectEncodingFromByteOrderMarks: true);

using var sessao = new Sessao();
var despachante = new Despachante(sessao);
Console.Error.WriteLine("Iter.Ponte pronta.");

string? linha;
while ((linha = entrada.ReadLine()) is not null)
{
    if (string.IsNullOrWhiteSpace(linha)) continue;
    var resposta = despachante.Processar(linha);
    saidaProtocolo.WriteLine(resposta);
}
