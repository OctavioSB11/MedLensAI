/* ==========================================================================
   SERVIÇOS DE VOZ: AZURE NEURAL TTS & GRAVADOR MICROFONE WAV PCM (SPEECH.JS)
   ========================================================================== */

async function speakText(textToRead) {
  if (!textToRead || !String(textToRead).trim()) return;

  const cleanText = String(textToRead)
    .replace(/[*#_`~>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const voice = document.getElementById('voiceSelectQuick')?.value || 'pt-BR-FranciscaNeural';
  const rate = document.getElementById('voiceRateQuick')?.value || '0%';

  const bar = document.getElementById('globalTtsBar');
  const titleEl = document.getElementById('ttsStatusTitle');
  const subEl = document.getElementById('ttsStatusSubtitle');
  const player = document.getElementById('globalAudioPlayer');

  bar.classList.add('visible');
  titleEl.innerText = 'Sintetizando voz neural no Azure Speech...';
  subEl.innerText = `${voice} (Velocidade: ${rate})`;

  try {
    const t0 = performance.now();
    const res = await fetch(`${state.gatewayUrl}/speech/text-to-speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getCustomHeaders()
      },
      body: JSON.stringify({
        text: cleanText,
        voice,
        locale: 'pt-BR',
        rate
      })
    });

    const ms = Math.round(performance.now() - t0);

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || `HTTP ${res.status}`);
    }

    const audioBlob = await res.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    player.src = audioUrl;
    await player.play();

    titleEl.innerText = 'Reproduzindo Voz Neural Azure AI Speech';
    logTelemetry(
      'SUCCESS',
      `POST /api/speech/text-to-speech — 200 OK (${ms}ms)`,
      `Voz: ${voice} | Rate: ${rate} | Tamanho: ${(audioBlob.size / 1024).toFixed(1)} KB`
    );
  } catch (err) {
    logTelemetry('ERROR', 'Falha no Azure TTS — Acionando Web Speech Nativo', err.message);
    titleEl.innerText = 'Reproduzindo via Voz Nativa do Navegador (Fallback)';
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = 'pt-BR';
      window.speechSynthesis.speak(utter);
    }
  }
}

function stopGlobalAudio() {
  const player = document.getElementById('globalAudioPlayer');
  if (player) player.pause();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  document.getElementById('globalTtsBar')?.classList.remove('visible');
}

async function toggleMicrophoneRecording() {
  if (state.isRecording) {
    await stopMicrophoneAndTranscribe();
  } else {
    await startMicrophoneRecording();
  }
}

async function startMicrophoneRecording() {
  const btn = document.getElementById('btnMicRecord');
  const statusText = document.getElementById('micStatusText');
  const timerEl = document.getElementById('micTimerDisplay');

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    state.mediaStream = stream;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    state.audioContext = new AudioCtx();
    state.recordingSampleRate = state.audioContext.sampleRate;
    state.recordedBuffers = [];

    const source = state.audioContext.createMediaStreamSource(stream);
    const processor = state.audioContext.createScriptProcessor(4096, 1, 1);

    processor.onaudioprocess = (e) => {
      if (!state.isRecording) return;
      const channelData = e.inputBuffer.getChannelData(0);
      state.recordedBuffers.push(new Float32Array(channelData));
    };

    source.connect(processor);
    processor.connect(state.audioContext.destination);
    state.scriptProcessor = processor;

    state.isRecording = true;
    state.recordingStartTime = Date.now();
    btn.classList.add('recording');
    btn.innerHTML = getIcon('stop', 'ui-icon-lg');
    statusText.innerText = 'Gravando sua voz... Clique novamente para encerrar e transcrever no Azure Speech.';

    state.recordingTimerInterval = setInterval(() => {
      const sec = Math.floor((Date.now() - state.recordingStartTime) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      timerEl.innerText = `${mm}:${ss}`;
    }, 300);
  } catch (err) {
    statusText.innerText = 'Permissão de microfone negada ou indisponível: ' + err.message;
    logTelemetry('ERROR', 'Acesso ao microfone', err.message);
  }
}

async function stopMicrophoneAndTranscribe() {
  const btn = document.getElementById('btnMicRecord');
  const statusText = document.getElementById('micStatusText');

  state.isRecording = false;
  clearInterval(state.recordingTimerInterval);
  btn.classList.remove('recording');
  btn.innerHTML = getIcon('mic', 'ui-icon-lg');

  if (state.scriptProcessor) state.scriptProcessor.disconnect();
  if (state.mediaStream) state.mediaStream.getTracks().forEach((t) => t.stop());
  if (state.audioContext) await state.audioContext.close().catch(() => {});

  const wavBlob = encodeWAV(state.recordedBuffers, state.recordingSampleRate);
  const wavFile = new File([wavBlob], 'gravacao_paciente.wav', { type: 'audio/wav' });

  statusText.innerText = 'Enviando áudio WAV para Azure Fast Transcription...';
  await transcribeAudioFileAndAsk(wavFile);
}

function encodeWAV(buffers, sampleRate) {
  let totalLength = 0;
  for (const b of buffers) totalLength += b.length;
  const samples = new Float32Array(totalLength);
  let offset = 0;
  for (const b of buffers) {
    samples.set(b, offset);
    offset += b.length;
  }

  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (off, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let index = 44;
  for (let i = 0; i < samples.length; i++, index += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(index, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([view], { type: 'audio/wav' });
}

async function handleAudioFileUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  await transcribeAudioFileAndAsk(file);
  event.target.value = '';
}

async function transcribeAudioFileAndAsk(file) {
  const statusText = document.getElementById('micStatusText');
  try {
    const formData = new FormData();
    formData.append('audio', file);
    formData.append('locales', 'pt-BR');

    const t0 = performance.now();
    const res = await fetch(`${state.gatewayUrl}/speech/fast-transcription`, {
      method: 'POST',
      headers: getCustomHeaders(),
      body: formData
    });
    const ms = Math.round(performance.now() - t0);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    const transcription =
      data.combinedPhrases?.[0]?.text || data.phrases?.[0]?.text || data.text || '';

    logTelemetry(
      'SUCCESS',
      `POST /api/speech/fast-transcription — 200 OK (${ms}ms)`,
      `Transcrição: "${transcription}"`
    );

    if (!transcription.trim()) {
      statusText.innerText = 'Nenhuma fala detectada no áudio. Tente falar mais próximo ao microfone.';
      return;
    }

    statusText.innerText = `Transcrito com sucesso: "${transcription}"`;
    showToast(`Voz transcrita em ${ms}ms`, 'mic');
    document.getElementById('chatInputText').value = transcription;
    await handleSendChatMessage(true);
  } catch (err) {
    statusText.innerText = 'Erro na transcrição: ' + err.message;
    logTelemetry('ERROR', 'POST /api/speech/fast-transcription', err.message);
  }
}
