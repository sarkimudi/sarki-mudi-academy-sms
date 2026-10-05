# Firestore setup (when ready for real data)

## 1. Create Firebase project
1. https://console.firebase.google.com → Add project
2. Create Firestore database (production mode)
3. Project settings → Your apps → Web app → copy config

## 2. Env vars (Vercel + .env.local)
```
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
JWT_SECRET=...
```

## 3. Collections (see src/lib/firestore-schema.ts)
users, students, staff, classes, subjects, sessions, results,
payments, expenses, feeStructures, staffAttendance, studentAttendance,
timetable, announcements, requests, examPapers, sectionSchedules, settings, auditLog

## 4. Important rules
- Do **not** use Firebase Auth for school logins (custom ID + password as designed)
- API routes use JWT cookies; Firestore should be written from server only
- Start with rules that deny all client access (firebase/firestore.rules)
- Later: Firebase Admin SDK on the server for reads/writes

## 5. Dual section
Every student/staff/result/timetable/fee doc should carry:
`section: "conventional" | "islamiyya"`
Students in both sections: `sections: ["conventional","islamiyya"]`

Until Firebase is configured, the app uses the **in-memory demo store**.
