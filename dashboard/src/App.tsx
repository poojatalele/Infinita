import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError } from './api';
import { clock, describeEvent, headline, slotLong, slotShort, statusLabel, statusTone, transportLabel } from './labels';
import { getLang, locale, setLang, t, type Lang } from './i18n';
import { PhoneIcon, ShieldIcon, TransportIcon, UploadIcon } from './icons';
import type { Case, CaseEvent, Ride, StreamMsg } from './types';

interface Toast { id: number; text: string; tone: 'volunteer' | 'good' | 'warn' | 'plain' }
interface PhoneNote {
  rideId: string; caseId: string; volunteerId: string; volunteerName: string;
  title: string; body: string; token: string; at: string; state: 'new' | 'accepted' | 'declined';
}

let toastSeq = 0;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function App() {
  const [cases, setCases] = useState<Case[]>([]);
  const [rides, setRides] = useState<Ride[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [events, setEvents] = useState<CaseEvent[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [note, setNote] = useState<PhoneNote | null>(null);
  const [buzz, setBuzz] = useState(0);
  const [live, setLive] = useState(false);
  const [autoApprove, setAutoApprove] = useState(false);
  const [lang, setLangState] = useState<Lang>(getLang());
  const changeLang = (l: Lang) => { setLang(l); setLangState(l); };
  const [importErrors, setImportErrors] = useState<Array<{ row: number; message: string }>>([]);
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selectedId;

  const toast = useCallback((text: string, tone: Toast['tone'] = 'plain') => {
    const id = ++toastSeq;
    setToasts((t) => [...t.slice(-3), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
  }, []);

  const reloadAll = useCallback(async () => {
    const [cs, rs] = await Promise.all([api.cases(), api.rides()]);
    setCases(cs);
    setRides(rs);
    const wanted = new URLSearchParams(window.location.search).get('case');
    setSelectedId((cur) => (cur && cs.some((c) => c.id === cur) ? cur : wanted && cs.some((c) => c.id === wanted) ? wanted : cs[0]?.id ?? null));
    // Restore the volunteer phone after a page reload: latest dispatched/answered ride.
    const last = rs.find((r) => ['dispatched', 'accepted', 'declined'].includes(r.status));
    if (!last) { setNote(null); return; }
    const d = await api.caseDetail(last.case_id);
    const ev = [...d.events].reverse().find((e) => e.type === 'ride.dispatched' && e.payload.rideId === last.id);
    if (!ev) return;
    const p = ev.payload;
    const state = last.status === 'accepted' ? 'accepted' : last.status === 'declined' ? 'declined' : 'new';
    setNote({ rideId: last.id, caseId: last.case_id, volunteerId: p.volunteerId, volunteerName: p.volunteerName, title: p.title, body: p.body, token: p.token, at: ev.at, state });
  }, []);

  useEffect(() => {
    reloadAll().catch(() => toast(t('serverDown'), 'warn'));
    api.health().then((h) => setAutoApprove(h.autoApprove)).catch(() => {});
  }, [reloadAll, toast]);

  useEffect(() => {
    if (!selectedId) { setEvents([]); return; }
    api.caseDetail(selectedId).then((d) => setEvents(d.events)).catch(() => setEvents([]));
  }, [selectedId]);

  // Live stream
  useEffect(() => {
    const es = new EventSource('/api/events/stream');
    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false);
    es.onmessage = (ev) => {
      const m = JSON.parse(ev.data) as StreamMsg;
      if (m.type === 'reload') {
        setNote(null);
        reloadAll().catch(() => {});
        return;
      }
      setCases((cs) => cs.map((c) => (c.id === m.caseId ? m.case : c)));
      if (m.type === 'call.started') setSelectedId(m.caseId);
      if (m.caseId === selectedRef.current || m.type === 'call.started') {
        setEvents((es0) => (m.caseId === selectedRef.current ? [...es0, { case_id: m.caseId, at: m.at, type: m.type, payload: m.payload }] : es0));
      }
      if (m.type.startsWith('ride.')) api.rides().then(setRides).catch(() => {});

      const p = m.payload;
      if (m.type === 'ride.dispatched') {
        setNote({ rideId: p.rideId, caseId: m.caseId, volunteerId: p.volunteerId, volunteerName: p.volunteerName, title: p.title, body: p.body, token: p.token, at: m.at, state: 'new' });
        setBuzz((b) => b + 1);
        toast(t('volNotified', { name: p.volunteerName }), 'volunteer');
      } else if (m.type === 'ride.accepted') {
        setNote((n) => (n && n.rideId === p.rideId ? { ...n, state: 'accepted' } : n));
        toast(t('volAccepted', { name: p.volunteerName }), 'good');
      } else if (m.type === 'ride.declined') {
        setNote((n) => (n && n.rideId === p.rideId ? { ...n, state: 'declined' } : n));
        toast(t('volDeclinedToast', { name: p.volunteerName }), 'warn');
      } else if (m.type === 'guardrail.health_referral') {
        toast(t('guardToast'), 'warn');
      }
    };
    return () => es.close();
  }, [reloadAll, toast]);

  const selected = cases.find((c) => c.id === selectedId) ?? null;

  const counts = useMemo(() => {
    const called = cases.filter((c) => c.status !== 'imported').length;
    const confirmed = cases.filter((c) => ['confirmed', 'rescheduled', 'ride_pending', 'ride_dispatched', 'ride_accepted', 'attended'].includes(c.status)).length;
    const accepted = rides.filter((r) => r.status === 'accepted').length;
    const attended = cases.filter((c) => c.status === 'attended').length;
    return { called, confirmed, accepted, ridesTotal: rides.length, attended };
  }, [cases, rides]);

  async function onImport(file: File) {
    try {
      const r = await api.importCsv(file);
      setImportErrors(r.errors);
      toast(`${t(r.imported === 1 ? 'imported1' : 'importedN', { n: r.imported })}${r.errors.length ? t('rowsToFix', { n: r.errors.length }) : ''}`, r.errors.length ? 'warn' : 'good');
    } catch (e) {
      toast(t('importFailed', { msg: (e as Error).message }), 'warn');
    }
  }

  async function onLoadSample() {
    const r = await api.loadSample();
    setImportErrors(r.errors);
    toast(t('sampleLoaded', { n: r.imported }), 'good');
  }

  async function onReset() {
    if (!window.confirm(t('resetConfirm'))) return;
    await api.reset();
    setImportErrors([]);
    toast(t('resetDone'));
  }

  async function onCall(c: Case) {
    try {
      await api.startCall(c.id);
      setSelectedId(c.id);
      toast(t('callStarted', { name: `${c.first_name} ${c.last_name}` }), 'plain');
    } catch (e) {
      const msg = e instanceof ApiError && e.status === 404 ? t('voiceOffline') : t('callFailed', { msg: (e as Error).message });
      setSelectedId(c.id);
      toast(msg, 'warn');
    }
  }

  return (
    <div className="shell">
      <Header live={live} autoApprove={autoApprove} onImport={onImport} onReset={onReset} lang={lang} onLang={changeLang} />

      <section className="tally" aria-label={t('summary')}>
        <Tally n={counts.called} of={cases.length} label={t('tCalled')} />
        <Tally n={counts.confirmed} of={cases.length} label={t('tConfirmed')} />
        <Tally n={counts.accepted} of={counts.ridesTotal} label={t('tRides')} />
        <Tally n={counts.attended} of={cases.length} label={t('tAttended')} />
      </section>

      {importErrors.length > 0 && (
        <div className="banner" role="alert">
          <strong>{t('csvErrTitle')}</strong>
          <ul>{importErrors.map((e) => <li key={`${e.row}-${e.message}`}>{t('row')} {e.row}: {e.message}</li>)}</ul>
          <button className="btn ghost" onClick={() => setImportErrors([])}>{t('close')}</button>
        </div>
      )}

      <main className="grid">
        <CaseList cases={cases} selectedId={selectedId} onSelect={setSelectedId} onCall={onCall} onLoadSample={onLoadSample} />
        <CaseDetail c={selected} events={events} onCall={onCall} toast={toast} />
        <aside className="side">
          <VolunteerPhone note={note} buzz={buzz} toast={toast} />
          <RidesPanel rides={rides} cases={cases} autoApprove={autoApprove} toast={toast} />
        </aside>
      </main>

      <footer className="foot">
        <span>{t('footSynthetic')}</span><span>{t('footNonDiag')}</span><span>{t('footHuman')}</span>
      </footer>

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.tone}`}>{t.text}</div>)}
      </div>
    </div>
  );
}

function Header({ live, autoApprove, onImport, onReset, lang, onLang }: { live: boolean; autoApprove: boolean; onImport: (f: File) => void; onReset: () => void; lang: Lang; onLang: (l: Lang) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <header className="top">
      <div className="brand">
        <h1>Ti Chiamo Io</h1>
        <p>{t('tagline')}</p>
      </div>
      <div className="top-actions">
        <span className={`live ${live ? 'on' : ''}`} role="status">
          <span className="dot" aria-hidden />{live ? t('live') : t('reconnecting')}
        </span>
        {autoApprove && <span className="mode" title={t('demoModeTitle')}>{t('demoMode')}</span>}
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ''; }} />
        <button className="btn primary" onClick={() => fileRef.current?.click()}><UploadIcon /> {t('importCsv')}</button>
        <button className="btn ghost" onClick={onReset}>{t('resetDemo')}</button>
        <div className="lang" role="group" aria-label={t('langLabel')}>
          {(['en', 'it'] as Lang[]).map((l) => (
            <button key={l} className={lang === l ? 'on' : ''} aria-pressed={lang === l} onClick={() => onLang(l)}>{l.toUpperCase()}</button>
          ))}
        </div>
      </div>
    </header>
  );
}

function Tally({ n, of, label }: { n: number; of: number; label: string }) {
  return (
    <div className="tally-item">
      <span className="tally-n">{n}<small>/{of}</small></span>
      <span className="tally-l">{label}</span>
    </div>
  );
}

function StatusPill({ c }: { c: Case }) {
  return <span className={`pill ${statusTone(c.status)}`}>{statusLabel(c)}</span>;
}

function CaseList({ cases, selectedId, onSelect, onCall, onLoadSample }: {
  cases: Case[]; selectedId: string | null; onSelect: (id: string) => void; onCall: (c: Case) => void; onLoadSample: () => void;
}) {
  if (!cases.length) {
    return (
      <section className="panel list empty">
        <h2>{t('emptyTitle')}</h2>
        <p>{t('emptyText')}</p>
        <button className="btn primary" onClick={onLoadSample}>{t('loadSample')}</button>
      </section>
    );
  }
  return (
    <section className="panel list" aria-label={t('toContact')}>
      <h2>{t('toContact')}</h2>
      <ul className="cases">
        {cases.map((c) => {
          const slot = slotShort(c.slot_at);
          const sel = c.id === selectedId;
          return (
            <li key={c.id} className={`case ${sel ? 'sel' : ''} tone-${statusTone(c.status)}`}>
              <button className="case-main" onClick={() => onSelect(c.id)} aria-current={sel}>
                <span className="case-name">{c.first_name} {c.last_name}</span>
                <span className="case-meta">{c.screening}, {c.centre.split(',')[0]}</span>
              </button>
              <span className="case-slot"><b>{slot.day}</b>{slot.time}</span>
              <span className="case-tr" title={c.transport ? transportLabel(c) : t('transportNotChosen')}>
                {c.transport ? <TransportIcon t={c.transport} /> : <span className="dash" aria-hidden>·</span>}
              </span>
              <StatusPill c={c} />
              <button className="btn row-call" onClick={() => onCall(c)} aria-label={`${t('callNow')}: ${c.first_name} ${c.last_name}`} title={t('callNow')}>
                <PhoneIcon />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CaseDetail({ c, events, onCall, toast }: { c: Case | null; events: CaseEvent[]; onCall: (c: Case) => void; toast: (t: string, tone?: Toast['tone']) => void }) {
  const endRef = useRef<HTMLOListElement>(null);
  useEffect(() => { endRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [events.length]);

  if (!c) return <section className="panel detail empty"><p>{t('selectPerson')}</p></section>;
  const tone = statusTone(c.status);

  async function mark(attended: boolean) {
    try { await api.attendance(c!.id, attended); } catch (e) { toast((e as Error).message, 'warn'); }
  }

  return (
    <section className={`panel detail tone-${tone}`} aria-label={t('detailOf', { name: `${c.first_name} ${c.last_name}` })}>
      <div className="detail-head">
        <div>
          <p className="who">{c.title === 'signora' ? t('mrs') : t('mr')} {c.first_name} {c.last_name} <span>{c.phone}</span></p>
          <h2 className="headline" aria-live="polite">{headline(c)}</h2>
        </div>
      </div>

      <dl className="facts">
        <div><dt>{t('fAppointment')}</dt><dd>{slotLong(c.slot_at)}</dd></div>
        <div><dt>{t('fWhere')}</dt><dd>{c.centre}</dd></div>
        <div><dt>{t('fArrival')}</dt><dd>{c.transport ? transportLabel(c) : t('askOnPhone')}</dd></div>
      </dl>

      <div className="detail-body">
        <div className="timeline-wrap">
          <h3>{t('timeline')}</h3>
          {events.length === 0
            ? <p className="muted">{t('noCallYet')}</p>
            : (
              <ol className="timeline" ref={endRef}>
                {events.map((e, i) => {
                  const v = describeEvent(e);
                  return (
                    <li key={e.id ?? `${e.at}-${i}`} className={`ev ${v.kind ? `ev-${v.kind}` : ''}`}>
                      <time>{clock(e.at)}</time>
                      <span className="ev-text">
                        {v.kind === 'guard' && <ShieldIcon />}
                        {v.text}
                        {v.kind === 'key' && <kbd>{v.key}</kbd>}
                        {v.detail && <em>{v.detail}</em>}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
        </div>
        <Keypad c={c} onCall={onCall} toast={toast} />
      </div>

      {['confirmed', 'rescheduled', 'ride_accepted', 'ride_dispatched', 'ride_pending'].includes(c.status) && (
        <div className="attend">
          <span>{t('onTheDay')}</span>
          <button className="btn ghost small" onClick={() => mark(true)}>{t('markPresent')}</button>
          <button className="btn ghost small" onClick={() => mark(false)}>{t('markAbsent')}</button>
        </div>
      )}
    </section>
  );
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

function Keypad({ c, onCall, toast }: { c: Case; onCall: (c: Case) => void; toast: (t: string, tone?: Toast['tone']) => void }) {
  const [offline, setOffline] = useState(false);
  async function press(k: string) {
    try {
      await api.simKey(c.id, k);
      setOffline(false);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setOffline(true);
      else toast(t('keyNotSent', { msg: (e as Error).message }), 'warn');
    }
  }
  return (
    <div className="keypad-wrap">
      <h3>{t('testKeypad')}</h3>
      <p className="muted small">{t('keypadHelp')}</p>
      <div className="keypad" role="group" aria-label={t('keypadAria')}>
        {KEYS.map((k) => <button key={k} className="key" onClick={() => press(k)}>{k}</button>)}
      </div>
      {offline && <p className="offline" role="alert">{t('keypadOffline')}</p>}
      <button className="btn call wide" onClick={() => onCall(c)}><PhoneIcon /> {t('callName', { name: c.first_name })}</button>
    </div>
  );
}

function VolunteerPhone({ note, buzz, toast }: { note: PhoneNote | null; buzz: number; toast: (t: string, tone?: Toast['tone']) => void }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 15_000); return () => clearInterval(t); }, []);

  async function respond(action: 'accept' | 'decline') {
    if (!note) return;
    try { await api.respond(note.rideId, action, note.volunteerId, note.token); } catch (e) { toast((e as Error).message, 'warn'); }
  }

  return (
    <section className="phone-col" aria-label={t('volPhone')}>
      <h2 className="side-title">{t('volPhone')}</h2>
      <div className={`phone ${note && note.state === 'new' ? 'ringing' : ''}`} key={buzz}>
        <div className="phone-notch" aria-hidden />
        <div className="phone-screen">
          <p className="phone-time">{now.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}</p>
          <p className="phone-date">{cap(now.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
          {note ? (
            <div className={`push ${note.state}`} role="alert">
              <p className="push-app">{t('pushApp')}</p>
              <p className="push-title">{note.title}</p>
              <p className="push-body">{note.body}</p>
              {note.state === 'new' && (
                <div className="push-actions">
                  <button onClick={() => respond('accept')}>{t('accept')}</button>
                  <button onClick={() => respond('decline')}>{t('decline')}</button>
                </div>
              )}
              {note.state === 'accepted' && <p className="push-done">{t('youAccepted', { name: note.volunteerName })}</p>}
              {note.state === 'declined' && <p className="push-done">{t('youDeclined')}</p>}
            </div>
          ) : (
            <p className="phone-idle">{t('phoneIdle')}</p>
          )}
        </div>
      </div>
    </section>
  );
}

const KIND = (k: Ride['kind']) => t(({ walk: 'kWalk', car: 'kCar', kit: 'kKit' } as const)[k]);
const RIDE_STATUS = (s: Ride['status']) => t(({ pending: 'rsPending', approved: 'rsApproved', dispatched: 'rsDispatched', accepted: 'rsAccepted', declined: 'rsDeclined', expired: 'rsExpired' } as const)[s]);

function RidesPanel({ rides, cases, autoApprove, toast }: { rides: Ride[]; cases: Case[]; autoApprove: boolean; toast: (t: string, tone?: Toast['tone']) => void }) {
  const byId = new Map(cases.map((c) => [c.id, c]));
  async function approve(id: string) {
    try { await api.approve(id); } catch (e) { toast((e as Error).message, 'warn'); }
  }
  return (
    <section className="panel rides" aria-label={t('tRides')}>
      <h2 className="side-title">{t('ridesTitle')}</h2>
      {rides.length === 0 ? <p className="muted small">{t('noRides')}</p> : (
        <ul>
          {rides.map((r) => {
            const c = byId.get(r.case_id);
            const p = slotShort(r.pickup_at);
            return (
              <li key={r.id} className={`ride ${r.status}`}>
                <div>
                  <p className="ride-who">{c ? `${c.first_name} ${c.last_name}` : r.case_id}</p>
                  <p className="ride-meta">{KIND(r.kind)}, {t('pickup')} {p.day} {p.time}{r.volunteer_name ? `, ${r.volunteer_name}` : ''}</p>
                </div>
                {(r.status === 'pending' || r.status === 'declined')
                  ? <button className="btn primary small" onClick={() => approve(r.id)}>{r.status === 'declined' ? t('reassign') : t('approve')}</button>
                  : <span className={`ride-status ${r.status}`}>{RIDE_STATUS(r.status)}</span>}
              </li>
            );
          })}
        </ul>
      )}
      {autoApprove && <p className="muted small">{t('autoNote')}</p>}
    </section>
  );
}
