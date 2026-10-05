# Complete free hosting — Uthman Bin Affan Academy SMS

You do **not** need to pay. Use free tiers only.

## Recommended free stack

| Piece | Free service | Cost |
|-------|----------------|------|
| App (website + login APIs) | **Netlify** or **Vercel** | ₦0 |
| Database (later) | **Firebase Spark** (Firestore) | ₦0 within free limits |
| Domain (optional) | Use free `*.netlify.app` / `*.vercel.app` | ₦0 |

Custom domain (e.g. uthmanacademy.ng) can wait; free subdomain is enough to use on phones.

---

## Path A — Netlify (full free)

1. Extract `uthman-academy-sms.tar.gz` on a computer so you have the **uthman-academy** folder.
2. Open https://app.netlify.com → **Sign up** (email or GitHub — free).
3. **Add new site** → **Import an existing project**
   - Easiest long-term: put the folder on **GitHub** (free) then connect the repo.
   - Or use Netlify CLI / drag-drop if your Netlify UI shows Deploy manually.
4. Build settings:
   - Build command: `npm run build`
   - Publish: leave default for Next.js
   - Ensure **Next.js Runtime** / `@netlify/plugin-nextjs` is enabled (Netlify often auto-detects).
5. **Site configuration → Environment variables → Add a variable**
   - Key: `JWT_SECRET`
   - Value: any long secret, e.g. `uba-birnin-kebbi-free-2026`
6. **Deploy site**
7. Open the URL Netlify gives you (like `https://something.netlify.app`) on your phone.

Login: `UBA` / `password123` (and other demo IDs).

---

## Path B — Vercel (also full free)

1. https://vercel.com → Sign up free  
2. Import / upload **uthman-academy**  
3. Environment variable: `JWT_SECRET` = long random text  
4. Deploy → use `https://something.vercel.app` on phone  

Same demo logins.

---

## Path C — Firebase only?

**Not recommended as the only host** for this app.

- Firebase **Hosting** free tier = static files.
- This app needs **API routes** for login → those need Netlify/Vercel (or Firebase App Hosting, more setup).

Use Firebase **later** only for **Firestore** (free Spark plan) when you want data that does not reset.

---

## After free deploy works

1. Bookmark the URL on staff phones.  
2. Change demo passwords before real use.  
3. When ready for permanent records: create free Firebase project → add Firestore → set the `NEXT_PUBLIC_FIREBASE_*` env vars on Netlify/Vercel (see FIRESTORE.md).

## Free tier limits (practical)

- Netlify/Vercel free: enough for one school demo and normal admin use.
- Cold starts: first open after idle may take a few seconds.
- Demo mode: without Firestore, data can reset when the free server sleeps — fine for testing; add Firestore for real term data.

## Checklist

- [ ] Netlify or Vercel account created (free)
- [ ] `uthman-academy` folder deployed
- [ ] `JWT_SECRET` set
- [ ] Site opens on phone
- [ ] Login with UBA / password123 works
