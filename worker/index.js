// Serve il sito e, ogni 2 giorni, "sveglia" il database di Supabase
// così non va in pausa quando il sito resta fermo.
export default {
  fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      fetch(env.SUPABASE_URL + '/rest/v1/rpc/sveglia', {
        method: 'POST',
        headers: { apikey: env.SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: '{}',
      }),
    );
  },
};
