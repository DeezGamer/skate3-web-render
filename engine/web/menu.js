import { mapPhoto, mapPreview, mapTitle } from './map-art.js';

const screen = document.getElementById('menu-screen');
const slide = document.getElementById('map-slide');
const dots = document.getElementById('map-dots');
const position = document.getElementById('map-position');
const start = document.getElementById('start-game');
const status = document.getElementById('menu-status');
const previous = document.getElementById('previous-map');
const next = document.getElementById('next-map');
const featured = document.getElementById('new-parks');
const catalog = document.getElementById('park-list');
let maps = [];
let active = 0;

const hasSelectedMap = () => {
  const params = new URLSearchParams(location.search);
  return ['map', 'smap', 'mapurl', 'local'].some((key) => params.has(key));
};

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function render() {
  if (!maps.length) return;
  const map = maps[active];
  const title = mapTitle(map.name);
  const photo = mapPhoto(map.name);
  const preview = map.preview ?? photo?.src;
  document.documentElement.style.setProperty('--scene-image', preview ? `url("${preview}")` : 'none');
  const size = map.size < 1e6 ? Math.round(map.size / 1000) + ' KB' : (map.size / 1e6).toFixed(1) + ' MB';
  const image = map.preview
    ? `<img class="park-photo" src="${escapeHTML(map.preview)}" alt="${escapeHTML(title)} course layout"><span class="preview-shade"></span>`
    : mapPreview(map.name);
  slide.innerHTML = `
    <div class="preview-frame">
      ${image}
      ${map.newPark ? '<span class="new-flag">New park</span>' : ''}
    </div>
    <div class="park-details">
      <div class="park-description">
        <h2>${escapeHTML(title)}</h2>
        ${map.tagline ? `<p>${escapeHTML(map.tagline)}</p>` : ''}
      </div>
      <p class="park-size">${size} <span>download</span></p>
    </div>`;
  catalog.value = '';
  for (const button of featured.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.name === map.name));
  }
  position.textContent = `${String(active + 1).padStart(2, '0')} / ${String(maps.length).padStart(2, '0')}`;
  previous.disabled = maps.length < 2;
  next.disabled = maps.length < 2;
  dots.replaceChildren(...maps.map((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `map-dot${index === active ? ' active' : ''}`;
    button.setAttribute('aria-label', `Show ${mapTitle(item.name)}`);
    button.title = mapTitle(item.name);
    button.setAttribute('aria-current', index === active ? 'true' : 'false');
    button.addEventListener('click', () => choose(index));
    return button;
  }));
}

function choose(index) {
  if (!maps.length) return;
  active = (index + maps.length) % maps.length;
  slide.classList.remove('arriving');
  render();
  requestAnimationFrame(() => slide.classList.add('arriving'));
}

function reportCatalogError(error) {
  const url = 'https://github.com/Igu2012/skate3web';
  const message = `The park list could not be loaded. Check your connection and reload the page.\n\nDetails: ${String(error?.message || error)}\n\nProject: ${url}\n\nOpen the project page now?`;
  if (window.confirm(message)) {
    const tab = window.open(url, '_blank');
    if (tab) tab.opener = null;
    if (!tab) location.assign(url);
  }
}

previous.addEventListener('click', () => choose(active - 1));
next.addEventListener('click', () => choose(active + 1));
catalog.addEventListener('change', () => {
  if (catalog.value !== '') choose(Number(catalog.value));
});
start.addEventListener('click', () => {
  if (!maps.length) return;
  const map = maps[active];
  if (typeof globalThis.skateSelectMap === 'function') {
    globalThis.skateSelectMap(map.name);
    return;
  }
  const url = new URL(location.href);
  for (const key of ['map', 'smap', 'mapurl', 'local']) url.searchParams.delete(key);
  url.searchParams.set('map', map.name);
  location.assign(url.toString());
});
addEventListener('keydown', (event) => {
  if (screen.hidden || document.getElementById('session-menu').open || event.altKey || event.ctrlKey || event.metaKey || event.target === catalog) return;
  if (event.key === 'ArrowLeft') { event.preventDefault(); choose(active - 1); }
  else if (event.key === 'ArrowRight') { event.preventDefault(); choose(active + 1); }
  else if (event.key === 'Enter' && !start.disabled && !event.target.closest?.('button,a')) {
    event.preventDefault(); start.click();
  }
});

async function initializeMenu() {
  if (hasSelectedMap()) { screen.hidden = true; return; }
  screen.hidden = false;
  try {
    const response = await fetch('./pack.json?v=mods1', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`pack.json: HTTP ${response.status}`);
    const pack = await response.json();
    maps = pack.maps ?? [];
    if (!maps.length) throw new Error('The park catalog is empty.');
    active = Math.max(0, maps.findIndex((map) => map.name === pack.default));
    catalog.replaceChildren(new Option(`All ${maps.length} parks`, ''));
    catalog.options[0].disabled = true;
    maps.forEach((map, i) => {
      catalog.add(new Option(mapTitle(map.name), String(i)));
      if (!map.newPark) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.name = map.name;
      button.textContent = mapTitle(map.name);
      button.addEventListener('click', () => choose(i));
      featured.append(button);
    });
    catalog.disabled = false;
    featured.hidden = !featured.querySelector('button');
    status.hidden = true;
    start.disabled = false;
    render();
  } catch (error) {
    status.hidden = true;
    start.disabled = true;
    reportCatalogError(error);
  }
}

initializeMenu();
