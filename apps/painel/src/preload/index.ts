import { contextBridge, ipcRenderer } from 'electron';
import type { EstadoGravacao, EstadoTeste, Mapeamento } from '@iter/compartilhado';
import type { ApiIter } from './api.js';

const api: ApiIter = {
  pingPonte: () => ipcRenderer.invoke('ponte:ping'),
  listarSistemas: () => ipcRenderer.invoke('sistemas:listar'),
  salvarSistema: (sistema, senha) => ipcRenderer.invoke('sistemas:salvar', sistema, senha),
  listarMapeamentos: (sistemaId) => ipcRenderer.invoke('mapeamentos:listar', sistemaId),
  atualizarMapeamento: (id, edicao) => ipcRenderer.invoke('mapeamentos:atualizar', id, edicao),
  removerMapeamento: (sistemaId, id) => ipcRenderer.invoke('mapeamentos:remover', sistemaId, id),
  printDoMapeamento: (id, ordem) => ipcRenderer.invoke('mapeamentos:print', id, ordem),
  listarFluxos: (sistemaId) => ipcRenderer.invoke('fluxos:listar', sistemaId),
  salvarFluxo: (fluxo) => ipcRenderer.invoke('fluxos:salvar', fluxo),
  removerFluxo: (id) => ipcRenderer.invoke('fluxos:remover', id),
  estadoGravacao: () => ipcRenderer.invoke('gravacao:estado'),
  iniciarGravacao: (sistemaId, nome) => ipcRenderer.invoke('gravacao:iniciar', sistemaId, nome),
  alternarPausaGravacao: () => ipcRenderer.invoke('gravacao:pausa'),
  pararGravacao: () => ipcRenderer.invoke('gravacao:parar'),
  descartarGravacao: () => ipcRenderer.invoke('gravacao:descartar'),
  aoMudarGravacao: (callback) => {
    const ouvinte = (_e: unknown, estado: EstadoGravacao) => callback(estado);
    ipcRenderer.on('gravacao:estado', ouvinte);
    return () => ipcRenderer.removeListener('gravacao:estado', ouvinte);
  },
  aoSalvarGravacao: (callback) => {
    const ouvinte = (_e: unknown, salvo: Mapeamento | null) => callback(salvo);
    ipcRenderer.on('gravacao:salvo', ouvinte);
    return () => ipcRenderer.removeListener('gravacao:salvo', ouvinte);
  },
  estadoTeste: () => ipcRenderer.invoke('teste:estado'),
  iniciarTeste: (sistemaId, mapeamentoId) => ipcRenderer.invoke('teste:iniciar', sistemaId, mapeamentoId),
  cancelarTeste: () => ipcRenderer.invoke('teste:cancelar'),
  fecharTeste: () => ipcRenderer.invoke('teste:fechar'),
  aoMudarTeste: (callback) => {
    const ouvinte = (_e: unknown, estado: EstadoTeste) => callback(estado);
    ipcRenderer.on('teste:estado', ouvinte);
    return () => ipcRenderer.removeListener('teste:estado', ouvinte);
  },
  escolherCaminho: (opcoes) => ipcRenderer.invoke('dialogo:escolher', opcoes),
  escolherVarios: (opcoes) => ipcRenderer.invoke('dialogo:escolher-varios', opcoes),
  inspecionarCaminho: (caminho) => ipcRenderer.invoke('fs:inspecionar', caminho),
};

contextBridge.exposeInMainWorld('iter', api);
