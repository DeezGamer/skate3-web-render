const toolbar = document.getElementById('game-controls');
const fullscreenButton = document.getElementById('fullscreen-button');
const fullscreenLabel = fullscreenButton.querySelector('span');
const pauseButton = document.getElementById('pause-button');
const notice = document.getElementById('game-control-status');
const canvas = document.getElementById('bevy');
let ready = globalThis.SKATE_GAME_READY === true;
let releasingPause = null;
let noticeTimer;

function showNotice(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.hidden = false;
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 5000);
}

function focusGame() {
  if (ready) canvas.focus({ preventScroll: true });
}

function syncFullscreen() {
  const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  fullscreenLabel.textContent = active ? 'Exit fullscreen' : 'Fullscreen';
  fullscreenButton.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen');
  fullscreenButton.setAttribute('aria-pressed', String(active));
  focusGame();
}

fullscreenButton.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      await exit.call(document);
    } else {
      const root = document.documentElement;
      const enter = root.requestFullscreen || root.webkitRequestFullscreen;
      if (!enter) throw new Error('Fullscreen is unavailable');
      await enter.call(root);
    }
  } catch {
    showNotice('Fullscreen is unavailable in this browser or window.');
  }
  syncFullscreen();
});
document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('webkitfullscreenchange', syncFullscreen);

function enablePause() {
  ready = true;
  pauseButton.disabled = false;
  pauseButton.title = 'Pause or resume the game (Esc)';
}
if (ready) enablePause();
window.addEventListener('skate-ready', enablePause);

pauseButton.addEventListener('click', () => {
  if (!ready || releasingPause) return;
  focusGame();
  // Use the engine's Escape binding: its native menu pauses simulation and
  // remains in sync with keyboard/gamepad input and its own Resume action.
  const key = { key: 'Escape', code: 'Escape', keyCode: 27, which: 27,
    bubbles: true, cancelable: true, repeat: false };
  canvas.dispatchEvent(new KeyboardEvent('keydown', key));
  let fallback;
  const release = () => {
    if (releasingPause !== release) return;
    canvas.dispatchEvent(new KeyboardEvent('keyup', key));
    releasingPause = null;
    clearTimeout(fallback);
  };
  releasingPause = release;
  // Keep the press across an engine frame, even on a slower machine.
  requestAnimationFrame(() => requestAnimationFrame(release));
  fallback = setTimeout(release, 500);
});
window.addEventListener('blur', () => releasingPause?.());

// Button keyboard activation must not also start a park or control the skater.
toolbar.addEventListener('keydown', (event) => event.stopPropagation());
toolbar.addEventListener('keyup', (event) => event.stopPropagation());
syncFullscreen();
