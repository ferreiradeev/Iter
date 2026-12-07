import { Modal } from '@heroui/react';
import type { ReactNode } from 'react';
import { Botao } from './Button';

interface DialogoProps {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  children: ReactNode;
  rotuloConfirmar: string;
  aoConfirmar: () => void;
  rotuloCancelar?: string;
}

/** Confirmação de ação destrutiva (design_telas.md, seção 8). */
export function DialogoConfirmacao({
  aberto,
  aoFechar,
  titulo,
  children,
  rotuloConfirmar,
  aoConfirmar,
  rotuloCancelar = 'Voltar',
}: DialogoProps) {
  return (
    <Modal.Backdrop isOpen={aberto} onOpenChange={(abrir) => !abrir && aoFechar()}>
      <Modal.Container>
        <Modal.Dialog aria-label={titulo} className="rounded-xl border border-borda bg-superficie p-5 shadow-none">
          <Modal.Heading className="text-[15px] font-semibold text-texto">{titulo}</Modal.Heading>
          <Modal.Body className="mt-2 text-sm text-texto-secundario">{children}</Modal.Body>
          <Modal.Footer className="mt-6 flex justify-end gap-3">
            <Botao onPress={aoFechar}>{rotuloCancelar}</Botao>
            <Botao
              variante="perigo"
              onPress={() => {
                aoConfirmar();
                aoFechar();
              }}
            >
              {rotuloConfirmar}
            </Botao>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
