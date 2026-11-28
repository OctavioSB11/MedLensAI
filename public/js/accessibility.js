/* ==========================================================================
   CONTROLES DE ACESSIBILIDADE UNIVERSAL WCAG AAA (ACCESSIBILITY.JS)
   ========================================================================== */

function applyAccessibilitySettings() {
  document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.setAttribute('data-font-scale', state.fontScale);
  document.documentElement.setAttribute('data-dyslexic', state.dyslexic ? 'true' : 'false');

  const themeLabels = {
    dark: `${getIcon('moon', 'ui-icon-sm')} Tema: Escuro`,
    light: `${getIcon('sun', 'ui-icon-sm')} Tema: Claro`,
    contrast: `${getIcon('eye', 'ui-icon-sm')} Alto Contraste AAA`
  };
  const btnTheme = document.getElementById('btnTheme');
  if (btnTheme) btnTheme.innerHTML = themeLabels[state.theme] || `${getIcon('sunMoon', 'ui-icon-sm')} Tema`;

  document.getElementById('btnFontNormal')?.classList.toggle('active', state.fontScale === 'normal');
  document.getElementById('btnFontLarge')?.classList.toggle('active', state.fontScale === 'large');
  document.getElementById('btnFontXLarge')?.classList.toggle('active', state.fontScale === 'xlarge');
  document.getElementById('btnDyslexic')?.classList.toggle('active', state.dyslexic);

  const btnAuto = document.getElementById('btnAutoSpeak');
  if (btnAuto) {
    btnAuto.classList.toggle('active', state.autoSpeak);
    btnAuto.innerHTML = state.autoSpeak
      ? `${getIcon('volume', 'ui-icon-sm')} Auto-Voz: ON`
      : `${getIcon('volumeOff', 'ui-icon-sm')} Auto-Voz: OFF`;
  }
}

function setFontScale(scale) {
  state.fontScale = scale;
  localStorage.setItem('medlens_font_scale', scale);
  applyAccessibilitySettings();
  showToast(`Escala tipográfica ajustada (${scale.toUpperCase()})`, 'type');
}

function toggleDyslexicFont() {
  state.dyslexic = !state.dyslexic;
  localStorage.setItem('medlens_dyslexic', String(state.dyslexic));
  applyAccessibilitySettings();
  showToast(
    state.dyslexic ? 'Fonte hiperlegível Atkinson ativada' : 'Fonte padrão restaurada',
    'bookOpen'
  );
}

function cycleTheme() {
  const order = ['dark', 'light', 'contrast'];
  const nextIdx = (order.indexOf(state.theme) + 1) % order.length;
  state.theme = order[nextIdx];
  localStorage.setItem('medlens_theme', state.theme);
  applyAccessibilitySettings();
}

function toggleAutoSpeak() {
  state.autoSpeak = !state.autoSpeak;
  applyAccessibilitySettings();
  showToast(
    state.autoSpeak ? 'Leitura automática em voz alta ativada' : 'Leitura automática desativada',
    state.autoSpeak ? 'volume' : 'volumeOff'
  );
}

function syncVoiceSettings(val) {
  const sel = document.getElementById('voiceSelectQuick');
  if (sel) sel.value = val;
}
