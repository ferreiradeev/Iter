import type { Sistema } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { CampoCaminho, CampoSelect, CampoTexto } from '../../componentes/ui/campos';
import { ListaExecutaveis } from './ListaExecutaveis';

export interface ErrosSistema {
  nome?: string;
  pastaCodigoFonte?: string;
  /** Erro da lista de executáveis como um todo. */
  executaveis?: string;
  /** Erro de cada executável, pelo índice na lista. */
  executaveisPorLinha?: Record<number, string>;
}

interface Props {
  valor: Sistema;
  erros: ErrosSistema;
  aoMudar: (parcial: Partial<Sistema>) => void;
}

export function FormDadosSistema({ valor, erros, aoMudar }: Props) {
  async function procurarPasta() {
    const escolhido = await window.iter.escolherCaminho({
      tipo: 'pasta',
      titulo: 'Escolha a pasta do código-fonte',
    });
    if (escolhido) aoMudar({ pastaCodigoFonte: escolhido });
  }

  return (
    <Card titulo="Dados do sistema">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        <CampoTexto
          rotulo="Nome"
          value={valor.nome}
          erro={erros.nome}
          onChange={(e) => aoMudar({ nome: e.target.value })}
        />
        <CampoSelect rotulo="Ambiente" value={valor.ambiente} onChange={() => undefined}>
          <option value="homologacao">Homologação</option>
        </CampoSelect>
      </div>

      <ListaExecutaveis
        executaveis={valor.executaveis}
        erroGeral={erros.executaveis}
        errosPorLinha={erros.executaveisPorLinha}
        aoMudar={(executaveis) => aoMudar({ executaveis })}
      />

      <CampoCaminho
        rotulo="Pasta do código-fonte"
        value={valor.pastaCodigoFonte}
        erro={erros.pastaCodigoFonte}
        onChange={(e) => aoMudar({ pastaCodigoFonte: e.target.value })}
        aoProcurar={() => void procurarPasta()}
      />
      <CampoTexto
        rotulo="Pasta de vídeos e relatórios"
        mono
        value={valor.pastaSaida}
        onChange={(e) => aoMudar({ pastaSaida: e.target.value })}
      />
    </Card>
  );
}
