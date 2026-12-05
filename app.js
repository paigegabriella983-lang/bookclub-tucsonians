import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, doc, addDoc, setDoc, updateDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const MIN = 3;
const PAL = ['#c69c6d','#6f4e37','#e3c9a3','#a0522d','#d9a55b','#8b5e3c','#ead9c2','#b5654a'];
const hex2rgb = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16));
const mix = (h1, h2, t) => '#' + hex2rgb(h1).map((v,i) => Math.round(v*(1-t) + hex2rgb(h2)[i]*t).toString(16).padStart(2,'0')).join('');
const textOn = h => { const [r,g,b] = hex2rgb(h).map(v => { v /= 255; return v <= .03928 ? v/12.92 : ((v+.055)/1.055)**2.4; }); return .2126*r + .7152*g + .0722*b > .22 ? '#2e1f16' : '#fbf3e8'; };
const chip = name => `background:${colorFor(name)};color:${textOn(colorFor(name))}`;
const STARTER = [
  ['The Thursday Murder Club','Richard Osman','Mystery'],['Rebecca','Daphne du Maurier','Mystery'],['The Secret History','Donna Tartt','Mystery'],
  ['Educated','Tara Westover','Memoir'],['Crying in H Mart','Michelle Zauner','Memoir'],['Born a Crime','Trevor Noah','Memoir'],
  ['Project Hail Mary','Andy Weir','Sci-fi'],['The Left Hand of Darkness','Ursula K. Le Guin','Sci-fi'],['Klara and the Sun','Kazuo Ishiguro','Sci-fi'],
  ['Pride and Prejudice','Jane Austen','Classics'],['Frankenstein','Mary Shelley','Classics'],['The Great Gatsby','F. Scott Fitzgerald','Classics']
];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let db = null, books = [], importList = [], importing = false;
let tRot = 0, bRot = 0, chosenTheme = null, picked = null, spinning = false, loaded = false;
const canWrite = true;

const norm = t => String(t || '').trim().replace(/\s+/g,' ');
const key = t => norm(t).toLowerCase();
const open = () => books.filter(b => b.status !== 'read');
function groups(){
  const g = {};
  for (const b of open()) { const k = key(b.theme); (g[k] ||= {name: norm(b.theme), books: []}).books.push(b); }
  return Object.values(g).sort((a,b) => a.name.localeCompare(b.name));
}
function colorFor(name){
  const all = [...new Set(books.map(b => key(b.theme)))].sort();
  return PAL[Math.max(0, all.indexOf(key(name))) % PAL.length];
}
const eligible = () => groups().filter(g => g.books.length >= MIN);
const short = (s,n) => s.length > n ? s.slice(0,n-1) + '…' : s;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function wheelSVG(items, emptyText){
  if (!items.length) return `<circle r="96" fill="var(--panel)" stroke="var(--line)" stroke-width="2"/><text text-anchor="middle" dy="4" font-size="9" fill="var(--soft)">${esc(emptyText)}</text>`;
  const n = items.length, a = 2*Math.PI/n;
  let s = '<g class="rot">';
  items.forEach((it,i) => {
    const a0 = i*a - Math.PI/2, a1 = a0 + a, mid = a0 + a/2;
    const x0 = 96*Math.cos(a0), y0 = 96*Math.sin(a0), x1 = 96*Math.cos(a1), y1 = 96*Math.sin(a1);
    const path = n === 1 ? `<circle r="96" fill="${it.color}"/>` : `<path d="M0 0L${x0.toFixed(2)} ${y0.toFixed(2)}A96 96 0 ${a > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z" fill="${it.color}" stroke="var(--bg)" stroke-width="1.5"/>`;
    const deg = mid*180/Math.PI;
    const fs = n > 10 ? 6.5 : n > 6 ? 7.5 : 9;
    const flip = ((deg % 360) + 360) % 360 > 90 && ((deg % 360) + 360) % 360 < 270;
    s += path + `<text transform="rotate(${(flip ? deg + 180 : deg).toFixed(2)}) translate(${flip ? -88 : 88} 0)" text-anchor="${flip ? 'start' : 'end'}" dy="3" font-size="${fs}" font-weight="700" fill="${textOn(it.color)}" font-family="Figtree,sans-serif">${esc(short(it.label, it.max))}</text>`;
  });
  return s + '</g><circle r="14" fill="var(--ink)"/><circle r="5" fill="var(--bg)"/><circle r="97" fill="none" stroke="var(--ink)" stroke-width="2.5"/>';
}
function setRot(svg, deg, animate){
  const g = svg.querySelector('.rot'); if (!g) return;
  if (!animate) { g.style.transition = 'none'; g.style.transform = `rotate(${deg}deg)`; g.getBoundingClientRect(); g.style.transition = ''; }
  else g.style.transform = `rotate(${deg}deg)`;
}
function drawT(){
  const items = eligible().map(g => ({label: g.name, color: colorFor(g.name), max: 18}));
  $('tw').innerHTML = wheelSVG(items, loaded ? 'Add 3 books to a theme' : 'Loading…');
  setRot($('tw'), tRot, false);
  $('spinT').disabled = spinning || !items.length || !loaded;
}
function themeBooks(){ return chosenTheme ? (groups().find(g => key(g.name) === key(chosenTheme))?.books || []) : []; }
function drawB(){
  const list = themeBooks();
  const col = chosenTheme ? colorFor(chosenTheme) : '#d8c8b4';
  const items = list.map((b,i) => ({label: b.title, color: [col, mix(col, '#fff6ea', .38), mix(col, '#2e1f16', .28)][(list.length % 3 === 1 && i === list.length - 1 && i > 0) ? 1 : i % 3], max: 16}));
  $('bw').innerHTML = wheelSVG(items, chosenTheme ? 'No books left here' : 'Spin the theme first');
  setRot($('bw'), bRot, false);
  $('spinB').disabled = spinning || !list.length;
}
function ticket(state){
  const t = $('ticket'); t.classList.toggle('won', state === 'book');
  if (state === 'theme') {
    t.innerHTML = `<p class="lab">Theme</p><p><span class="chip" style="${chip(chosenTheme)}">${esc(chosenTheme)}</span></p><p class="by">${themeBooks().length} books on this shelf. Now spin the book wheel.</p>`;
  } else if (state === 'book') {
    t.innerHTML = `<p class="lab">The wheel says</p><p class="big">${esc(picked.title)}</p><p class="by">${picked.author ? 'by ' + esc(picked.author) + ' · ' : ''}<span class="chip" style="${chip(picked.theme)}">${esc(norm(picked.theme))}</span></p><button class="go" id="lock">Lock it in</button><button class="small" id="again">Spin again</button>`;
    $('lock').addEventListener('click', lockIn);
    $('again').addEventListener('click', spinBook);
  } else if (state === 'locked') {
    t.innerHTML = `<p class="lab">Locked in</p><p class="big">${esc(picked.title)}</p><p class="by">Happy reading. It's now on the Read so far list.</p><button class="small" id="undo">Undo</button>`;
    $('undo').addEventListener('click', () => unread(picked.id, true));
  } else {
    t.innerHTML = `<p class="lab">This month</p><p class="big">Ready when you are</p><p class="by">Spin the theme wheel to start.</p>`;
  }
}
function spinTo(cur, n, i){
  const a = 360/n, c = i*a + a/2 + (Math.random()-.5)*a*.6;
  const base = cur + 360*5;
  return base + ((360 - c - base % 360) % 360 + 360) % 360;
}
function spinTheme(){
  const el = eligible(); if (!el.length || spinning) return;
  const i = Math.floor(Math.random()*el.length);
  spinning = true; drawT(); $('spinB').disabled = true;
  tRot = spinTo(tRot, el.length, i); setRot($('tw'), tRot, true);
  setTimeout(() => { spinning = false; chosenTheme = el[i].name; bRot = 0; drawT(); drawB(); ticket('theme'); }, reduced() ? 50 : 4300);
}
function spinBook(){
  const list = themeBooks(); if (!list.length || spinning) return;
  const i = Math.floor(Math.random()*list.length);
  spinning = true; drawT(); drawB();
  bRot = spinTo(bRot, list.length, i); setRot($('bw'), bRot, true);
  setTimeout(() => { spinning = false; picked = list[i]; drawT(); drawB(); ticket('book'); }, reduced() ? 50 : 4300);
}
function pickTheme(name){ chosenTheme = name; bRot = 0; drawB(); ticket('theme'); $('bcol').scrollIntoView({behavior:'smooth', block:'center'}); }

function today(){ const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
const status = m => { $('status').textContent = m; };
async function write(fn, okMsg){
  if (!db) { status('The shared list isn\'t connected yet. See the setup steps in README.md.'); return false; }
  try { await fn(); if (okMsg) status(okMsg); return true; }
  catch (e) { console.error(e); status(e?.code === 'permission-denied' ? 'The database refused that change. Check the Firestore rules.' : 'Couldn\'t save just now. Try again.'); return false; }
}
async function lockIn(){
  const b = picked; if (!b) return;
  if (await write(() => updateDoc(doc(db, 'books', b.id), {status: 'read', readAt: today()}))) { ticket('locked'); chosenTheme = null; drawB(); }
}
async function unread(id, fromTicket){
  if (await write(() => updateDoc(doc(db, 'books', id), {status: 'open', readAt: null}), 'Put back on the list.') && fromTicket) { picked = null; ticket('idle'); }
}
async function remove(id){ const b = books.find(x => x.id === id); await write(() => deleteDoc(doc(db, 'books', id)), b ? `Removed “${b.title}”.` : ''); }
function addBook(title, author, theme, by){
  const existing = books.find(b => key(b.theme) === key(theme));
  return write(() => addDoc(collection(db, 'books'), {title: norm(title), author: norm(author), theme: existing ? norm(existing.theme) : norm(theme), status: 'open', by: norm(by), addedAt: today(), readAt: null}));
}
const pendingImport = () => importList.filter(i => !books.some(b => key(b.title) === key(i.title)));
const slug = t => key(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100) || 'book';
async function importBooks(){
  const todo = pendingImport(); if (!todo.length || importing) return;
  importing = true; render(); status(`Importing ${todo.length} books…`);
  let n = 0;
  for (const i of todo) {
    const existing = books.find(b => key(b.theme) === key(i.theme));
    const ok = await write(() => setDoc(doc(db, 'books', 'import-' + slug(i.title)), {title: norm(i.title), author: norm(i.author), theme: existing ? norm(existing.theme) : norm(i.theme), status: 'open', by: '', addedAt: today(), readAt: null}));
    if (!ok) break; n++;
  }
  importing = false;
  if (n === todo.length) status(`Imported ${n} books from your old club page.`);
  render();
}
async function starter(){
  status('Adding starter picks…');
  for (const [t,a,th] of STARTER) { if (!(await addBook(t,a,th,''))) return; }
  status('Added 12 starter picks. Swap them for your own anytime.');
}

function render(){
  const gs = groups();
  $('themeList').innerHTML = gs.map(g => `<option value="${esc(g.name)}">`).join('');
  const pend = loaded && db ? pendingImport() : [];
  const banner = pend.length ? `<div class="empty" style="margin-bottom:18px"><h3>${pend.length} ${pend.length === 1 ? 'book' : 'books'} from your old club page ${pend.length === 1 ? "isn't" : "aren't"} here yet</h3><p><button class="go" id="importBtn" ${importing ? 'disabled' : ''}>${importing ? 'Importing…' : 'Import them'}</button></p></div>` : '';
  if (!loaded) $('list').innerHTML = '<p class="note" style="text-align:left">Loading the list…</p>';
  else if (!books.length && pend.length) $('list').innerHTML = '';
  else if (!books.length) {
    $('list').innerHTML = `<div class="empty"><h3>No suggestions yet</h3><p class="note">Add the first book above, or start with a sample shelf of 12 well-known books across 4 themes and edit from there.</p>${db && !pend.length ? '<p><button id="seed">Add starter picks</button></p>' : ''}</div>`;
    $('seed')?.addEventListener('click', starter);
  } else {
    $('list').innerHTML = gs.length ? gs.map(g => {
      const need = MIN - g.books.length;
      return `<div class="theme"><div class="thead"><div class="left"><span class="chip" style="${chip(g.name)}">${esc(g.name)}</span><span class="count">${g.books.length} ${g.books.length === 1 ? 'book' : 'books'}${need > 0 ? ` · needs ${need} more for the wheel` : ''}</span></div><button class="small" data-pick="${esc(g.name)}">Spin this theme</button></div><ul>${
        g.books.map(b => `<li class="book"><div><span class="t">${esc(b.title)}</span>${b.author ? ` <span class="a">by ${esc(b.author)}</span>` : ''}${b.by ? ` <span class="a">· from ${esc(b.by)}</span>` : ''}</div><button class="x" data-del="${esc(b.id)}" aria-label="Remove ${esc(b.title)}">Remove</button></li>`).join('')
      }</ul></div>`;
    }).join('') : '<p class="note" style="text-align:left">Every suggestion has been read. Add some new ones.</p>';
  }
  if (banner) { $('list').insertAdjacentHTML('afterbegin', banner); $('importBtn')?.addEventListener('click', importBooks); }
  const read = books.filter(b => b.status === 'read').sort((a,b) => String(b.readAt).localeCompare(String(a.readAt)));
  $('hist').innerHTML = read.length ? read.map(b => {
    const [y,m] = String(b.readAt || '').split('-').map(Number);
    const mon = y ? new Date(y, m-1, 1).toLocaleDateString(undefined, {month:'short', year:'numeric'}) : '';
    return `<li><span class="mon">${esc(mon)}</span><div><div class="t">${esc(b.title)}</div><div class="a">${esc(norm(b.theme))}${b.author ? ' · ' + esc(b.author) : ''}</div></div><button class="x" data-back="${esc(b.id)}">Put back</button></li>`;
  }).join('') : '<li><span></span><span class="a">Nothing locked in yet. Your first pick will show here.</span><span></span></li>';
  if (!spinning) { drawT(); drawB(); }
}

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.pick) pickTheme(t.dataset.pick);
  else if (t.dataset.del) remove(t.dataset.del);
  else if (t.dataset.back) unread(t.dataset.back, false);
});
$('spinT').addEventListener('click', spinTheme);
$('spinB').addEventListener('click', spinBook);
try { $('fName').value = localStorage.getItem('bookclub-name') || ''; } catch {}
$('add').addEventListener('submit', async e => {
  e.preventDefault();
  const title = $('fTitle').value, theme = $('fTheme').value, by = $('fName').value;
  if (!norm(title) || !norm(theme)) return;
  if (open().some(b => key(b.title) === key(title))) { status('That one is already on the list.'); return; }
  try { localStorage.setItem('bookclub-name', norm(by)); } catch {}
  if (await addBook(title, $('fAuthor').value, theme, by)) { status(`Added “${norm(title)}” to ${norm(theme)}.`); $('fTitle').value = ''; $('fAuthor').value = ''; $('fTitle').focus(); }
});

render();
try { const r = await fetch('./books-import.json', {cache: 'no-store'}); if (r.ok) { const j = await r.json(); if (Array.isArray(j)) importList = j.filter(i => i && i.title && i.theme); } } catch {}
let firebaseConfig = null, configBroken = false;
try { ({ firebaseConfig } = await import('./firebase-config.js')); } catch (e) { console.error(e); configBroken = true; }
if (configBroken) {
  loaded = true; render();
  status('firebase-config.js has an error. It should hold only "export const firebaseConfig = { ... };" (see README.md).');
} else if (!firebaseConfig || !firebaseConfig.projectId || String(firebaseConfig.apiKey).startsWith('PASTE')) {
  loaded = true; render();
  status('Almost there: paste your Firebase settings into firebase-config.js to turn on the shared list (see README.md).');
} else {
  try {
    db = getFirestore(initializeApp(firebaseConfig));
    const timer = setTimeout(() => { if (!loaded) { loaded = true; status('The list can\'t be reached yet. It will appear once it loads.'); render(); } }, 10000);
    onSnapshot(collection(db, 'books'), snap => {
      clearTimeout(timer);
      books = snap.docs.map(d => ({id: d.id, ...d.data()})).filter(b => b.title && b.theme);
      loaded = true;
      if ($('status').textContent.startsWith('The list can')) status('');
      if (chosenTheme && !themeBooks().length && !spinning) chosenTheme = null;
      render();
    }, err => { clearTimeout(timer); console.error(err); loaded = true; status(err?.code === 'permission-denied' ? 'The database refused access. Check the Firestore rules in README.md.' : 'The list stopped updating. Reload the page to reconnect.'); render(); });
  } catch (e) { console.error(e); loaded = true; status('Couldn\'t connect to Firebase. Double-check firebase-config.js.'); render(); }
}
