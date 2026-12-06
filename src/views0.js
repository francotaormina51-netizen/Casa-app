/* ================= Accesso, case e profilo ================= */

function errMsg(e) {
  const m = String((e && (e.message || e.error_description || e.msg)) || '').toLowerCase();
  if (m.includes('invalid login')) return 'Email o password sbagliate';
  if (m.includes('email not confirmed')) return "Devi prima confermare l'email: controlla la posta";
  if (m.includes('already registered') || m.includes('already been registered')) return 'Esiste già un account con questa email';
  if (m.includes('password should be') || m.includes('weak password') || m.includes('at least')) return 'La password è troppo debole: usa almeno 8 caratteri';
  if (m.includes('rate limit') || m.includes('too many')) return 'Troppi tentativi: riprova tra qualche minuto';
  if (m.includes('invalid email') || m.includes('unable to validate email')) return "L'email non sembra giusta";
  if (m.includes('codice_non_valido')) return 'Codice non valido: controlla le lettere';
  if (m.includes('same password') || m.includes('should be different')) return 'La nuova password deve essere diversa da quella vecchia';
  if (m.includes('failed to fetch') || m.includes('network')) return 'Non riesco a raggiungere il server. Controlla la connessione';
  return 'Qualcosa non ha funzionato. Riprova';
}
async function conAttesa(form, fn) {
  const btn = form.querySelector('button[type=submit], button:not([type])');
  const testo = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = 'Un attimo…'; }
  try { return await fn(); } catch (e) { toast(errMsg(e), { info: true }); return null; } finally {
    if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = testo; }
  }
}

/* ---------- illustrazione della casa con la finestra tonda ---------- */
const MURI = [['#FDE6CF', '#F6CFA6'], ['#E6EDD6', '#CFDDB8'], ['#EADFF4', '#D6C6EA'], ['#DCE6F0', '#C3D4E6'], ['#FCEBC6', '#F3D79A'], ['#FAD9D4', '#F0BDB5']];
let casaSvgN = 0;
function casaSvg(casa, i) {
  const k = 'cs' + (++casaSvgN);
  const [m1, m2] = MURI[i % MURI.length];
  const foto = casa && typeof casa.foto === 'string' && casa.foto.startsWith('data:image/') ? casa.foto : null;
  return `<svg class="casa-svg" viewBox="0 0 220 220" aria-hidden="true">
    <defs>
      <linearGradient id="${k}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m1}"/><stop offset="1" stop-color="${m2}"/></linearGradient>
      <linearGradient id="${k}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F29C82"/><stop offset="1" stop-color="#D7634D"/></linearGradient>
      <radialGradient id="${k}v" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#F1F8FC"/><stop offset="1" stop-color="#A8CBE4"/></radialGradient>
      <clipPath id="${k}c"><circle cx="110" cy="148" r="46"/></clipPath>
      <filter id="${k}s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#8A4B3A" flood-opacity=".18"/></filter>
    </defs>
    <ellipse cx="110" cy="210" rx="86" ry="8" fill="#8A4B3A" opacity=".10"/>
    <g filter="url(#${k}s)">
      <rect x="148" y="30" width="20" height="44" rx="5" fill="#C9705A"/>
      <rect x="44" y="80" width="132" height="124" rx="24" fill="url(#${k}m)"/>
      <path d="M34 90 L110 30 L186 90 Z" fill="url(#${k}t)" stroke="#E07D66" stroke-width="16" stroke-linejoin="round"/>
    </g>
    <path d="M60 87 L110 48 L160 87" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="110" cy="148" r="53" fill="#fff"/>
    <circle cx="110" cy="148" r="46" fill="url(#${k}v)"/>
    ${foto
      ? `<image href="${esc(foto)}" x="64" y="102" width="92" height="92" clip-path="url(#${k}c)" preserveAspectRatio="xMidYMid slice"/>`
      : `<path d="M110 102v92M64 148h92" stroke="#fff" stroke-width="7" stroke-opacity=".85"/><path d="M84 124 a36 36 0 0 1 17 -11" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" stroke-opacity=".9"/>`}
    <circle cx="110" cy="148" r="49.5" fill="none" stroke="#F3E2D6" stroke-width="3"/>
    <circle cx="34" cy="196" r="16" fill="#9DBF7A"/><circle cx="51" cy="202" r="10" fill="#89AD68"/>
    <circle cx="188" cy="198" r="13" fill="#9DBF7A"/><circle cx="174" cy="203" r="8" fill="#89AD68"/>
  </svg>`;
}

/* ---------- accesso ---------- */
const heroAccesso = () => `<div class="hero"><img src="img/scorte.png" alt=""><img src="img/spesa.png" alt=""><img src="img/pasti.png" alt=""></div>`;
let MSG_ACCESSO = null;
VIEWS.accedi = () => `<div class="welcome">${heroAccesso()}
  <h1>DailyHome</h1><p>Accedi per vedere le tue case.</p>
  <form data-form="accedi" class="card" style="padding:18px">
    <div class="field"><label for="acEmail">Email</label><input class="inp" id="acEmail" name="email" type="email" autocomplete="email" required></div>
    <div class="field"><label for="acPw">Password</label><input class="inp" id="acPw" name="password" type="password" autocomplete="current-password" required></div>
    <button class="bigbtn btn primary" type="submit">Accedi</button>
    <button type="button" class="linkbtn" data-act="go" data-to="password">Password dimenticata?</button>
  </form>
  <button class="linkbtn" data-act="go" data-to="registrati" style="margin-top:14px">Non hai un account? <b>Registrati</b></button>
  ${contattaci()}
</div>`;
FORM.accedi = (f, fd) => conAttesa(f, async () => {
  await API.signIn(String(fd.get('email') || '').trim(), String(fd.get('password') || ''));
  const s = await API.session();
  if (s) await dopoAccesso(s);
});

VIEWS.registrati = () => MSG_ACCESSO
  ? `<div class="welcome">${heroAccesso()}<h1>Controlla la posta</h1>
      <div class="card" style="padding:18px;font-weight:600;line-height:1.45">${esc(MSG_ACCESSO)}</div>
      <button class="bigbtn btn primary" style="margin-top:16px" data-act="vaiAccedi">Vai ad accedere</button></div>`
  : `<div class="welcome">${heroAccesso()}
  <h1>Crea il tuo account</h1><p>Con un account puoi creare una casa o entrare in quella di qualcun altro.</p>
  <form data-form="registrati" class="card" style="padding:18px">
    <div class="field"><label for="rgNome">Il tuo nome</label><input class="inp" id="rgNome" name="nome" autocomplete="given-name" maxlength="40" required></div>
    <div class="field"><label for="rgEmail">Email</label><input class="inp" id="rgEmail" name="email" type="email" autocomplete="email" required></div>
    <div class="field"><label for="rgPw">Password</label><input class="inp" id="rgPw" name="password" type="password" autocomplete="new-password" minlength="8" required><small class="hintline">Almeno 8 caratteri</small></div>
    <button class="bigbtn btn primary" type="submit">Crea account</button>
  </form>
  <button class="linkbtn" data-act="go" data-to="accedi" style="margin-top:14px">Hai già un account? <b>Accedi</b></button>
</div>`;
FORM.registrati = (f, fd) => conAttesa(f, async () => {
  const nome = String(fd.get('nome') || '').trim();
  const email = String(fd.get('email') || '').trim();
  const pw = String(fd.get('password') || '');
  if (pw.length < 8) { toast('La password deve avere almeno 8 caratteri', { info: true }); return; }
  const r = await API.signUp(nome, email, pw);
  if (r && r.session) { await dopoAccesso(r.session); return; }
  MSG_ACCESSO = `Ti ho mandato una email a ${email}. Apri il link che contiene per confermare l'account, poi accedi. Se non la trovi, guarda nello spam.`;
  render();
});
ACT.vaiAccedi = () => { MSG_ACCESSO = null; go('accedi'); };

let MSG_PASSWORD = null;
VIEWS.password = () => `<div class="welcome">${heroAccesso()}
  <h1>Password dimenticata</h1>
  ${MSG_PASSWORD
    ? `<div class="card" style="padding:18px;font-weight:600;line-height:1.45">${esc(MSG_PASSWORD)}</div>`
    : `<p>Scrivi la tua email: ti mando un link per sceglierne una nuova.</p>
  <form data-form="password" class="card" style="padding:18px">
    <div class="field"><label for="pwEmail">Email</label><input class="inp" id="pwEmail" name="email" type="email" autocomplete="email" required></div>
    <button class="bigbtn btn primary" type="submit">Mandami il link</button>
  </form>`}
  <button class="linkbtn" data-act="vaiAccedi2" style="margin-top:14px">Torna ad accedere</button>
</div>`;
FORM.password = (f, fd) => conAttesa(f, async () => {
  const email = String(fd.get('email') || '').trim();
  await API.resetPw(email);
  MSG_PASSWORD = `Se esiste un account con ${email}, ti è arrivata una email con il link. Aprilo da questo telefono o computer.`;
  render();
});
ACT.vaiAccedi2 = () => { MSG_PASSWORD = null; go('accedi'); };

VIEWS.nuovaPassword = () => `<div class="welcome">${heroAccesso()}
  <h1>Nuova password</h1><p>Scegli la nuova password del tuo account.</p>
  <form data-form="nuovaPassword" class="card" style="padding:18px">
    <div class="field"><label for="npPw">Nuova password</label><input class="inp" id="npPw" name="password" type="password" autocomplete="new-password" minlength="8" required></div>
    <div class="field"><label for="npPw2">Ripeti la password</label><input class="inp" id="npPw2" name="password2" type="password" autocomplete="new-password" minlength="8" required></div>
    <button class="bigbtn btn primary" type="submit">Salva la password</button>
  </form></div>`;
FORM.nuovaPassword = (f, fd) => conAttesa(f, async () => {
  const pw = String(fd.get('password') || '');
  if (pw.length < 8) { toast('La password deve avere almeno 8 caratteri', { info: true }); return; }
  if (pw !== String(fd.get('password2') || '')) { toast('Le due password non sono uguali', { info: true }); return; }
  await API.updatePw(pw);
  RECUPERO = false;
  toast('Password cambiata');
  const s = await API.session();
  await dopoAccesso(s);
  go('case');
});

/* ---------- le tue case ---------- */
function avatarProfilo() {
  const p = PROFILO || {};
  return `<span class="av" style="background:${esc(p.colore || '#C9B8B1')};width:40px;height:40px;font-size:18px">${esc(iniziale(p.nome))}</span>`;
}
VIEWS.case = () => {
  const card = (c, i) => `<button class="casacard" data-act="apriCasa" data-id="${esc(c.id)}">${casaSvg(c, i)}<b>${esc(c.nome)}</b>${c.nMembri ? `<small>${pl(c.nMembri, 'persona', 'persone')}</small>` : ''}</button>`;
  return `<header class="top home-top"><h1>Le tue case</h1><button class="iconbtn" style="padding:0" data-act="profilo" aria-label="Il tuo profilo">${avatarProfilo()}</button></header>
    ${PROFILO && PROFILO.nome ? `<p class="sub">Ciao ${esc(PROFILO.nome)}!</p>` : ''}
    ${CASE.length ? '' : '<p class="sub" style="margin-top:0">Crea la tua prima casa, oppure entra in quella di qualcun altro con il suo codice d\'invito.</p>'}
    <div class="grid2">${CASE.map(card).join('')}
      <button class="casacard nuova" data-act="nuovaCasa"><span class="nuova-ic">${IC.plus}</span><b>Crea una casa</b></button>
      <button class="casacard nuova" data-act="entraCodice"><span class="nuova-ic">🔑</span><b>Entra con un codice</b></button>
    </div>`;
};
ACT.apriCasa = async el => { if (await apriCasa(el.dataset.id)) go('home'); };

ACT.nuovaCasa = () => {
  openSheet(`${sheetHead('Crea una casa')}
    <form data-form="nuovaCasa"><div class="field"><label for="ncNome">Nome della casa</label><input class="inp" id="ncNome" name="nome" maxlength="60" placeholder="Es. Casa nostra" autocomplete="off" required></div>
    <button class="bigbtn btn primary" type="submit">Crea</button></form>`);
  setTimeout(() => { const i = $('#ncNome'); if (i) i.focus(); }, 60);
};
FORM.nuovaCasa = (f, fd) => conAttesa(f, async () => {
  const id = await API.createHouse(String(fd.get('nome') || '').trim());
  closeSheet(true);
  await caricaCase();
  if (await apriCasa(id)) go('home');
  toast("Casa creata. Per invitare qualcuno: Impostazioni → Codice d'invito");
});
ACT.entraCodice = () => {
  openSheet(`${sheetHead('Entra con un codice')}
    <p class="sub" style="margin:0 4px 12px">Chiedi il codice d'invito a chi ha creato la casa: lo trova in Impostazioni.</p>
    <form data-form="entraCodice"><div class="field"><input class="inp codice-inp" id="ecCod" name="codice" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123" required></div>
    <button class="bigbtn btn primary" type="submit">Entra</button></form>`);
  setTimeout(() => { const i = $('#ecCod'); if (i) i.focus(); }, 60);
};
FORM.entraCodice = (f, fd) => conAttesa(f, async () => {
  const id = await API.joinHouse(String(fd.get('codice') || '').trim().toUpperCase());
  closeSheet(true);
  await caricaCase();
  if (await apriCasa(id)) go('home');
  toast(`Benvenuto in ${CASA ? CASA.nome : 'casa'}!`);
});

/* ---------- profilo ---------- */
let PF = null;
ACT.profilo = () => {
  PF = { colore: (PROFILO && PROFILO.colore) || COLORI_MEMBRI[0] };
  openSheet(`${sheetHead('Il tuo profilo')}
    <form data-form="profilo">
      <div class="field"><label for="pfNome">Il tuo nome</label><input class="inp" id="pfNome" name="nome" maxlength="40" value="${esc((PROFILO && PROFILO.nome) || '')}" autocomplete="given-name" required></div>
      <div class="field"><span class="flabel">Il tuo colore</span><div class="colors">${COLORI_MEMBRI.map(c => `<button type="button" class="${PF.colore === c ? 'on' : ''}" style="background:${c}" data-act="pfColore" data-c="${c}" aria-label="Colore"></button>`).join('')}</div></div>
      <p class="sub" style="margin:0 4px 14px">${esc((SESSIONE && SESSIONE.user && SESSIONE.user.email) || '')}</p>
      <button class="bigbtn btn primary" type="submit">Salva</button>
    </form>
    <button class="linkbtn" data-act="logout" style="margin-top:12px">Esci dall'account</button>`);
};
ACT.pfColore = el => { PF.colore = el.dataset.c; $$('[data-act="pfColore"]').forEach(b => b.classList.toggle('on', b.dataset.c === PF.colore)); };
FORM.profilo = (f, fd) => conAttesa(f, async () => {
  const p = { nome: String(fd.get('nome') || '').trim().slice(0, 40), colore: PF.colore };
  await API.saveProfile(ME, p);
  PROFILO = { ...(PROFILO || {}), ...p };
  if (CASA) await ricaricaMembri();
  closeSheet(true);
  toast('Profilo salvato');
  render();
});
ACT.logout = async () => {
  closeSheet(true);
  ls.set('casa-ultima', '');
  await API.signOut();
  await dopoAccesso(null);
  go('accedi');
};

/* ---------- impostazioni della casa ---------- */
function aggiornaCasaLocale(patch) {
  CASA = { ...CASA, ...patch };
  CASE = CASE.map(c => (c.id === CASA.id ? { ...c, ...patch } : c));
  render();
}
ACT.nomeCasa = () => {
  openSheet(`${sheetHead('Nome della casa')}<form data-form="nomeCasa"><div class="field"><input class="inp" id="ncN" name="nome" maxlength="60" value="${esc(CASA.nome)}" autocomplete="off" required></div><button class="bigbtn btn primary" type="submit">Salva</button></form>`);
};
FORM.nomeCasa = (f, fd) => conAttesa(f, async () => {
  const nome = String(fd.get('nome') || '').trim().slice(0, 60) || 'Casa';
  await API.updateHouse(CASA.id, { nome });
  aggiornaCasaLocale({ nome });
  closeSheet(true);
});

function sheetFoto() {
  openSheet(`${sheetHead('Foto della casa')}
    <div class="foto-anteprima">${casaSvg(CASA, CASE.findIndex(c => c.id === CASA.id))}</div>
    <p class="sub" style="text-align:center;margin:0 0 14px">La foto compare nella finestra tonda.</p>
    <label class="bigbtn btn primary" style="cursor:pointer">🖼️ Scegli una foto<input type="file" accept="image/*" data-ch="fotoScelta" style="display:none"></label>
    ${CASA.foto ? '<button class="linkbtn" data-act="togliFoto">Togli la foto</button>' : ''}`);
}
ACT.fotoCasa = () => sheetFoto();
async function riduciFoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const lato = 360;
    const c = document.createElement('canvas');
    c.width = lato; c.height = lato;
    const m = Math.min(img.naturalWidth, img.naturalHeight);
    c.getContext('2d').drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, lato, lato);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
INPUT.fotoScelta = async el => {
  const f = el.files && el.files[0];
  if (!f) return;
  let foto;
  try { foto = await riduciFoto(f); } catch (e) { toast('Non riesco ad aprire questa immagine', { info: true }); return; }
  try {
    await API.updateHouse(CASA.id, { foto });
    aggiornaCasaLocale({ foto });
    sheetFoto();
    toast('Foto salvata');
  } catch (e) { toast(errMsg(e), { info: true }); }
};
ACT.togliFoto = async () => {
  try { await API.updateHouse(CASA.id, { foto: null }); aggiornaCasaLocale({ foto: null }); sheetFoto(); } catch (e) { toast(errMsg(e), { info: true }); }
};

function sheetCodice() {
  openSheet(`${sheetHead("Codice d'invito")}
    <div class="codice-box">${esc(CASA.codice || '')}</div>
    <button class="bigbtn btn primary" data-act="copiaCodice">Copia il codice</button>
    <div class="card" style="padding:16px;margin-top:16px;font-weight:600;line-height:1.45">
      <p style="margin:0 0 8px">Per far entrare qualcuno:</p>
      <p style="margin:0 0 6px">1. La persona apre il sito e si registra.</p>
      <p style="margin:0 0 6px">2. Tocca <b>Entra con un codice</b>.</p>
      <p style="margin:0">3. Scrive questo codice.</p>
    </div>
    <button class="linkbtn" data-act="nuovoCodice">Crea un nuovo codice</button>
    <p class="sub" style="text-align:center;margin:0">Il codice vecchio smette di funzionare. Chi è già dentro resta.</p>`);
}
ACT.codiceInvito = () => sheetCodice();
ACT.copiaCodice = async () => {
  try { await navigator.clipboard.writeText(CASA.codice); toast('Codice copiato'); } catch (e) { toast(`Il codice è ${CASA.codice}`, { info: true }); }
};
ACT.nuovoCodice = async () => {
  try { const codice = await API.newCode(CASA.id); aggiornaCasaLocale({ codice }); sheetCodice(); toast('Nuovo codice creato'); } catch (e) { toast(errMsg(e), { info: true }); }
};
ACT.persone = async () => {
  try { await ricaricaMembri(); } catch (e) { /* uso quelle già caricate */ }
  openSheet(`${sheetHead('Persone della casa')}<div class="list">${MEMBRI.map(m => `<div class="row">${avatar(m.id)}<span class="main"><b>${esc(m.nome || 'Senza nome')}${m.id === ME ? ' (tu)' : ''}</b></span></div>`).join('')}</div>
    <button class="bigbtn btn" style="margin-top:16px" data-act="codiceInvito">🔑 Invita qualcuno</button>`);
};
ACT.esciCasa = async () => {
  try { await ricaricaMembri(); } catch (e) { /* uso quelle già caricate */ }
  if (MEMBRI.length <= 1) {
    openSheet(`${sheetHead('Sei l’ultima persona')}
      <div class="card" style="padding:16px;font-weight:600;line-height:1.45">Se esci, <b>${esc(CASA.nome)}</b> viene <b>eliminata con tutti i suoi dati</b>. Se vuoi tenerli, prima scaricali.</div>
      <button class="bigbtn btn" style="margin-top:16px" data-act="scarica">⬇️ Scarica i dati</button>
      <div class="btnrow"><button class="btn grey" style="padding:16px" data-act="closeSheet">Annulla</button><button class="btn danger" style="padding:16px" data-act="confermaEsci">Esci ed elimina</button></div>`);
  } else {
    ask(`Uscire da ${CASA.nome}?`, 'Esci', confermaEsci, "Potrai rientrare solo con il codice d'invito.");
  }
};
ACT.confermaEsci = () => { closeSheet(true); confermaEsci(); };
async function confermaEsci() {
  const nome = CASA.nome;
  try {
    const r = await API.leaveHouse(CASA.id);
    chiudiCasa();
    ls.set('casa-ultima', '');
    await caricaCase();
    go('case');
    toast(r === 'eliminata' ? `${nome} è stata eliminata` : `Sei uscito da ${nome}`);
  } catch (e) { toast(errMsg(e), { info: true }); }
}
