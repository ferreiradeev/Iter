import { useEffect, useState } from 'react';
import { Modal } from '@heroui/react';
import type { Sistema } from '@iter/compartilhado';
import { Botao } from '../../componentes/ui/Button';
import { CampoTexto } from '../../componentes/ui/campos';
import { useGravacao } from '../../app/GravacaoContext';
import { usePonte } from '../../app/PonteContext';

interface Props {
  sistema: Sistema;
  aberto: boolean;
  aoFechar: () => void;
}

/** Nome do mapeamento antes de começar a gravar. O sistema é o que está selecionado no Mapa. */
export function DialogoMapear({ sistema, aberto, aoFechar }: Props) {
  const { iniciar } = useGravacao();
  const { status: statusPonte } = usePonte();
  const [nome, setNome] = useState('');

  useEffect(() => {
    if (aberto) setNome('');
  }, [aberto]);

  const impedimento = !sistema.temSenha
    ? 'Este sistema não tem senha guardada. Cadastre a senha na tela Sistemas.'
    : statusPonte === 'desconectada'
      ? 'A ponte com o Windows não está respondendo.'
      : undefined;

  const qtd = sistema.executaveis.length;

  function comecar() {
    if (impedimento || !nome.trim()) return;
    // O andamento e os erros aparecem no cartão da gravação, na própria tela.
    iniciar(sistema.id, nome).catch(() => undefined);
    aoFechar();
  }

  return (
    <Modal.Backdrop isOpen={aberto} onOpenChange={(abrir) => !abrir && aoFechar()}>
      <Modal.Container>
        <Modal.Dialog
          aria-label="Mapear um fluxo"
          className="w-full max-w-lg rounded-xl border border-borda bg-superficie p-5 shadow-none"
        >
          <Modal.Heading className="text-[15px] font-semibold text-texto">Mapear {sistema.nome}</Modal.Heading>
          <Modal.Body className="mt-3 flex flex-col gap-4">
            <CampoTexto
              rotulo="Nome do mapeamento"
              placeholder="Ex.: Abrir um atendimento"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && comecar()}
            />

            <div className="rounded-lg bg-superficie-sutil p-3 text-xs text-texto-secundario">
              <p className="mb-1 font-semibold text-texto-forte-2">Como funciona</p>
              <ol className="list-decimal space-y-0.5 pl-4">
                <li>
                  O Iter abre {qtd === 1 ? 'o executável' : `os ${qtd} executáveis`} e faz o login com o usuário de
                  teste. A senha não passa pela IA.
                </li>
                <li>
                  Você usa o sistema normalmente. Cada tela nova é capturada, com o print, os controles e o botão em
                  que você clicou.
                </li>
                <li>Para terminar, clique em Parar na mini-barra que fica no topo da tela.</li>
                <li>O mapeamento fica salvo neste sistema e pode ser ligado a outros em um fluxo.</li>
              </ol>
              <p className="mt-2">Mouse e teclado ficam com você durante a gravação. Os apps abertos são fechados ao parar.</p>
            </div>

            {impedimento && (
              <p role="alert" className="text-xs text-falhou-texto">
                {impedimento}
              </p>
            )}
          </Modal.Body>
          <Modal.Footer className="mt-5 flex justify-end gap-3">
            <Botao onPress={aoFechar}>Cancelar</Botao>
            <Botao variante="primario" isDisabled={Boolean(impedimento) || !nome.trim()} onPress={comecar}>
              Iniciar gravação
            </Botao>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
