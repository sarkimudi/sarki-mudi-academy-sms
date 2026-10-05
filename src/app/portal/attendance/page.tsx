'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { formatDate } from '@/lib/utils';
import type { UserRole, AttendanceStatus } from '@/types';
import { CheckCircle, XCircle, Clock } from 'lucide-react';

const DEMO_CLASS = [
  { admissionNumber: 'SMA/STU/0001', studentName: 'Aisha Yusuf', className: 'Primary 3' },
  { admissionNumber: 'SMA/STU/0002', studentName: 'Ibrahim Musa', className: 'Primary 1' },
  { admissionNumber: 'SMA/STU/0003', studentName: 'Fatima Abubakar', className: 'Nursery 2' },
  { admissionNumber: 'SMA/STU/0004', studentName: 'Suleiman Bello', className: 'Primary 5' },
  { admissionNumber: 'SMA/STU/0005', studentName: 'Zainab Hassan', className: 'Primary 2' },
];

export default function StudentAttendancePage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [records, setRecords] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [classFilter, setClassFilter] = useState('all');

  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login');
      else { setSession(d); load(); }
    }).catch(() => router.replace('/login'));
  }, [router]);

  function load() {
    fetch(`/api/attendance?date=${date}`).then(r => r.json()).then(d => setRecords(d.records || []));
  }
  useEffect(() => { if (session) load(); }, [date]);

  function statusOf(adm: string): AttendanceStatus | null {
    return records.find((r: any) => r.admissionNumber === adm)?.status || null;
  }

  async function mark(s: typeof DEMO_CLASS[0], status: AttendanceStatus) {
    setMsg('');
    await fetch('/api/attendance', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: s.admissionNumber, studentName: s.studentName, admissionNumber: s.admissionNumber, className: s.className, date, status }),
    });
    setMsg(`Marked ${s.studentName} ${status}`);
    load();
  }

  const students = classFilter === 'all' ? DEMO_CLASS : DEMO_CLASS.filter(s => s.className === classFilter);
  if (!session) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Student Attendance">
      <div className="space-y-4">
        {msg && <div className="text-sm bg-green-50 text-green-700 rounded-lg px-4 py-2">{msg}</div>}
        <div className="bg-white rounded-xl border p-4 flex flex-wrap gap-3 items-end">
          <div><label className="text-xs text-slate-500 block mb-1">Date</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="text-xs text-slate-500 block mb-1">Class</label>
            <select value={classFilter} onChange={e => setClassFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
              <option value="all">All</option>
              {['Nursery 2','Primary 1','Primary 2','Primary 3','Primary 5'].map(c => <option key={c}>{c}</option>)}
            </select></div>
        </div>
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="bg-slate-50 border-b text-left text-slate-500">
              <th className="px-4 py-3">Adm. No</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Status</th><th className="px-4 py-3">Mark</th>
            </tr></thead>
            <tbody>
              {students.map(s => {
                const st = statusOf(s.admissionNumber);
                return (
                  <tr key={s.admissionNumber} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs">{s.admissionNumber}</td>
                    <td className="px-4 py-3 font-medium">{s.studentName}</td>
                    <td className="px-4 py-3">{s.className}</td>
                    <td className="px-4 py-3">{st ? <span className={`px-2 py-0.5 rounded-full text-xs capitalize ${st==='present'?'bg-green-100 text-green-700':st==='late'?'bg-yellow-100 text-yellow-800':'bg-red-100 text-red-700'}`}>{st}</span> : <span className="text-slate-400 text-xs">—</span>}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => mark(s,'present')} className="p-1.5 text-green-600 hover:bg-green-50 rounded" title="Present"><CheckCircle size={18}/></button>
                        <button onClick={() => mark(s,'late')} className="p-1.5 text-yellow-600 hover:bg-yellow-50 rounded" title="Late"><Clock size={18}/></button>
                        <button onClick={() => mark(s,'absent')} className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Absent"><XCircle size={18}/></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="px-4 py-2 text-xs text-slate-400 border-t">{formatDate(date)} · {students.length} students</div>
        </div>
      </div>
    </PortalShell>
  );
}
