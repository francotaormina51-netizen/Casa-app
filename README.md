# DailyHome

Sito per gestire la casa: scorte, spesa, liste, calendario, pasti, spese fisse e faccende.

- `public/` è il sito pronto da pubblicare.
- `wrangler.jsonc` e `worker/` servono a Cloudflare: pubblicano il sito e ogni 2 giorni tengono attivo il database.
- `supabase/schema.sql` crea il database (Supabase → SQL Editor → Run).
- `src/` contiene i file da cui viene costruito il sito.
