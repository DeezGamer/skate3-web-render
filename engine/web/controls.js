import { gameClock } from './game-clock.js?v=mods1';
import { inPark, online, saveMods, selected } from './mods.js?v=mods1';
import { mapTitle } from './map-art.js';

const toolbar = document.getElementById('game-controls');
const fullscreenButton = document.getElementById('fullscreen-button');
const fullscreenLabel = fullscreenButton.querySelector('span');
const pauseButton = document.getElementById('pause-button');
const notice = document.getElementById('game-control-status');
const canvas = document.getElementById('bevy');
let ready = globalThis.SKATE_GAME_READY === true;
let noticeTimer;

function showNotice(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.hidden = false;
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 5000);
}

function focusGame() {
  if (ready && !dialog.open) canvas.focus({ preventScroll: true });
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

const dialog = document.getElementById('session-menu');
const info = document.getElementById('session-info');
const save = document.getElementById('save-mods');
const resume = document.getElementById('resume-game');
const switches = Array.from(dialog.querySelectorAll('input[role=switch]'));
const getDraft = () => switches.filter(item => item.checked).map(item => item.value);
const activeMods = () => globalThis.SKATE_MOD_WARNING ? [] : selected;

function syncButton() {
  pauseButton.classList.toggle('in-park', inPark);
  pauseButton.disabled = inPark && !ready;
  pauseButton.querySelector('span').textContent = inPark
    ? (online ? 'Menu' : 'Pause')
    : (selected.length ? 'Mods · ' + selected.length : 'Mods');
  pauseButton.title = !inPark ? 'Choose gameplay mods' : ready
    ? 'Session menu (P)' : 'Available after the park loads';
}
function updateDraft() {
  const draft = getDraft();
  const changed = draft.join() !== activeMods().join();
  document.getElementById('clear-mods').disabled = !draft.length;
  save.hidden = ready && !changed;
  save.textContent = ready ? 'Apply & restart park' : 'Save mods';
  info.textContent = online ? 'Online rooms keep running. Mods are available in solo play.'
    : !ready ? 'Combine any mods. Your choices carry over between parks.'
    : changed ? 'Apply to restart with these mods. Resume keeps your current run.'
    : globalThis.SKATE_MOD_WARNING || 'Press P to resume. Enter opens game settings while skating.';
}

function setPaused(value) {
  if (!ready || online || value === gameClock.paused) return;
  gameClock.setPaused(value);
  window.dispatchEvent(new Event('skate-pause'));
}

function openMenu() {
  if (dialog.open || pauseButton.disabled) return;
  const map = globalThis.SKATE_MAP_NAME;
  document.getElementById('session-context').textContent = ready && map ? globalThis.SKATE_CUSTOM?.title || mapTitle(map)
    : online ? 'Online room' : 'Solo skating';
  document.getElementById('session-title').textContent = online ? 'Online session'
    : ready ? 'Paused' : 'Gameplay mods';
  document.getElementById('pause-actions').hidden = !ready;
  document.getElementById('edit-park').hidden = !globalThis.SKATE_CUSTOM;
  document.getElementById('mod-settings').hidden = online;
  resume.textContent = online ? 'Back to game' : 'Resume';
  for (const input of switches) input.checked = activeMods().includes(input.value);
  updateDraft();
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  dialog.showModal();
  setPaused(true);
  (ready ? resume : online ? document.getElementById('dismiss-menu') : switches[0]).focus();
}

function closeMenu() {
  if (!dialog.open) return;
  dialog.close();
  setPaused(false);
  syncButton();
  if (ready) focusGame();
  else pauseButton.focus();
}

window.addEventListener('skate-ready', () => {
  ready = true;
  syncButton();
  if (globalThis.SKATE_MOD_WARNING) showNotice(globalThis.SKATE_MOD_WARNING);
});
pauseButton.addEventListener('click', openMenu);
resume.addEventListener('click', closeMenu);
document.getElementById('dismiss-menu').addEventListener('click', closeMenu);
document.getElementById('restart-park').addEventListener('click', () => location.reload());
document.getElementById('edit-park').addEventListener('click', () => {
  if (globalThis.SKATE_CUSTOM) location.assign('./maker.html?v=maker1&id=' + globalThis.SKATE_CUSTOM.id);
});
document.getElementById('change-park').addEventListener('click', () => {
  const url = new URL(location.href);
  for (const name of ['map','smap','mapurl','local','teleport','args']) url.searchParams.delete(name);
  location.assign(url.href);
});
dialog.addEventListener('cancel', event => { event.preventDefault(); closeMenu(); });
dialog.addEventListener('close', () => { if (!dialog.open) setPaused(false); });
dialog.addEventListener('change', updateDraft);
document.getElementById('clear-mods').addEventListener('click', () => {
  for (const input of switches) input.checked = false;
  updateDraft();
});
save.addEventListener('click', () => {
  saveMods(getDraft());
  if (ready) location.reload();
  else closeMenu();
});

// Keep native Enter/controller Start for engine settings. Do not deliver
// the browser menu shortcuts to the canvas or let them activate a park.
function shortcut(event) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const p = event.code === 'KeyP' || event.key?.toLowerCase() === 'p';
  if (event.key !== 'Escape' && !p) return;
  if (!ready && !(dialog.open && !p)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.type === 'keydown' && !event.repeat) {
    if (dialog.open) closeMenu(); else openMenu();
  }
}
for (const type of ['keydown','keyup']) {
  window.addEventListener(type, shortcut, true);
  for (const el of [toolbar, dialog]) el.addEventListener(type, event => event.stopPropagation());
}
syncButton();
syncFullscreen();
