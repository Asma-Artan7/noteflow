/* NoteFlow — Vanilla JS notes app. Data persists in localStorage. */
'use strict';

/* ---------- Database (localStorage) ---------- */
const KEY = { notes: 'noteflow.notes', settings: 'noteflow.settings' };
const DB = {
  read(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { toast('Storage is full.'); } }
};
const S = {
  notes: DB.read(KEY.notes, []),
  settings: DB.read(KEY.settings, { theme: 'light', layout: 'grid' }),
  view: 'dashboard', q: '', cat: 'all', editId: null
};
const save = () => { DB.write(KEY.notes, S.notes); DB.write(KEY.settings, S.settings); };

const CATS = { Work: ['fa-briefcase', '#7c5cff,#a78bfa'], Study: ['fa-graduation-cap', '#06b6d4,#67e8f9'], Personal: ['fa-heart', '#ff7ab8,#fda4af'] };
const COLORS = ['#7c5cff', '#ff7ab8', '#06b6d4', '#10b981', '#f59e0b'];

/* ---------- Helpers ---------- */
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const find = (id) => S.notes.find((n) => n.id === id);
const fmt = (t) => new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast';
  t.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>${esc(msg)}</span>`;
  $('#toasts').append(t); setTimeout(() => t.remove(), 2600);
}
function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

/* ---------- Rendering ---------- */
function noteHTML(n, i) {
  return `<article class="note glass" data-id="${n.id}" style="--c:${n.color};animation-delay:${Math.min(i, 10) * 40}ms">
    ${n.pinned ? '<i class="fa-solid fa-thumbtack pin"></i>' : ''}
    <h3>${esc(n.title || 'Untitled')}</h3><p>${esc(n.body) || 'No content'}</p>
    <div class="note-foot"><span class="badge">${n.category}</span><span>${fmt(n.updatedAt)}</span></div>
    <div class="tools">
      <button data-act="fav" class="${n.favorite ? 'on' : ''}" title="Favorite"><i class="fa-${n.favorite ? 'solid' : 'regular'} fa-heart"></i></button>
      <button data-act="pin" title="Pin"><i class="fa-solid fa-thumbtack"></i></button>
      <button data-act="edit" title="Edit"><i class="fa-solid fa-pen"></i></button>
      <button data-act="archive" title="${n.archived ? 'Restore' : 'Archive'}"><i class="fa-solid fa-box-archive"></i></button>
      <button data-act="del" title="Delete"><i class="fa-solid fa-trash"></i></button></div></article>`;
}
const list = (arr, msg) => arr.length ? arr.map(noteHTML).join('') : `<div class="empty"><i class="fa-solid fa-feather"></i>${msg}</div>`;
function match(n) {
  const q = S.q.toLowerCase();
  return (S.cat === 'all' || n.category === S.cat) && (!q || (n.title + ' ' + n.body).toLowerCase().includes(q));
}
const ordered = (a) => [...a].sort((x, y) => (y.pinned - x.pinned) || (y.updatedAt - x.updatedAt));

function render() {
  const live = S.notes.filter((n) => !n.archived);
  const stat = (n, l, ic, g) => `<div class="stat glass"><div><b>${n}</b><span>${l}</span></div><i class="fa-solid ${ic}" style="--g:${g}"></i></div>`;
  $('#stats').innerHTML = stat(live.length, 'Total notes', 'fa-note-sticky', 'linear-gradient(135deg,#7c5cff,#a78bfa)') +
    stat(S.notes.filter((n) => n.favorite && !n.archived).length, 'Favorite notes', 'fa-heart', 'linear-gradient(135deg,#ff7ab8,#fb7185)') +
    stat(live.filter((n) => n.pinned).length, 'Pinned notes', 'fa-thumbtack', 'linear-gradient(135deg,#f59e0b,#fbbf24)') +
    stat(Object.keys(CATS).length, 'Categories', 'fa-layer-group', 'linear-gradient(135deg,#06b6d4,#67e8f9)');
  $('#recent').innerHTML = list(ordered(live).slice(0, 4), 'No notes yet. Create your first note.');
  $('#notesTitle').textContent = S.cat === 'all' ? 'All notes' : S.cat + ' notes';
  $('#allNotes').innerHTML = list(ordered(live.filter(match)), 'No notes found.');
  $('#favNotes').innerHTML = list(ordered(live.filter((n) => n.favorite && match(n))), 'Tap the heart on a note to pin it here.');
  $('#archNotes').innerHTML = list(ordered(S.notes.filter((n) => n.archived && match(n))), 'Archived notes show up here.');
  $('#catList').innerHTML = Object.entries(CATS).map(([c, [ic, g]]) => {
    const k = live.filter((n) => n.category === c).length;
    return `<div class="cat glass" data-cat="${c}"><i class="fa-solid ${ic}" style="--g:linear-gradient(135deg,${g})"></i><h3>${c}</h3><small>${k} note${k === 1 ? '' : 's'}</small></div>`;
  }).join('');
  document.documentElement.dataset.theme = S.settings.theme;
  $('#themeBtn i').className = 'fa-solid ' + (S.settings.theme === 'dark' ? 'fa-sun' : 'fa-moon');
  $$('.notes').forEach((g) => g.classList.toggle('list', S.settings.layout === 'list'));
  $('#layoutBtn i').className = 'fa-solid ' + (S.settings.layout === 'list' ? 'fa-table-cells-large' : 'fa-list');
}
function showView(v) {
  S.view = v;
  $$('.view').forEach((s) => s.classList.toggle('active', s.id === 'view-' + v));
  $$('.nav').forEach((n) => n.classList.toggle('active', n.dataset.view === v));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- Editor with auto-save ---------- */
let color = COLORS[0], timer;
$('#swatches').innerHTML = COLORS.map((c) => `<button class="sw" data-color="${c}" style="--c:${c}" aria-label="Color ${c}"></button>`).join('');
function paintEditor() {
  const n = find(S.editId);
  $$('.sw').forEach((s) => s.classList.toggle('on', s.dataset.color === color));
  $('#edPin').classList.toggle('on', !!n?.pinned);
  $('#edFav').classList.toggle('on', !!n?.favorite);
  $('#edFav i').className = 'fa-' + (n?.favorite ? 'solid' : 'regular') + ' fa-heart';
  const b = $('#nBody').value;
  $('#wc').textContent = `${words(b)} words · ${b.length} characters`;
}
function openEditor(id = null) {
  S.editId = id; const n = find(id);
  $('#edTitle').textContent = n ? 'Edit note' : 'Create note';
  $('#nTitle').value = n?.title || ''; $('#nBody').value = n?.body || '';
  $('#nCat').value = n?.category || 'Work'; color = n?.color || COLORS[0];
  showView('editor'); paintEditor(); $('#nTitle').focus();
}
function autosave() {
  clearTimeout(timer); paintEditor();
  timer = setTimeout(() => {
    const d = { title: $('#nTitle').value.trim(), body: $('#nBody').value, category: $('#nCat').value, color, updatedAt: Date.now() };
    if (!d.title && !d.body) return;
    if (S.editId) Object.assign(find(S.editId), d);
    else { const n = { id: uid(), pinned: false, favorite: false, archived: false, createdAt: Date.now(), ...d }; S.notes.push(n); S.editId = n.id; }
    save(); render(); paintEditor();
    const s = $('#saved'); s.innerHTML = '<i class="fa-solid fa-circle-check"></i> Saved ' + new Date().toLocaleTimeString([], { timeStyle: 'short' });
    s.classList.add('flash'); setTimeout(() => s.classList.remove('flash'), 900);
  }, 500);
}
['#nTitle', '#nBody', '#nCat'].forEach((s) => $(s).addEventListener('input', autosave));
$('#nCat').addEventListener('change', autosave);
$('#swatches').addEventListener('click', (e) => { const c = e.target.dataset.color; if (c) { color = c; autosave(); } });
const flag = (k) => { if (!S.editId) { toast('Write something first'); return; } const n = find(S.editId); n[k] = !n[k]; save(); render(); paintEditor(); };
$('#edPin').onclick = () => flag('pinned'); $('#edFav').onclick = () => flag('favorite');
$('#doneBtn').onclick = () => { clearTimeout(timer); autosave(); setTimeout(() => { showView('notes'); toast('Note saved'); }, 600); };

/* ---------- View modal ---------- */
const close = () => { $('#viewModal').classList.remove('open'); $('#viewModal').setAttribute('aria-hidden', 'true'); };
function openNote(id) {
  const n = find(id);
  $('#viewBody').style.setProperty('--c', n.color); $('#viewBody').dataset.id = id;
  $('#viewBody').innerHTML = `<h2>${esc(n.title || 'Untitled')}</h2>
    <div class="meta">${n.category} · Created ${fmt(n.createdAt)} · Updated ${fmt(n.updatedAt)} · ${words(n.body)} words</div>
    <div class="text">${esc(n.body)}</div>
    <div class="actions"><button class="btn" data-act="txt"><i class="fa-solid fa-file-arrow-down"></i> Export .txt</button>
    <button class="btn" data-close>Close</button><button class="btn primary" data-act="edit"><i class="fa-solid fa-pen"></i> Edit</button></div>`;
  $('#viewModal').classList.add('open'); $('#viewModal').setAttribute('aria-hidden', 'false');
}

/* ---------- Events ---------- */
$$('.nav').forEach((b) => b.addEventListener('click', () => b.dataset.view === 'editor' ? openEditor() : showView(b.dataset.view)));
$('#newBtn').onclick = () => openEditor();
$('#search').addEventListener('input', (e) => { S.q = e.target.value; if (['dashboard', 'categories', 'editor', 'settings'].includes(S.view)) showView('notes'); render(); });
$('#layoutBtn').onclick = () => { S.settings.layout = S.settings.layout === 'grid' ? 'list' : 'grid'; save(); render(); };
$('#themeBtn').onclick = $('#themeBtn2').onclick = () => { S.settings.theme = S.settings.theme === 'dark' ? 'light' : 'dark'; save(); render(); };
document.addEventListener('keydown', (e) => e.key === 'Escape' && close());

document.addEventListener('click', (e) => {
  const t = e.target;
  if (t.classList.contains('modal') || t.closest('[data-close]')) return close();
  const cat = t.closest('.cat'); if (cat) { S.cat = cat.dataset.cat; render(); return showView('notes'); }
  const host = t.closest('[data-id]'); if (!host) return;
  const id = host.dataset.id, n = find(id), act = t.closest('[data-act]')?.dataset.act;
  if (!act) return openNote(id);
  if (act === 'edit') { close(); openEditor(id); return; }
  if (act === 'txt') return download((n.title || 'note') + '.txt', `${n.title}\n${fmt(n.updatedAt)}\n\n${n.body}`, 'text/plain');
  if (act === 'del') { if (!confirm('Delete this note permanently?')) return; S.notes = S.notes.filter((x) => x.id !== id); toast('Note deleted'); }
  if (act === 'fav') n.favorite = !n.favorite;
  if (act === 'pin') n.pinned = !n.pinned;
  if (act === 'archive') { n.archived = !n.archived; toast(n.archived ? 'Note archived' : 'Note restored'); }
  save(); render();
});
$('#exportBtn').onclick = () => { download('noteflow-notes.json', JSON.stringify(S.notes, null, 2), 'application/json'); toast('Notes exported'); };
$('#wipeBtn').onclick = () => { if (confirm('Delete ALL notes? This cannot be undone.')) { S.notes = []; save(); render(); toast('All notes deleted'); } };
// Reset the category filter whenever the user opens All Notes from the sidebar
$$('.nav[data-view=notes]').forEach((b) => b.addEventListener('click', () => { S.cat = 'all'; render(); }));

render();
