/* ==========================================================================
   ESTADO GLOBAL E UTILITÁRIOS DE NOTIFICAÇÃO (STATE.JS)
   ========================================================================== */

const defaultApiOrigin = window.location.protocol.startsWith('http')
  ? `${window.location.origin}/api`
  : 'http://localhost:3000/api';

window.MedLensState = {
  gatewayUrl: localStorage.getItem('medlens_gateway_url') || defaultApiOrigin,
  geminiKey: localStorage.getItem('gemini_api_key') || '',
  visionEndpoint: localStorage.getItem('medlens_vision_endpoint') || '',
  visionKey: localStorage.getItem('medlens_vision_key') || '',
  autoSpeak: true,
  theme: localStorage.getItem('medlens_theme') || 'dark',
  fontScale: localStorage.getItem('medlens_font_scale') || 'normal',
  dyslexic: localStorage.getItem('medlens_dyslexic') === 'true',
  activeDocContext: null,
  activeVisionContext: null,
  chatHistory: [],
  lastVisionSummary: '',
  lastOcrLatencyMs: null,
  cameraMode: 'doc',
  cameraStream: null,
  // Gravação de Microfone em WAV (Web Audio API)
  isRecording: false,
  audioContext: null,
  mediaStream: null,
  scriptProcessor: null,
  recordedBuffers: [],
  recordingSampleRate: 44100,
  recordingStartTime: 0,
  recordingTimerInterval: null
};

const state = window.MedLensState;

function getCustomHeaders() {
  const headers = {};
  if (state.visionEndpoint) headers['x-vision-endpoint'] = state.visionEndpoint;
  if (state.visionKey) headers['x-vision-key'] = state.visionKey;

  const geminiKey = state.geminiKey || document.getElementById('cfgGeminiKey')?.value.trim();
  const geminiModel = document.getElementById('cfgGeminiModel')?.value.trim();
  if (geminiKey) headers['x-gemini-key'] = geminiKey;
  if (geminiModel) headers['x-gemini-model'] = geminiModel;

  return headers;
}

function showToast(message, iconName = 'checkCircle') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const iconSvg = typeof getIcon === 'function' ? getIcon(iconName) : '';
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span style="color:var(--primary);display:flex;">${iconSvg}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, 3800);
}

function updateKpiStrip({ docTitle, medsCount, alertsCount, latencyMs } = {}) {
  if (docTitle !== undefined) {
    const el = document.getElementById('kpiActiveDoc');
    if (el) el.innerText = docTitle;
  }
  if (medsCount !== undefined) {
    const el = document.getElementById('kpiMedsCount');
    if (el) el.innerText = `${medsCount} item(ns) detectado(s)`;
  }
  if (alertsCount !== undefined) {
    const el = document.getElementById('kpiAlertsCount');
    if (el) el.innerText = `${alertsCount} orientação(ões)`;
  }
  if (latencyMs !== undefined) {
    const el = document.getElementById('kpiLatency');
    if (el) el.innerText = `${latencyMs} ms`;
  }
}
