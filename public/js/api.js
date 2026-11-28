/* ==========================================================================
   CLIENTE DE API E TELEMETRIA AZURE AI-900 (API.JS)
   ========================================================================== */

function logTelemetry(type, title, details = '') {
  const box = document.getElementById('telemetryLogBox');
  if (!box) return;

  const div = document.createElement('div');
  const time = new Date().toLocaleTimeString('pt-BR');
  div.className = `log-entry ${type === 'SUCCESS' ? 'success' : type === 'ERROR' ? 'error' : ''}`;
  div.innerHTML = `<strong>[${time}] [${type}]</strong> ${title}${
    details ? `<br><span style="color:#94a3b8;font-size:0.75rem;">${details}</span>` : ''
  }`;
  box.prepend(div);
}

function clearTelemetryLogs() {
  const box = document.getElementById('telemetryLogBox');
  if (box) box.innerHTML = '<div class="log-entry">Logs de telemetria limpos.</div>';
}

async function checkGatewayHealth() {
  const dotGw = document.getElementById('dotGateway');
  const txtGw = document.getElementById('txtGateway');
  const dotSp = document.getElementById('dotSpeech');
  const txtSp = document.getElementById('txtSpeech');
  const dotVi = document.getElementById('dotVision');
  const txtVi = document.getElementById('txtVision');

  try {
    const t0 = performance.now();
    const res = await fetch(`${state.gatewayUrl}/health`, {
      headers: getCustomHeaders()
    });
    const data = await res.json();
    const ms = Math.round(performance.now() - t0);

    if (data.status === 'ok') {
      dotGw.className = 'status-dot ok';
      txtGw.innerText = `Gateway Online (${ms}ms)`;

      const speechOk = data.services?.speech?.configured;
      dotSp.className = speechOk ? 'status-dot ok' : 'status-dot';
      txtSp.innerText = speechOk
        ? `Speech Ativo (${data.services.speech.region || 'Azure'})`
        : 'Speech (Configurar .env)';

      const visionOk = data.services?.vision?.configured;
      dotVi.className = visionOk ? 'status-dot ok' : 'status-dot';
      txtVi.innerText = visionOk
        ? 'Vision 4.0 & OCR Ativo'
        : 'Vision (Configurar .env)';

      const chatProvider = data.services?.chat?.provider || 'Motor Clínico Híbrido';
      updateKpiStrip({ latencyMs: ms });

      logTelemetry(
        'SUCCESS',
        `GET /api/health — 200 OK (${ms}ms)`,
        `Speech: ${speechOk ? 'Configurado' : 'Pendente'} | Vision: ${visionOk ? 'Configurado' : 'Pendente'} | Chat: ${chatProvider}`
      );
    }
  } catch (err) {
    if (dotGw) dotGw.className = 'status-dot err';
    if (txtGw) txtGw.innerText = 'Gateway Offline (Rode npm run dev)';
    logTelemetry('ERROR', 'Falha ao conectar em GET /api/health', err.message);
  }
}
