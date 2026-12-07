/** Teste rápido do canal Núcleo → Ponte: `npm run ping-ponte -w @iter/nucleo` (depois de `npm run build`). */
import { resolve } from 'node:path';
import { ClientePonte, caminhoPonteDesenvolvimento } from '../ponte/clientePonte.js';

const raiz = resolve(import.meta.dirname, '../../../..');
const ponte = new ClientePonte({ comando: caminhoPonteDesenvolvimento(raiz) });

try {
  console.log('ping →', await ponte.ping());
} finally {
  ponte.encerrar();
}
