'use strict';

const $ = (selector) => document.querySelector(selector);
const state = { library: { bookmarks: [], history: [] }, page: 'home' };
let noticeTimeout = null;

function hostLabel(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); }
  catch { return url || 'OpenWeb'; }
}

function showNotice(message) {
  const notice = $('#notice');
  notice.textContent = message;
  notice.classList.add('visible');
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => notice.classList.remove('visible'), 4200);
}

async function openUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return showNotice('Enter a website address or search phrase first.');
  await window.openweb.openUrl(value);
}

function makeRecentItem(item) {
  const button = document.createElement('button');
  button.className = 'recent-item';
  button.type = 'button';
  const icon = document.createElement('span');
  icon.className = 'recent-icon';
  icon.textContent = '↗';
  const copy = document.createElement('span');
  copy.className = 'recent-copy';
  const title = document.createElement('span');
  title.className = 'recent-title';
  title.textContent = item.title || hostLabel(item.url);
  const url = document.createElement('span');
  url.className = 'recent-url';
  url.textContent = hostLabel(item.url);
  copy.append(title, url);
  button.append(icon, copy);
  button.addEventListener('click', () => openUrl(item.url));
  return button;
}

function renderBookmarks() {
  const strip = $('#bookmark-strip');
  strip.replaceChildren();
  const bookmarks = state.library.bookmarks || [];
  if (!bookmarks.length) {
    const empty = document.createElement('span');
    empty.className = 'bookmark-empty';
    empty.textContent = 'Saved links will appear here · right-click a link to remove it';
    strip.append(empty);
    return;
  }
  for (const bookmark of bookmarks.slice(0, 16)) {
    const chip = document.createElement('button');
    chip.className = 'bookmark-chip';
    chip.type = 'button';
    chip.title = (bookmark.title || hostLabel(bookmark.url)) + '\n' + bookmark.url + '\nRight-click to remove';
    const dot = document.createElement('b');
    dot.textContent = '◆';
    dot.style.color = '#9c8cff';
    const label = document.createElement('span');
    label.textContent = bookmark.title || hostLabel(bookmark.url);
    chip.append(dot, label);
    chip.addEventListener('click', () => openUrl(bookmark.url));
    chip.addEventListener('contextmenu', async (event) => {
      event.preventDefault();
      await window.openweb.removeBookmark(bookmark.url);
      showNotice('Bookmark removed.');
    });
    strip.append(chip);
  }
}

function renderRecent() {
  const list = $('#recent-list');
  list.replaceChildren();
  const items = (state.library.history || []).slice(0, 4);
  if (!items.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'Links you open from here will appear in this list.';
    list.append(empty);
    return;
  }
  for (const item of items) list.append(makeRecentItem(item));
}

function renderHistory() {
  const list = $('#history-list');
  list.replaceChildren();
  const items = state.library.history || [];
  if (!items.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No links have been opened from OpenWeb yet.';
    list.append(empty);
    return;
  }
  for (const item of items) {
    const button = document.createElement('button');
    button.className = 'history-item';
    button.type = 'button';
    const icon = document.createElement('span');
    icon.className = 'recent-icon';
    icon.textContent = '↗';
    const copy = document.createElement('span');
    copy.className = 'history-item-copy';
    const title = document.createElement('span');
    title.className = 'history-item-title';
    title.textContent = item.title || hostLabel(item.url);
    const url = document.createElement('span');
    url.className = 'history-item-url';
    url.textContent = item.url;
    copy.append(title, url);
    const time = document.createElement('span');
    time.className = 'history-time';
    time.textContent = new Date(item.visitedAt).toLocaleString();
    button.append(icon, copy, time);
    button.addEventListener('click', () => openUrl(item.url));
    list.append(button);
  }
}

function render() {
  renderBookmarks();
  renderRecent();
  renderHistory();
  $('#home-view').classList.toggle('hidden', state.page !== 'home');
  $('#history-view').classList.toggle('hidden', state.page !== 'history');
  $('#status-text').textContent = state.page === 'history' ? 'Browsing history' : 'Ready to open a link';
}

$('#address-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  await openUrl($('#address').value);
});
$('#home-search-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  await openUrl($('#home-search').value);
});
$('#bookmark-current').addEventListener('click', async () => {
  const value = $('#address').value.trim();
  if (!value) return showNotice('Enter a website address before saving a bookmark.');
  const before = state.library.bookmarks.length;
  await window.openweb.addBookmark(value);
  if (state.library.bookmarks.length >= before) showNotice('Bookmark saved when the address is a valid website URL.');
});
$('#history-button').addEventListener('click', () => { state.page = 'history'; render(); });
$('#open-history').addEventListener('click', () => { state.page = 'history'; render(); });
$('#home-button').addEventListener('click', () => { state.page = 'home'; render(); });
$('#clear-history').addEventListener('click', async () => {
  await window.openweb.clearHistory();
  showNotice('OpenWeb history cleared.');
});
$('#quick-links').addEventListener('click', (event) => {
  const button = event.target.closest('[data-url]');
  if (button) openUrl(button.dataset.url);
});
$('#address').addEventListener('focus', (event) => event.target.select());
window.addEventListener('keydown', (event) => {
  const isMac = navigator.platform.toLowerCase().includes('mac');
  const mod = isMac ? event.metaKey : event.ctrlKey;
  if (mod && event.key.toLowerCase() === 'l') {
    event.preventDefault();
    $('#address').focus();
  }
});

window.openweb.onState((nextState) => {
  if (nextState?.library) state.library = nextState.library;
  render();
});
window.openweb.onNotice(showNotice);
window.openweb.onFocusAddress(() => $('#address').focus());
window.openweb.getState().then((initialState) => {
  if (initialState?.library) state.library = initialState.library;
  render();
}).catch(() => showNotice('OpenWeb could not load its saved links.'));
