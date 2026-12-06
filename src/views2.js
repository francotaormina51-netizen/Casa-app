/* ================= Calendario ================= */
let calMese = null;
let calSel = null;
const coloreChi = chi => TUTTI(chi) ? '#F2C14E' : ((membro(chi) || {}).colore || '#C9AFA6');
const COLORE_SPESE = '#B79AD8';

function vociCalendario() {
  return [
    ...ents('eventi').map(([id, e]) => ({ tipo: 'ev', id, data: e.data, ora: e.ora || '', titolo: e.titolo, chi: e.chi })),
    ...ents('spese').filter(([, s]) => s.scadenza).map(([id, s]) => ({
      tipo: 'sp', id, data: s.scadenza, ora: '', titolo: `${s.tipo === 'bolletta' ? 'Scadenza' : 'Rinnovo'} ${s.nome}`, icona: s.icona || '💳',
    })),
  ];
}
VIEWS.calendario = () => {
  const t = today();
  const ym = calMese || t.slice(0, 7);
  const [y, m] = ym.split('-').map(Number);
  const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const nGiorni = new Date(y, m, 0).getDate();
  const voci = vociCalendario();
  const dots = {};
  voci.forEach(v => {
    const arr = dots[v.data] = dots[v.data] || [];
    if (arr.length < 3) arr.push(v.tipo === 'sp' ? COLORE_SPESE : coloreChi(v.chi));
  });
  let cells = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map(w => `<div class="wd">${w}</div>`).join('');
  for (let i = 0; i < offset; i++) cells += '<div class="cal-d out"></div>';
  for (let d = 1; d <= nGiorni; d++) {
    const ds = `${ym}-${pad(d)}`;
    const cls = [ds === t ? 'today' : '', ds === calSel ? 'sel' : ''].join(' ');
    cells += `<button class="cal-d ${cls}" data-act="calDay" data-d="${ds}">${d}<span class="dots">${(dots[ds] || []).map(c => `<i style="background:${c}"></i>`).join('')}</span></button>`;
  }
  let lista = calSel ? voci.filter(v => v.data === calSel) : voci.filter(v => v.data >= t && v.data <= addDays(t, 60));
  lista = lista.sort((a, b) => (a.data + a.ora).localeCompare(b.data + b.ora)).slice(0, 40);
  const rows = lista.map(v => {
    const dbox = `<span class="dbox"><small>${wdB(v.data)}</small><b>${fmtB(v.data)}</b></span>`;
    if (v.tipo === 'sp') {
      return `<button class="row ev" style="width:100%;text-align:left" data-act="spesaDett" data-id="${v.id}">${dbox}<span class="ora">—</span><span class="emo sq" style="width:38px;height:38px;font-size:20px;background:#EFE3F5">${v.icona}</span>
        <span class="main"><b>${esc(v.titolo)}</b><span class="chip small" style="background:#EBDDF5;color:#6E4F99;margin-top:4px">Spese fisse</span></span></button>`;
    }
    return `<button class="row ev" style="width:100%;text-align:left" data-act="editEvento" data-id="${v.id}">${dbox}<span class="ora">${esc(v.ora || '—')}</span>${avatar(v.chi)}<span class="main"><b>${esc(v.titolo)}</b></span></button>`;
  }).join('');
  const titoloLista = calSel ? fmtL(calSel) : 'Prossimi giorni';
  return header('Calendario', { img: 'calendario' })
    + `<div class="card cal"><div class="cal-h"><button data-act="calMese" data-d="-1" aria-label="Mese precedente">${IC.back}</button><b>${MESI[m - 1].charAt(0).toUpperCase() + MESI[m - 1].slice(1)} ${y}</b><button data-act="calMese" data-d="1" aria-label="Mese successivo">${IC.next}</button></div>
      <div class="cal-g">${cells}</div></div>
      <div class="section-t">${esc(titoloLista)}${calSel ? '<button class="chip grey small" data-act="calTutti" style="margin-left:auto">Mostra tutti</button>' : ''}</div>
      ${rows ? `<div class="list">${rows}</div>` : emptyState('📅', calSel ? 'Niente in questo giorno. Tocca + per aggiungere.' : 'Nessun impegno nei prossimi giorni.')}`
    + fab('nuovoEvento');
};
ACT.calMese = el => {
  const ym = calMese || today().slice(0, 7);
  calMese = addMonths(ym + '-01', Number(el.dataset.d)).slice(0, 7);
  render();
};
ACT.calDay = el => { calSel = calSel === el.dataset.d ? null : el.dataset.d; render(); };
ACT.calTutti = () => { calSel = null; render(); };

let EV = null;
function openEvento(id) {
  const e = id ? S.eventi.get(id) : null;
  EV = { id: id || null, chi: e ? e.chi : (ME || 'tutti') };
  openSheet(`${sheetHead(id ? 'Modifica impegno' : 'Nuovo impegno')}
    <form data-form="salvaEvento">
      <div class="field"><label for="evT">Cosa</label><input class="inp" id="evT" name="titolo" value="${esc(e ? e.titolo : '')}" placeholder="Es. Cena da amici" autocomplete="off"></div>
      <div class="btnrow" style="margin-top:0">
        <div class="field"><label for="evD">Giorno</label><input class="inp" type="date" id="evD" name="data" value="${esc(e ? e.data : (calSel || today()))}"></div>
        <div class="field"><label for="evO">Ora</label><input class="inp" type="time" id="evO" name="ora" value="${esc(e ? (e.ora || '') : '')}"></div>
      </div>
      <div class="field"><span class="flabel">Di chi</span><div class="choices">${sceltePersone().map(k => `<button type="button" class="choice ${EV.chi === k || (TUTTI(EV.chi) && TUTTI(k)) ? 'on' : ''}" data-act="evChi" data-k="${k}">${avatar(k)}${esc(nomeMembro(k))}</button>`).join('')}</div></div>
      <div class="btnrow">${id ? `<button type="button" class="btn grey" style="padding:16px" data-act="eliminaEvento" data-id="${id}">Elimina</button>` : ''}<button class="btn primary" style="padding:16px">Salva</button></div>
    </form>`);
}
ACT.nuovoEvento = () => openEvento(null);
ACT.editEvento = el => openEvento(el.dataset.id);
ACT.evChi = el => { EV.chi = el.dataset.k; $$('[data-act="evChi"]').forEach(b => b.classList.toggle('on', b.dataset.k === EV.chi)); };
FORM.salvaEvento = (f, fd) => {
  const titolo = String(fd.get('titolo') || '').trim();
  const data = String(fd.get('data') || '');
  if (!titolo || !data) { toast('Scrivi cosa e il giorno', { info: true }); return; }
  const id = EV.id || uid();
  const prev = EV.id ? S.eventi.get(EV.id) : {};
  put('eventi', id, { ...prev, titolo, data, ora: String(fd.get('ora') || ''), chi: EV.chi, creato: (prev && prev.creato) || Date.now() });
  closeSheet();
};
ACT.eliminaEvento = el => {
  const id = el.dataset.id;
  const e = S.eventi.get(id);
  closeSheet();
  del('eventi', id);
  toast('Impegno eliminato', { undo: () => put('eventi', id, e) });
};

/* ================= Pasti ================= */
let settimana = null;
const SLOT = [['pranzo', 'Pranzo', '🍲'], ['cena', 'Cena', '🍽️'], ['altro', 'Altro', '⭐']];
const mancantiRicetta = r => (r.ingredienti || []).filter(i => !presente(i.ref));

function vPasti(tab) {
  const seg = `<div class="seg"><button class="${tab === 'settimana' ? 'on' : ''}" data-act="go" data-to="pasti">📅 Settimana</button><button class="${tab === 'ricette' ? 'on' : ''}" data-act="go" data-to="ricette">📖 Ricette</button></div>`;
  const head = header('Pasti', { img: 'pasti' }) + seg;
  if (tab === 'ricette') {
    return head + `<div class="card search">${IC.search}<input id="ricQ" placeholder="Cerca una ricetta…" value="${esc(ricQ)}" data-in="ricQ" autocomplete="off"></div>
      <div id="ricGrid">${ricGridHtml()}</div>` + fab('nuovaRicetta');
  }
  const t = today();
  const lun = settimana || mondayOf(t);
  const dom = addDays(lun, 6);
  let days = '';
  for (let i = 0; i < 7; i++) {
    const d = addDays(lun, i);
    const p = S.pasti.get(d) || {};
    days += `<div class="card day ${d === t ? 'today' : ''}"><div class="day-h" style="background:${PASTELLI[i % PASTELLI.length]}"><span class="dl">${wdB(d)}</span><b>${GIORNI[pdate(d).getDay()]}</b><small>${fmtB(d)}</small></div>
      ${SLOT.map(([k, nome, emo]) => `<div class="slot"><span class="sl"><span>${emo}</span>${nome}</span><span class="pills">${(p[k] || []).map((rid, j) => {
        const r = S.ricette.get(rid);
        return r ? `<button class="pill p${(j + i) % 4}" data-act="pillMenu" data-d="${d}" data-k="${k}" data-rid="${rid}">${esc(r.nome)}</button>` : '';
      }).join('')}<button class="pill add" data-act="addPasto" data-d="${d}" data-k="${k}" aria-label="Aggiungi">+</button></span></div>`).join('')}</div>`;
  }
  return head + `<div class="weeknav"><button data-act="weekNav" data-d="-7" aria-label="Settimana precedente">${IC.back}</button><b>${fmtB(lun)} – ${fmtB(dom)}</b><button data-act="weekNav" data-d="7" aria-label="Settimana successiva">${IC.next}</button></div>`
    + days
    + `<div class="sticky-bottom"><button class="bigbtn btn primary" data-act="mancantiSett">${IC.cart}Aggiungi alla spesa quello che manca</button></div>`;
}
VIEWS.pasti = () => vPasti('settimana');
VIEWS.ricette = () => vPasti('ricette');
ACT.weekNav = el => { settimana = addDays(settimana || mondayOf(today()), Number(el.dataset.d)); render(); };

function setSlot(d, k, fn) {
  const p = { pranzo: [], cena: [], altro: [], ...(S.pasti.get(d) || {}) };
  p[k] = fn([...(p[k] || [])]);
  if (!p.pranzo.length && !p.cena.length && !p.altro.length) del('pasti', d);
  else put('pasti', d, p);
}
ACT.pillMenu = el => {
  const { d, k, rid } = el.dataset;
  const r = S.ricette.get(rid);
  if (!r) return;
  const nomeSlot = SLOT.find(s => s[0] === k)[1];
  openSheet(`${sheetHead(r.nome)}<p class="sub" style="margin:0 4px 14px">${esc(fmtL(d))} · ${nomeSlot}</p>
    <div class="btnrow"><button class="btn grey" style="padding:16px" id="pmTogli">Togli</button><button class="btn primary" style="padding:16px" data-act="go" data-to="ricetta-${rid}">Apri ricetta</button></div>`);
  $('#pmTogli').onclick = () => { setSlot(d, k, arr => { const i = arr.indexOf(rid); if (i >= 0) arr.splice(i, 1); return arr; }); closeSheet(); };
};
ACT.addPasto = el => openPickRicetta(el.dataset.d, el.dataset.k);
function openPickRicetta(d, k) {
  const nomeSlot = SLOT.find(s => s[0] === k)[1];
  const list = ents('ricette').sort((a, b) => a[1].nome.localeCompare(b[1].nome, 'it'));
  openSheet(`${sheetHead(`${GIORNI[pdate(d).getDay()]} · ${nomeSlot}`)}
    ${list.length ? `<div class="card search">${IC.search}<input id="prQ" placeholder="Cerca una ricetta…" autocomplete="off" data-in="prQ"></div>` : ''}
    <div class="list" id="prList">${list.map(([id, r]) => `<button class="result" data-act="pickRicetta" data-rid="${id}" data-n="${esc(norm(r.nome))}"><span class="emo" style="background:#FCE6C0">${r.icona || '🍽️'}</span><span class="main">${esc(r.nome)}</span></button>`).join('')}</div>
    ${list.length ? '' : '<div class="hint">Non hai ancora ricette.</div>'}
    <button class="bigbtn btn primary" style="margin-top:14px" data-act="nuovaRicettaSlot">${IC.plus}Crea una nuova ricetta</button>`, { tall: true });
  PR = { d, k };
}
let PR = null;
INPUT.prQ = el => { const q = norm(el.value.trim()); $$('#prList .result').forEach(b => { b.style.display = !q || b.dataset.n.includes(q) ? '' : 'none'; }); };
ACT.pickRicetta = el => {
  const rid = el.dataset.rid;
  setSlot(PR.d, PR.k, arr => (arr.includes(rid) ? arr : arr.concat(rid)));
  closeSheet();
};
ACT.nuovaRicettaSlot = () => openEditor(null, { d: PR.d, k: PR.k });
ACT.mancantiSett = () => {
  const lun = settimana || mondayOf(today());
  const refs = new Map();
  let pasti = 0;
  for (let i = 0; i < 7; i++) {
    const p = S.pasti.get(addDays(lun, i)) || {};
    SLOT.forEach(([k]) => (p[k] || []).forEach(rid => {
      const r = S.ricette.get(rid);
      if (!r) return;
      pasti++;
      (r.ingredienti || []).forEach(g => { if (!presente(g.ref) && !inLista(g.ref)) refs.set(g.ref, g); });
    }));
  }
  if (!pasti) { toast('Non ci sono ricette in questa settimana', { info: true }); return; }
  if (!refs.size) { toast('Hai già tutto, o è già nella lista della spesa'); return; }
  refs.forEach(g => addToSpesa(g));
  toast(`${pl(refs.size, 'ingrediente aggiunto', 'ingredienti aggiunti')} alla lista della spesa`);
};

/* ---------- ricette ---------- */
let ricQ = '';
function ricGridHtml() {
  const q = norm(ricQ.trim());
  const list = ents('ricette').filter(([, r]) => !q || norm(r.nome).includes(q)).sort((a, b) => a[1].nome.localeCompare(b[1].nome, 'it'));
  if (!list.length) return emptyState('📖', q ? 'Nessuna ricetta con questo nome.' : 'Nessuna ricetta. Tocca + per crearne una.');
  return `<div class="rgrid">${list.map(([id, r], i) => {
    const m = mancantiRicetta(r).length;
    return `<button class="rcard" style="background:${PASTELLI[i % PASTELLI.length]}" data-act="go" data-to="ricetta-${id}"><span class="remo">${r.icona || '🍽️'}</span><b>${esc(r.nome)}</b>
      ${m ? `<span class="chip small">${IC.cart.replace('<svg', '<svg width="14" height="14"')} ${m === 1 ? '1 ingrediente manca' : `${m} ingredienti mancano`}</span>` : '<span class="chip small ok">✓ Hai tutto</span>'}</button>`;
  }).join('')}</div>`;
}
INPUT.ricQ = el => { ricQ = el.value; $('#ricGrid').innerHTML = ricGridHtml(); };

VIEWS.ricetta = id => {
  const r = S.ricette.get(id);
  if (!r) return header('Ricetta') + emptyState('🍽️', 'Ricetta non trovata.');
  const ings = r.ingredienti || [];
  const m = mancantiRicetta(r).length;
  const pills = ings.map((g, i) => {
    const has = presente(g.ref);
    const lst = !has && inLista(g.ref);
    const st = has ? IC.check : lst ? IC.cart : '';
    return `<button class="ing ${has ? 'has' : 'miss'} ${lst ? 'inlist' : ''}" data-act="ingTap" data-rid="${id}" data-i="${i}"><span class="ie">${g.icona}</span><span class="main"><b>${esc(g.nome)}</b>${g.qta ? `<small>${esc(g.qta)}</small>` : ''}</span><span class="st">${st}</span></button>`;
  }).join('');
  const passi = (r.passi || []).map((p, i) => `<div class="card step"><span class="n">${i + 1}</span><p>${esc(p)}</p></div>`).join('');
  return `<header class="top"><button class="iconbtn" data-act="back" aria-label="Indietro">${IC.back}</button><span style="flex:1"></span>
      <button class="btn sm grey" data-act="editRicetta" data-rid="${id}">Modifica</button></header>
    <div class="rhead"><span class="remo">${r.icona || '🍽️'}</span><div><h1>${esc(r.nome)}</h1>${r.descrizione ? `<p>${esc(r.descrizione)}</p>` : ''}</div></div>
    <div class="section-t">🧺 Ingredienti ${ings.length ? (m ? `<span class="chip small" style="margin-left:auto">${pl(m, 'mancante', 'mancanti')}</span>` : '<span class="chip small ok" style="margin-left:auto">Hai tutto</span>') : ''}</div>
    ${ings.length ? `<div class="ings">${pills}</div><p class="sub" style="margin:10px 4px 0;font-size:13px">Tocca un ingrediente grigio per metterlo nella lista della spesa.</p>` : emptyState('🧺', 'Nessun ingrediente.')}
    <div class="section-t">👩‍🍳 Preparazione</div>
    ${passi ? `<div class="steps">${passi}</div>` : emptyState('📝', 'Nessun passaggio scritto.')}
    <button class="linkbtn" data-act="eliminaRicetta" data-rid="${id}" style="margin-top:22px;color:var(--muted)">Elimina ricetta</button>`;
};
ACT.ingTap = el => {
  const r = S.ricette.get(el.dataset.rid);
  if (!r) return;
  const g = (r.ingredienti || [])[Number(el.dataset.i)];
  if (!g) return;
  if (presente(g.ref)) { toast(`${g.nome}: ce l'hai già in casa`); return; }
  if (inLista(g.ref)) { toast(`${g.nome} è già nella lista della spesa`); return; }
  addToSpesa(g);
  toast(`${g.nome} aggiunto alla lista della spesa`);
};
ACT.eliminaRicetta = el => {
  const rid = el.dataset.rid;
  const r = S.ricette.get(rid);
  if (!r) return;
  ask(`Eliminare "${r.nome}"?`, 'Elimina', () => { del('ricette', rid); go('ricette'); toast('Ricetta eliminata', { undo: () => put('ricette', rid, r) }); });
};

/* ---------- editor ricetta ---------- */
let ED = null;
function openEditor(rid, ctx) {
  const r = rid ? S.ricette.get(rid) : null;
  ED = {
    id: rid || null, ctx: ctx || null,
    nome: r ? r.nome : '', icona: r ? (r.icona || '🍝') : '🍝', descrizione: r ? (r.descrizione || '') : '',
    ingredienti: r ? (r.ingredienti || []).map(g => ({ ...g })) : [], passi: r ? (r.passi || []).join('\n') : '',
  };
  renderEditor();
}
function renderEditor(scroll) {
  const sh = openSheet(`${sheetHead(ED.id ? 'Modifica ricetta' : 'Nuova ricetta')}
    <div class="field"><label for="edNome">Nome</label><input class="inp" id="edNome" value="${esc(ED.nome)}" data-in="edF" data-f="nome" placeholder="Es. Pasta al pomodoro" autocomplete="off"></div>
    <div class="field"><span class="flabel">Icona</span><div class="emopick">${ICONE_RICETTE.map(e => `<button type="button" class="${ED.icona === e ? 'on' : ''}" data-act="edIcona" data-e="${e}">${e}</button>`).join('')}</div></div>
    <div class="field"><label for="edDesc">Descrizione</label><input class="inp" id="edDesc" value="${esc(ED.descrizione)}" data-in="edF" data-f="descrizione" placeholder="Una riga, facoltativa" autocomplete="off"></div>
    <div class="field"><span class="flabel">Ingredienti</span><div class="list">${ED.ingredienti.map((g, i) => `<div class="row" style="min-height:60px;padding:8px 10px"><span class="emo" style="width:40px;height:40px;font-size:22px">${g.icona}</span><span class="main"><b style="font-size:15px">${esc(g.nome)}</b></span>
      <input class="inp" style="width:104px;padding:9px 10px;font-size:15px" id="edQ${i}" placeholder="Quantità" value="${esc(g.qta || '')}" data-in="edQta" data-i="${i}" autocomplete="off"><button type="button" class="iconbtn" style="width:36px;height:36px" data-act="edDelIng" data-i="${i}" aria-label="Togli">${IC.x}</button></div>`).join('')}</div>
      <button type="button" class="btn" style="margin-top:10px" data-act="edAddIng">${IC.plus.replace('<svg', '<svg width="18" height="18"')} Aggiungi ingrediente</button></div>
    <div class="field"><label for="edPassi">Preparazione</label><textarea class="inp" id="edPassi" data-in="edF" data-f="passi" placeholder="Scrivi un passaggio per riga">${esc(ED.passi)}</textarea></div>
    <button class="bigbtn btn primary" data-act="edSave">Salva ricetta</button>`, { tall: true });
  if (scroll) sh.scrollTop = scroll;
}
INPUT.edF = el => { ED[el.dataset.f] = el.value; };
INPUT.edQta = el => { const g = ED.ingredienti[Number(el.dataset.i)]; if (g) g.qta = el.value; };
ACT.edIcona = el => { ED.icona = el.dataset.e; $$('.emopick [data-act="edIcona"]').forEach(b => b.classList.toggle('on', b.dataset.e === ED.icona)); };
ACT.edDelIng = el => { const st = $('#sheet .sh').scrollTop; ED.ingredienti.splice(Number(el.dataset.i), 1); renderEditor(st); };
ACT.edAddIng = () => {
  const st = $('#sheet .sh').scrollTop;
  openCatalog({
    mode: 'pick', cat: 'cibo',
    onPick: it => {
      if (!ED.ingredienti.some(g => g.ref === it.ref)) ED.ingredienti.push({ ref: it.ref, nome: it.nome, icona: it.icona, categoria: it.categoria, gruppo: it.gruppo || null, qta: '' });
      renderEditor(st + 70);
    },
    onBack: () => renderEditor(st),
  });
};
ACT.edSave = () => {
  const nome = ED.nome.trim();
  if (!nome) { toast('Scrivi il nome della ricetta', { info: true }); return; }
  const id = ED.id || uid();
  const prev = ED.id ? S.ricette.get(ED.id) : null;
  put('ricette', id, {
    nome, icona: ED.icona, descrizione: ED.descrizione.trim(),
    ingredienti: ED.ingredienti.map(g => ({ ...g, qta: (g.qta || '').trim() })),
    passi: ED.passi.split('\n').map(s => s.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean),
    creato: (prev && prev.creato) || Date.now(),
  });
  const ctx = ED.ctx;
  const nuova = !ED.id;
  ED = null;
  closeSheet(true);
  if (ctx) { setSlot(ctx.d, ctx.k, arr => (arr.includes(id) ? arr : arr.concat(id))); toast(`${nome} aggiunta al menu`); }
  else if (nuova) go('ricetta-' + id);
  else render();
};
ACT.nuovaRicetta = () => openEditor(null, null);
ACT.editRicetta = el => openEditor(el.dataset.rid, null);

/* ================= Spese fisse ================= */
let speseTab = 'abbonamento';
const COLORI_BARRE = ['#F2C14E', '#EE8A6E', '#7FB2DD', '#B08BD9', '#9BB06B', '#E28BB0'];
const hashN = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const mensileDi = s => num(s.importo) / ((FREQ_S[s.frequenza] || FREQ_S.mensile).mesi);

function barre(s) {
  const v = (s.storico || []).slice(0, 6).reverse().map(h => num(h.importo));
  if (v.length < 2) return '';
  const max = Math.max(...v) || 1;
  const col = COLORI_BARRE[hashN(s.nome) % COLORI_BARRE.length];
  return `<span class="bars">${v.map((x, i) => `<i style="height:${Math.max(6, Math.round(x / max * 36))}px;background:${col};opacity:${0.45 + 0.55 * (i + 1) / v.length}"></i>`).join('')}</span>`;
}
function spesaFissaRow(id, s, alert) {
  const f = FREQ_S[s.frequenza] || FREQ_S.mensile;
  let sub;
  if (alert) {
    const n = diffDays(s.scadenza, today());
    sub = n < 0 ? `Scaduta ${quando(s.scadenza)}` : `${s.tipo === 'bolletta' ? 'Scade' : 'Si rinnova'} ${quando(s.scadenza)}`;
  } else sub = `${euro(s.importo)} / ${f.breve}${s.scadenza ? ` · ${fmtB(s.scadenza)}` : ''}`;
  return `<button class="row ${alert ? 'alert' : ''}" style="width:100%;text-align:left" data-act="spesaDett" data-id="${id}">
    <span class="sic" style="background:${PASTELLI[hashN(s.nome) % PASTELLI.length]}">${s.icona || '💳'}</span>
    <span class="main"><b>${esc(s.nome)}</b><small>${esc(sub)}</small></span>
    ${alert ? `<span style="color:var(--coral)">${IC.bell.replace('<svg', '<svg width="26" height="26"')}</span>` : `${barre(s)}${avatar(s.chi || 'tutti')}`}
    <span class="chev">${IC.next}</span></button>`;
}
VIEWS.spese = () => {
  const t = today();
  const tipo = speseTab;
  const items = ents('spese').filter(([, s]) => (s.tipo || 'abbonamento') === tipo)
    .sort((a, b) => (a[1].scadenza || '9999').localeCompare(b[1].scadenza || '9999') || a[1].nome.localeCompare(b[1].nome, 'it'));
  const mese = items.reduce((tot, [, s]) => tot + mensileDi(s), 0);
  const inScad = items.filter(([, s]) => s.scadenza && diffDays(s.scadenza, t) <= 7);
  const seg = `<div class="seg"><button class="${tipo === 'abbonamento' ? 'on' : ''}" data-act="speseTab" data-t="abbonamento">▶︎ Abbonamenti</button><button class="${tipo === 'bolletta' ? 'on' : ''}" data-act="speseTab" data-t="bolletta">🧾 Bollette</button></div>`;
  const sum = `<div class="sumcard"><span class="w">👛</span><div class="col"><small>Totale al mese</small><b>${euro(mese)}</b></div><div class="col"><small>All'anno</small><b>${euro(mese * 12)}</b></div></div>`;
  let body = '';
  if (!items.length) body = emptyState(tipo === 'bolletta' ? '🧾' : '📺', tipo === 'bolletta' ? 'Nessuna bolletta. Tocca + per aggiungere luce, gas, acqua…' : 'Nessun abbonamento. Tocca + per aggiungerne uno.');
  else {
    if (inScad.length) body += `<div class="section-t">🔔 In scadenza</div><div class="list">${inScad.map(([id, s]) => spesaFissaRow(id, s, true)).join('')}</div>`;
    body += `<div class="section-t">${tipo === 'bolletta' ? 'Le tue bollette' : 'I tuoi abbonamenti'} <small>${items.length}</small></div><div class="list">${items.map(([id, s]) => spesaFissaRow(id, s, false)).join('')}</div>`;
  }
  return header('Spese fisse', { img: 'spesefisse' }) + seg + sum + body + fab('nuovaSpesaFissa');
};
ACT.speseTab = el => { speseTab = el.dataset.t; render(); };

ACT.spesaDett = el => openSpesaDett(el.dataset.id);
function openSpesaDett(id) {
  const s = S.spese.get(id);
  if (!s) return;
  const f = FREQ_S[s.frequenza] || FREQ_S.mensile;
  const bolletta = s.tipo === 'bolletta';
  const storico = (s.storico || []).map(h => `<div class="hist"><span>${esc(fmtB(h.data))} ${esc(String(pdate(h.data).getFullYear()))}</span><span>${euro(h.importo)}${h.chi ? ` · ${esc(nomeMembro(h.chi))}` : ''}</span></div>`).join('');
  openSheet(`${sheetHead(s.nome, `<span class="sic" style="width:44px;height:44px;font-size:24px;background:${PASTELLI[hashN(s.nome) % PASTELLI.length]}">${s.icona || '💳'}</span>`)}
    <div class="infogrid">
      <div><small>${bolletta ? 'Ultimo importo' : 'Importo'}</small><b>${euro(s.importo)}</b></div>
      <div><small>Frequenza</small><b>${esc(f.nome)}</b></div>
      <div><small>Prossima scadenza</small><b>${s.scadenza ? esc(fmtB(s.scadenza)) : '—'}</b></div>
      <div><small>Paga</small><b>${esc(nomeMembro(s.chi || 'tutti'))}</b></div>
    </div>
    ${s.note ? `<p class="sub" style="margin:0 4px 14px">${esc(s.note)}</p>` : ''}
    <button class="bigbtn btn primary" data-act="pagaForm" data-id="${id}">${IC.check}Segna come ${bolletta ? 'pagata' : 'pagato'}</button>
    <div class="section-t">Pagamenti</div>
    ${storico ? `<div class="card" style="padding:4px 12px">${storico}</div>` : '<div class="hint">Nessun pagamento segnato.</div>'}
    <div class="btnrow"><button class="btn grey" style="padding:16px" data-act="eliminaSpesaFissa" data-id="${id}">Elimina</button><button class="btn" style="padding:16px" data-act="editSpesaFissa" data-id="${id}">Modifica</button></div>`, { tall: true });
}
let PAY = null;
ACT.pagaForm = el => {
  const id = el.dataset.id;
  const s = S.spese.get(id);
  if (!s) return;
  PAY = { id, chi: ME };
  openSheet(`${sheetHead('Pagamento')}
    <form data-form="paga">
      <div class="btnrow" style="margin-top:0">
        <div class="field"><label for="pImp">Importo (€)</label><input class="inp" id="pImp" name="importo" inputmode="decimal" value="${esc(String(s.importo ?? '').replace('.', ','))}"></div>
        <div class="field"><label for="pData">Data</label><input class="inp" type="date" id="pData" name="data" value="${today()}"></div>
      </div>
      <div class="field"><span class="flabel">Chi ha pagato</span><div class="choices">${MEMBRI.map(m => m.id).map(k => `<button type="button" class="choice ${PAY.chi === k ? 'on' : ''}" data-act="payChi" data-k="${k}">${avatar(k)}${esc(nomeMembro(k))}</button>`).join('')}</div></div>
      <p class="sub" style="margin:0 4px 10px">La prossima scadenza si sposta in avanti da sola.</p>
      <button class="bigbtn btn primary">Conferma</button>
    </form>`, { onClose: () => openSpesaDett(id) });
};
ACT.payChi = el => { PAY.chi = el.dataset.k; $$('[data-act="payChi"]').forEach(b => b.classList.toggle('on', b.dataset.k === PAY.chi)); };
function prossimaScadenza(s, dataPagamento) {
  const f = FREQ_S[s.frequenza] || FREQ_S.mensile;
  const step = d => f.id === 'settimanale' ? addDays(d, 7) : addMonths(d, f.mesi);
  let next = step(s.scadenza || dataPagamento);
  let guard = 0;
  while (next <= dataPagamento && guard++ < 60) next = step(next);
  return next;
}
FORM.paga = (f, fd) => {
  const s = S.spese.get(PAY.id);
  if (!s) { closeSheet(true); return; }
  const importo = num(fd.get('importo'));
  const data = String(fd.get('data') || today());
  const storico = [{ data, importo, chi: PAY.chi }, ...(s.storico || [])].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 24);
  const prev = s;
  put('spese', PAY.id, { ...s, importo, storico, scadenza: prossimaScadenza(s, data) });
  const id = PAY.id;
  closeSheet(true);
  openSpesaDett(id);
  toast('Pagamento segnato', { undo: () => { put('spese', id, prev); closeSheet(true); } });
};
ACT.eliminaSpesaFissa = el => {
  const id = el.dataset.id;
  const s = S.spese.get(id);
  if (!s) return;
  ask(`Eliminare "${s.nome}"?`, 'Elimina', () => { del('spese', id); toast('Eliminata', { undo: () => put('spese', id, s) }); });
};

let SF = null;
function openSpesaForm(id) {
  const s = id ? S.spese.get(id) : null;
  SF = { id: id || null, tipo: s ? (s.tipo || 'abbonamento') : speseTab, icona: s ? (s.icona || '💳') : (speseTab === 'bolletta' ? '💡' : '🎬'), chi: s ? (TUTTI(s.chi) || !s.chi ? 'tutti' : s.chi) : 'tutti' };
  openSheet(`${sheetHead(id ? 'Modifica' : (SF.tipo === 'bolletta' ? 'Nuova bolletta' : 'Nuovo abbonamento'))}
    <form data-form="salvaSpesaFissa">
      <div class="field"><span class="flabel">Tipo</span><div class="choices">
        <button type="button" class="choice ${SF.tipo === 'abbonamento' ? 'on' : ''}" data-act="sfTipo" data-t="abbonamento">Abbonamento</button>
        <button type="button" class="choice ${SF.tipo === 'bolletta' ? 'on' : ''}" data-act="sfTipo" data-t="bolletta">Bolletta</button></div></div>
      <div class="field"><label for="sfNome">Nome</label><input class="inp" id="sfNome" name="nome" value="${esc(s ? s.nome : '')}" placeholder="Es. Netflix, Luce…" autocomplete="off"></div>
      <div class="field"><span class="flabel">Icona</span><div class="emopick">${ICONE_SPESE.map(e => `<button type="button" class="${SF.icona === e ? 'on' : ''}" data-act="sfIcona" data-e="${e}">${e}</button>`).join('')}</div></div>
      <div class="btnrow" style="margin-top:0">
        <div class="field"><label for="sfImp">Importo (€)</label><input class="inp" id="sfImp" name="importo" inputmode="decimal" value="${esc(s ? String(s.importo ?? '').replace('.', ',') : '')}" placeholder="0,00"></div>
        <div class="field"><label for="sfFreq">Ogni quanto</label><select class="inp" id="sfFreq" name="frequenza">${FREQ_SPESE.map(f => `<option value="${f.id}" ${(s ? s.frequenza : 'mensile') === f.id ? 'selected' : ''}>${f.nome}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label for="sfScad">Prossima scadenza</label><input class="inp" type="date" id="sfScad" name="scadenza" value="${esc(s ? (s.scadenza || '') : '')}"></div>
      <div class="field"><span class="flabel">Chi paga</span><div class="choices">${sceltePersone().map(k => `<button type="button" class="choice ${SF.chi === k ? 'on' : ''}" data-act="sfChi" data-k="${k}">${avatar(k)}${esc(nomeMembro(k))}</button>`).join('')}</div></div>
      <div class="field"><label for="sfNote">Note</label><input class="inp" id="sfNote" name="note" value="${esc(s ? (s.note || '') : '')}" placeholder="Facoltative" autocomplete="off"></div>
      <button class="bigbtn btn primary">Salva</button>
    </form>`, { tall: true });
}
ACT.nuovaSpesaFissa = () => openSpesaForm(null);
ACT.editSpesaFissa = el => openSpesaForm(el.dataset.id);
ACT.sfTipo = el => { SF.tipo = el.dataset.t; $$('[data-act="sfTipo"]').forEach(b => b.classList.toggle('on', b.dataset.t === SF.tipo)); };
ACT.sfIcona = el => { SF.icona = el.dataset.e; $$('[data-act="sfIcona"]').forEach(b => b.classList.toggle('on', b.dataset.e === SF.icona)); };
ACT.sfChi = el => { SF.chi = el.dataset.k; $$('[data-act="sfChi"]').forEach(b => b.classList.toggle('on', b.dataset.k === SF.chi)); };
FORM.salvaSpesaFissa = (f, fd) => {
  const nome = String(fd.get('nome') || '').trim();
  if (!nome) { toast('Scrivi il nome', { info: true }); return; }
  const id = SF.id || uid();
  const prev = SF.id ? S.spese.get(SF.id) : null;
  put('spese', id, {
    ...(prev || {}), tipo: SF.tipo, nome, icona: SF.icona, importo: num(fd.get('importo')),
    frequenza: String(fd.get('frequenza') || 'mensile'), scadenza: String(fd.get('scadenza') || ''), chi: SF.chi,
    note: String(fd.get('note') || '').trim(), storico: (prev && prev.storico) || [], creato: (prev && prev.creato) || Date.now(),
  });
  speseTab = SF.tipo;
  closeSheet(true);
  render();
};

/* ================= Faccende ================= */
const chiTocca = f => (f.assegnata === 'turno' ? (f.turno || ME) : f.assegnata || 'tutti');
function faccendaRow(id, f, late) {
  const n = late ? -diffDays(f.prossima, today()) : 0;
  return `<div class="row ${late ? 'alert' : ''}"><span class="emo" style="background:#E3EEDF" data-act="faccendaDett" data-id="${id}">${f.icona || '🧽'}</span>
    <span class="main" data-act="faccendaDett" data-id="${id}"><b>${esc(f.nome)}</b><small>${esc(freqFaccenda(f.frequenza))}${late ? ` · da ${pl(n, 'giorno', 'giorni')}` : f.prossima > today() ? ` · ${fmtB(f.prossima)}` : ''}</small></span>
    ${f.assegnata === 'turno' ? '<span class="chip small grey">a turno</span>' : ''}${avatar(chiTocca(f))}
    <button class="circle" data-act="fatta" data-id="${id}" aria-label="Fatta">${IC.check}</button></div>`;
}
VIEWS.faccende = () => {
  const t = today();
  const fine = addDays(t, 6);
  const items = ents('faccende').sort((a, b) => (a[1].prossima || '').localeCompare(b[1].prossima || '') || a[1].nome.localeCompare(b[1].nome, 'it'));
  const gruppi = [
    ['In ritardo', items.filter(([, f]) => f.prossima < t), true],
    ['Oggi', items.filter(([, f]) => f.prossima === t), false],
    ['Questa settimana', items.filter(([, f]) => f.prossima > t && f.prossima <= fine), false],
    ['Più avanti', items.filter(([, f]) => f.prossima > fine), false],
  ];
  const body = items.length
    ? gruppi.filter(g => g[1].length).map(([tit, its, late]) => `<div class="section-t" ${late ? 'style="color:var(--red-ink)"' : ''}>${tit} <small>${its.length}</small></div><div class="list">${its.map(([id, f]) => faccendaRow(id, f, late)).join('')}</div>`).join('')
    : emptyState('🧹', 'Nessuna faccenda. Tocca + per sceglierle da un elenco già pronto.');
  return header('Faccende', { img: 'faccende' }) + body + fab('nuovaFaccenda');
};
ACT.fatta = el => {
  const id = el.dataset.id;
  const f = S.faccende.get(id);
  if (!f) return;
  const t = today();
  const upd = {
    ...f, prossima: addDays(t, f.frequenza || 7),
    storico: [{ data: t, chi: ME || null }, ...(f.storico || [])].slice(0, 20),
  };
  if (f.assegnata === 'turno') upd.turno = prossimoMembro(f.turno || ME);
  put('faccende', id, upd);
  toast(`Fatto! Prossima volta: ${fmtB(upd.prossima)}`, { undo: () => put('faccende', id, f) });
};
ACT.faccendaDett = el => {
  const id = el.dataset.id;
  const f = S.faccende.get(id);
  if (!f) return;
  const storico = (f.storico || []).map(h => `<div class="hist"><span>${esc(fmtL(h.data))}</span><span>${h.chi ? esc(nomeMembro(h.chi)) : ''}</span></div>`).join('');
  openSheet(`${sheetHead(f.nome, `<span style="font-size:34px">${f.icona || '🧽'}</span>`)}
    <div class="infogrid">
      <div><small>Ogni quanto</small><b>${esc(freqFaccenda(f.frequenza))}</b></div>
      <div><small>Prossima volta</small><b>${esc(fmtB(f.prossima))}</b></div>
      <div><small>A chi tocca</small><b>${esc(nomeMembro(chiTocca(f)))}</b></div>
      <div><small>Come</small><b>${f.assegnata === 'turno' ? 'A turno' : 'Fissa'}</b></div>
    </div>
    <div class="section-t">Ultime volte</div>
    ${storico ? `<div class="card" style="padding:4px 12px">${storico}</div>` : '<div class="hint">Non ancora fatta.</div>'}
    <div class="btnrow"><button class="btn grey" style="padding:16px" data-act="eliminaFaccenda" data-id="${id}">Elimina</button><button class="btn" style="padding:16px" data-act="editFaccenda" data-id="${id}">Modifica</button></div>`);
};
ACT.eliminaFaccenda = el => {
  const id = el.dataset.id;
  const f = S.faccende.get(id);
  closeSheet(true);
  if (!f) return;
  del('faccende', id);
  toast('Faccenda eliminata', { undo: () => put('faccende', id, f) });
};
let FF = null;
function openFaccendaForm(id) {
  const f = id ? S.faccende.get(id) : null;
  FF = { id: id || null, icona: f ? (f.icona || '🧽') : '🧽', assegnata: f ? (f.assegnata || 'turno') : 'turno' };
  openSheet(`${sheetHead(id ? 'Modifica faccenda' : 'Nuova faccenda')}
    <form data-form="salvaFaccenda">
      ${id ? '' : `<div class="field"><span class="flabel">Scegli dall'elenco</span><div class="choices" style="max-height:190px;overflow-y:auto">${FACCENDE_PRONTE.map((p, i) => `<button type="button" class="choice" data-act="ffPronta" data-i="${i}">${p[1]} ${esc(p[0])}</button>`).join('')}</div></div>`}
      <div class="field"><label for="ffNome">${id ? 'Nome' : 'Oppure scrivi tu'}</label><div style="display:flex;gap:8px"><span class="emo sq" id="ffIco" style="width:52px;height:52px">${FF.icona}</span><input class="inp" id="ffNome" name="nome" value="${esc(f ? f.nome : '')}" placeholder="Es. Pulire il bagno" autocomplete="off"></div></div>
      <div class="btnrow" style="margin-top:0">
        <div class="field"><label for="ffFreq">Ogni quanto</label><select class="inp" id="ffFreq" name="frequenza">${FREQ_FACCENDE.map(([n, l]) => `<option value="${n}" ${(f ? f.frequenza : 7) === n ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label for="ffData">${id ? 'Prossima volta' : 'Prima volta'}</label><input class="inp" type="date" id="ffData" name="prossima" value="${esc(f ? f.prossima : today())}"></div>
      </div>
      <div class="field"><span class="flabel">A chi tocca</span><div class="choices">
        ${MEMBRI.map(m => m.id).map(k => `<button type="button" class="choice ${FF.assegnata === k ? 'on' : ''}" data-act="ffChi" data-k="${k}">${avatar(k)}${esc(nomeMembro(k))}</button>`).join('')}
        <button type="button" class="choice ${FF.assegnata === 'turno' ? 'on' : ''}" data-act="ffChi" data-k="turno">🔄 A turno</button></div></div>
      <button class="bigbtn btn primary">Salva</button>
    </form>`, { tall: true });
}
ACT.nuovaFaccenda = () => openFaccendaForm(null);
ACT.editFaccenda = el => openFaccendaForm(el.dataset.id);
ACT.ffPronta = el => {
  const p = FACCENDE_PRONTE[Number(el.dataset.i)];
  $('#ffNome').value = p[0];
  FF.icona = p[1];
  $('#ffIco').textContent = p[1];
  $('#ffFreq').value = String(p[2]);
  $$('[data-act="ffPronta"]').forEach(b => b.classList.toggle('on', b === el));
};
ACT.ffChi = el => { FF.assegnata = el.dataset.k; $$('[data-act="ffChi"]').forEach(b => b.classList.toggle('on', b.dataset.k === FF.assegnata)); };
FORM.salvaFaccenda = (f, fd) => {
  const nome = String(fd.get('nome') || '').trim();
  if (!nome) { toast("Scegli una faccenda o scrivi il nome", { info: true }); return; }
  const id = FF.id || uid();
  const prev = FF.id ? S.faccende.get(FF.id) : null;
  const pronta = FACCENDE_PRONTE.find(p => norm(p[0]) === norm(nome));
  put('faccende', id, {
    ...(prev || {}), nome, icona: pronta && !prev ? pronta[1] : FF.icona,
    frequenza: Number(fd.get('frequenza')) || 7, prossima: String(fd.get('prossima') || today()),
    assegnata: FF.assegnata, turno: (prev && prev.turno) || ME, storico: (prev && prev.storico) || [],
    creato: (prev && prev.creato) || Date.now(),
  });
  closeSheet(true);
  render();
};

/* ================= Impostazioni ================= */
let notifiche = { scadenze: true, faccende: true, esauriti: true };
const PRESTO = 'Disponibile nella versione per il pubblico';
function sItem(icon, label, value, act, attrs = '') {
  return `<button class="sitem" data-act="${act}" ${attrs}><span class="si">${icon}</span><span class="sl">${esc(label)}</span>${value ? `<span class="sv">${value}</span>` : ''}<span class="chev">${IC.next}</span></button>`;
}
VIEWS.impostazioni = () => {
  const avs = MEMBRI.slice(0, 4).map(m => avatar(m.id)).join('');
  const nExtra = S.extra.size;
  const tog = k => `<button class="sitem" data-act="notif" data-k="${k}"><span class="si">${{ scadenze: '📅', faccende: '🧹', esauriti: '📦' }[k]}</span><span class="sl">${{ scadenze: 'Scadenze', faccende: 'Faccende', esauriti: 'Oggetti esauriti' }[k]}</span><span class="toggle ${notifiche[k] ? 'on' : ''}"></span></button>`;
  return header('Impostazioni', { emo: '⚙️' })
    + `<div class="card sgroup"><div class="sgroup-h" style="background:#FCE8CF"><span>🏠</span>Casa</div>
      ${sItem('🏷️', 'Nome della casa', esc(CASA.nome), 'nomeCasa')}
      ${sItem('🖼️', 'Foto della casa', CASA.foto ? 'Cambia' : 'Aggiungi', 'fotoCasa')}
      ${sItem('🔑', "Codice d'invito", `<b style="letter-spacing:2px;color:var(--ink)">${esc(CASA.codice || '')}</b>`, 'codiceInvito')}
      ${sItem('👥', 'Persone della casa', `<span class="avs">${avs}</span>`, 'persone')}
      ${sItem('🚪', 'Esci dalla casa', '', 'esciCasa')}</div>
    <div class="card sgroup"><div class="sgroup-h" style="background:#E0E7F1"><span>🙂</span>Il tuo profilo</div>
      ${sItem('✏️', 'Nome e colore', esc((PROFILO && PROFILO.nome) || ''), 'profilo')}
      ${sItem('↩️', "Esci dall'account", '', 'logout')}</div>
    <div class="card sgroup"><div class="sgroup-h" style="background:#FBE0D8"><span>🎨</span>Aspetto</div>
      ${sItem('🌐', 'Lingua', 'Italiano', 'soon', `data-msg="${PRESTO}"`)}
      ${sItem('🖌️', 'Tema', 'Crema', 'go', 'data-to="tema"')}
      ${sItem('☀️', 'Modalità', 'Chiara', 'soon', `data-msg="${PRESTO}"`)}</div>
    <div class="card sgroup"><div class="sgroup-h" style="background:#E6EDD6"><span>🎛️</span>Preferenze</div>
      ${sItem('€', 'Valuta', '€', 'soon', `data-msg="${PRESTO}"`)}
      ${sItem('📆', 'Primo giorno della settimana', 'Lunedì', 'soon', `data-msg="${PRESTO}"`)}
      ${sItem('🛒', 'Ordine reparti supermercato', '', 'soon', 'data-msg="In arrivo: aspetto la tua logica dei reparti"')}
      ${sItem('🔲', 'Sezioni del menu', '', 'soon', `data-msg="${PRESTO}"`)}</div>
    <div class="card sgroup"><div class="sgroup-h" style="background:#EFE2F3"><span>🗂️</span>Catalogo</div>
      ${sItem('📦', 'Oggetti extra salvati', String(nExtra), 'extraSalvati')}</div>
    <div class="card sgroup"><div class="sgroup-h" style="background:#FCEBC6"><span>🔔</span>Notifiche</div>${tog('scadenze')}${tog('faccende')}${tog('esauriti')}</div>
    <div class="card sgroup"><div class="sgroup-h" style="background:#E3EEDF"><span>💾</span>Dati</div>
      ${sItem('⬇️', 'Scarica i dati della casa', '<span class="chip small grey">beta</span>', 'scarica')}
      ${sItem('⬆️', 'Carica i dati da un file', '<span class="chip small grey">beta</span>', 'carica')}
      ${sItem('🛡️', 'Privacy', '', 'soon', `data-msg="${PRESTO}"`)}
      ${sItem('❓', 'Aiuto', '', 'soon', `data-msg="${PRESTO}"`)}</div>`;
};
ACT.notif = el => { const k = el.dataset.k; notifiche[k] = !notifiche[k]; render(); toast('Le notifiche arriveranno con la versione per il pubblico', { info: true }); };

const TEMI = [
  ['Crema', '#FBF1EA', ['#FDE3C6', '#FBD8D2', '#E5ECD3', '#EAE1F4', '#DCE4EE', '#FCE6C0']],
  ['Notte', '#2E3150', ['#7C5A3C', '#7A4752', '#3F5C46', '#5B4C72', '#3D5470', '#7A6339']],
  ['Salvia', '#EEF1E6', ['#DCE7CF', '#F2E6C8', '#D6E5DA', '#E5E9D2', '#D3E0E2', '#EDE3CF']],
  ['Lavanda', '#F3EEF8', ['#E7DCF3', '#F6DDE8', '#E1E4F5', '#EEDDF0', '#DCE6F3', '#F3E7D8']],
];
VIEWS.tema = () => header('Tema', { emo: '🖌️' }) + `<div class="themes">${TEMI.map(([nome, bg, cols], i) => `<button class="theme ${i === 0 ? 'on' : ''}" style="background:${bg}" ${i ? `data-act="soon" data-msg="${PRESTO}"` : ''}>
    <span class="mini" style="background:${i === 1 ? '#3A3E63' : 'rgba(255,255,255,.6)'}">${cols.map(c => `<i style="background:${c}"></i>`).join('')}</span>
    <b style="color:${i === 1 ? '#fff' : 'var(--ink)'}">${i === 0 ? '✓ ' : ''}${nome}</b>${i ? `<small style="${i === 1 ? 'color:#C9CBE5' : ''}">Presto</small>` : ''}</button>`).join('')}</div>`;

ACT.extraSalvati = () => {
  const list = ents('extra').sort((a, b) => a[1].nome.localeCompare(b[1].nome, 'it'));
  openSheet(`${sheetHead('Oggetti extra salvati')}${list.length ? `<div class="list">${list.map(([id, e]) => `<div class="row"><span class="emo" style="background:${(CAT[e.categoria] || {}).emo || '#FCE7DC'}">${e.icona}</span><span class="main"><b>${esc(e.nome)}</b><small>${esc((CAT[e.categoria] || {}).nome || '')}</small></span><button class="btn sm grey" data-act="delExtra" data-id="${esc(id)}">Elimina</button></div>`).join('')}</div>` : '<div class="hint">Nessun oggetto extra salvato. Li aggiungi da "Non lo trovi? Aggiungi oggetto extra".</div>'}`, { tall: true });
};
ACT.delExtra = el => { del('extra', el.dataset.id); ACT.extraSalvati(); };

/* ================= Scarica / carica i dati della casa (beta) ================= */
const FORMATO_FILE = 1;
const ID_OK = /^[A-Za-z0-9_\-.~:@+]{1,200}$/;
function datiCasa() {
  const dati = {};
  COLS.forEach(c => { dati[c] = Object.fromEntries(S[c]); });
  return { app: 'casa', formato: FORMATO_FILE, esportato: new Date().toISOString(), nomeCasa: (casaDoc() || {}).nomeCasa || 'Casa', membri: MEMBRI.map(m => ({ id: m.id, nome: m.nome })), dati };
}
ACT.scarica = async () => {
  const json = JSON.stringify(datiCasa(), null, 1);
  const nome = `casa-${slug((casaDoc() || {}).nomeCasa || 'casa') || 'casa'}-${today()}.json`;
  if (DL) {
    try {
      await DL.save({ filename: nome, data: json });
      toast('File dei dati scaricato');
    } catch (e) {
      const c = e && e.code;
      if (c === 'declined') return;
      if (c === 'host_unavailable') toast("Da qui non posso salvare file: apri l'app nel browser del computer", { info: true });
      else if (c === 'rate_limited') toast('Un attimo: riprova tra qualche secondo', { info: true });
      else toast('Non sono riuscito a scaricare il file', { info: true });
    }
    return;
  }
  if (IN_CLAUDE) { toast('Scaricare file non è disponibile in questa vista', { info: true }); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast('File dei dati scaricato');
};

ACT.carica = () => {
  openSheet(`${sheetHead('Carica i dati da un file')}
    <div class="card" style="padding:16px;font-weight:600;line-height:1.45">
      <p style="margin:0 0 8px">Scegli un file scaricato con "Scarica i dati della casa".</p>
      <p style="margin:0">I dati attuali della casa verranno <b>sostituiti</b> con quelli del file. Prima di confermare ti mostro cosa contiene.</p>
    </div>
    <label class="bigbtn btn primary" style="margin-top:16px;cursor:pointer">⬆️ Scegli il file<input type="file" accept=".json,application/json" data-ch="fileCarica" style="display:none"></label>`);
};
function leggiFile(file) {
  return new Promise((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result || ''));
    r.onerror = () => ko(r.error);
    r.readAsText(file);
  });
}
function validaFile(obj) {
  if (!obj || obj.app !== 'casa' || typeof obj.dati !== 'object' || !obj.dati) return null;
  if (Number(obj.formato) > FORMATO_FILE) return null;
  const dati = {};
  COLS.forEach(c => {
    const src = obj.dati[c];
    dati[c] = {};
    if (!src || typeof src !== 'object' || Array.isArray(src)) return;
    Object.entries(src).forEach(([id, d]) => {
      if (ID_OK.test(id) && id !== '.' && id !== '..' && d && typeof d === 'object' && !Array.isArray(d)) dati[c][id] = d;
    });
  });
  // persone scritte nel file: dal sito (membri) o dall'app su Claude (casa > impostazioni > membri)
  const vecchi = Array.isArray(obj.membri) ? obj.membri
    : ((((obj.dati.casa || {}).impostazioni) || {}).membri || []);
  const nomi = {};
  vecchi.forEach(m => { if (m && m.id) nomi[m.id] = String(m.nome || ''); });
  return { esportato: obj.esportato || null, nomeCasa: String(obj.nomeCasa || 'Casa'), dati, nomi };
}
/* Persone citate nei dati (impegni, spese, faccende) */
function personeNelFile(dati) {
  const ids = new Set();
  const add = v => { if (v && !TUTTI(v) && v !== 'turno') ids.add(String(v)); };
  Object.values(dati.eventi).forEach(e => add(e.chi));
  Object.values(dati.spese).forEach(x => { add(x.chi); (x.storico || []).forEach(h => add(h.chi)); });
  Object.values(dati.faccende).forEach(f => { add(f.assegnata); add(f.turno); (f.storico || []).forEach(h => add(h.chi)); });
  return [...ids];
}
function rimappa(dati, mappa) {
  const m = v => (TUTTI(v) ? 'tutti' : (v && mappa[v] ? mappa[v] : v));
  Object.values(dati.eventi).forEach(e => { if (e.chi) e.chi = m(e.chi); });
  Object.values(dati.spese).forEach(x => { if (x.chi) x.chi = m(x.chi); (x.storico || []).forEach(h => { if (h.chi) h.chi = m(h.chi); }); });
  Object.values(dati.faccende).forEach(f => {
    if (f.assegnata && f.assegnata !== 'turno') f.assegnata = m(f.assegnata);
    if (f.turno) f.turno = m(f.turno);
    (f.storico || []).forEach(h => { if (h.chi) h.chi = m(h.chi); });
  });
}
let FILE_CARICATO = null;
INPUT.fileCarica = async el => {
  const f = el.files && el.files[0];
  if (!f) return;
  let obj = null;
  try { obj = JSON.parse(await leggiFile(f)); } catch (e) { obj = null; }
  const v = validaFile(obj);
  if (!v) { toast('Questo file non è un file dei dati della casa', { info: true }); return; }
  FILE_CARICATO = v;
  // persone del file che non sono in questa casa: si sceglie a chi corrispondono
  const sconosciute = personeNelFile(v.dati).filter(id => !membro(id));
  v.mappa = {};
  sconosciute.forEach(id => {
    const nome = norm(v.nomi[id] || '');
    const uguale = MEMBRI.find(m => nome && norm(m.nome) === nome);
    v.mappa[id] = (uguale || membro(ME) || MEMBRI[0] || {}).id;
  });
  const abbina = sconosciute.length ? `<div class="section-t" style="margin-top:16px">Chi è chi?</div>
    <p class="sub" style="margin:0 4px 10px">Nel file ci sono persone che non sono in questa casa. Scegli a chi corrispondono.</p>
    ${sconosciute.map(id => `<div class="qrow"><span class="flabel">${esc(v.nomi[id] || 'Persona del file')}</span><select class="inp dateinp" data-ch="abbinaPersona" data-id="${esc(id)}">${MEMBRI.map(m => `<option value="${esc(m.id)}" ${v.mappa[id] === m.id ? 'selected' : ''}>${esc(m.nome || 'Senza nome')}</option>`).join('')}</select></div>`).join('')}` : '';
  const n = c => Object.keys(v.dati[c]).length;
  const de = v.esportato && !isNaN(new Date(v.esportato)) ? new Date(v.esportato) : null;
  const quando = de ? `il ${de.getDate()} ${MESI[de.getMonth()]} ${de.getFullYear()}` : 'in una data sconosciuta';
  const righe = [
    ['🫙', 'Scorte', n('scorte')], ['🛒', 'Lista della spesa', n('spesa')], ['🛍️', 'Altro', n('altro')], ['✅', 'To do', n('todo')],
    ['📅', 'Impegni', n('eventi')], ['📖', 'Ricette', n('ricette')], ['🍽️', 'Giorni con pasti', n('pasti')],
    ['💳', 'Spese fisse', n('spese')], ['🧹', 'Faccende', n('faccende')], ['📦', 'Oggetti extra', n('extra')],
  ];
  openSheet(`${sheetHead('Sostituire i dati?')}
    <p class="sub" style="margin:0 4px 12px">File di "${esc(v.nomeCasa)}", scaricato ${esc(quando)}.</p>
    <div class="card" style="padding:4px 14px">${righe.map(([e, t, k]) => `<div class="hist"><span>${e} ${esc(t)}</span><span>${k}</span></div>`).join('')}</div>
    ${abbina}
    <p class="note">I dati attuali della casa verranno cancellati e sostituiti. Se vuoi tenerli, prima scaricali.</p>
    <div class="btnrow"><button class="btn grey" style="padding:16px" data-act="closeSheet">Annulla</button><button class="btn primary" style="padding:16px" data-act="confermaCarica">Sostituisci i dati</button></div>`);
};
INPUT.abbinaPersona = el => { if (FILE_CARICATO) FILE_CARICATO.mappa[el.dataset.id] = el.value; };
ACT.confermaCarica = async () => {
  const v = FILE_CARICATO;
  if (!v) return;
  FILE_CARICATO = null;
  closeSheet(true);
  rimappa(v.dati, v.mappa || {});
  const jobs = [];
  COLS.forEach(c => {
    S[c].forEach((_, id) => { if (!(id in v.dati[c])) jobs.push([c, id, null]); });
    Object.entries(v.dati[c]).forEach(([id, d]) => jobs.push([c, id, d]));
  });
  let fatti = 0;
  let errori = 0;
  const avanti = async () => {
    while (jobs.length) {
      const [c, id, d] = jobs.shift();
      try { await backend.writeAsync(c, id, d); } catch (e) { errori++; if (e && (e.code === 'invalid_argument' || e.code === 'revoked')) { jobs.length = 0; } }
      fatti++;
      if (fatti % 25 === 0) toast(`Caricamento… ${fatti}`, { info: true });
    }
  };
  toast('Caricamento in corso…', { info: true });
  await Promise.all([avanti(), avanti(), avanti()]);
  try { await ricaricaDati(); } catch (e) { /* si aggiorna al prossimo accesso */ }
  if (errori) toast(`Caricamento finito, ma ${pl(errori, 'elemento non è stato salvato', 'elementi non sono stati salvati')}`, { info: true });
  else toast('Dati caricati');
  go('home');
};
