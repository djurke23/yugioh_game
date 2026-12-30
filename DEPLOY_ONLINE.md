# Online PvP Deploy Vodič (Render + Vercel + iPhone)

Svi fajlovi za produkcioni deploy su već spremni u repozitorijumu (`render.yaml`, `apps/server/Dockerfile`, `apps/web/vercel.json`, `supabase/schema.sql`).

## 1. Backend PvP Server (Render.com — Besplatan WebSocket tier)
1. Prijavi se na [https://dashboard.render.com](https://dashboard.render.com).
2. Klikni **New +** → **Blueprint**.
3. Izaberi svoj GitHub repozitorijum **`djurke23/yugioh_game`**.
4. Render će automatski detektovati `render.yaml` i izgraditi `yugioh-pvp-server` preko `apps/server/Dockerfile`.
5. Kad se deploy završi, dobićeš HTTPS URL (npr. `https://yugioh-pvp-server.onrender.com`). Proveri da radi otvaranjem `/health`.

## 2. Web Frontend (Vercel)
1. Prijavi se na [https://vercel.com](https://vercel.com) → **Add New Project** → izaberi `djurke23/yugioh_game`.
2. Root Directory: **`apps/web`** (Vercel automatski čita `apps/web/vercel.json`).
3. Dodaj Environment Variable:
   - `VITE_PVP_SERVER_URL` = `https://yugioh-pvp-server.onrender.com`
   - (Opciono za Cloud Save) `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY` (SQL tabele su u `supabase/schema.sql`).

## 3. iPhone Aplikacija (4G/5G / bilo koji Wi-Fi)
- Otvori tab **PvP** u aplikaciji na telefonu → nalepi svoj `https://yugioh-pvp-server.onrender.com` URL → klikni **Ping** pa **Poveži se**.
- Aplikacija automatski čuva taj URL za sledeće pokretanje!
