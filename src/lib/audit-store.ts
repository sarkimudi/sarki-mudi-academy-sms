export type AuditAction =
  | 'login_success'
  | 'login_failed'
  | 'logout'
  | 'password_change'
  | 'password_reset'
  | 'permission_grant'
  | 'staff_create'
  | 'staff_role_change'
  | 'student_create'
  | 'admission_status'
  | 'result_submit'
  | 'result_publish'
  | 'payment_create'
  | 'duty_generate'
  | 'settings_change'
  | 'other';

export interface AuditEntry {
  id: string;
  at: string;
  actorId: string;
  actorName?: string;
  action: AuditAction;
  target?: string;
  detail?: string;
  ip?: string;
}

let logs: AuditEntry[] = [];

export const auditStore = {
  write(input: Omit<AuditEntry, 'id' | 'at'> & { at?: string }) {
    const entry: AuditEntry = {
      id: `aud${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
      at: input.at || new Date().toISOString(),
      actorId: input.actorId,
      actorName: input.actorName,
      action: input.action,
      target: input.target,
      detail: input.detail,
      ip: input.ip,
    };
    logs = [entry, ...logs].slice(0, 2000); // cap memory
    return entry;
  },
  list(limit = 100) {
    return logs.slice(0, limit);
  },
  filter(q: { actorId?: string; action?: string; from?: string }) {
    let list = [...logs];
    if (q.actorId) list = list.filter((e) => e.actorId === q.actorId);
    if (q.action) list = list.filter((e) => e.action === q.action);
    if (q.from) list = list.filter((e) => e.at >= q.from!);
    return list;
  },
};
