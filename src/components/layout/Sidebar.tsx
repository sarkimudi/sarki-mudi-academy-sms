'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Users, UserPlus, GraduationCap, BookOpen, Calendar,
  FileText, ClipboardList, CreditCard, Clock, Megaphone, BarChart3,
  Settings, LogOut, ChevronDown, School, UserCog, Shield, FileCheck, X,
  MessageSquare, User, ListOrdered, Image,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { UserRole, Section } from '@/types';
import {
  canAccessFinance,
  canAccessAcademic,
  canAccessAdmissions,
  canAccessReports,
  lockedSectionFor,
  type ElevatedPower,
} from '@/lib/permissions';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles?: UserRole[];
  module?: 'finance' | 'academic' | 'admissions' | 'reports' | 'students' | 'duty';
  children?: { label: string; href: string; sectionOnly?: Section }[];
}

function buildAdminNav(sectionLock: Section | null): NavItem[] {
  const studentChildren =
    sectionLock === 'conventional'
      ? [
          { label: 'Conventional', href: '/portal/students?section=conventional' },
          { label: 'Promote / demote', href: '/portal/students/promotion' },
        ]
      : sectionLock === 'islamiyya'
        ? [
            { label: 'Islamiyya', href: '/portal/students?section=islamiyya' },
            { label: 'Promote / demote', href: '/portal/students/promotion' },
          ]
        : [
            { label: 'Conventional', href: '/portal/students?section=conventional' },
            { label: 'Islamiyya', href: '/portal/students?section=islamiyya' },
            { label: 'Promote / demote', href: '/portal/students/promotion' },
          ];

  const teacherChildren =
    sectionLock === 'conventional'
      ? [{ label: 'Conventional', href: '/portal/teachers?section=conventional' }]
      : sectionLock === 'islamiyya'
        ? [{ label: 'Islamiyya', href: '/portal/teachers?section=islamiyya' }]
        : [
            { label: 'Conventional', href: '/portal/teachers?section=conventional' },
            { label: 'Islamiyya', href: '/portal/teachers?section=islamiyya' },
          ];

  const classChildren =
    sectionLock === 'conventional'
      ? [{ label: 'Conventional', href: '/portal/classes?section=conventional' }]
      : sectionLock === 'islamiyya'
        ? [{ label: 'Islamiyya', href: '/portal/classes?section=islamiyya' }]
        : [
            { label: 'Conventional', href: '/portal/classes?section=conventional' },
            { label: 'Islamiyya', href: '/portal/classes?section=islamiyya' },
          ];

  const dutyChildren =
    sectionLock === 'conventional'
      ? [{ label: 'Conventional', href: '/portal/duty?section=conventional' }]
      : sectionLock === 'islamiyya'
        ? [{ label: 'Islamiyya', href: '/portal/duty?section=islamiyya' }]
        : [
            { label: 'Conventional', href: '/portal/duty?section=conventional' },
            { label: 'Islamiyya', href: '/portal/duty?section=islamiyya' },
          ];

  return [
    { label: 'Dashboard', href: '/portal/dashboard', icon: LayoutDashboard },
    {
      label: 'Students',
      href: '#',
      icon: Users,
      roles: ['super_admin', 'school_admin', 'staff_admin', 'proprietor'],
      module: 'students',
      children: studentChildren,
    },
    {
      label: 'Directory',
      href: '/portal/directory',
      icon: ListOrdered,
      roles: ['super_admin', 'school_admin', 'staff_admin', 'proprietor'],
    },
    {
      label: 'Admissions',
      href: '/portal/admissions',
      icon: UserPlus,
      roles: ['super_admin', 'school_admin', 'staff_admin'],
      module: 'admissions',
    },
    {
      label: 'Teachers',
      href: '#',
      icon: GraduationCap,
      roles: ['super_admin', 'school_admin', 'proprietor'],
      children: teacherChildren,
    },
    {
      label: 'Management Team',
      href: '/portal/management',
      icon: Shield,
      roles: ['super_admin', 'school_admin', 'proprietor'],
    },
    {
      label: 'Classes',
      href: '#',
      icon: School,
      roles: ['super_admin', 'school_admin', 'proprietor'],
      children: classChildren,
    },
    { label: 'Subjects', href: '/portal/subjects', icon: BookOpen, roles: ['super_admin', 'school_admin', 'staff_admin'] },
    {
      label: 'Academic',
      href: '#',
      icon: Calendar,
      roles: ['super_admin', 'school_admin', 'staff_admin', 'proprietor'],
      module: 'academic',
      children: [
        { label: 'Sessions & Terms', href: '/portal/academic/sessions' },
        { label: 'Results', href: '/portal/academic/results' },
        { label: 'Report Cards', href: '/portal/academic/report-cards' },
        { label: 'Timetable', href: '/portal/academic/timetable' },
        { label: 'Examinations', href: '/portal/academic/exams' },
        { label: 'Question Generator', href: '/portal/academic/question-generator' },
      ],
    },
    {
      label: 'Finance',
      href: '#',
      icon: CreditCard,
      roles: ['super_admin', 'proprietor'],
      module: 'finance',
      children: [
        { label: 'School Fees', href: '/portal/finance/fees' },
        { label: 'Fee Collection', href: '/portal/finance/collection' },
        { label: 'Payments', href: '/portal/finance/payments' },
        { label: 'Expenses', href: '/portal/finance/expenses' },
        { label: 'Payroll', href: '/portal/finance/payroll' },
      ],
    },
    {
      label: 'Attendance',
      href: '/portal/attendance',
      icon: Clock,
      roles: ['super_admin', 'school_admin', 'proprietor'],
    },
    {
      label: 'Staff Attendance',
      href: '/portal/staff-attendance',
      icon: FileCheck,
      roles: ['super_admin', 'school_admin', 'proprietor'],
    },
    {
      label: 'Duty Roster',
      href: '#',
      icon: ClipboardList,
      roles: ['super_admin', 'school_admin', 'staff_admin', 'proprietor'],
      module: 'duty',
      children: dutyChildren,
    },
    {
      label: 'Section Schedules',
      href: '/portal/settings/schedules',
      icon: Clock,
      roles: ['super_admin', 'school_admin'],
    },
    {
      label: 'Announcements',
      href: '/portal/announcements',
      icon: Megaphone,
      roles: ['super_admin', 'school_admin', 'proprietor'],
    },
    {
      label: 'Feedback inbox',
      href: '/portal/requests',
      icon: MessageSquare,
      roles: ['super_admin', 'proprietor'],
    },
    {
      label: 'Reports',
      href: '/portal/reports',
      icon: BarChart3,
      roles: ['super_admin', 'school_admin', 'proprietor'],
      module: 'reports',
    },
    {
      label: 'Profile Photos',
      href: '/portal/photos',
      icon: Users,
      roles: ['super_admin', 'school_admin', 'staff_admin'],
    },
    {
      label: 'Homepage Gallery',
      href: '/portal/gallery',
      icon: Image,
      roles: ['super_admin', 'school_admin'],
    },
    { label: 'Users & Staff', href: '/portal/users', icon: UserCog, roles: ['super_admin'] },
    { label: 'Permissions', href: '/portal/settings/permissions', icon: Shield, roles: ['super_admin'] },
    { label: 'Audit Log', href: '/portal/audit', icon: FileText, roles: ['super_admin'] },
    { label: 'My Profile', href: '/portal/profile', icon: User },
    { label: 'Settings', href: '/portal/settings', icon: Settings, roles: ['super_admin', 'school_admin'] },
  ];
}

const PARENT_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/portal/parent', icon: LayoutDashboard },
  { label: 'Children', href: '/portal/parent/children', icon: Users },
  { label: 'Results', href: '/portal/parent/results', icon: FileText },
  { label: 'Report Cards', href: '/portal/parent/report-cards', icon: ClipboardList },
  { label: 'Fees', href: '/portal/parent/fees', icon: CreditCard },
  { label: 'Timetable', href: '/portal/parent/timetable', icon: Calendar },
  { label: 'Attendance', href: '/portal/parent/attendance', icon: Clock },
  { label: 'Announcements', href: '/portal/parent/announcements', icon: Megaphone },
  { label: 'My Profile', href: '/portal/profile', icon: User },
];

const STUDENT_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/portal/student', icon: LayoutDashboard },
  { label: 'My Results', href: '/portal/student/results', icon: FileText },
  { label: 'Report Cards', href: '/portal/student/report-cards', icon: ClipboardList },
  { label: 'Timetable', href: '/portal/student/timetable', icon: Calendar },
  { label: 'Attendance', href: '/portal/student/attendance', icon: Clock },
  { label: 'Announcements', href: '/portal/student/announcements', icon: Megaphone },
  { label: 'My Profile', href: '/portal/profile', icon: User },
];

function SparklesIcon(props: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={props.size || 18} height={props.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    </svg>
  );
}

const TEACHER_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/portal/teacher', icon: LayoutDashboard },
  { label: 'My Class', href: '/portal/teacher/classes', icon: School },
  { label: 'Announcements', href: '/portal/teacher/announcements', icon: Megaphone },
  { label: 'Attendance', href: '/portal/teacher/attendance', icon: Clock },
  {
    label: 'Duty Roster',
    href: '#',
    icon: ClipboardList,
    children: [
      { label: 'Conventional', href: '/portal/duty?section=conventional' },
      { label: 'Islamiyya', href: '/portal/duty?section=islamiyya' },
    ],
  },
  {
    label: 'Academic',
    href: '#',
    icon: Calendar,
    children: [
      { label: 'Results', href: '/portal/teacher/results' },
      { label: 'Timetable', href: '/portal/teacher/timetable' },
    ],
  },
  { label: 'Examinations', href: '/portal/teacher/exams', icon: FileText },
  { label: 'Question Generator', href: '/portal/academic/question-generator', icon: SparklesIcon },
  { label: 'Feedback inbox', href: '/portal/requests', icon: MessageSquare },
  { label: 'My Profile', href: '/portal/profile', icon: User },
];

interface SidebarProps {
  role: UserRole;
  fullName: string;
  userId: string;
  section?: Section | null;
  grantedPowers?: ElevatedPower[];
  onClose?: () => void;
}

function linkActive(pathname: string, search: string, href: string) {
  if (href.includes('?')) {
    const [path, qs] = href.split('?');
    if (pathname !== path) return false;
    const want = new URLSearchParams(qs);
    const have = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    for (const [k, v] of want.entries()) {
      if (have.get(k) !== v) return false;
    }
    return true;
  }
  return pathname === href || (href !== '#' && pathname.startsWith(href + '/'));
}

function moduleAllowed(
  module: NavItem['module'],
  role: UserRole,
  granted?: ElevatedPower[]
): boolean {
  if (!module) return true;
  if (module === 'finance') return canAccessFinance(role, granted);
  if (module === 'academic') return canAccessAcademic(role, granted);
  if (module === 'admissions') return canAccessAdmissions(role, granted);
  if (module === 'reports') return canAccessReports(role, granted);
  return true;
}

export function Sidebar({ role, fullName, userId, section, grantedPowers, onClose }: SidebarProps) {
  const pathname = usePathname();
  const [search, setSearch] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [openGroups, setOpenGroups] = useState<string[]>([
    'Students',
    'Teachers',
    'Classes',
    'Academic',
    'Finance',
    'Duty Roster',
  ]);

  const sectionLock = lockedSectionFor(role, section, grantedPowers);

  const adminNav = useMemo(() => buildAdminNav(sectionLock), [sectionLock]);

  useEffect(() => {
    if (typeof window !== 'undefined') setSearch(window.location.search || '');
  }, [pathname]);

  useEffect(() => {
    if (!userId) return;
    try {
      const raw = localStorage.getItem('uba_profile_' + userId);
      if (raw) {
        const p = JSON.parse(raw);
        if (p.photoUrl) setPhotoUrl(p.photoUrl);
      }
    } catch {}
    fetch('/api/photos?key=' + encodeURIComponent(userId))
      .then((r) => r.json())
      .then((d) => {
        if (d.url) setPhotoUrl(d.url);
      })
      .catch(() => {});
  }, [userId]);

  let items: NavItem[] = adminNav;
  if (role === 'parent') items = PARENT_NAV;
  else if (role === 'student') items = STUDENT_NAV;
  else if (role === 'teacher') {
    items = TEACHER_NAV;
    if (sectionLock) {
      items = TEACHER_NAV.map((item) => {
        if (item.label === 'Duty Roster') {
          return {
            ...item,
            children: [
              {
                label: sectionLock === 'islamiyya' ? 'Islamiyya' : 'Conventional',
                href: `/portal/duty?section=${sectionLock}`,
              },
            ],
          };
        }
        return item;
      });
    }
  }

  const filtered = items.filter((item) => {
    if (item.roles && !item.roles.includes(role)) return false;
    if (!moduleAllowed(item.module, role, grantedPowers)) return false;
    return true;
  });

  function toggleGroup(label: string) {
    setOpenGroups((prev) => (prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]));
  }
  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  return (
    <aside className="flex flex-col h-full bg-school-navy text-white w-64 shrink-0">
      <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo.png"
            alt="Sarki Mudi Academy"
            className="w-9 h-9 rounded-full object-cover bg-white shrink-0"
          />
          <div className="leading-tight min-w-0">
            <p className="text-sm font-bold truncate">SMA Academy</p>
            <p className="text-[10px] text-school-gold-300">
              {sectionLock ? `${sectionLock === 'islamiyya' ? 'Islamiyya' : 'Conventional'} · Portal` : 'Portal'}
            </p>
          </div>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="lg:hidden p-1 text-white/70 hover:text-white">
            <X size={20} />
          </button>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {filtered.map((item) => {
          if (item.children) {
            const isOpen = openGroups.includes(item.label);
            const childActive = item.children.some((c) => linkActive(pathname, search, c.href));
            return (
              <div key={item.label}>
                <button
                  type="button"
                  onClick={() => toggleGroup(item.label)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition',
                    childActive ? 'bg-white/10 text-school-gold' : 'text-white/80 hover:bg-white/5 hover:text-white'
                  )}
                >
                  <item.icon size={18} />
                  <span className="flex-1 text-left">{item.label}</span>
                  <ChevronDown size={14} className={cn('transition', isOpen && 'rotate-180')} />
                </button>
                {isOpen && (
                  <div className="ml-4 mt-0.5 space-y-0.5 border-l border-white/10 pl-3">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={onClose}
                        className={cn(
                          'block px-3 py-1.5 rounded-md text-sm transition',
                          linkActive(pathname, search, child.href)
                            ? 'bg-school-gold/20 text-school-gold font-medium'
                            : 'text-white/70 hover:text-white hover:bg-white/5'
                        )}
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          }
          const active = linkActive(pathname, search, item.href);
          return (
            <Link
              key={item.label + item.href}
              href={item.href}
              onClick={onClose}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition',
                active ? 'bg-school-gold/20 text-school-gold font-medium' : 'text-white/80 hover:bg-white/5 hover:text-white'
              )}
            >
              <item.icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="px-2 mb-2 flex items-center gap-2">
          <div className="w-9 h-9 rounded-full overflow-hidden bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <User size={16} className="text-white/70" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{fullName}</p>
            <p className="text-xs text-white/50 truncate">{userId}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/70 hover:bg-red-500/20 hover:text-red-300 transition"
        >
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </aside>
  );
}
