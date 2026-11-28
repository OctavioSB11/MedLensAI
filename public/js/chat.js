/* ==========================================================================
   CONSULTÓRIO POR VOZ & CHAT MULTIMODAL DE SAÚDE (CHAT.JS)
   ========================================================================== */

function appendChatMessage(role, htmlText, rawSpeechText = '', providerLabel = '') {
  const area = document.getElementById('chatMessagesArea');
  if (!area) return;

  const msg = document.createElement('div');
  msg.className = `chat-msg ${role}`;

  const avatar = document.createElement('div');
  avatar.className = 'chat-avatar';
  avatar.innerText = role === 'user' ? 'VOCÊ' : 'IA';

  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble';
  bubble.innerHTML = htmlText.replace(/\n/g, '<br>');

  if (role === 'bot' && rawSpeechText) {
    const actions = document.createElement('div');
    actions.className = 'chat-bubble-actions';

    const btnSpeak = document.createElement('button');
    btnSpeak.className = 'a11y-btn';
    btnSpeak.innerHTML = `${getIcon('volume', 'ui-icon-sm')} Ouvir Resposta em Voz Neural`;
    btnSpeak.onclick = () => speakText(rawSpeechText);
    actions.appendChild(btnSpeak);

    if (providerLabel) {
      const badge = document.createElement('span');
      badge.className = 'chat-provider-badge';
      badge.innerText = providerLabel;
      actions.appendChild(badge);
    }

    bubble.appendChild(actions);
  }

  msg.appendChild(avatar);
  msg.appendChild(bubble);
  area.appendChild(msg);
  area.scrollTop = area.scrollHeight;
  return msg;
}

function appendTypingIndicator() {
  const area = document.getElementById('chatMessagesArea');
  if (!area) return null;

  const msg = document.createElement('div');
  msg.className = 'chat-msg bot';
  msg.id = 'chatTypingIndicator';

  const avatar = document.createElement('div');
  avatar.className = 'chat-avatar';
  avatar.innerText = 'IA';

  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble';
  bubble.innerHTML = `<span class="typing-dots"><span class="spinner"></span> Dra. Clara está analisando sua dúvida...</span>`;

  msg.appendChild(avatar);
  msg.appendChild(bubble);
  area.appendChild(msg);
  area.scrollTop = area.scrollHeight;
  return msg;
}

function clearChatHistory() {
  state.chatHistory = [];
  const area = document.getElementById('chatMessagesArea');
  if (area) area.innerHTML = '';
  appendChatMessage(
    'bot',
    'Histórico limpo! Pode me perguntar sobre qualquer medicamento, efeito colateral, resultado de exame, interação ou sobre a receita que você carregou.',
    'Histórico limpo! Pode me perguntar sobre qualquer medicamento, efeito colateral, resultado de exame, interação ou sobre a receita que você carregou.'
  );
}

function refreshChatQuickPrompts() {
  const container = document.getElementById('quickPromptsContainer');
  if (!container) return;

  const suggestions = [];

  if (state.activeDocContext?.medications?.length > 0) {
    const firstMedName = state.activeDocContext.medications[0].name
      .replace(/\s+\d+.*$/i, '')
      .trim();
    if (firstMedName) {
      suggestions.push({
        label: `O que é ${firstMedName}?`,
        prompt: `O que é e para que serve ${firstMedName}?`
      });
      suggestions.push({
        label: `Efeitos colaterais: ${firstMedName}`,
        prompt: `Quais são os efeitos colaterais de ${firstMedName}?`
      });
    }
    suggestions.push({
      label: 'Horários da receita',
      prompt: 'Quais são os horários e doses dos remédios da minha receita?'
    });
  } else if (state.activeDocContext?.biomarkers?.length > 0) {
    suggestions.push({
      label: 'O que deu alterado no exame?',
      prompt: 'O que deu alterado no meu exame e o que significa?'
    });
  }

  suggestions.push(
    { label: 'Para que serve Dipirona?', prompt: 'O que é Dipirona e quais os cuidados?' },
    { label: 'O que é Omeprazol?', prompt: 'O que é Omeprazol e como devo tomar?' },
    { label: 'O que significa TGO e TGP?', prompt: 'O que significa TGO e TGP no exame de sangue?' },
    { label: 'Esqueci a dose', prompt: 'Esqueci de tomar meu remédio no horário. O que devo fazer?' },
    { label: 'Dicas para Idosos', prompt: 'Como organizar os remédios de um idoso para evitar confusão?' }
  );

  container.innerHTML = '';
  suggestions.slice(0, 6).forEach((s) => {
    const btn = document.createElement('button');
    btn.className = 'chip-btn';
    btn.innerText = s.label;
    btn.onclick = () => sendQuickChat(s.prompt);
    container.appendChild(btn);
  });
}

function sendQuickChat(promptText) {
  const input = document.getElementById('chatInputText');
  if (input) {
    input.value = promptText;
    handleSendChatMessage();
  }
}

async function handleSendChatMessage(fromVoice = false) {
  const input = document.getElementById('chatInputText');
  const question = input.value.trim();
  if (!question) return;

  input.value = '';
  appendChatMessage(
    'user',
    fromVoice ? `${getIcon('mic', 'ui-icon-sm')} <em>(Voz Transcrita):</em> "${question}"` : question
  );

  const btn = document.getElementById('btnSendChat');
  btn.disabled = true;
  const typingEl = appendTypingIndicator();

  try {
    const result = await requestAssistantReply(question);
    if (typingEl) typingEl.remove();

    const reply = result.reply || 'Não foi possível gerar uma resposta agora.';
    state.chatHistory.push({ role: 'user', text: question });
    state.chatHistory.push({ role: 'assistant', text: reply });
    if (state.chatHistory.length > 20) {
      state.chatHistory = state.chatHistory.slice(-20);
    }

    appendChatMessage('bot', reply, reply, result.provider || 'MedLens AI');

    if (state.autoSpeak) {
      await speakText(reply);
    }
  } catch (err) {
    if (typingEl) typingEl.remove();
    appendChatMessage('bot', 'Desculpe, ocorreu um erro ao processar sua dúvida: ' + err.message);
  } finally {
    btn.disabled = false;
  }
}

async function requestAssistantReply(question) {
  const t0 = performance.now();
  const res = await fetch(`${state.gatewayUrl}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getCustomHeaders()
    },
    body: JSON.stringify({
      message: question,
      history: state.chatHistory,
      activeDocContext: state.activeDocContext,
      activeVisionContext: state.activeVisionContext
    })
  });

  const ms = Math.round(performance.now() - t0);
  const data = await res.json();

  if (!res.ok) {
    logTelemetry('ERROR', `POST /api/chat — HTTP ${res.status} (${ms}ms)`, data.error || '');
    throw new Error(data.error || `Erro HTTP ${res.status}`);
  }

  updateKpiStrip({ latencyMs: ms });
  logTelemetry(
    'SUCCESS',
    `POST /api/chat — 200 OK (${ms}ms)`,
    `Motor: ${data.provider || 'MedLens'} | Intent: ${data.intent || 'general'}`
  );

  return data;
}

window.refreshChatQuickPrompts = refreshChatQuickPrompts;
