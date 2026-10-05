# Put the school app on your phone (Vercel) — click by click

You will get a normal website link like `https://something.vercel.app`

## A. Prepare the folder on your computer

1. Download `uthman-academy-sms.tar.gz` from this project folder
2. Extract it (double-click or “Extract here”)
3. You should see a folder named **`uthman-academy`**

## B. Create a Vercel account

1. Open **https://vercel.com** on your computer
2. Click **Sign Up**
3. Choose **Continue with Google** (or GitHub / email)
4. Finish signup

## C. Deploy

### Option 1 — Upload folder (simplest)

1. In Vercel dashboard click **Add New…** → **Project**
2. If it asks for Git, look for **“Upload”** / drag-and-drop, **or**:
   - Push the `uthman-academy` folder to a free GitHub repo, then **Import** that repo
3. Framework preset should show **Next.js**
4. Before deploying, open **Environment Variables**
5. Add:
   - **Key:** `JWT_SECRET`
   - **Value:** type a long random sentence, e.g. `uba-kebbi-secret-2026-school-sms`
6. Click **Deploy**
7. Wait 1–3 minutes until it says **Ready**
8. Click the link (Visit) — open that same link on your **phone**

### Option 2 — GitHub (good for updates later)

1. Create free account on https://github.com
2. New repository → upload contents of `uthman-academy`
3. In Vercel → Import Git Repository → select that repo
4. Add `JWT_SECRET` as above → Deploy

## D. Test on phone

Open the Vercel URL and login:

| ID | Password |
|----|----------|
| UBA | password123 |
| PPT | password123 |
| UBA/PRT/0001 | password123 |
| UBA/STU/0001 | password123 |

Also try: `https://YOUR-URL/demo.html` for the light phone demo page.

## Problems

- **Build failed:** make sure you uploaded the **inner** `uthman-academy` folder (the one with `package.json`), not only the `.tar.gz`
- **Login error:** confirm `JWT_SECRET` is set in Vercel → Project → Settings → Environment Variables, then **Redeploy**
- **Data disappears:** free hosting sleeps; demo data is in memory until Firestore is connected (see `firebase/FIRESTORE.md`)

## Next after deploy works

Connect Firebase Firestore for permanent school records.
