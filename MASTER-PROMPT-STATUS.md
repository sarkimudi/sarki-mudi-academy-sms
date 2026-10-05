# Master prompt alignment status — Uthman Bin Affan Academy

Updated: 2026-09-22

## Implemented in this codebase

| Area | Status |
|------|--------|
| Next.js 14 + TS + Tailwind | Yes |
| Custom ID auth + httpOnly JWT | Yes |
| Dual section Conventional / Islamiyya | Yes |
| Dual-section students (one profile) | Yes |
| Official logo / branding | Yes |
| Staff job titles separate from portal role | Yes |
| Qualifications | Yes |
| Promote/demote job + history | Yes |
| **Super Admin only grants elevated powers** | Yes |
| **Proprietor cannot override permissions** | Yes |
| **HM/Admin default = normal ops only** | Yes |
| **Password: temp 1234 / first change / admin reset** | Yes |
| Results CA40+Exam60, A1–F9 | Yes |
| Report cards, exam papers | Yes |
| Fees from flyer, payments, expenses | Yes |
| Staff voucher / payroll deductions | Yes |
| Attendance staff + student | Yes |
| Timetable, sessions, announcements | Yes |
| Parent fee-restricted results | Yes |
| Users & staff management UI | Yes |
| Permissions UI (Super Admin) | Yes |
| Vercel / Netlify config | Yes |
| Firestore schema stub + safe init | Yes |

## Not fully production-wired yet (master prompt)

| Area | Notes |
|------|--------|
| Live Firestore + Admin SDK | Demo in-memory store until env configured |
| Cloudinary profile photos ≤100KB | Not wired |
| Full admissions pipeline (interview → enroll) | Simplified admissions page |
| Duty roster + rotation + cron notifications | Not built yet |
| Broadsheet PDF export | Partial via print |
| Vercel Cron Africa/Lagos duty reminders | Not built |
| Production init lockout | Not built |
| Rate-limit login throttling | Not built |
| Full audit log UI | Schema only |

## Policy locked in (your rules)

1. Only **Super Admin** controls who can reset passwords and other elevated powers.
2. **HM / Admin** = normal staff features until Super Admin grants powers.
3. **Proprietor** = view/oversight; cannot grant permissions or manage users powers.
4. Job title (HM, Nanny, Security…) does **not** auto-grant system admin powers.
5. New accounts: temporary password **1234**, must change on first login (demo accounts still accept password123 for convenience).

## Deploy

See FREE-HOSTING.md / VERCEL-STEPS.md. Set `JWT_SECRET` on host.
