const { contextBridge, ipcRenderer } = require('electron');

// Expõe apenas os métodos necessários ao renderer — sem acesso direto ao Node
contextBridge.exposeInMainWorld('electronAPI', {
  // Busca a lista de candidatos do processo principal
  getCandidates: () => ipcRenderer.invoke('get-candidates'),

  // Envia um voto ao processo principal para persistência
  confirmVote: (vote) => ipcRenderer.invoke('confirm-vote', vote),

  // Solicita os resultados agregados ao processo principal
  getResults: () => ipcRenderer.invoke('get-results'),
});
