/* ==========================================================================
   INICIALIZAÇÃO, NAVEGAÇÃO E EVENTOS GLOBAIS (MAIN.JS)
   ========================================================================== */

window.addEventListener('DOMContentLoaded', () => {
  const geminiInput = document.getElementById('cfgGeminiKey');
  const gwInput = document.getElementById('cfgGatewayUrl');
  const viEndpointInput = document.getElementById('cfgVisionEndpoint');
  const viKeyInput = document.getElementById('cfgVisionKey');

  if (geminiInput) geminiInput.value = state.geminiKey;
  if (gwInput) gwInput.value = state.gatewayUrl;
  if (viEndpointInput) viEndpointInput.value = state.visionEndpoint;
  if (viKeyInput) viKeyInput.value = state.visionKey;

  applyAccessibilitySettings();
  checkGatewayHealth();
  setupDragAndDrop();
  if (typeof refreshChatQuickPrompts === 'function') refreshChatQuickPrompts();
});

function switchTab(tabId, btnEl) {
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach((b) => {
    b.classList.remove('active');
    b.setAttribute('aria-selected', 'false');
  });

  const target = document.getElementById(tabId);
  if (target) target.classList.add('active');
  if (btnEl) {
    btnEl.classList.add('active');
    btnEl.setAttribute('aria-selected', 'true');
  }
}

function setupDragAndDrop() {
  const dz = document.getElementById('docDropZone');
  if (!dz) return;

  dz.addEventListener('dragover', (e) => {
    e.preventDefault();
    dz.classList.add('dragover');
  });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    dz.classList.remove('dragover');
    if (e.dataTransfer.files?.[0]) {
      processDocumentFile(e.dataTransfer.files[0]);
    }
  });
}

function saveSettingsAndCheckHealth() {
  state.geminiKey = document.getElementById('cfgGeminiKey')?.value.trim() || '';
  state.gatewayUrl = (document.getElementById('cfgGatewayUrl')?.value.trim() || '').replace(
    /\/+$/,
    ''
  );
  state.visionEndpoint = document.getElementById('cfgVisionEndpoint')?.value.trim() || '';
  state.visionKey = document.getElementById('cfgVisionKey')?.value.trim() || '';

  localStorage.setItem('gemini_api_key', state.geminiKey);
  localStorage.setItem('medlens_gateway_url', state.gatewayUrl);
  localStorage.setItem('medlens_vision_endpoint', state.visionEndpoint);
  localStorage.setItem('medlens_vision_key', state.visionKey);

  checkGatewayHealth();
  showToast('Configurações salvas e conexão testada!', 'checkCircle');
  logTelemetry('INFO', 'Configurações salvas localmente e verificação de saúde disparada.');
}
