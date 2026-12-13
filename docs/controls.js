import { rideControls } from './ride.js?v=build2';
import { gameClock } from './game-clock.js?v=tune1';
import { mods, presets } from './mod-list.js?v=tune1';
import { defaults, inPark, online, saveMods, settings } from './mods.js?v=tune1';
import { mapTitle } from './map-art.js';
import { pickDestination, travelMenu } from './travel-menu.js?v=build2';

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
const restart = document.getElementById('quick-restart');
const teleport = document.getElementById('teleport');
const ride = rideControls({showNotice,closeMenu,focusGame});
teleport.addEventListener('click',()=>pickDestination(globalThis.SKATE_TRAVEL_PARKS,globalThis.SKATE_MAP_NAME,true,ride.location));
const grid = document.getElementById('mod-grid');
const presetBar = document.getElementById('presets');
const rows = new Map();

function readDraft() {
  return Object.fromEntries(Array.from(rows, ([id,row]) =>
    [id,{on:row.toggle.checked, value:Number(row.slider.value)}]));
}
function setDraft(draft) {
  for (const [id,{toggle,slider}] of rows) {
    toggle.checked = draft[id].on;
    slider.value = draft[id].value;
  }
  updateDraft();
}
function activeMods() {
  if (!globalThis.SKATE_MOD_WARNING) return settings;
  return {...defaults(), time:settings.time, color:settings.color};
}

for (const {id,name,min,max,hint} of mods) {
  const row = document.getElementById('mod-row').content.firstElementChild.cloneNode(true);
  const toggle = row.querySelector('input[role=switch]');
  const slider = row.querySelector('input[type=range]');
  const value = row.querySelector('output');
  row.querySelector('strong').textContent = name;
  row.querySelector('small').textContent = hint;
  toggle.value = id;
  toggle.setAttribute('aria-label', name);
  slider.min = min;
  slider.max = max;
  slider.id = 'strength-' + id;
  slider.setAttribute('aria-label', name + ' strength');
  value.setAttribute('for',slider.id);
  slider.addEventListener('input', () => { toggle.checked = true; updateDraft(); });
  toggle.addEventListener('change', updateDraft);
  grid.append(row);
  rows.set(id,{row,toggle,slider,value});
}
for (const [name, preset] of Object.entries(presets)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.addEventListener('click', () => setDraft(defaults(preset)));
  presetBar.append(button);
}

function syncButton() {
  restart.hidden = !inPark || !ready;
  pauseButton.classList.toggle('in-park', inPark);
  pauseButton.disabled = inPark && !ready;
  const count = Object.values(settings).filter(item => item.on).length;
  pauseButton.querySelector('span').textContent = inPark
    ? (online ? 'Menu' : 'Pause')
    : (count ? 'Mods · ' + count : 'Mods');
  pauseButton.title = !inPark ? 'Choose gameplay mods' : ready
    ? 'Session menu (P)' : 'Available after the park loads';
}
function needsRestart(draft) {
  const active = activeMods();
  return mods.some(({id,live}) => !live && (draft[id].on !== active[id].on ||
    (draft[id].on && draft[id].value !== active[id].value)));
}
function updateDraft() {
  const draft = readDraft();
  const active = activeMods();
  const changed = mods.some(({id}) => draft[id].on !== active[id].on || draft[id].value !== active[id].value);
  for (const [id,{row,slider,value}] of rows) {
    row.classList.toggle('enabled',draft[id].on);
    value.textContent = slider.value + '%';
    slider.setAttribute('aria-valuetext', value.textContent);
  }
  for (const button of presetBar.children) {
    const preset = presets[button.textContent];
    const match = mods.every(({id}) => (draft[id].on ? draft[id].value : undefined) === preset[id]);
    button.setAttribute('aria-pressed',String(match));
  }
  document.getElementById('clear-mods').disabled = !mods.some(({id,start}) => draft[id].on || draft[id].value !== start);
  save.hidden = ready && !changed;
  const reload = needsRestart(draft);
  save.textContent = !ready ? 'Save mods' : reload ? 'Apply & restart park' : 'Apply & resume';
  info.textContent = online ? 'Online rooms keep running. Mods are available in solo play.'
    : !ready ? 'Pick a preset or drag any slider to turn it on. Your settings carry over between parks.'
    : changed ? reload ? 'Physics changes restart this park. Resume discards edits.'
      : 'Apply these settings without restarting. Resume discards edits.'
    : globalThis.SKATE_MOD_WARNING || 'R returns to start · T toggles slow motion · Y is right bumper · Enter opens settings';
}
function applyLiveMods() {
  if (!ready || online) return;
  gameClock.setRate(settings.time.on ? settings.time.value/100 : 1);
  canvas.style.filter = settings.color.on ? 'saturate(' + settings.color.value + '%)' : '';
}
function returnToStart() {
  if (!ready || !inPark || restart.disabled) return;
  if (dialog.open) closeMenu();
  focusGame();
  if (typeof globalThis.SKATE_RETURN_TO_START !== 'function') {
    showNotice('Teleport unavailable. Refresh once to load the updated game.');
    return;
  }
  globalThis.SKATE_RETURN_TO_START();
}

function setPaused(value) {
  if (!ready || online || value === gameClock.paused) return;
  gameClock.setPaused(value);
  window.dispatchEvent(new Event('skate-pause'));
}

function openMenu() {
  if (dialog.open || pauseButton.disabled) return;
  const map = globalThis.SKATE_MAP_NAME;
  const stop = globalThis.SKATE_LINE;
  document.getElementById('session-context').textContent = ready && map ? (globalThis.SKATE_CUSTOM?.title || mapTitle(map)) + (stop ? ' · '+stop.label : '')
    : online ? 'Online room' : 'Solo skating';
  document.getElementById('session-title').textContent = online ? 'Online session'
    : ready ? 'Paused' : 'Gameplay mods';
  document.getElementById('pause-actions').hidden = !ready;
  teleport.hidden = !ready || !globalThis.SKATE_TRAVEL_PARKS?.length;
  const remix=globalThis.SKATE_TRAVEL_PARKS?.some(p=>p.name===map&&p.remix);
  document.getElementById('edit-park').hidden = !ready || online || !(globalThis.SKATE_CUSTOM || remix);
  document.getElementById('edit-park').textContent = remix ? 'Remix this park' : 'Edit this park';
  document.getElementById('mod-settings').hidden = online;
  resume.textContent = online ? 'Back to game' : 'Resume';
  ride.refreshPanel();
  setDraft(activeMods());
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  dialog.showModal();
  dialog.scrollTop = 0;
  setPaused(true);
  (ready ? resume : online ? document.getElementById('dismiss-menu') : presetBar.firstElementChild).focus({preventScroll:true});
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
  applyLiveMods();
  syncButton();
  if (globalThis.SKATE_MOD_WARNING) showNotice(globalThis.SKATE_MOD_WARNING);
});
pauseButton.addEventListener('click', openMenu);
resume.addEventListener('click', closeMenu);
document.getElementById('dismiss-menu').addEventListener('click', closeMenu);
window.addEventListener('skate-return', returnToStart);
restart.addEventListener('click', returnToStart);
document.getElementById('restart-park').addEventListener('click', returnToStart);
document.getElementById('edit-park').addEventListener('click', () => {
  if (globalThis.SKATE_CUSTOM) location.assign('./maker.html?v=build2&id=' + globalThis.SKATE_CUSTOM.id);
  else if(!online&&globalThis.SKATE_TRAVEL_PARKS?.some(p=>p.name===globalThis.SKATE_MAP_NAME&&p.remix))
    location.assign('./maker.html?v=build2&template=' + encodeURIComponent(globalThis.SKATE_MAP_NAME));
});
document.getElementById('change-park').addEventListener('click', () => {
  const url = new URL(location.href);
  for (const name of ['map','smap','mapurl','local','teleport','args','line', 'spot']) url.searchParams.delete(name);
  location.assign(url.href);
});
dialog.addEventListener('cancel', event => { event.preventDefault(); closeMenu(); });
dialog.addEventListener('close', () => { if (!dialog.open) setPaused(false); });
document.getElementById('clear-mods').addEventListener('click', () => setDraft(defaults()));
save.addEventListener('click', () => {
  const draft = readDraft();
  const reload = ready && needsRestart(draft);
  saveMods(draft);
  // Physics settings are baked into the session's asset pack at startup.
  if (reload) {
    restart.disabled = true;
    showNotice('Applying physics…');
    location.reload();
    return;
  }
  applyLiveMods();
  closeMenu();
});

// Keep browser shortcuts, input fields and the separate map editor untouched.
function shortcut(event) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const letter = event.key?.toLowerCase();
  const p = event.code === 'KeyP' || letter === 'p';
  if (travelMenu.open) {
    if (event.key==='Escape' || p) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if(event.type==='keydown' && !event.repeat) travelMenu.close();
    }
    return;
  }
  const r = event.code === 'KeyR' || letter === 'r';
  const t = event.code === 'KeyT' || letter === 't';
  const action=({KeyM:'markSpot',KeyG:'retrySpot',KeyH:'hud',KeyN:'next'})[event.code];
  if (r || t || action) {
    if (!ready || !inPark || dialog.open || (t && online) ||
        event.target.closest?.('input, textarea, select, [contenteditable]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== 'keydown' || event.repeat) return;
    if (action) return ride.request(action);
    if (r) return returnToStart();
    const time = {...settings.time,on:!settings.time.on};
    saveMods({...settings,time});
    applyLiveMods();
    showNotice(time.on ? 'Slow motion · ' + time.value + '%' : 'Normal speed');
    return;
  }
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
applyLiveMods();
syncButton();
syncFullscreen();
