/* ================= Collegamento al server (Supabase) ================= */
function urlSito() { return location.origin + location.pathname; }

function creaApi() {
  if (window.CASA_FINTA) return creaApiFinta();
  const sb = window.supabase.createClient(CONFIG.url, CONFIG.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' },
  });
  const ck = ({ data, error }) => { if (error) throw error; return data; };
  return {
    async session() { return ck(await sb.auth.getSession()).session; },
    onAuth(cb) { sb.auth.onAuthStateChange((evento, sessione) => setTimeout(() => cb(evento, sessione), 0)); },
    async signUp(nome, email, password) {
      return ck(await sb.auth.signUp({ email, password, options: { data: { nome }, emailRedirectTo: urlSito() } }));
    },
    async signIn(email, password) { return ck(await sb.auth.signInWithPassword({ email, password })); },
    async signOut() { try { await sb.auth.signOut(); } catch (e) { /* già uscito */ } },
    async resetPw(email) { ck(await sb.auth.resetPasswordForEmail(email, { redirectTo: urlSito() })); },
    async updatePw(password) { ck(await sb.auth.updateUser({ password })); },

    async myProfile(uid) { return ck(await sb.from('profiles').select('id,nome,colore').eq('id', uid).maybeSingle()); },
    async saveProfile(uid, p) { ck(await sb.from('profiles').update(p).eq('id', uid)); },

    async myHouses() {
      const d = ck(await sb.from('houses').select('id,nome,foto,codice,creata,members(count)').order('creata'));
      return d.map(h => ({
        id: h.id, nome: h.nome, foto: h.foto, codice: h.codice,
        nMembri: (h.members && h.members[0] && h.members[0].count) || 0,
      }));
    },
    async createHouse(nome) { return ck(await sb.rpc('create_house', { p_nome: nome })); },
    async joinHouse(codice) { return ck(await sb.rpc('join_house', { p_codice: codice })); },
    async leaveHouse(id) { return ck(await sb.rpc('leave_house', { p_casa: id })); },
    async newCode(id) { return ck(await sb.rpc('new_code', { p_casa: id })); },
    async updateHouse(id, patch) { ck(await sb.from('houses').update(patch).eq('id', id)); },
    async members(id) {
      const d = ck(await sb.from('members').select('user_id,entrato,profiles(nome,colore)').eq('house_id', id).order('entrato'));
      return d.map(r => ({ id: r.user_id, nome: (r.profiles && r.profiles.nome) || '', colore: (r.profiles && r.profiles.colore) || '#C9B8B1' }));
    },

    async loadDocs(hid) {
      const out = [];
      for (let da = 0; ; da += 1000) {
        const d = ck(await sb.from('docs').select('col,id,doc').eq('house_id', hid).eq('deleted', false)
          .order('col').order('id').range(da, da + 999));
        out.push(...d);
        if (d.length < 1000) break;
      }
      return out;
    },
    subscribe(hid, onRiga, onStato) {
      const ch = sb.channel('casa-' + hid);
      const f = { schema: 'public', table: 'docs', filter: 'house_id=eq.' + hid };
      ch.on('postgres_changes', { event: 'INSERT', ...f }, p => onRiga(p.new))
        .on('postgres_changes', { event: 'UPDATE', ...f }, p => onRiga(p.new))
        .subscribe(stato => { if (onStato) onStato(stato); });
      return () => { sb.removeChannel(ch); };
    },
    async writeDoc(hid, col, id, doc) {
      const riga = doc === null
        ? { house_id: hid, col, id, doc: {}, deleted: true }
        : { house_id: hid, col, id, doc, deleted: false };
      ck(await sb.from('docs').upsert(riga, { onConflict: 'house_id,col,id' }));
    },
    async purge(hid) { ck(await sb.rpc('purge_deleted', { p_casa: hid })); },
  };
}
