import {
  addCategory, addItem, deleteCategories, deleteItems, forgetKey, getSnap, hasDefaultSyncUrl, initStore,
  setKey, setSyncCfg, subscribe, syncReady, toggleItem, visibleCategories, visibleItems,
} from '../src/core';
import './manage.css';

const view = document.getElementById('view')!;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]!));
type Recognizer = {lang: string; interimResults: boolean; onresult: (e: {results: {transcript: string}[][]}) => void; start: () => void};
const w = window as unknown as {SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer};
const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
const STATUS = {off: 'Not connected', syncing: 'Syncing…', ok: 'Synced', error: 'Sync error – check URL and token'};

function addForm(id: string, placeholder: string, button: string) {
  return `<form class="add" data-form="${id}"><input type="text" id="${id}" placeholder="${placeholder}" maxlength="120" autocomplete="off" />
    ${SR ? `<button type="button" class="btn ghost" data-dictate="${id}" aria-label="Dictate">🎤</button>` : ''}
    <button class="btn">${button}</button></form>`;
}

function render() {
  const snap = getSnap();
  const {doc, cfg, sync, key} = snap;
  const route = location.hash.replace(/^#/, '') || '/';
  const cats = visibleCategories(doc);
  const m = route.match(/^\/c\/(.+)$/);
  const cat = m ? cats.find(c => c.id === m[1]) : undefined;

  if (!key) {
    view.innerHTML = `<h1>Locked</h1><p class="muted">Open this page with your key on the end of the address (…/manage.html?key=YourKey), or enter it here. The key is 20–35 letters and digits, and case matters.</p>
      <form id="unlock" class="add"><input type="password" id="k" placeholder="Your key" autocomplete="off" /><button class="btn">Unlock</button></form><p class="muted" id="keyerr"></p>`;
    return;
  }
  if (route === '/help') {
    view.innerHTML = `<h1>Help</h1><div class="card"><h2>Lists</h2>Create a list (like Home Work or Yard Work) on the home screen, then open it to add tasks.</div>
      <div class="card"><h2>Tasks</h2>Tick the box to mark a task done. Use ✕ to delete a task; “Clear completed” removes all ticked tasks.</div>
      <div class="card"><h2>Dictation</h2>Use the 🎤 button (where your browser supports it) or your keyboard’s microphone.</div>
      <div class="card"><h2>Arrows</h2>The ← and → buttons at the top go back and forward through the screens you visited.</div>
      <div class="card"><h2>Glasses</h2>Changes made here appear on your glasses after Sync is set up (see Sync). On the glasses: pinch index finger and thumb to select; pinch and rotate your wrist to scroll; use Delete to mark rows and remove them.</div>`;
  } else if (route === '/sync') {
    const glasses = `${new URL('.', location.href).href}?key=${encodeURIComponent(key)}`;
    view.innerHTML = `<h1>Sync</h1><p class="muted">Status: ${syncReady(snap) ? STATUS[sync] : 'Not connected (needs a sync URL)'}</p>
      <form id="sync">${hasDefaultSyncUrl ? '' : `<label class="f" for="u">Sync URL</label><input id="u" type="url" value="${esc(cfg.url)}" placeholder="https://lists.example.com/api" />`}
      <label class="f" for="ci">Cloudflare Access client ID (optional)</label><input id="ci" type="text" value="${esc(cfg.cfId ?? '')}" autocomplete="off" />
      <label class="f" for="cs">Cloudflare Access client secret (optional)</label><input id="cs" type="password" value="${esc(cfg.cfSecret ?? '')}" autocomplete="off" />
      <p><button class="btn">Save</button></p></form>
      <div class="card"><h2>Glasses address</h2><p class="muted">Open this once on your glasses. It contains your key, so keep it private.</p><textarea readonly id="link">${esc(glasses)}</textarea></div>
      <p><button type="button" class="btn ghost" id="forget">Forget key on this device</button></p>`;
  } else if (cat) {
    const items = visibleItems(cat);
    view.innerHTML = `<h1>${esc(cat.name)}</h1>${addForm('newItem', 'Add a task', 'Add')}
      <ul>${items.map(i => `<li class="${i.done ? 'done' : ''}"><input type="checkbox" id="c${i.id}" data-toggle="${i.id}" ${i.done ? 'checked' : ''} /><label for="c${i.id}">${esc(i.text)}</label><button class="del" data-del="${i.id}" aria-label="Delete task">✕</button></li>`).join('') || '<li class="muted">No tasks yet.</li>'}</ul>
      ${items.some(i => i.done) ? '<button class="btn ghost" id="clear">Clear completed</button>' : ''}`;
  } else {
    view.innerHTML = `<h1>Lists</h1>${addForm('newCat', 'New list, e.g. Garage Work', 'Add')}
      <ul>${cats.map(c => { const it = visibleItems(c); const open = it.filter(i => !i.done).length;
        return `<li><a href="#/c/${c.id}">${esc(c.name)}<small>${it.length ? `${open} open of ${it.length}` : 'Empty'}</small></a><button class="del" data-delcat="${c.id}" aria-label="Delete list">✕</button></li>`; }).join('') || '<li class="muted">No lists yet.</li>'}</ul>`;
  }
}

// Re-render on data changes but keep what the person is typing.
function rerender() {
  const a = document.activeElement as HTMLInputElement | null;
  const keep = a && a.id && view.contains(a) ? {id: a.id, v: a.value, s: a.selectionStart} : null;
  render();
  if (keep) {
    const n = document.getElementById(keep.id) as HTMLInputElement | null;
    if (n && n.type !== 'checkbox') { n.value = keep.v; n.focus(); try { n.setSelectionRange(keep.s, keep.s); } catch { /* ignore */ } }
  }
}

view.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target as HTMLFormElement;
  const route = location.hash.replace(/^#/, '');
  if (f.id === 'sync') {
    const u = f.querySelector('#u') as HTMLInputElement | null;
    setSyncCfg({...(u ? {url: u.value.trim()} : {}), cfId: (f.querySelector('#ci') as HTMLInputElement).value.trim(), cfSecret: (f.querySelector('#cs') as HTMLInputElement).value.trim()});
    return;
  }
  if (f.id === 'unlock') {
    if (!setKey((f.querySelector('#k') as HTMLInputElement).value)) document.getElementById('keyerr')!.textContent = 'Key must be 20–35 letters or digits.';
    return;
  }
  const input = f.querySelector('input') as HTMLInputElement;
  const v = input.value;
  if (f.dataset.form === 'newCat') addCategory(v);
  if (f.dataset.form === 'newItem') addItem(route.replace('/c/', ''), v);
  input.value = '';
  input.focus();
});
view.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  const cid = location.hash.replace(/^#\/c\//, '');
  if (t.dataset.delcat && confirm('Delete this list and all its tasks?')) deleteCategories([t.dataset.delcat]);
  if (t.dataset.del) deleteItems(cid, [t.dataset.del]);
  if (t.id === 'clear') { const c = visibleCategories(getSnap().doc).find(x => x.id === cid); if (c) deleteItems(cid, visibleItems(c).filter(i => i.done).map(i => i.id)); }
  if (t.id === 'forget') forgetKey();
  if (t.dataset.dictate && SR) {
    const r = new SR(); r.lang = navigator.language; r.interimResults = false;
    r.onresult = ev => { (document.getElementById(t.dataset.dictate!) as HTMLInputElement).value = ev.results[0][0].transcript; };
    r.start();
  }
  if (t.id === 'link') (t as HTMLTextAreaElement).select();
});
view.addEventListener('change', e => {
  const t = e.target as HTMLInputElement;
  if (t.dataset.toggle) toggleItem(location.hash.replace(/^#\/c\//, ''), t.dataset.toggle);
});
document.getElementById('back')!.onclick = () => history.back();
document.getElementById('fwd')!.onclick = () => history.forward();
window.addEventListener('hashchange', render);

initStore();
subscribe(rerender);
render();
