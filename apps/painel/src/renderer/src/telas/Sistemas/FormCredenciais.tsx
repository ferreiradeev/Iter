import { Lock } from 'lucide-react';
import { Card } from '../../componentes/Card';
import { Botao } from '../../componentes/ui/Button';
import { CampoTexto } from '../../componentes/ui/campos';

/** Valor fixo mostrado no lugar da senha salva: ela nunca volta para o painel. */
export const SENHA_MASCARADA = '••••••••';

interface Props {
  usuario: string;
  senha: string;
  aoMudarUsuario: (valor: string) => void;
  aoMudarSenha: (valor: string) => void;
  aoTestarLogin: () => void;
  aoSalvar: () => void;
  testarLoginDesabilitado: boolean;
  salvando: boolean;
}

export function FormCredenciais({
  usuario,
  senha,
  aoMudarUsuario,
  aoMudarSenha,
  aoTestarLogin,
  aoSalvar,
  testarLoginDesabilitado,
  salvando,
}: Props) {
  return (
    <Card titulo="Credenciais de login">
      <p className="-mt-2 flex items-center gap-2 text-xs text-texto-secundario">
        <Lock size={14} className="text-passou-icone" aria-hidden />
        Criptografadas no Windows. A senha nunca é enviada à IA.
      </p>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        <CampoTexto
          rotulo="Usuário de teste"
          autoComplete="off"
          value={usuario}
          onChange={(e) => aoMudarUsuario(e.target.value)}
        />
        <CampoTexto
          rotulo="Senha"
          type="password"
          autoComplete="new-password"
          value={senha}
          // Com a senha mascarada, o foco seleciona tudo: digitar substitui o valor.
          onFocus={(e) => senha === SENHA_MASCARADA && e.target.select()}
          onChange={(e) => aoMudarSenha(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap justify-end gap-3">
        <Botao isDisabled={testarLoginDesabilitado} onPress={aoTestarLogin}>
          Testar login
        </Botao>
        <Botao variante="primario" isPending={salvando} onPress={aoSalvar}>
          Salvar sistema
        </Botao>
      </div>
    </Card>
  );
}
