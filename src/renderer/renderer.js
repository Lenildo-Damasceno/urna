document.addEventListener('DOMContentLoaded', async () => {

  // ─── Constantes ────────────────────────────────────────────────────────────
  const VOTE_DIGITS = 2; // Número de dígitos para vereador

  // Estados possíveis da urna
  const STATE = { START: 'START', VOTING: 'VOTING', BLANK: 'BLANK', NULLED: 'NULLED', CONFIRMED: 'CONFIRMED' };

  // ─── Referências ao DOM ────────────────────────────────────────────────────
  const screens = {
    initial:   document.getElementById('initial-screen'),
    candidate: document.getElementById('candidate-screen'),
    blank:     document.getElementById('blank-screen'),
    nulled:    document.getElementById('null-screen'),
    end:       document.getElementById('end-screen'),
    results:   document.getElementById('results-screen'),
  };

  const candidateInfo = {
    name:  document.getElementById('candidate-name'),
    party: document.getElementById('candidate-party'),
    photo: document.getElementById('candidate-photo'),
  };

  const num1             = document.getElementById('num-1');
  const num2             = document.getElementById('num-2');
  const resultsOutput    = document.getElementById('results-output');
  const errorToast       = document.getElementById('error-toast');
  const numericKeys      = document.querySelectorAll('.numeric-keys .key-btn');
  const btnBranco        = document.getElementById('btn-branco');
  const btnCorrige       = document.getElementById('btn-corrige');
  const btnConfirma      = document.getElementById('btn-confirma');
  const btnResults       = document.getElementById('btn-results');
  const btnCloseResults  = document.getElementById('btn-close-results');

  // ─── Estado da urna ────────────────────────────────────────────────────────
  let currentVote  = '';
  let currentState = STATE.START;
  let candidates   = {}; // Preenchido via IPC ao iniciar

  // ─── Utilitários ───────────────────────────────────────────────────────────

  // Mostra apenas a tela solicitada, escondendo as demais
  function showScreen(name) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[name]?.classList.add('active');
  }

  // Exibe mensagem de erro inline por 3 segundos (substitui alert())
  function showError(msg) {
    errorToast.textContent = msg;
    errorToast.classList.remove('hidden');
    setTimeout(() => errorToast.classList.add('hidden'), 3000);
  }

  // Verifica se a API do preload está disponível
  function apiAvailable(method) {
    return window.electronAPI && typeof window.electronAPI[method] === 'function';
  }

  // ─── Reset ─────────────────────────────────────────────────────────────────

  // Volta a urna ao estado inicial
  function resetUrna() {
    currentVote  = '';
    currentState = STATE.START;
    num1.innerText = '';
    num2.innerText = '';
    candidateInfo.name.innerText  = '---';
    candidateInfo.party.innerText = '---';
    candidateInfo.photo.src       = '';
    candidateInfo.photo.classList.remove('visible');
    showScreen('initial');
  }

  // ─── Lógica de votação ─────────────────────────────────────────────────────

  // Atualiza a tela do candidato após digitar os dígitos completos
  function updateCandidateScreen() {
    if (currentVote.length < VOTE_DIGITS) return;

    const candidate = candidates[currentVote];

    if (candidate) {
      // Candidato válido encontrado
      currentState = STATE.VOTING;
      candidateInfo.name.innerText  = candidate.name;
      candidateInfo.party.innerText = candidate.party;

      if (candidate.photo) {
        candidateInfo.photo.src = candidate.photo;
        candidateInfo.photo.classList.add('visible');
      }
    } else {
      // Número não corresponde a nenhum candidato → voto nulo
      currentState = STATE.NULLED;
      showScreen('nulled');
    }
  }

  // Exibe a tela de FIM e reseta após 3 segundos
  function finishVote() {
    currentState = STATE.CONFIRMED;
    showScreen('end');
    setTimeout(resetUrna, 3000);
  }

  // ─── Handlers de eventos ───────────────────────────────────────────────────

  // Tecla numérica pressionada
  function handleNumericKey(e) {
    if (currentState === STATE.CONFIRMED || currentState === STATE.BLANK) return;
    if (currentVote.length >= VOTE_DIGITS) return;

    currentVote += e.target.dataset.key;

    // Primeira tecla: transita para a tela de candidato
    if (currentState === STATE.START) {
      showScreen('candidate');
      currentState = STATE.VOTING;
    }

    // Atualiza os boxes de dígito na tela
    num1.innerText = currentVote[0] || '';
    num2.innerText = currentVote[1] || '';

    // Verifica candidato ao completar os dígitos
    if (currentVote.length === VOTE_DIGITS) updateCandidateScreen();
  }

  // Botão BRANCO
  function handleBranco() {
    if (currentState !== STATE.START) return;
    currentState = STATE.BLANK;
    showScreen('blank');
  }

  // Botão CORRIGE — reseta a urna
  function handleCorrige() {
    resetUrna();
  }

  // Botão CONFIRMA — envia voto ao processo principal via IPC
  async function handleConfirma() {
    let votePayload = null;

    if (currentState === STATE.BLANK) {
      votePayload = { candidate: 'BRANCO', details: null };
    } else if (currentState === STATE.NULLED) {
      votePayload = { candidate: `NULO (${currentVote})`, details: null };
    } else if (currentState === STATE.VOTING && currentVote.length === VOTE_DIGITS) {
      votePayload = { candidate: currentVote, details: candidates[currentVote] };
    } else {
      return; // Estado inválido para confirmar
    }

    if (!apiAvailable('confirmVote')) {
      showError('Erro de comunicação com o sistema.');
      return;
    }

    try {
      const result = await window.electronAPI.confirmVote(votePayload);
      if (result.success) {
        finishVote();
      } else {
        showError(result.message || 'Erro ao registrar voto.');
      }
    } catch (err) {
      console.error('Erro ao confirmar voto:', err);
      showError('Erro grave de comunicação. Veja o console.');
    }
  }

  // Botão RESULTADOS — busca e exibe resultados agregados
  async function handleResults() {
    if (!apiAvailable('getResults')) {
      showError('Função de resultados não disponível.');
      return;
    }

    try {
      const res = await window.electronAPI.getResults();

      if (!res?.success) {
        showError(res?.message || 'Falha ao obter resultados.');
        return;
      }

      const entries    = Object.entries(res.totals || {});
      const totalVotes = res.totalVotes || 0;

      let out = `Total de votos: ${totalVotes}\n\n`;
      out += entries.length === 0
        ? 'Nenhum voto registrado.'
        : entries.map(([c, n]) => `${c}: ${n}`).join('\n');

      resultsOutput.innerText = out;
      showScreen('results');
    } catch (err) {
      console.error('Erro ao obter resultados:', err);
      showError('Erro ao obter resultados.');
    }
  }

  // ─── Registro de eventos ───────────────────────────────────────────────────
  numericKeys.forEach(k => k.addEventListener('click', handleNumericKey));
  btnBranco.addEventListener('click', handleBranco);
  btnCorrige.addEventListener('click', handleCorrige);
  btnConfirma.addEventListener('click', handleConfirma);
  btnResults.addEventListener('click', handleResults);
  btnCloseResults.addEventListener('click', resetUrna);

  // ─── Inicialização ─────────────────────────────────────────────────────────

  // Carrega candidatos do processo principal via IPC
  if (apiAvailable('getCandidates')) {
    try {
      const res = await window.electronAPI.getCandidates();
      if (res?.success) candidates = res.candidates;
    } catch (err) {
      console.error('Erro ao carregar candidatos:', err);
    }
  }

  resetUrna();
});
