/* ==========================================================================
   CONSULTÓRIO POR VOZ & CHAT MULTIMODAL DE SAÚDE (CHAT.JS)
   ========================================================================== */

function appendChatMessage(role, htmlText, rawSpeechText = '') {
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
    btnSpeak.innerText = '🔊 Ouvir Resposta em Voz Neural';
    btnSpeak.onclick = () => speakText(rawSpeechText);
    actions.appendChild(btnSpeak);
    bubble.appendChild(actions);
  }

  msg.appendChild(avatar);
  msg.appendChild(bubble);
  area.appendChild(msg);
  area.scrollTop = area.scrollHeight;
}

function clearChatHistory() {
  const area = document.getElementById('chatMessagesArea');
  if (area) area.innerHTML = '';
  appendChatMessage(
    'bot',
    'Histórico limpo! Como posso ajudar você hoje com suas receitas, exames ou medicamentos?',
    'Histórico limpo! Como posso ajudar você hoje com suas receitas, exames ou medicamentos?'
  );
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
  appendChatMessage('user', fromVoice ? `🎙️ <em>(Voz Transcrita):</em> "${question}"` : question);

  const btn = document.getElementById('btnSendChat');
  btn.disabled = true;

  try {
    const reply = await generateAssistantReply(question);
    appendChatMessage('bot', reply, reply);
    if (state.autoSpeak) {
      await speakText(reply);
    }
  } catch (err) {
    appendChatMessage('bot', 'Desculpe, ocorreu um erro ao processar sua dúvida: ' + err.message);
  } finally {
    btn.disabled = false;
  }
}

async function generateAssistantReply(question) {
  const apiKey = state.geminiKey || document.getElementById('cfgGeminiKey')?.value.trim();
  const contextStr = state.activeDocContext
    ? `Contexto do documento médico ativo do paciente: ${JSON.stringify(state.activeDocContext)}`
    : 'O paciente ainda não anexou um documento específico.';

  if (apiKey) {
    try {
      const model = document.getElementById('cfgGeminiModel')?.value || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const prompt = `Você é a Dra. Clara (MedLens AI), uma assistente virtual de saúde acessível e acolhedora (Projeto Integrador Microsoft AI-900).
Responda à dúvida do paciente em português claro, acolhedor, sem jargões difíceis, em no máximo 3 a 4 frases diretas (pois seu texto será transformado em voz pelo Azure Neural TTS). Sempre lembre de confirmar condutas críticas com o médico.
${contextStr}

Pergunta do paciente: ${question}`;

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }]
        })
      });
      const data = await res.json();
      if (res.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
        return data.candidates[0].content.parts[0].text.trim();
      }
    } catch (e) {
      console.warn('Fallback clínico local acionado:', e);
    }
  }

  const q = question.toLowerCase();
  if (q.includes('losartana') || q.includes('amoxicilina')) {
    return 'A Losartana e a Amoxicilina não possuem interação perigosa direta entre si e podem ser tomadas no mesmo dia conforme a receita médica. Tome a Losartana todos os dias pela manhã para controlar a pressão, e mantenha a Amoxicilina rigorosamente de 8 em 8 horas até completar os 7 dias.';
  }
  if (q.includes('glicose') || q.includes('118') || q.includes('açúcar')) {
    return 'Uma glicose em jejum de 118 miligramas por decilitro está um pouco acima do limite normal de 99, indicando uma faixa de atenção chamada pré-diabetes. Reduzir açúcares, massas brancas e fazer caminhadas regulares ajuda muito a normalizar esse valor, sempre com acompanhamento médico.';
  }
  if (q.includes('esqueci') || q.includes('atrasei') || q.includes('horário')) {
    return 'Se você esqueceu uma dose do medicamento e ainda está longe do próximo horário, tome assim que lembrar. Porém, se já estiver quase na hora da próxima dose, pule a esquecida e siga o horário normal: nunca tome dois comprimidos juntos para compensar!';
  }
  if (q.includes('idoso') || q.includes('organizar') || q.includes('confusão')) {
    return 'Para organizar os remédios de pessoas idosas com segurança, separe as caixas por cores ou etiquetas grandes de Sol para a manhã e Lua para a noite. Usar um porta-comprimidos semanal e deixar os alertas de voz do MedLens AI ligados evita esquecimentos e doses repetidas.';
  }
  if (state.activeDocContext) {
    return `Com base no seu documento (${state.activeDocContext.title}): ${state.activeDocContext.simpleSummary}`;
  }
  return 'Para sua segurança no uso de medicamentos, tome os comprimidos sempre com água, respeite os intervalos da receita médica e nunca interrompa um antibiótico antes do prazo. Se quiser uma análise personalizada, envie a foto de uma receita ou exame na Aba 1!';
}
