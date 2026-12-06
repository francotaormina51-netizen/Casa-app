'use strict';
/* ================= Utilità ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = s => norm(s).replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const vals = col => [...S[col].values()];
const ents = col => [...S[col].entries()];
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* niente */ } },
};

/* ---------- date ---------- */
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const MESI_B = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const GIORNI = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
const GIORNI_B = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dstr(new Date());
const pdate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = pdate(s); d.setDate(d.getDate() + n); return dstr(d); };
const addMonths = (s, n) => {
  const d = pdate(s); const day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return dstr(d);
};
const diffDays = (a, b) => Math.round((pdate(a) - pdate(b)) / 86400000);
const mondayOf = s => { const d = pdate(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dstr(d); };
const fmtB = s => { const d = pdate(s); return `${d.getDate()} ${MESI_B[d.getMonth()]}`; };
const fmtL = s => { const d = pdate(s); return `${GIORNI[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()]}`; };
const wdB = s => GIORNI_B[pdate(s).getDay()];
const quando = s => {
  const n = diffDays(s, today());
  if (n === 0) return 'oggi';
  if (n === 1) return 'domani';
  if (n === -1) return 'ieri';
  if (n > 1) return `tra ${n} giorni`;
  return `da ${-n} giorni`;
};
const euro = n => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(n || 0);
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };

/* ---------- icone dell'interfaccia ---------- */
const SVG = (p, sw = 2.4) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC = {
  back: SVG('<path d="M15 5l-7 7 7 7"/>'),
  next: SVG('<path d="M9 5l7 7-7 7"/>'),
  plus: SVG('<path d="M12 5v14M5 12h14"/>', 2.8),
  minus: SVG('<path d="M5 12h14"/>', 2.8),
  check: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3),
  x: SVG('<path d="M6 6l12 12M18 6L6 18"/>'),
  pen: SVG('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  gear: SVG('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', 2),
  cart: SVG('<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h2.6l2.4 11.2a1.6 1.6 0 0 0 1.6 1.3h8.3a1.6 1.6 0 0 0 1.6-1.2L21 7.5H6"/>'),
  cal: SVG('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  search: SVG('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
  people: SVG('<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9.5" r="2.6"/><path d="M16.5 14.6c2.4.2 4 1.7 4.5 4.4"/>', 2),
  bell: SVG('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
};

/* ================= Costanti dell'app ================= */
const SEZIONI = [
  { id: 'scorte', nome: 'Scorte', img: 'scorte', bg: '#FDE3C6' },
  { id: 'spesa', nome: 'Spesa', img: 'spesa', bg: '#FBD8D2' },
  { id: 'altro', nome: 'Altro', img: 'altro', bg: '#E5ECD3' },
  { id: 'todo', nome: 'To do', img: 'todo', bg: '#EAE1F4' },
  { id: 'calendario', nome: 'Calendario', img: 'calendario', bg: '#DCE4EE' },
  { id: 'pasti', nome: 'Pasti', img: 'pasti', bg: '#FCE6C0' },
  { id: 'spese', nome: 'Spese fisse', img: 'spesefisse', bg: '#ECDDEF' },
  { id: 'faccende', nome: 'Faccende', img: 'faccende', bg: '#DCEBDC' },
];
const CATEGORIE = [
  { id: 'cibo', nome: 'Cibo', img: 'cibo', emo: '#FDE6D3' },
  { id: 'pulizie', nome: 'Pulizie', img: 'pulizie', emo: '#ECE5F6' },
  { id: 'cucina', nome: 'Cucina', img: 'cucina', emo: '#FBE1DA' },
  { id: 'lavanderia', nome: 'Lavanderia', img: 'lavanderia', emo: '#EEE5F5' },
  { id: 'bagno', nome: 'Bagno', img: 'bagno', emo: '#E2EEE0' },
];
const CAT = Object.fromEntries(CATEGORIE.map(c => [c.id, c]));
const PASTELLI = ['#FCE3D6', '#E3ECD2', '#FCEBC6', '#EADFF4', '#DCE6F0', '#FAD9D4', '#DDEBDD', '#F3E2EE'];
const COLORI_MEMBRI = ['#9BB06B', '#E58B6E', '#7FA7C9', '#C38AC0', '#E2B04A', '#62AFA2'];

/* Reparti del supermercato: ordine PROVVISORIO, in attesa della logica di Franco */
const REPARTI = [
  { id: 'frutta-verdura', nome: 'Frutta e verdura', emo: '🥬', gruppi: ['frutta', 'verdura', 'erbe-aromatiche'] },
  { id: 'pane', nome: 'Pane', emo: '🥖', gruppi: ['pane-e-sostituti'] },
  { id: 'gastronomia', nome: 'Gastronomia e salumi', emo: '🧀', gruppi: ['salumi', 'gastronomia-e-piatti-pronti'] },
  { id: 'carne-pesce', nome: 'Carne e pesce', emo: '🥩', gruppi: ['manzo-e-vitello', 'maiale', 'pollame', 'altre-carni', 'pesce', 'frutti-di-mare'] },
  { id: 'frigo', nome: 'Frigo', emo: '🥛', gruppi: ['latte-burro-e-uova', 'formaggi', 'alternative-vegetali', 'pasta-fresca-e-gnocchi'] },
  { id: 'dispensa', nome: 'Dispensa', emo: '🫙', gruppi: ['riso-e-cereali', 'legumi-secchi', 'pasta', 'conserve', 'sughi-e-brodi', 'olio-aceto-e-salse', 'sale-e-spezie', 'farine-e-lieviti', 'zucchero-e-dolcificanti', 'ingredienti-per-dolci', 'frutta-secca-e-semi'] },
  { id: 'colazione', nome: 'Colazione e dolci', emo: '🥣', gruppi: ['colazione', 'caffe-te-e-tisane', 'snack-e-dolciumi'] },
  { id: 'bevande', nome: 'Bevande', emo: '🥤', gruppi: ['acqua-e-bibite', 'vino-birra-e-alcolici'] },
  { id: 'casa', nome: 'Casa e pulizia', emo: '🧽', gruppi: ['detergenti', 'attrezzi-e-accessori', 'rifiuti', 'ambiente-e-insetti', 'piatti-e-lavastoviglie', 'carta-pellicole-e-sacchetti', 'usa-e-getta-e-varie', 'detersivi', 'stiro-e-accessori'] },
  { id: 'persona', nome: 'Cura della persona', emo: '🧴', gruppi: ['carta-e-fazzoletti', 'corpo-e-mani', 'capelli', 'denti', 'viso-e-trucco', 'rasatura', 'igiene-femminile', 'primo-soccorso'] },
  { id: 'animali', nome: 'Animali', emo: '🐾', gruppi: ['animali-domestici'] },
  { id: 'surgelati', nome: 'Surgelati', emo: '🧊', gruppi: ['surgelati'] },
  { id: 'altro', nome: 'Altro', emo: '🛍️', gruppi: [] },
];
const REPARTO_DI_GRUPPO = {};
REPARTI.forEach(r => r.gruppi.forEach(g => { REPARTO_DI_GRUPPO[g] = r.id; }));
function repartoDi(it) {
  if (it.gruppo && REPARTO_DI_GRUPPO[it.gruppo]) return REPARTO_DI_GRUPPO[it.gruppo];
  if (it.categoria === 'bagno') return 'persona';
  if (['pulizie', 'cucina', 'lavanderia'].includes(it.categoria)) return 'casa';
  return 'altro';
}

const FREQ_SPESE = [
  { id: 'settimanale', nome: 'Settimanale', breve: 'settimana', mesi: 12 / 52 },
  { id: 'mensile', nome: 'Mensile', breve: 'mese', mesi: 1 },
  { id: 'bimestrale', nome: 'Ogni 2 mesi', breve: '2 mesi', mesi: 2 },
  { id: 'trimestrale', nome: 'Ogni 3 mesi', breve: '3 mesi', mesi: 3 },
  { id: 'semestrale', nome: 'Ogni 6 mesi', breve: '6 mesi', mesi: 6 },
  { id: 'annuale', nome: 'Annuale', breve: 'anno', mesi: 12 },
];
const FREQ_S = Object.fromEntries(FREQ_SPESE.map(f => [f.id, f]));
const ICONE_SPESE = ['🎬', '📺', '🎵', '🎧', '🏋️', '📱', '☁️', '🎮', '📰', '📚', '🍿', '🚗', '🛡️', '🏠', '💳', '🌐', '💡', '🔥', '💧', '📞', '🗑️', '⚡', '🐶', '⚽'];

const FREQ_FACCENDE = [
  [1, 'ogni giorno'], [2, 'ogni 2 giorni'], [3, 'ogni 3 giorni'], [7, 'ogni settimana'], [14, 'ogni 2 settimane'],
  [30, 'ogni mese'], [60, 'ogni 2 mesi'], [90, 'ogni 3 mesi'], [180, 'ogni 6 mesi'],
];
const freqFaccenda = n => (FREQ_FACCENDE.find(f => f[0] === n) || [n, `ogni ${n} giorni`])[1];
const FACCENDE_PRONTE = [
  ['Pulire il bagno', '🛁', 7], ['Pulire il WC', '🚽', 3], ['Lavare i pavimenti', '🪣', 7], ["Passare l'aspirapolvere", '🧹', 7],
  ['Spolverare', '🪶', 14], ['Pulire la cucina', '🍳', 7], ['Pulire il forno', '🔥', 30], ['Pulire il frigo', '🧊', 30],
  ['Pulire il microonde', '♨️', 14], ['Lavare i piatti', '🍽️', 1], ['Svuotare la lavastoviglie', '🫧', 1], ['Fare la lavatrice', '🧺', 3],
  ['Stendere i panni', '👕', 3], ['Stirare', '👔', 7], ['Cambiare le lenzuola', '🛏️', 7], ['Cambiare gli asciugamani', '🧖', 7],
  ["Buttare l'indifferenziata", '🗑️', 3], ['Buttare la plastica', '♻️', 7], ['Buttare la carta', '📦', 7], ['Buttare il vetro', '🍾', 14],
  ["Buttare l'umido", '🍂', 2], ['Pulire i vetri', '🪟', 30], ['Pulire gli specchi', '🪞', 14], ['Innaffiare le piante', '🪴', 3],
  ['Pulire il filtro della lavatrice', '🌀', 30], ['Decalcificare la macchina del caffè', '☕', 60], ['Pulire la cappa', '💨', 30],
  ['Pulire il divano', '🛋️', 30], ['Lavare le tende', '🪟', 90], ['Pulire il balcone', '🌿', 30], ['Fare la spesa', '🛒', 7],
];
const ICONE_RICETTE = ['🍝', '🍕', '🥗', '🍲', '🥘', '🍛', '🍜', '🍣', '🍔', '🌮', '🥪', '🍳', '🥞', '🧇', '🥐', '🍰', '🧁', '🍪', '🥧', '🍮', '🍗', '🥩', '🐟', '🦐', '🥦', '🍆', '🥔', '🍚', '🫕', '🥙', '🍱', '🥣', '🍓', '🥤'];

/* ================= Dati ================= */
const COLS = ['scorte', 'dispense', 'spesa', 'altro', 'todo', 'eventi', 'ricette', 'pasti', 'spese', 'faccende', 'extra'];
const S = {};
COLS.forEach(c => { S[c] = new Map(); });
let SOLA_LETTURA = false;
let DL = null;
let IN_CLAUDE = false;
let API = null;          // collegamento al server (Supabase), vedi api.js
let SESSIONE = null;     // utente collegato
let PROFILO = null;      // { id, nome, colore }
let ME = null;           // id dell'utente collegato
let CASE = [];           // case a cui si ha accesso
let CASA = null;         // casa aperta { id, nome, foto, codice }
let MEMBRI = [];         // persone della casa aperta { id, nome, colore }
let casaPronta = false;
let staccaCasa = null;

/* ---------- senza rete: copia locale della casa e modifiche in attesa ---------- */
const CHIAVE_CACHE = hid => 'casa-cache-' + hid;
const CHIAVE_ATTESA = 'casa-attesa';
let IN_ATTESA = {};
try { IN_ATTESA = JSON.parse(ls.get(CHIAVE_ATTESA) || '{}') || {}; } catch (e) { IN_ATTESA = {}; }
const salvaAttesa = () => ls.set(CHIAVE_ATTESA, JSON.stringify(IN_ATTESA));
let timerCache = 0;
function salvaCache() {
  if (!CASA || !casaPronta) return;
  clearTimeout(timerCache);
  const hid = CASA.id;
  timerCache = setTimeout(() => {
    if (!CASA || CASA.id !== hid) return;
    const dati = {};
    COLS.forEach(c => { dati[c] = Object.fromEntries(S[c]); });
    ls.set(CHIAVE_CACHE(hid), JSON.stringify({ t: Date.now(), membri: MEMBRI, dati }));
  }, 700);
}
function leggiCache(hid) {
  try { return JSON.parse(ls.get(CHIAVE_CACHE(hid)) || 'null'); } catch (e) { return null; }
}
let avvisoOffline = 0;
function erroreScrittura(job) {
  IN_ATTESA[chiaveDoc(job.hid, job.col, job.id)] = job;
  salvaAttesa();
  if (Date.now() - avvisoOffline > 60000) {
    avvisoOffline = Date.now();
    toast('Sei senza rete: salvo le modifiche appena torna la connessione', { info: true });
  }
}
let inviando = false;
async function inviaInAttesa() {
  if (inviando || !API || !SESSIONE) return;
  const lavori = Object.entries(IN_ATTESA);
  if (!lavori.length) return;
  inviando = true;
  for (const [k, j] of lavori) {
    try { await API.writeDoc(j.hid, j.col, j.id, j.data); delete IN_ATTESA[k]; salvaAttesa(); } catch (e) { break; }
  }
  inviando = false;
}
window.addEventListener('online', () => { inviaInAttesa(); if (CASA && casaPronta) ricaricaDati().catch(() => {}); });
/* Una scrittura alla volta per ogni elemento; se ne arrivano altre, vale l'ultima */
const codaScritture = new Map();
const chiaveDoc = (hid, col, id) => hid + '/' + col + '/' + id;
function scriviDoc(col, id, data) {
  const hid = CASA && CASA.id;
  if (!hid) return;
  const key = chiaveDoc(hid, col, id);
  const q = codaScritture.get(key);
  if (q) { q.next = data; return; }
  const st = { next: data };
  codaScritture.set(key, st);
  (async () => {
    while (st.next !== undefined) {
      const job = st.next;
      st.next = undefined;
      try { await API.writeDoc(hid, col, id, job); if (IN_ATTESA[key]) { delete IN_ATTESA[key]; salvaAttesa(); } } catch (e) {
        try { await sleep(800 + Math.random() * 800); await API.writeDoc(hid, col, id, job); } catch (e2) { erroreScrittura({ hid, col, id, data: job }); }
      }
    }
    codaScritture.delete(key);
  })();
}
const backend = {
  write: scriviDoc,
  writeAsync: (col, id, data) => API.writeDoc(CASA.id, col, id, data),
};
/* Modifiche arrivate dal server (anche fatte dall'altra persona) */
function applicaRiga(r) {
  if (!CASA || r.house_id !== CASA.id || !S[r.col]) return;
  const k = chiaveDoc(r.house_id, r.col, r.id);
  if (codaScritture.has(k) || IN_ATTESA[k]) return;
  if (r.deleted) S[r.col].delete(r.id); else S[r.col].set(r.id, r.doc);
  if (r.col === 'extra') catCache = null;
  salvaCache();
  scheduleRender();
}
async function ricaricaDati() {
  if (!CASA) return;
  const hid = CASA.id;
  const righe = await API.loadDocs(hid);
  if (!CASA || CASA.id !== hid) return;
  const nuovo = {};
  COLS.forEach(c => { nuovo[c] = new Map(); });
  righe.forEach(r => { if (nuovo[r.col]) nuovo[r.col].set(r.id, r.doc); });
  // le modifiche non ancora salvate sul server restano visibili
  Object.values(IN_ATTESA).forEach(j => {
    if (j.hid !== hid || !nuovo[j.col]) return;
    if (j.data === null) nuovo[j.col].delete(j.id); else nuovo[j.col].set(j.id, j.data);
  });
  COLS.forEach(c => { S[c] = nuovo[c]; });
  catCache = null;
  salvaCache();
  scheduleRender();
}
async function ricaricaMembri() {
  if (!CASA) return;
  MEMBRI = await API.members(CASA.id);
  scheduleRender();
}
async function caricaCase() {
  try {
    CASE = await API.myHouses();
    ls.set('casa-case-' + ME, JSON.stringify(CASE));
  } catch (e) {
    let salvate = null;
    try { salvate = JSON.parse(ls.get('casa-case-' + ME) || 'null'); } catch (e2) { salvate = null; }
    if (!salvate) throw e;
    CASE = salvate;
  }
  if (CASA) {
    const c = CASE.find(x => x.id === CASA.id);
    if (c) CASA = c; else chiudiCasa();
  }
  scheduleRender();
}
function chiudiCasa() {
  if (staccaCasa) { staccaCasa(); staccaCasa = null; }
  CASA = null;
  MEMBRI = [];
  casaPronta = false;
  COLS.forEach(c => { S[c] = new Map(); });
}
async function apriCasa(hid) {
  const c = CASE.find(x => x.id === hid);
  if (!c) { go('case'); return false; }
  if (CASA && CASA.id === hid && casaPronta) return true;
  chiudiCasa();
  CASA = c;
  ls.set('casa-ultima', hid);
  // apre subito con la copia salvata sul telefono, poi aggiorna dal server
  const cache = leggiCache(hid);
  if (cache && cache.dati) {
    COLS.forEach(col => { S[col] = new Map(Object.entries(cache.dati[col] || {})); });
    MEMBRI = cache.membri || [];
    catCache = null;
    casaPronta = true;
  }
  render();
  try {
    await ricaricaMembri();
    staccaCasa = API.subscribe(hid, applicaRiga, stato => { if (stato === 'SUBSCRIBED' && casaPronta) ricaricaDati().catch(() => {}); });
    await inviaInAttesa();
    await ricaricaDati();
    API.purge(hid).catch(() => {});
  } catch (e) {
    toast(cache ? 'Sei senza rete: vedi i dati salvati sul telefono' : 'Non riesco a caricare la casa. Controlla la connessione', { info: true });
  }
  casaPronta = true;
  scheduleRender();
  return true;
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && CASA && casaPronta) {
    inviaInAttesa().then(() => ricaricaDati()).catch(() => {});
    ricaricaMembri().catch(() => {});
  }
});

function put(col, id, data) {
  S[col].set(id, data);
  if (col === 'extra') catCache = null;
  backend.write(col, id, data);
  salvaCache();
  scheduleRender();
}
function del(col, id) {
  S[col].delete(id);
  if (col === 'extra') catCache = null;
  backend.write(col, id, null);
  salvaCache();
  scheduleRender();
}

/* ---------- catalogo ---------- */
let CATALOGO = [];
let catCache = null;
let catCacheKey = null;
function allCatalog() {
  if (catCache && catCacheKey === S.extra) return catCache;
  const extra = ents('extra').map(([id, e]) => ({ ref: id, nome: e.nome, icona: e.icona || '🛍️', categoria: e.categoria, gruppo: null, n: norm(e.nome), extra: true }));
  catCache = CATALOGO.concat(extra);
  catCacheKey = S.extra;
  return catCache;
}
function searchCatalog(q, cat) {
  const nq = norm(q.trim());
  if (!nq) return [];
  const res = [];
  for (const it of allCatalog()) {
    if (cat && it.categoria !== cat) continue;
    const n = it.n;
    let sc = -1;
    if (n.startsWith(nq)) sc = 0;
    else if (n.includes(' ' + nq) || n.includes("'" + nq) || n.includes('(' + nq)) sc = 1;
    if (sc >= 0) res.push([sc, it]);
  }
  res.sort((a, b) => a[0] - b[0] || a[1].nome.length - b[1].nome.length || a[1].nome.localeCompare(b[1].nome, 'it'));
  return res.slice(0, 40).map(r => r[1]);
}
const GRUPPO_ORD = {};
GRUPPI.forEach((g, i) => { GRUPPO_ORD[g.id] = i; });

/* ---------- persone della casa ---------- */
const casaDoc = () => (CASA ? { nomeCasa: CASA.nome } : null);
const membri = () => MEMBRI;
const membro = id => MEMBRI.find(m => m.id === id);
const TUTTI = v => v === 'tutti' || v === 'entrambi';
const nomeMembro = id => (TUTTI(id) ? 'Tutti' : ((membro(id) || {}).nome || 'Ex membro'));
const sceltePersone = () => [...MEMBRI.map(m => m.id), 'tutti'];
const prossimoMembro = id => {
  const ids = MEMBRI.map(m => m.id);
  const i = ids.indexOf(id);
  return ids[(i + 1) % ids.length] || ids[0] || null;
};
function iniziale(nome) { return ((nome || '?').trim().charAt(0) || '?').toUpperCase(); }
function avatar(id) {
  if (TUTTI(id)) return `<span class="avs">${MEMBRI.slice(0, 3).map(m => avatar(m.id)).join('')}</span>`;
  const m = membro(id);
  if (!m) return id ? '<span class="av" style="background:#C9B8B1">?</span>' : '';
  return `<span class="av" style="background:${esc(m.colore)}">${esc(iniziale(m.nome))}</span>`;
}

/* ---------- stato derivato ---------- */
/* ---------- dispense (più dispense dentro Scorte) ---------- */
const DISP_PRINCIPALE = 'principale';
const dispDi = x => x.dispensa || DISP_PRINCIPALE;
function dispense() {
  const p = S.dispense.get(DISP_PRINCIPALE);
  const extra = ents('dispense').filter(([id]) => id !== DISP_PRINCIPALE)
    .sort((a, b) => (a[1].creata || 0) - (b[1].creata || 0)).map(([id, d]) => ({ id, nome: d.nome || 'Dispensa' }));
  return [{ id: DISP_PRINCIPALE, nome: (p && p.nome) || 'Dispensa di casa' }, ...extra];
}
const chiaveDisp = () => 'casa-dispensa' + (typeof CASA !== 'undefined' && CASA ? '-' + CASA.id : '');
function dispCorrente() { const v = ls.get(chiaveDisp()); return dispense().some(d => d.id === v) ? v : DISP_PRINCIPALE; }
function setDisp(id) { ls.set(chiaveDisp(), id); }
const nomeDisp = id => (dispense().find(d => d.id === id) || { nome: 'Dispensa' }).nome;
const findScorta = (ref, disp) => ents('scorte').find(([, x]) => x.ref === ref && (disp === undefined || dispDi(x) === disp)) || null;
const presente = ref => vals('scorte').some(x => x.ref === ref && x.stato === 'presente');
const inLista = ref => vals('spesa').some(x => x.ref === ref && !x.fatto);

function addToSpesa(it, commento = '', scortaId = null) {
  if (inLista(it.ref)) return false;
  put('spesa', uid(), {
    ref: it.ref, nome: it.nome, icona: it.icona, categoria: it.categoria, gruppo: it.gruppo || null,
    commento: commento || '', fatto: false, creato: Date.now(), prima: null, scorta: scortaId || null,
  });
  const sc = scortaId && S.scorte.get(scortaId) ? [scortaId, S.scorte.get(scortaId)] : findScorta(it.ref);
  if (sc && !sc[1].inLista) put('scorte', sc[0], { ...sc[1], inLista: true });
  return true;
}

/* ================= Interfaccia: base ================= */
let rq = 0;
function scheduleRender() { if (!rq) rq = requestAnimationFrame(() => { rq = 0; render(); }); }

let toastTimer = 0;
function toast(msg, { info = false, undo = null } = {}) {
  const t = $('#toast');
  t.className = info ? 'info' : '';
  t.innerHTML = `<span class="tic">${info ? '!' : IC.check}</span><span class="tm">${esc(msg)}</span>${undo ? '<button class="tu">Annulla</button>' : ''}<button class="tx" aria-label="Chiudi">${IC.x}</button>`;
  void t.offsetWidth;
  t.classList.add('show');
  const hide = () => t.classList.remove('show');
  $('.tx', t).onclick = hide;
  if (undo) $('.tu', t).onclick = () => { hide(); undo(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide, undo ? 5000 : 3200);
}

let sheetOnClose = null;
function openSheet(html, { tall = false, onClose = null } = {}) {
  const root = $('#sheet');
  root.innerHTML = `<div class="sh-bg" data-act="closeSheet"></div><div class="sh${tall ? ' tall' : ''}" role="dialog"><div class="sh-grip"></div>${html}</div>`;
  root.classList.add('open');
  document.body.classList.add('noscroll');
  sheetOnClose = onClose;
  return $('.sh', root);
}
function closeSheet(silent) {
  const root = $('#sheet');
  if (!root.classList.contains('open')) return;
  root.classList.remove('open');
  root.innerHTML = '';
  document.body.classList.remove('noscroll');
  const cb = sheetOnClose;
  sheetOnClose = null;
  if (cb && !silent) cb();
}
const sheetHead = (title, extra = '') => `<div class="sh-h">${extra}<h2>${esc(title)}</h2><button class="iconbtn" data-act="closeSheet" aria-label="Chiudi">${IC.x}</button></div>`;

function ask(msg, okLabel, onOk, sub = '') {
  openSheet(`${sheetHead(msg)}${sub ? `<p class="sub" style="margin:0 4px 6px">${esc(sub)}</p>` : ''}
    <div class="btnrow"><button class="btn grey" data-act="closeSheet" style="padding:16px">Annulla</button><button class="btn primary" id="askOk" style="padding:16px">${esc(okLabel)}</button></div>`);
  $('#askOk').onclick = () => { closeSheet(true); onOk(); };
}

/* ---------- router ---------- */
let route = 'home';
const parseRoute = () => {
  const h = (location.hash || '').replace(/^#/, '');
  if (h.includes('=')) return 'case';
  return h || 'case';
};
function go(r) {
  if (parseRoute() === r) { route = r; window.scrollTo(0, 0); render(); return; }
  location.hash = r;
}
function parentOf(r) {
  if (r === 'home') return 'case';
  if (r === 'registrati' || r === 'password') return 'accedi';
  if (r.startsWith('scorte-')) return 'scorte';
  if (r.startsWith('ricetta-')) return 'ricette';
  if (r === 'tema') return 'impostazioni';
  return 'home';
}
window.addEventListener('hashchange', () => { route = parseRoute(); closeSheet(true); window.scrollTo(0, 0); render(); });

function header(title, { img = null, emo = null, back = true, right = '' } = {}) {
  return `<header class="top">${back ? `<button class="iconbtn" data-act="back" aria-label="Indietro">${IC.back}</button>` : ''}${img ? `<img class="hicon" src="img/${img}.png" alt="">` : ''}${emo ? `<span class="hemo">${emo}</span>` : ''}<h1${title.length > 14 ? ' class="long"' : ''}>${esc(title)}</h1>${right}</header>`;
}
const emptyState = (emo, text) => `<div class="empty"><div class="e-emo">${emo}</div>${esc(text)}</div>`;
const fab = (act, attrs = '') => `<button class="fab" data-act="${act}" ${attrs} aria-label="Aggiungi">${IC.plus}</button>`;

/* ---------- render principale ---------- */
const VIEWS = {};
const ROTTE_ACCESSO = ['accedi', 'registrati', 'password'];
function render() {
  const app = $('#app');
  let html;
  if (!pronto) html = `<div class="splash"><div><img src="img/scorte.png" alt=""><b>Un attimo…</b></div></div>`;
  else if (RECUPERO) html = VIEWS.nuovaPassword();
  else if (!SESSIONE) html = (VIEWS[ROTTE_ACCESSO.includes(route) ? route : 'accedi'])();
  else if (route === 'case' || ROTTE_ACCESSO.includes(route) || !CASA) html = VIEWS.case();
  else if (!casaPronta) html = `<div class="splash"><div>${casaSvg(CASA, 0)}<b>Apro ${esc(CASA.nome)}…</b></div></div>`;
  else {
    const r = route;
    let v;
    if (r.startsWith('scorte-')) v = () => VIEWS.scorteCat(r.slice(7));
    else if (r.startsWith('ricetta-')) v = () => VIEWS.ricetta(r.slice(8));
    else v = VIEWS[r] || VIEWS.home;
    html = v();
  }
  // conserva il campo in cui si sta scrivendo
  const a = document.activeElement;
  const keep = a && a.id && app.contains(a) ? { id: a.id, v: a.value, s: a.selectionStart, e: a.selectionEnd } : null;
  app.innerHTML = html;
  if (keep) {
    const el = document.getElementById(keep.id);
    if (el && el.type !== 'file') {
      el.value = keep.v;
      el.focus();
      try { el.setSelectionRange(keep.s, keep.e); } catch (e) { /* campo data */ }
    }
  }
}

/* ---------- eventi ---------- */
const ACT = {};
const FORM = {};
const INPUT = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACT[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const fn = FORM[f.dataset.form];
  if (fn) fn(f, new FormData(f));
});
document.addEventListener('input', e => {
  const el = e.target.closest('[data-in]');
  if (!el) return;
  const fn = INPUT[el.dataset.in];
  if (fn) fn(el, e);
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-ch]');
  if (!el) return;
  const fn = INPUT[el.dataset.ch];
  if (fn) fn(el, e);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

ACT.closeSheet = () => closeSheet();
ACT.back = () => go(parentOf(route));
ACT.go = el => go(el.dataset.to);
/* ---------- contatti ---------- */
const CONTATTO = 'info@dailyhomeapp.com';
const contattaci = () => `<p class="contatto">Hai bisogno di aiuto? <a href="mailto:${CONTATTO}">Contattaci</a></p>`;
ACT.contattaci = () => { location.href = 'mailto:' + CONTATTO; };
ACT.soon = el => toast(el.dataset.msg || 'Disponibile in una prossima versione', { info: true });

/* ================= Avvio ================= */
let pronto = false;
let RECUPERO = false;
let accessoUtente;
let accessoPromessa = null;
function dopoAccesso(sessione) {
  const u = sessione ? sessione.user.id : null;
  if (u && u === accessoUtente && accessoPromessa) return accessoPromessa;
  accessoUtente = u;
  accessoPromessa = _dopoAccesso(sessione);
  return accessoPromessa;
}
async function _dopoAccesso(sessione) {
  SESSIONE = sessione;
  ME = sessione ? sessione.user.id : null;
  if (!sessione) {
    try { Object.keys(localStorage).filter(k => k.startsWith('casa-cache-') || k.startsWith('casa-case-') || k.startsWith('casa-profilo-')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* niente */ }
    IN_ATTESA = {}; salvaAttesa();
    PROFILO = null; CASE = []; chiudiCasa(); scheduleRender(); return;
  }
  try {
    PROFILO = await API.myProfile(ME);
    ls.set('casa-profilo-' + ME, JSON.stringify(PROFILO));
  } catch (e) {
    try { PROFILO = JSON.parse(ls.get('casa-profilo-' + ME) || 'null'); } catch (e2) { PROFILO = null; }
  }
  try { await caricaCase(); } catch (e) {
    toast('Non riesco a raggiungere il server. Controlla la connessione', { info: true });
  }
  if (ROTTE_ACCESSO.includes(route)) go('case');
  const r = parseRoute();
  if (r !== 'case' && !ROTTE_ACCESSO.includes(r) && !CASA) {
    const ultima = ls.get('casa-ultima');
    if (ultima && CASE.some(c => c.id === ultima)) await apriCasa(ultima);
    else go('case');
  }
  scheduleRender();
}
if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.CASA_FINTA) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
async function start() {
  const frammento = new URLSearchParams((location.hash || '').replace(/^#/, ''));
  if (frammento.get('error_description')) {
    setTimeout(() => toast(frammento.get('error_code') === 'otp_expired'
      ? 'Il link è scaduto o è già stato usato: accedi o chiedine uno nuovo'
      : 'Il link non funziona: accedi o chiedine uno nuovo', { info: true }), 400);
    history.replaceState(null, '', location.pathname);
  }
  route = parseRoute();
  if (!window.CASA_FINTA && !(CONFIG && CONFIG.url && CONFIG.key)) {
    $('#app').innerHTML = `<div class="splash"><div><img src="img/scorte.png" alt=""><b>Il sito è quasi pronto</b><p class="sub" style="margin-top:8px">Manca il collegamento al server.</p></div></div>`;
    return;
  }
  render();
  const catP = fetch('catalogo.json').then(r => r.json()).catch(() => []);
  API = creaApi();
  API.onAuth((evento, sessione) => {
    if (evento === 'PASSWORD_RECOVERY') { RECUPERO = true; SESSIONE = sessione; scheduleRender(); return; }
    if (evento === 'SIGNED_OUT') { dopoAccesso(null); return; }
    if (evento === 'SIGNED_IN' && (!SESSIONE || SESSIONE.user.id !== (sessione && sessione.user.id))) dopoAccesso(sessione);
    else if (sessione) SESSIONE = sessione;
  });
  const raw = await catP;
  CATALOGO = (Array.isArray(raw) ? raw : []).map(o => ({ ref: o.id, nome: o.nome.it, icona: o.icona, categoria: o.categoria, gruppo: o.gruppo, n: norm(o.nome.it) }));
  catCache = null;
  let sessione = null;
  try { sessione = await API.session(); } catch (e) { sessione = null; }
  if (sessione) await dopoAccesso(sessione);
  pronto = true;
  render();

}
