'use client';
import { useEffect, useMemo, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { canEditClassStudentNames, type ElevatedPower } from '@/lib/permissions';
import { Plus, X, Pencil, Printer } from 'lucide-react';

type Student = {
  id: string;
  admissionNumber: string;
  fullName: string;
  gender: string;
  className?: string;
  conventionalClass?: string;
  islamiyyaClass?: string;
  section?: string;
  status?: string;
  category?: string;
  admissionDate?: string;
  parentName?: string;
  parentPhone?: string;
  phone?: string;
  dateOfBirth?: string;
  address?: string;
  photoUrl?: string;
};

type ClassInfo = { name: string; section: 'conventional' | 'islamiyya' | 'unknown' };

function inClass(s: Student, className: string) {
  return (
    s.className === className ||
    s.conventionalClass === className ||
    s.islamiyyaClass === className
  );
}

function intakeLabel(category?: string) {
  return category === 'returning' ? 'Returning' : 'New intake';
}

export default function TeacherMyClassPage() {
  const router = useRouter();
  const [session, setSession] = useState<{
    userId: string;
    role: UserRole;
    fullName: string;
    section?: string;
    grantedPowers?: ElevatedPower[];
  } | null>(null);
  const [myClasses, setMyClasses] = useState<ClassInfo[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState('male');
  const [category, setCategory] = useState('fresh_intake');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const canEdit =
    !!session && canEditClassStudentNames(session.role, session.grantedPowers);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(d);
        try {
          const [tRes, sRes, cRes] = await Promise.all([
            fetch('/api/school-data?resource=teachers'),
            fetch('/api/school-data?resource=students'),
            fetch('/api/school-data?resource=classes'),
          ]);
          const tData = await tRes.json();
          const sData = await sRes.json();
          const cData = await cRes.json();

          const classSectionMap = new Map<string, 'conventional' | 'islamiyya'>();
          if (Array.isArray(cData.items)) {
            for (const c of cData.items) {
              if (c.status === 'inactive' || !c.name) continue;
              classSectionMap.set(
                String(c.name),
                c.section === 'islamiyya' ? 'islamiyya' : 'conventional'
              );
            }
          }

          const me = (tData.items || []).find(
            (t: any) =>
              String(t.staffId || t.id) === d.userId || String(t.id) === d.userId
          );

          const rawNames = [
            me?.className,
            me?.conventionalClass,
            me?.islamiyyaClass,
            ...(Array.isArray(me?.classes) ? me.classes : []),
            ...(Array.isArray(me?.conventionalClasses) ? me.conventionalClasses : []),
            ...(Array.isArray(me?.islamiyyaClasses) ? me.islamiyyaClasses : []),
          ].filter(Boolean) as string[];

          const seen = new Set<string>();
          const infos: ClassInfo[] = [];
          for (const name of rawNames) {
            const n = String(name).trim();
            if (!n || seen.has(n)) continue;
            seen.add(n);
            const sec =
              classSectionMap.get(n) ||
              (n === me?.islamiyyaClass
                ? 'islamiyya'
                : n === me?.conventionalClass
                  ? 'conventional'
                  : 'unknown');
            infos.push({ name: n, section: sec as ClassInfo['section'] });
          }

          infos.sort((a, b) => {
            const order = { conventional: 0, islamiyya: 1, unknown: 2 };
            return order[a.section] - order[b.section] || a.name.localeCompare(b.name);
          });

          setMyClasses(infos);
          if (infos[0]) setSelected(infos[0].name);
          setStudents(Array.isArray(sData.items) ? sData.items : []);
        } catch {
          setMyClasses([]);
          setStudents([]);
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  const classStudents = useMemo(() => {
    if (!selected) return [];
    return students.filter(
      (s) => inClass(s, selected) && s.status !== 'inactive' && s.status !== 'withdrawn'
    );
  }, [students, selected]);

  const selectedInfo = myClasses.find((c) => c.name === selected);

  /** Lowest free admission number — reuses gaps before going higher */
  function nextNo() {
    const used = new Set<number>();
    for (const s of students) {
      const m = String(s.admissionNumber || '').match(/\/(\d+)$/);
      if (m) used.add(parseInt(m[1], 10));
    }
    let n = 1;
    while (used.has(n)) n += 1;
    return `SMA/STU/${String(n).padStart(4, '0')}`;
  }

  function resetFormFields() {
    setFullName('');
    setGender('male');
    setCategory('fresh_intake');
    setParentName('');
    setParentPhone('');
    setPhone('');
    setDateOfBirth('');
    setAddress('');
    setPhotoUrl('');
    setPhotoPreview('');
  }

  function openAdd() {
    resetFormFields();
    setEditStudent(null);
    setShowAdd(true);
  }

  function openEdit(s: Student) {
    if (!canEdit) return;
    setEditStudent(s);
    setFullName(s.fullName || '');
    setGender(s.gender || 'male');
    setCategory(s.category === 'returning' ? 'returning' : 'fresh_intake');
    setParentName(s.parentName || '');
    setParentPhone(s.parentPhone || '');
    setPhone(s.phone || '');
    setDateOfBirth(s.dateOfBirth || '');
    setAddress(s.address || '');
    setPhotoUrl(s.photoUrl || '');
    setPhotoPreview(s.photoUrl || '');
    setShowAdd(false);
  }

  function onPhotoFile(file: File | null) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPhotoPreview(dataUrl);
      setPhotoUrl(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  async function saveStudent(e: FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSaving(true);
    setMsg('');

    try {
      if (editStudent && canEdit) {
        const updated = {
          ...editStudent,
          fullName: fullName.trim(),
          gender,
          category,
          parentName: parentName.trim() || undefined,
          parentPhone: parentPhone.trim() || undefined,
          phone: phone.trim() || undefined,
          dateOfBirth: dateOfBirth || undefined,
          address: address.trim() || undefined,
          photoUrl: photoUrl || editStudent.photoUrl || undefined,
        };
        await fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resource: 'students',
            action: 'update',
            id: editStudent.id,
            item: updated,
          }),
        });
        if (photoUrl && photoUrl.startsWith('data:image/')) {
          try {
            await fetch('/api/photos', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ personKey: editStudent.admissionNumber, photoUrl }),
            });
          } catch {
            /* ignore */
          }
        }
        setStudents((prev) => prev.map((s) => (s.id === editStudent.id ? updated : s)));
        setEditStudent(null);
        setMsg('Saved');
      } else if (selected) {
        const admNo = nextNo();
        const sec =
          selectedInfo?.section === 'islamiyya'
            ? 'islamiyya'
            : selectedInfo?.section === 'conventional'
              ? 'conventional'
              : session?.section === 'islamiyya'
                ? 'islamiyya'
                : 'conventional';
        const item: Student = {
          id: admNo,
          admissionNumber: admNo,
          fullName: fullName.trim(),
          gender,
          className: selected,
          conventionalClass: sec === 'conventional' ? selected : undefined,
          islamiyyaClass: sec === 'islamiyya' ? selected : undefined,
          section: sec,
          status: 'active',
          category,
          admissionDate: new Date().toISOString().split('T')[0],
          parentName: parentName.trim() || undefined,
          parentPhone: parentPhone.trim() || undefined,
          phone: phone.trim() || undefined,
          dateOfBirth: dateOfBirth || undefined,
          address: address.trim() || undefined,
          photoUrl: photoUrl || undefined,
        };
        await fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource: 'students', action: 'add', item }),
        });
        if (photoUrl && photoUrl.startsWith('data:image/')) {
          try {
            await fetch('/api/photos', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ personKey: admNo, photoUrl }),
            });
          } catch {
            /* ignore */
          }
        }
        setStudents((prev) => [item, ...prev]);
        setShowAdd(false);
        setMsg('Saved');
      }
    } catch {
      setMsg('Could not save');
    }
    setSaving(false);
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>
    );
  }

  const formOpen = showAdd || !!editStudent;

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="My Class">
      <style jsx global>{`
        @media print {
          aside, header, nav, .no-print { display: none !important; }
          main, .print-area { margin: 0 !important; padding: 0 !important; max-width: 100% !important; }
          body { background: white !important; }
        }
      `}</style>
      <div className="space-y-4 print-area">
        {msg && <p className="text-sm text-green-700 font-medium no-print">{msg}</p>}

        {myClasses.length === 0 ? (
          <p className="text-center text-slate-400 py-10">—</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 items-center justify-between no-print">
              <div className="flex flex-wrap gap-2">
                {myClasses.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelected(c.name)}
                    className={`px-3 py-1.5 rounded-lg text-sm border ${
                      selected === c.name
                        ? 'bg-school-navy text-white border-school-navy'
                        : 'bg-white hover:border-school-navy'
                    }`}
                  >
                    {c.name}
                    {c.section !== 'unknown' && (
                      <span className={`ml-1 text-[10px] ${selected === c.name ? 'text-white/70' : 'text-slate-400'}`}>
                        ({c.section === 'islamiyya' ? 'Isl.' : 'Con.'})
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {selected && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 border px-3 py-2 rounded-lg text-sm font-semibold text-school-navy"
                  >
                    <Printer size={16} /> Print list
                  </button>
                )}
                {selected && (
                  <button
                    type="button"
                    onClick={openAdd}
                    className="inline-flex items-center gap-2 bg-school-navy text-white px-3 py-2 rounded-lg text-sm font-semibold"
                  >
                    <Plus size={16} /> Add student
                  </button>
                )}
              </div>
            </div>

            <div className="hidden print:block mb-3">
              <h1 className="text-lg font-bold">Sarki Mudi Academy</h1>
              <p className="text-sm">Class list · {selected}</p>
              <p className="text-xs text-slate-500">{new Date().toLocaleDateString()}</p>
            </div>

            <div className="bg-white rounded-xl border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b text-left text-slate-500">
                    <th className="px-3 py-2">Adm. No</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Gender</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Intake</th>
                    {canEdit && <th className="px-3 py-2 no-print"> </th>}
                  </tr>
                </thead>
                <tbody>
                  {classStudents.length === 0 ? (
                    <tr>
                      <td colSpan={canEdit ? 6 : 5} className="px-4 py-8 text-center text-slate-400">
                        —
                      </td>
                    </tr>
                  ) : (
                    classStudents.map((s) => (
                      <tr key={s.id} className="border-b border-slate-100">
                        <td className="px-3 py-2 font-mono text-xs">{s.admissionNumber}</td>
                        <td className="px-3 py-2 font-medium">{s.fullName}</td>
                        <td className="px-3 py-2 capitalize">{s.gender}</td>
                        <td className="px-3 py-2 capitalize">{s.status || 'active'}</td>
                        <td className="px-3 py-2">{intakeLabel(s.category)}</td>
                        {canEdit && (
                          <td className="px-3 py-2 no-print">
                            <button
                              type="button"
                              onClick={() => openEdit(s)}
                              className="p-1 text-slate-500 hover:text-school-navy"
                              title="Edit profile"
                            >
                              <Pencil size={14} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {formOpen && (showAdd ? selected : editStudent) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => {
              setShowAdd(false);
              setEditStudent(null);
            }}
          />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-3 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between sticky top-0 bg-white pb-1">
              <h2 className="font-bold text-school-navy">
                {editStudent ? 'Edit student' : `Add student · ${selected}`}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowAdd(false);
                  setEditStudent(null);
                }}
              >
                <X size={20} />
              </button>
            </div>
            {editStudent && (
              <p className="text-xs text-slate-500 font-mono">{editStudent.admissionNumber}</p>
            )}
            <form onSubmit={saveStudent} className="space-y-3">
              <div className="flex gap-3 items-center">
                <div className="w-16 h-16 rounded-full bg-slate-100 border overflow-hidden flex-shrink-0">
                  {photoPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoPreview} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300 text-xs">Photo</div>
                  )}
                </div>
                <label className="text-sm text-school-navy border rounded-lg px-3 py-2 cursor-pointer hover:bg-slate-50">
                  Choose photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => onPhotoFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
              <div>
                <label className="text-xs text-slate-500">Full name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-500">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-500">Intake</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="fresh_intake">New intake</option>
                    <option value="returning">Returning</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500">Class</label>
                <input
                  readOnly
                  value={editStudent ? editStudent.className || selected || '' : selected || ''}
                  className="w-full border rounded-lg px-3 py-2 text-sm bg-slate-50"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">Parent / guardian name</label>
                <input
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-500">Parent phone</label>
                  <input
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500">Student phone</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500">Date of birth</label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">Address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving || !fullName.trim()}
                className="w-full bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
