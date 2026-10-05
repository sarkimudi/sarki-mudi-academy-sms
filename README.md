# Sarki Mudi Academy — School Management System

Cloned from the production Uthman Bin Affan Academy SMS architecture, rebranded for **Sarki Mudi Academy, Kamba**.

**Brand colours:** crest maroon `#2C0404` + gold `#C9A227`. Homepage hero uses deep maroon; logo sits on a white disc/card for contrast.

## Local run (Windows PowerShell)

```powershell
cd path\to\school-sms
npm install
$env:JWT_SECRET = "change-me-to-a-long-random-secret"
npm run dev
```

Open http://localhost:3000

| Login | Password |
|-------|----------|
| `SMA` | `password123` |
| `PPT` | `password123` |

New accounts: temp password **`1234`** (must change on first login).

See `VERCEL-STEPS.md` / `DEPLOY.md` for hosting. Firestore + Cloudinary env vars in `.env.example`.
