/* ================= Home ================= */
VIEWS.home = () => {
  const c = casaDoc();
  const t = today();
  const n = {
    scorte: vals('scorte').filter(x => x.stato === 'esaurito').length,
    spesa: vals('spesa').filter(x => !x.fatto).length,
    todo: vals('todo').filter(x => !x.fatto).length,
    calendario: vals('eventi').filter(e => e.data === t).length,
    faccende: vals('faccende').filter(f => f.prossima && f.prossima <= t).length,
    spese: vals('spese').filter(s => s.scadenza && diffDays(s.scadenza, t) <= 7).length,
  };
  const badge = {
    scorte: n.scorte ? `${n.scorte} ${n.scorte === 1 ? 'esaurito' : 'esauriti'}` : '',
    spesa: n.spesa ? `${n.spesa} da comprare` : '',
    todo: n.todo ? `${n.todo} da fare` : '',
    calendario: n.calendario ? `${n.calendario} oggi` : '',
    faccende: n.faccende ? `${n.faccende} da fare` : '',
    spese: n.spese ? `${n.spese} in scadenza` : '',
  };
  return `<header class="top home-top casa-top"><button class="iconbtn" data-act="go" data-to="case" aria-label="Le tue case">${IC.back}</button><h1${((c && c.nomeCasa) || 'Casa').length > 12 ? ' class="long"' : ''}>${esc((c && c.nomeCasa) || 'Casa')}</h1>
      <button class="iconbtn" data-act="go" data-to="impostazioni" aria-label="Impostazioni">${IC.gear}</button></header>
    ${PROFILO && PROFILO.nome ? `<p class="sub">Ciao ${esc(PROFILO.nome)}!</p>` : ''}
    <div class="grid2">${SEZIONI.map(s => `<button class="tile" style="background:${s.bg}" data-act="go" data-to="${s.id}">
      <img src="img/${s.img}.png" alt=""><b>${esc(s.nome)}</b>${badge[s.id] ? `<span class="badge">${esc(badge[s.id])}</span>` : '<span class="badge-space"></span>'}</button>`).join('')}</div>`;
};

/* ================= Scorte ================= */
VIEWS.scorte = () => {
  const ds = dispense();
  const cur = dispCorrente();
  const multi = ds.length > 1;
  const all = vals('scorte').filter(x => dispDi(x) === cur);
  const quanti = id => vals('scorte').filter(x => dispDi(x) === id).length;
  const barra = multi
    ? `<div class="dispbar">${ds.map(d => {
        const on = d.id === cur;
        return `<span class="dchip ${on ? 'on' : ''}"><button class="dn" data-act="${on ? 'rinominaDisp' : 'scegliDisp'}" data-id="${esc(d.id)}"${on ? ` aria-label="Rinomina ${esc(d.nome)}"` : ''}>${esc(d.nome)}${on ? `<i class="dpen">${IC.pen}</i>` : ''}</button>${d.id === DISP_PRINCIPALE ? '' : `<button class="dx" data-act="eliminaDisp" data-id="${esc(d.id)}" data-n="${quanti(d.id)}" aria-label="Elimina ${esc(d.nome)}">${IC.x}</button>`}</span>`;
      }).join('')}<button class="dchip add" data-act="nuovaDisp" aria-label="Aggiungi dispensa">${IC.plus}</button></div>`
    : '';
  return header('Scorte', { img: 'scorte' }) + barra + `<div class="list">${CATEGORIE.map(c => {
    const items = all.filter(x => x.categoria === c.id);
    const es = items.filter(x => x.stato === 'esaurito').length;
    return `<button class="row catcard" data-act="go" data-to="scorte-${c.id}">
      <img src="img/${c.img}.png" alt="">
      <span class="main"><b>${c.nome}</b><small>${pl(items.length, 'oggetto', 'oggetti')}</small>${es ? `<span class="badge" style="margin-top:6px">${pl(es, 'esaurito', 'esauriti')}</span>` : ''}</span>
      <span class="chev">${IC.next}</span></button>`;
  }).join('')}</div>${multi ? '' : `<button class="dispadd" data-act="nuovaDisp">${IC.plus}Aggiungi dispensa</button>`}`;
};
ACT.scegliDisp = el => { setDisp(el.dataset.id); render(); };
ACT.nuovaDisp = () => {
  const prima = dispense().length === 1;
  openSheet(`${sheetHead('Nuova dispensa')}
    <form data-form="nuovaDisp">
      ${prima ? `<div class="field"><label for="ndVecchia">Come chiami la dispensa che hai già?</label><input class="inp" id="ndVecchia" name="vecchia" maxlength="30" value="${esc(nomeDisp(DISP_PRINCIPALE))}" autocomplete="off"></div>` : ''}
      <div class="field"><label for="ndNome">Nome della nuova dispensa</label><input class="inp" id="ndNome" name="nome" maxlength="30" placeholder="Es. Dispensa Franco" autocomplete="off" required></div>
      <button class="bigbtn btn primary" type="submit">Crea dispensa</button>
    </form>`);
};
FORM.nuovaDisp = (f, fd) => {
  const nome = String(fd.get('nome') || '').trim().slice(0, 30);
  if (!nome) return;
  const vecchia = String(fd.get('vecchia') || '').trim().slice(0, 30);
  if (vecchia && vecchia !== nomeDisp(DISP_PRINCIPALE)) put('dispense', DISP_PRINCIPALE, { nome: vecchia, creata: 0 });
  const id = uid();
  put('dispense', id, { nome, creata: Date.now() });
  setDisp(id);
  closeSheet();
  toast(`${nome} creata`);
};
ACT.rinominaDisp = el => {
  const id = el.dataset.id || dispCorrente();
  openSheet(`${sheetHead('Rinomina dispensa')}
    <form data-form="modDisp" data-id="${esc(id)}">
      <div class="field"><label for="mdNome">Nome</label><input class="inp" id="mdNome" name="nome" maxlength="30" value="${esc(nomeDisp(id))}" autocomplete="off" required></div>
      <button class="bigbtn btn primary" type="submit">Salva</button>
    </form>`);
};
FORM.modDisp = (f, fd) => {
  const id = f.dataset.id;
  const nome = String(fd.get('nome') || '').trim().slice(0, 30);
  if (nome) put('dispense', id, { ...(S.dispense.get(id) || { creata: id === DISP_PRINCIPALE ? 0 : Date.now() }), nome });
  closeSheet();
};
ACT.eliminaDisp = el => {
  const id = el.dataset.id;
  const n = Number(el.dataset.n) || 0;
  ask(`Eliminare ${nomeDisp(id)}?`, 'Elimina', () => {
    ents('scorte').filter(([, x]) => dispDi(x) === id).forEach(([sid]) => del('scorte', sid));
    if (dispCorrente() === id) setDisp(DISP_PRINCIPALE);
    del('dispense', id);
    toast('Dispensa eliminata');
  }, n === 1 ? 'Verrà eliminato anche il suo oggetto.' : n ? `Verranno eliminati anche i suoi ${n} oggetti.` : 'È vuota.');
};

/* La quantità si può scegliere solo per il cibo; senza quantità l'oggetto resta "non contato" */
const conQta = x => x.categoria === 'cibo';
function stepperHtml(n, meno, piu, fine, attrs) {
  return `<span class="stepper">${n > 1
    ? `<button class="stp" data-act="${meno}" ${attrs} aria-label="Uno in meno">${IC.minus}</button>`
    : `<button class="stp x" data-act="${fine}" ${attrs} aria-label="Finito">${IC.x}</button>`}<b>${n}</b><button class="stp" data-act="${piu}" ${attrs} aria-label="Uno in più">${IC.plus}</button></span>`;
}
/* Scadenza: solo cibo, facoltativa. Bordo rosso da 3 giorni prima */
const GIORNI_AVVISO_SCADENZA = 3;
function scadenzaInfo(x) {
  if (!conQta(x) || !x.scadenza || x.stato === 'esaurito') return null;
  const n = diffDays(x.scadenza, today());
  let testo;
  if (n < 0) testo = `Scaduto il ${fmtB(x.scadenza)}`;
  else if (n === 0) testo = 'Scade oggi';
  else if (n === 1) testo = 'Scade domani';
  else if (n <= GIORNI_AVVISO_SCADENZA) testo = `Scade tra ${n} giorni`;
  else testo = `Scade il ${fmtB(x.scadenza)}`;
  return { testo, livello: n < 0 ? 'scaduto' : n <= GIORNI_AVVISO_SCADENZA ? 'avviso' : null };
}
function scortaRow(id, x, esaurito) {
  const sc = scadenzaInfo(x);
  const sub = (x.commento ? `<small>${esc(x.commento)}</small>` : '')
    + (sc ? `<small class="scad${sc.livello ? ' ' + sc.livello : ''}">${IC.cal}${esc(sc.testo)}</small>` : '');
  let btns;
  let sel = '';
  if (esaurito) {
    btns = `<span class="rowbtns"><button class="btn sm grey" data-act="eliminaScorta" data-id="${id}">Elimina</button>${x.inLista || inLista(x.ref)
      ? '<span class="chip small ok">In lista</span>'
      : `<button class="btn sm" data-act="scortaInLista" data-id="${id}">Metti in lista</button>`}</span>`;
  } else if (conQta(x) && x.qta) {
    btns = stepperHtml(x.qta, 'qtaMeno', 'qtaPiu', 'termina', `data-id="${id}"`);
  } else {
    if (conQta(x)) sel = `<button class="qchip" data-act="qtaSel" data-id="${id}">${IC.plus}Seleziona quantità</button>`;
    btns = `<button class="stp x solo" data-act="termina" data-id="${id}" aria-label="Finito">${IC.x}</button>`;
  }
  return `<div class="row${esaurito ? ' esa' : ''}${sc && sc.livello ? ' ' + (sc.livello === 'scaduto' ? 'scaduto' : 'scade') : ''}"><span class="emo" style="background:${CAT[x.categoria] ? CAT[x.categoria].emo : '#FCE7DC'}" data-act="editScorta" data-id="${id}">${x.icona}</span>
    <span class="main" data-act="editScorta" data-id="${id}"><b>${esc(x.nome)}</b>${sub}${sel}</span>${btns}</div>`;
}

VIEWS.scorteCat = catId => {
  const c = CAT[catId];
  if (!c) return VIEWS.scorte();
  const curD = dispCorrente();
  const items = ents('scorte').filter(([, x]) => x.categoria === catId && dispDi(x) === curD);
  const pres = items.filter(([, x]) => x.stato !== 'esaurito')
    .sort((a, b) => (GRUPPO_ORD[a[1].gruppo] ?? 999) - (GRUPPO_ORD[b[1].gruppo] ?? 999) || a[1].nome.localeCompare(b[1].nome, 'it'));
  const esa = items.filter(([, x]) => x.stato === 'esaurito').sort((a, b) => a[1].nome.localeCompare(b[1].nome, 'it'));
  let body = '';
  if (!items.length) body = emptyState('🫙', `Non c'è ancora niente in ${c.nome}. Tocca + per aggiungere quello che avete in casa.`);
  else {
    if (pres.length) {
      const gruppi = new Set(pres.map(([, x]) => x.gruppo || ''));
      const showG = gruppi.size > 1;
      let last = null;
      body += '<div class="list">';
      pres.forEach(([id, x]) => {
        const g = x.gruppo || '';
        if (showG && g !== last) {
          const gi = GRUPPI.find(gg => gg.id === g);
          body += `<div class="group-t">${esc(gi ? gi.nome : 'Altro')}</div>`;
          last = g;
        }
        body += scortaRow(id, x, false);
      });
      body += '</div>';
    } else body += emptyState('✨', 'Tutto esaurito: guarda qui sotto.');
    if (esa.length) {
      body += `<div class="card esauriti-box"><div class="section-t" style="margin:12px 4px 10px">Esauriti <small>${esa.length}</small></div>
        <div class="list">${esa.map(([id, x]) => scortaRow(id, x, true)).join('')}</div></div>`;
    }
  }
  const sotto = dispense().length > 1 ? `<p class="sub">${esc(nomeDisp(curD))}</p>` : '';
  return header(c.nome, { img: c.img }) + sotto + body + fab('addScorta', `data-cat="${catId}"`);
};

ACT.termina = el => {
  const id = el.dataset.id;
  const x = S.scorte.get(id);
  if (!x) return;
  put('scorte', id, { ...x, stato: 'esaurito', qta: null, scadenza: null });
  toast(`Spostato negli esauriti: ${x.nome}`, { undo: () => put('scorte', id, x) });
};
ACT.qtaPiu = el => {
  const x = S.scorte.get(el.dataset.id);
  if (x) put('scorte', el.dataset.id, { ...x, qta: (x.qta || 0) + 1, contabile: true });
};
ACT.qtaMeno = el => {
  const x = S.scorte.get(el.dataset.id);
  if (x && x.qta > 1) put('scorte', el.dataset.id, { ...x, qta: x.qta - 1 });
};
ACT.qtaTogli = el => {
  const x = S.scorte.get(el.dataset.id);
  if (x) put('scorte', el.dataset.id, { ...x, qta: null, contabile: false });
  closeSheet();
};
let QS = null;
ACT.qtaSel = el => {
  const id = el.dataset.id;
  const x = S.scorte.get(id);
  if (!x) return;
  QS = { id, n: x.qta || 1 };
  openSheet(`${sheetHead('Quanti ce ne sono?')}
    <div class="row" style="margin-bottom:6px"><span class="emo" style="background:${CAT[x.categoria].emo}">${x.icona}</span><span class="main"><b>${esc(x.nome)}</b>${x.commento ? `<small>${esc(x.commento)}</small>` : ''}</span></div>
    <div class="bigstep"><button class="stp big" data-act="qsMeno" aria-label="Uno in meno">${IC.minus}</button><b id="qsN">${QS.n}</b><button class="stp big" data-act="qsPiu" aria-label="Uno in più">${IC.plus}</button></div>
    <div class="qgrid">${Array.from({ length: 12 }, (_, i) => i + 1).map(n => `<button class="choice ${n === QS.n ? 'on' : ''}" data-act="qsSet" data-n="${n}">${n}</button>`).join('')}</div>
    <button class="bigbtn btn primary" style="margin-top:18px" data-act="qsOk">Conferma</button>`);
};
function qsShow() {
  $('#qsN').textContent = QS.n;
  $$('[data-act="qsSet"]').forEach(b => b.classList.toggle('on', Number(b.dataset.n) === QS.n));
}
ACT.qsPiu = () => { QS.n += 1; qsShow(); };
ACT.qsMeno = () => { if (QS.n > 1) { QS.n -= 1; qsShow(); } };
ACT.qsSet = el => { QS.n = Number(el.dataset.n); qsShow(); };
ACT.qsOk = () => {
  const x = S.scorte.get(QS.id);
  if (x) put('scorte', QS.id, { ...x, qta: QS.n, contabile: true });
  closeSheet();
};
ACT.eliminaScorta = el => {
  const id = el.dataset.id;
  const x = S.scorte.get(id);
  if (!x) return;
  del('scorte', id);
  toast(`${x.nome} eliminato`, { undo: () => put('scorte', id, x) });
};
ACT.scortaInLista = el => {
  const x = S.scorte.get(el.dataset.id);
  if (!x) return;
  if (addToSpesa(x, x.commento, el.dataset.id)) toast(`${x.nome} aggiunto alla lista della spesa`);
  else toast(`${x.nome} è già nella lista della spesa`);
};
ACT.addScorta = el => openCatalog({ mode: 'scorte', cat: el.dataset.cat, disp: dispCorrente() });
ACT.editScorta = el => {
  const id = el.dataset.id;
  const x = S.scorte.get(id);
  if (!x) return;
  openSheet(`${sheetHead(x.nome)}
    <div class="row" style="margin-bottom:14px"><span class="emo">${x.icona}</span><span class="main"><b>${esc(x.nome)}</b><small>${esc((CAT[x.categoria] || {}).nome || '')} · ${x.stato === 'esaurito' ? 'esaurito' : 'in casa'}</small></span></div>
    ${conQta(x) && x.stato !== 'esaurito' ? `<div class="field"><span class="flabel">Quantità</span>${x.qta
      ? `<div class="qline"><b>${x.qta}</b><button type="button" class="btn sm" data-act="qtaSel" data-id="${id}">Cambia</button><button type="button" class="btn sm grey" data-act="qtaTogli" data-id="${id}">Senza quantità</button></div>`
      : `<button type="button" class="qchip" data-act="qtaSel" data-id="${id}">${IC.plus}Seleziona quantità</button>`}</div>` : ''}
    <form data-form="salvaScorta" data-id="${id}">
      ${conQta(x) && x.stato !== 'esaurito' ? `<div class="field"><label for="scScad">Scadenza (facoltativa)</label><div class="qline"><input class="inp" type="date" id="scScad" name="scadenza" value="${esc(x.scadenza || '')}" style="flex:1"><button type="button" class="btn sm grey" data-act="scadNessuna">Nessuna</button></div></div>` : ''}
      <div class="field"><label for="scCom">Commento (es. marca)</label><input class="inp" id="scCom" name="commento" value="${esc(x.commento || '')}" autocomplete="off"></div>
      <div class="btnrow"><button type="button" class="btn grey" style="padding:16px" data-act="eliminaScortaSheet" data-id="${id}">Elimina</button>
      ${x.stato === 'esaurito'
        ? `<button type="button" class="btn green" style="padding:16px" data-act="ripresente" data-id="${id}">Di nuovo in casa</button>`
        : ''}<button class="btn primary" style="padding:16px">Salva</button></div>
    </form>`);
};
FORM.salvaScorta = (f, fd) => {
  const id = f.dataset.id;
  const x = S.scorte.get(id);
  if (x) {
    const upd = { ...x, commento: String(fd.get('commento') || '').trim() };
    if (conQta(x) && x.stato !== 'esaurito') upd.scadenza = String(fd.get('scadenza') || '') || null;
    put('scorte', id, upd);
  }
  closeSheet();
};
ACT.scadNessuna = () => { const i = $('#scScad'); if (i) i.value = ''; };
ACT.eliminaScortaSheet = el => { closeSheet(); ACT.eliminaScorta(el); };
ACT.ripresente = el => {
  const id = el.dataset.id;
  const x = S.scorte.get(id);
  if (x) put('scorte', id, { ...x, stato: 'presente', qta: x.contabile ? 1 : null, scadenza: null });
  closeSheet();
};

/* ================= Catalogo (pannello Aggiungi oggetto) ================= */
let CS = null;
const ICONA_EXTRA = { cibo: '🥫', pulizie: '🧴', cucina: '🍽️', lavanderia: '🧺', bagno: '🧼' };
function openCatalog(opts) {
  CS = { q: '', sel: null, commento: '', qta: null, scad: null, extra: false, xNome: '', xCat: opts.cat || 'cibo', xSave: true, ...opts };
  renderCatalog();
}
function catTitle() {
  if (CS.mode === 'pick') return 'Aggiungi ingrediente';
  if (CS.mode === 'spesa') return 'Aggiungi alla spesa';
  return 'Aggiungi oggetto';
}
function catResultsHtml() {
  if (!CS.q.trim()) {
    const n = CS.cat ? allCatalog().filter(i => i.categoria === CS.cat).length : allCatalog().length;
    return `<div class="hint">Scrivi per cercare tra ${n.toLocaleString('it-IT')} oggetti${CS.cat ? ` di ${CAT[CS.cat].nome}` : ''}</div>`;
  }
  const res = searchCatalog(CS.q, CS.cat);
  if (!res.length) return `<div class="hint">Nessun oggetto trovato con "${esc(CS.q)}"</div>`;
  return `<div class="list">${res.map(it => {
    const on = CS.sel && CS.sel.ref === it.ref;
    let stato = '';
    if (CS.mode === 'scorte' && vals('scorte').some(x => x.ref === it.ref && x.stato === 'presente' && dispDi(x) === (CS.disp || DISP_PRINCIPALE))) stato = '<span class="chip small ok">In casa</span>';
    if (CS.mode === 'spesa' && inLista(it.ref)) stato = '<span class="chip small">In lista</span>';
    return `<button class="result ${on ? 'on' : ''}" data-act="catSel" data-ref="${esc(it.ref)}">
      ${CS.mode === 'pick' ? '' : `<span class="ck ${on ? 'on' : ''}">${IC.check}</span>`}
      <span class="emo" style="background:${CAT[it.categoria].emo}">${it.icona}</span><span class="main">${esc(it.nome)}</span>${stato}<span class="tag ${it.categoria}">${CAT[it.categoria].nome}</span></button>`;
  }).join('')}</div>`;
}
function catFootHtml() {
  const qRow = CS.sel && CS.mode === 'scorte' && conQta(CS.sel)
    ? `<div class="qrow"><span class="flabel">Quantità</span>${CS.qta
      ? stepperHtml(CS.qta, 'catQtaMeno', 'catQtaPiu', 'catQtaX', '')
      : `<button class="qchip" data-act="catQtaSel">${IC.plus}Seleziona quantità</button>`}</div>
       <div class="qrow"><span class="flabel">Scadenza</span><input type="date" class="inp dateinp" id="catScad" value="${esc(CS.scad || '')}" data-in="catScad" aria-label="Scadenza (facoltativa)"></div>`
    : '';
  const sel = CS.sel && CS.mode !== 'pick'
    ? `${qRow}<div class="field" style="margin-top:${qRow ? 10 : 16}px"><input class="inp" id="catCom" placeholder="💬 Commento (es. marca)" value="${esc(CS.commento)}" data-in="catCom" autocomplete="off"></div>
       <button class="bigbtn btn primary" data-act="catAdd">Aggiungi ${esc(CS.sel.nome)}</button>`
    : '';
  return `${sel}<button class="linkbtn" data-act="catExtra">Non lo trovi? Aggiungi oggetto extra</button>`;
}
function renderCatalog() {
  if (CS.extra) return renderExtra();
  const sh = openSheet(`${sheetHead(catTitle())}
    <div class="card search">${IC.search}<input id="catQ" placeholder="Cerca… (es. latte)" value="${esc(CS.q)}" data-in="catQ" autocomplete="off" enterkeyhint="search"></div>
    <div id="catRes">${catResultsHtml()}</div><div id="catFoot">${catFootHtml()}</div>`, { tall: true, onClose: CS.onBack || null });
  const q = $('#catQ', sh);
  if (q) setTimeout(() => q.focus(), 60);
}
const catFootRefresh = () => { $('#catFoot').innerHTML = catFootHtml(); };
ACT.catQtaSel = () => { CS.qta = 1; catFootRefresh(); };
ACT.catQtaPiu = () => { CS.qta = (CS.qta || 0) + 1; catFootRefresh(); };
ACT.catQtaMeno = () => { if (CS.qta > 1) CS.qta -= 1; catFootRefresh(); };
ACT.catQtaX = () => { CS.qta = null; catFootRefresh(); };
INPUT.catQ = el => {
  CS.q = el.value;
  CS.sel = null;
  CS.qta = null;
  CS.scad = null;
  $('#catRes').innerHTML = catResultsHtml();
  $('#catFoot').innerHTML = catFootHtml();
};
INPUT.catCom = el => { CS.commento = el.value; };
INPUT.catScad = el => { CS.scad = el.value || null; };
ACT.catSel = el => {
  const it = allCatalog().find(i => i.ref === el.dataset.ref);
  if (!it) return;
  if (CS.mode === 'pick') { const cb = CS.onPick; CS = null; closeSheet(true); cb(it); return; }
  CS.sel = CS.sel && CS.sel.ref === it.ref ? null : it;
  CS.qta = null;
  CS.scad = null;
  $('#catRes').innerHTML = catResultsHtml();
  $('#catFoot').innerHTML = catFootHtml();
  const c = $('#catCom');
  if (c) c.focus();
};
function catAddItem(it, commento, qta, scad) {
  if (CS.mode === 'spesa') {
    if (addToSpesa(it, commento)) toast(`${it.nome} aggiunto alla lista della spesa`);
    else toast(`${it.nome} è già nella lista della spesa`);
    return;
  }
  const q = conQta(it) && qta ? qta : null;
  const sd = conQta(it) && scad ? scad : null;
  const disp = CS.disp || DISP_PRINCIPALE;
  const sc = findScorta(it.ref, disp);
  if (sc && sc[1].stato !== 'esaurito') {
    if (q) {
      const n = (sc[1].qta || 0) + q;
      const vecchia = sc[1].scadenza || null;
      put('scorte', sc[0], { ...sc[1], qta: n, contabile: true, commento: commento || sc[1].commento || '', scadenza: sd && vecchia ? (sd < vecchia ? sd : vecchia) : (sd || vecchia) });
      toast(`${it.nome}: ora sono ${n}`);
      return;
    }
    if (sd) {
      put('scorte', sc[0], { ...sc[1], scadenza: sd });
      toast(`${it.nome}: scadenza aggiornata`);
      return;
    }
    toast(`${it.nome} è già nelle scorte`, { info: true });
    return;
  }
  if (sc) {
    put('scorte', sc[0], { ...sc[1], stato: 'presente', commento: commento || sc[1].commento || '', qta: q || (sc[1].contabile ? 1 : null), contabile: !!(q || sc[1].contabile), scadenza: sd });
    toast(`${it.nome}: di nuovo in casa`);
    return;
  }
  put('scorte', uid(), {
    ref: it.ref, nome: it.nome, icona: it.icona, categoria: it.categoria, gruppo: it.gruppo || null,
    commento: commento || '', stato: 'presente', inLista: inLista(it.ref), creato: Date.now(), qta: q, contabile: !!q, scadenza: sd,
    dispensa: disp === DISP_PRINCIPALE ? null : disp,
  });
  toast(`${it.nome} aggiunto a ${dispense().length > 1 ? nomeDisp(disp) : CAT[it.categoria].nome}`);
}
ACT.catAdd = () => {
  if (!CS || !CS.sel) return;
  catAddItem(CS.sel, CS.commento.trim(), CS.qta, CS.scad);
  CS.q = ''; CS.sel = null; CS.commento = ''; CS.qta = null; CS.scad = null;
  renderCatalog();
};
ACT.catExtra = () => { CS.extra = true; CS.xNome = CS.q.trim(); renderCatalog(); };

function renderExtra() {
  const pick = CS.mode === 'pick';
  openSheet(`${sheetHead('Oggetto extra')}
    <div class="field"><label for="xNome">Nome</label><input class="inp" id="xNome" value="${esc(CS.xNome)}" data-in="xNome" autocomplete="off" placeholder="Es. Lievito madre essiccato"></div>
    <div class="field"><span class="flabel">Categoria</span><div class="catpick">${CATEGORIE.map(c => `<button type="button" class="${CS.xCat === c.id ? 'on' : ''}" data-act="xCat" data-c="${c.id}"><img src="img/${c.img}.png" alt="">${c.nome}</button>`).join('')}</div></div>
    ${pick ? '' : `<div class="field"><input class="inp" id="xCom" placeholder="💬 Commento (es. marca)" value="${esc(CS.commento)}" data-in="catCom" autocomplete="off"></div>`}
    <button type="button" class="card row" style="width:100%;min-height:58px" data-act="xSave"><span class="main"><b style="font-size:16px">Salva nel catalogo</b><small>Così la prossima volta lo trovi cercando</small></span><span class="toggle ${CS.xSave ? 'on' : ''}"></span></button>
    <button class="bigbtn btn primary" style="margin-top:16px" data-act="xAdd">Aggiungi</button>
    <button class="linkbtn" data-act="xBack">Torna alla ricerca</button>`, { tall: true, onClose: CS.onBack || null });
}
INPUT.xNome = el => { CS.xNome = el.value; };
ACT.xCat = el => { CS.xCat = el.dataset.c; CS.xNome = $('#xNome').value; const c = $('#xCom'); if (c) CS.commento = c.value; renderExtra(); };
ACT.xSave = () => { CS.xSave = !CS.xSave; $('[data-act="xSave"] .toggle').classList.toggle('on', CS.xSave); };
ACT.xBack = () => { CS.extra = false; renderCatalog(); };
ACT.xAdd = () => {
  const nome = (CS.xNome || '').trim();
  if (!nome) { toast('Scrivi il nome', { info: true }); return; }
  const nome1 = nome.charAt(0).toUpperCase() + nome.slice(1);
  let it = allCatalog().find(i => i.n === norm(nome1));
  if (!it) {
    const ref = 'x-' + (slug(nome1) || uid());
    it = { ref, nome: nome1, icona: ICONA_EXTRA[CS.xCat], categoria: CS.xCat, gruppo: null };
    if (CS.xSave && !S.extra.has(ref)) put('extra', ref, { nome: nome1, icona: it.icona, categoria: CS.xCat, creato: Date.now() });
  }
  if (CS.mode === 'pick') { const cb = CS.onPick; CS = null; closeSheet(true); cb(it); return; }
  catAddItem(it, CS.commento.trim());
  CS.extra = false; CS.q = ''; CS.sel = null; CS.commento = ''; CS.xNome = '';
  renderCatalog();
};

/* ================= Spesa ================= */
function spesaRow(id, x, flat) {
  const c = CAT[x.categoria];
  return `<div class="row ${x.fatto ? 'done' : ''}">
    <button class="ck ${x.fatto ? 'on' : ''}" data-act="toggleSpesa" data-id="${id}" aria-label="Comprato">${IC.check}</button>
    <span class="emo" style="background:${c ? c.emo : '#FCE7DC'}" data-act="editSpesa" data-id="${id}">${x.icona}</span>
    <span class="main" data-act="editSpesa" data-id="${id}"><b>${esc(x.nome)}</b>${x.commento ? `<small>${esc(x.commento)}</small>` : ''}</span>
    ${flat && c ? `<span class="tag ${x.categoria}">${c.nome}</span>` : ''}</div>`;
}
VIEWS.spesa = () => {
  const ordina = ls.get('casa-app-ordina') === '1';
  const items = ents('spesa').sort((a, b) => (a[1].fatto - b[1].fatto) || (a[1].creato - b[1].creato));
  const fatti = items.filter(([, x]) => x.fatto).length;
  let body;
  if (!items.length) body = emptyState('🛒', 'La lista è vuota. Aggiungi qui sotto, oppure metti in lista gli oggetti esauriti dalle Scorte.');
  else if (!ordina) body = `<div class="list">${items.map(([id, x]) => spesaRow(id, x, true)).join('')}</div>`;
  else {
    body = REPARTI.map((r, i) => {
      const its = items.filter(([, x]) => repartoDi(x) === r.id);
      if (!its.length) return '';
      return `<div class="card reparto"><div class="reparto-h" style="background:${PASTELLI[i % PASTELLI.length]}"><span class="remo">${r.emo}</span>${esc(r.nome)}<span class="count">${pl(its.length, 'articolo', 'articoli')}</span></div>
        ${its.map(([id, x]) => spesaRow(id, x, true)).join('')}</div>`;
    }).join('');
  }
  return header('Lista della spesa', { img: 'spesa' })
    + `<button class="bigbtn btn primary ${ordina ? 'on' : ''}" data-act="ordina" style="margin-bottom:16px">${IC.cart}${ordina ? 'Ordinata secondo supermercato ✓' : 'Ordina secondo supermercato'}</button>`
    + body
    + `<button class="card addbar" style="width:100%" data-act="addSpesa"><span class="plus">${IC.plus}</span><span class="fake">Aggiungi un nuovo oggetto…</span></button>`
    + (fatti ? `<button class="linkbtn" data-act="togliComprati">Togli i comprati (${fatti})</button>` : '');
};
ACT.ordina = () => { ls.set('casa-app-ordina', ls.get('casa-app-ordina') === '1' ? '0' : '1'); render(); };
ACT.addSpesa = () => openCatalog({ mode: 'spesa', cat: null });
ACT.toggleSpesa = el => {
  const id = el.dataset.id;
  const s = S.spesa.get(id);
  if (!s) return;
  if (!s.fatto) {
    const upd = { ...s, fatto: true, fattoIl: Date.now(), prima: null };
    const sc = s.scorta && S.scorte.get(s.scorta) ? [s.scorta, S.scorte.get(s.scorta)]
      : (ents('scorte').find(([, x]) => x.ref === s.ref && x.stato === 'esaurito') || findScorta(s.ref));
    if (sc) {
      const cur = sc[1];
      upd.prima = { id: sc[0], stato: cur.stato || 'presente', qta: cur.qta ?? null, scadenza: cur.scadenza || null, nuova: false };
      let qta = cur.qta ?? null;
      if (cur.contabile) qta = cur.stato === 'esaurito' ? 1 : (cur.qta || 0) + 1;
      put('scorte', sc[0], { ...cur, stato: 'presente', inLista: false, qta, scadenza: cur.stato === 'esaurito' ? null : (cur.scadenza || null) });
    } else if (CAT[s.categoria]) {
      const nid = uid();
      upd.prima = { id: nid, nuova: true };
      put('scorte', nid, {
        ref: s.ref, nome: s.nome, icona: s.icona, categoria: s.categoria, gruppo: s.gruppo || null,
        commento: s.commento || '', stato: 'presente', inLista: false, creato: Date.now(),
        dispensa: dispCorrente() === DISP_PRINCIPALE ? null : dispCorrente(),
      });
    }
    put('spesa', id, upd);
  } else {
    const p = s.prima;
    if (p) {
      const cur = S.scorte.get(p.id);
      if (p.nuova) { if (cur) del('scorte', p.id); } else if (cur) put('scorte', p.id, { ...cur, stato: p.stato, inLista: true, qta: p.qta ?? null, scadenza: p.scadenza || null });
    }
    put('spesa', id, { ...s, fatto: false, fattoIl: null, prima: null });
  }
};
ACT.togliComprati = () => {
  const ids = ents('spesa').filter(([, x]) => x.fatto);
  ids.forEach(([id]) => del('spesa', id));
  toast(`${pl(ids.length, 'oggetto tolto', 'oggetti tolti')} dalla lista`, { undo: () => ids.forEach(([id, x]) => put('spesa', id, x)) });
};
function togliDallaSpesa(id) {
  const s = S.spesa.get(id);
  if (!s) return;
  del('spesa', id);
  const sc = s.scorta && S.scorte.get(s.scorta) ? [s.scorta, S.scorte.get(s.scorta)] : findScorta(s.ref);
  if (!s.fatto && sc && sc[1].inLista) put('scorte', sc[0], { ...sc[1], inLista: false });
}
ACT.editSpesa = el => {
  const id = el.dataset.id;
  const x = S.spesa.get(id);
  if (!x) return;
  openSheet(`${sheetHead(x.nome)}
    <form data-form="salvaSpesa" data-id="${id}">
      <div class="field"><label for="spCom">Commento (es. marca)</label><input class="inp" id="spCom" name="commento" value="${esc(x.commento || '')}" autocomplete="off"></div>
      <div class="btnrow"><button type="button" class="btn grey" style="padding:16px" data-act="togliSpesa" data-id="${id}">Togli dalla lista</button><button class="btn primary" style="padding:16px">Salva</button></div>
    </form>`);
};
FORM.salvaSpesa = (f, fd) => {
  const x = S.spesa.get(f.dataset.id);
  if (x) put('spesa', f.dataset.id, { ...x, commento: String(fd.get('commento') || '').trim() });
  closeSheet();
};
ACT.togliSpesa = el => { togliDallaSpesa(el.dataset.id); closeSheet(); };

/* ================= Altro e To do ================= */
function vLista(kind) {
  const isTodo = kind === 'todo';
  const t = today();
  const items = ents(kind).sort((a, b) => {
    if (a[1].fatto !== b[1].fatto) return a[1].fatto ? 1 : -1;
    if (isTodo) {
      const da = a[1].data || '9999', db = b[1].data || '9999';
      if (da !== db) return da < db ? -1 : 1;
    }
    return a[1].creato - b[1].creato;
  });
  const fatti = items.filter(([, x]) => x.fatto).length;
  const rows = items.map(([id, x]) => {
    let chip = '';
    if (isTodo && x.data) {
      const late = !x.fatto && x.data < t;
      chip = `<span class="chip small ${x.fatto ? 'grey' : late ? '' : 'grey'}" style="flex:none">📅 ${fmtB(x.data)}</span>`;
    }
    return `<div class="row ${x.fatto ? 'done' : ''}"><button class="ck ${x.fatto ? 'on' : ''}" data-act="toggleLista" data-k="${kind}" data-id="${id}" aria-label="Fatto">${IC.check}</button>
      <span class="main" data-act="editLista" data-k="${kind}" data-id="${id}"><b>${esc(x.testo)}</b></span>${chip}</div>`;
  }).join('');
  const sez = SEZIONI.find(s => s.id === kind);
  return header(sez.nome, { img: sez.img })
    + (items.length ? `<div class="list">${rows}</div>` : emptyState(isTodo ? '✅' : '🛍️', isTodo ? 'Niente da fare. Aggiungi qui sotto.' : 'Qui puoi scrivere liberamente tutto ciò che non è spesa del supermercato.'))
    + `<form class="card addbar" data-form="addLista" data-k="${kind}"><input type="text" id="addL_${kind}" name="testo" placeholder="Aggiungi una voce…" autocomplete="off" enterkeyhint="done">
      ${isTodo ? `<label class="datein" id="dIn"><input type="date" name="data" data-ch="dataTodo" aria-label="Data">${IC.cal}</label>` : ''}
      <button class="sendbtn" aria-label="Aggiungi">${IC.plus}</button></form>`
    + (fatti ? `<button class="linkbtn" data-act="togliFatti" data-k="${kind}">Togli ${isTodo ? 'le completate' : 'le spuntate'} (${fatti})</button>` : '');
}
VIEWS.altro = () => vLista('altro');
VIEWS.todo = () => vLista('todo');
INPUT.dataTodo = el => { $('#dIn').classList.toggle('set', !!el.value); };
FORM.addLista = (f, fd) => {
  const testo = String(fd.get('testo') || '').trim();
  if (!testo) return;
  const kind = f.dataset.k;
  const doc = { testo, fatto: false, creato: Date.now() };
  if (kind === 'todo' && fd.get('data')) doc.data = fd.get('data');
  f.reset();
  put(kind, uid(), doc);
};
ACT.toggleLista = el => {
  const x = S[el.dataset.k].get(el.dataset.id);
  if (x) put(el.dataset.k, el.dataset.id, { ...x, fatto: !x.fatto });
};
ACT.togliFatti = el => {
  const k = el.dataset.k;
  const ids = ents(k).filter(([, x]) => x.fatto);
  ids.forEach(([id]) => del(k, id));
  toast(`${pl(ids.length, 'voce tolta', 'voci tolte')}`, { undo: () => ids.forEach(([id, x]) => put(k, id, x)) });
};
ACT.editLista = el => {
  const k = el.dataset.k, id = el.dataset.id;
  const x = S[k].get(id);
  if (!x) return;
  openSheet(`${sheetHead('Modifica')}
    <form data-form="salvaLista" data-k="${k}" data-id="${id}">
      <div class="field"><label for="lTesto">Testo</label><input class="inp" id="lTesto" name="testo" value="${esc(x.testo)}" autocomplete="off"></div>
      ${k === 'todo' ? `<div class="field"><label for="lData">Data (facoltativa)</label><input class="inp" type="date" id="lData" name="data" value="${esc(x.data || '')}"></div>` : ''}
      <div class="btnrow"><button type="button" class="btn grey" style="padding:16px" data-act="eliminaLista" data-k="${k}" data-id="${id}">Elimina</button><button class="btn primary" style="padding:16px">Salva</button></div>
    </form>`);
};
FORM.salvaLista = (f, fd) => {
  const k = f.dataset.k, id = f.dataset.id;
  const x = S[k].get(id);
  const testo = String(fd.get('testo') || '').trim();
  if (x && testo) {
    const doc = { ...x, testo };
    if (k === 'todo') { if (fd.get('data')) doc.data = fd.get('data'); else delete doc.data; }
    put(k, id, doc);
  }
  closeSheet();
};
ACT.eliminaLista = el => {
  const k = el.dataset.k, id = el.dataset.id;
  const x = S[k].get(id);
  closeSheet();
  if (!x) return;
  del(k, id);
  toast('Voce eliminata', { undo: () => put(k, id, x) });
};
