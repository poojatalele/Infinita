import type { Case, CaseEvent, Ride } from './types';

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const text = await res.text();
  const body = text ? (() => { try { return JSON.parse(text); } catch { return text; } })() : null;
  if (!res.ok) throw new ApiError((body && body.error) || `HTTP ${res.status}`, res.status);
  return body as T;
}
const post = <T,>(url: string, data?: unknown) =>
  call<T>(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data ?? {}) });

export const api = {
  cases: () => call<Case[]>('/api/cases'),
  caseDetail: (id: string) => call<Case & { events: CaseEvent[] }>(`/api/cases/${id}`),
  rides: () => call<Ride[]>('/api/rides'),
  health: () => call<{ ok: boolean; autoApprove: boolean }>('/api/health'),
  importCsv: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return call<{ imported: number; errors: Array<{ row: number; message: string }> }>('/api/cases/import?replace=1', { method: 'POST', body: fd });
  },
  loadSample: () => post<{ imported: number; errors: Array<{ row: number; message: string }> }>('/api/demo/load-sample'),
  reset: () => post('/api/demo/reset'),
  startCall: (caseId: string) => post<{ callSid?: string }>('/api/calls/start', { caseId }),
  simKey: (caseId: string, key: string) => post(`/api/sim/${caseId}/key`, { key }),
  approve: (rideId: string) => post<Ride>(`/api/rides/${rideId}/approve`),
  respond: (rideId: string, action: 'accept' | 'decline', v: string, t: string) =>
    fetch(`/api/rides/${rideId}/${action}?v=${encodeURIComponent(v)}&t=${encodeURIComponent(t)}`).then((r) => {
      if (!r.ok) throw new ApiError('Risposta non registrata', r.status);
    }),
  attendance: (caseId: string, attended: boolean) => post<Case>(`/api/cases/${caseId}/attendance`, { attended }),
};
