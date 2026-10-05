# Deploy Uthman Bin Affan Academy SMS

## Fastest path: Vercel (recommended for Next.js)

1. Create a free account at https://vercel.com
2. Install CLI (optional) or use the website “Import Project”
3. Upload this folder **or** push to GitHub and import the repo
4. Add Environment Variable:
   - Name: `JWT_SECRET`
   - Value: any long random string (e.g. from password generator)
5. Deploy
6. Open the URL Vercel gives you on your phone

Demo logins (password `password123`):
- `UBA` Super Admin
- `PPT` Proprietor
- `UBA/HM/C` / `UBA/HM/I` section headmasters
- `UBA/STF/0001` Teacher
- `UBA/PRT/0001` Parent
- `UBA/STU/0001` Student

Phone-only static preview (no server features):
- `https://YOUR-SITE/demo.html`

## Alternative: Netlify

1. https://app.netlify.com → Add new site → Import
2. Build command: `npm run build`
3. Install Netlify Next.js runtime if prompted
4. Set `JWT_SECRET` in Site settings → Environment variables
5. Deploy

## Local run

```bash
npm install
cp .env.example .env.local
# edit JWT_SECRET in .env.local
npm run dev
```

Open http://localhost:3000 — on phone use http://YOUR-PC-IP:3000 (same Wi‑Fi).

## After deploy

Data is still the **demo store** (resets when the server sleeps/restarts on free tiers).
Connect Firebase (Firestore) when you are ready for real persistent data.
