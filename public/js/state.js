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
  return headers;
}

function showToast(message, icon = '✨') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span style="font-size:1.1rem;">${icon}</span><span>${message}</span>`;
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
