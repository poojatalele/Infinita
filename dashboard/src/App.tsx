import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError } from './api';
import { clock, describeEvent, headline, slotLong, slotShort, STATUS, transportLabel } from './labels';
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
    reloadAll().catch(() => toast('Server non raggiungibile: avvia il backend sulla porta 3001', 'warn'));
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
        toast(`📱 Volontario avvisato: ${p.volunteerName}`, 'volunteer');
      } else if (m.type === 'ride.accepted') {
        setNote((n) => (n && n.rideId === p.rideId ? { ...n, state: 'accepted' } : n));
        toast(`✅ ${p.volunteerName} ha accettato`, 'good');
      } else if (m.type === 'ride.declined') {
        setNote((n) => (n && n.rideId === p.rideId ? { ...n, state: 'declined' } : n));
        toast(`${p.volunteerName} non può. Serve un altro volontario.`, 'warn');
      } else if (m.type === 'guardrail.health_referral') {
        toast('Guard-rail: tema di salute, rinvio al medico', 'warn');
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
      toast(`${r.imported} ${r.imported === 1 ? 'persona importata' : 'persone importate'}${r.errors.length ? `, ${r.errors.length} righe da correggere` : ''}`, r.errors.length ? 'warn' : 'good');
    } catch (e) {
      toast(`Importazione non riuscita: ${(e as Error).message}`, 'warn');
    }
  }

  async function onLoadSample() {
    const r = await api.loadSample();
    setImportErrors(r.errors);
    toast(`${r.imported} persone di esempio caricate`, 'good');
  }

  async function onReset() {
    if (!window.confirm('Ripristinare la demo? Persone, chiamate e accompagnamenti verranno cancellati.')) return;
    await api.reset();
    setImportErrors([]);
    toast('Demo ripristinata');
  }

  async function onCall(c: Case) {
    try {
      await api.startCall(c.id);
      setSelectedId(c.id);
      toast(`Chiamata a ${c.first_name} ${c.last_name} avviata`, 'plain');
    } catch (e) {
      const msg = e instanceof ApiError && e.status === 404 ? 'Modulo voce non attivo: usa la tastiera di prova' : `Chiamata non partita: ${(e as Error).message}`;
      setSelectedId(c.id);
      toast(msg, 'warn');
    }
  }

  return (
    <div className="shell">
      <Header live={live} autoApprove={autoApprove} onImport={onImport} onReset={onReset} />

      <section className="tally" aria-label="Riepilogo">
        <Tally n={counts.called} of={cases.length} label="Chiamati" />
        <Tally n={counts.confirmed} of={cases.length} label="Confermati" />
        <Tally n={counts.accepted} of={counts.ridesTotal} label="Accompagnamenti" />
        <Tally n={counts.attended} of={cases.length} label="Presenze" />
      </section>

      {importErrors.length > 0 && (
        <div className="banner" role="alert">
          <strong>Alcune righe del CSV non sono state importate.</strong>
          <ul>{importErrors.map((e) => <li key={`${e.row}-${e.message}`}>Riga {e.row}: {e.message}</li>)}</ul>
          <button className="btn ghost" onClick={() => setImportErrors([])}>Chiudi</button>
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
        <span>Dati sintetici</span><span>Non diagnostico</span><span>Un operatore approva ogni azione</span>
      </footer>

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.tone}`}>{t.text}</div>)}
      </div>
    </div>
  );
}

function Header({ live, autoApprove, onImport, onReset }: { live: boolean; autoApprove: boolean; onImport: (f: File) => void; onReset: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <header className="top">
      <div className="brand">
        <h1>Ti Chiamo Io</h1>
        <p>Chi ha saltato lo screening riceve una telefonata, un appuntamento e qualcuno che l’accompagni.</p>
      </div>
      <div className="top-actions">
        <span className={`live ${live ? 'on' : ''}`} role="status">
          <span className="dot" aria-hidden />{live ? 'In diretta' : 'Riconnessione…'}
        </span>
        {autoApprove && <span className="mode" title="Le richieste vengono approvate automaticamente dopo la chiamata">Modalità demo</span>}
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ''; }} />
        <button className="btn primary" onClick={() => fileRef.current?.click()}><UploadIcon /> Importa CSV</button>
        <button className="btn ghost" onClick={onReset}>Ripristina demo</button>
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
  const s = STATUS[c.status];
  const label = c.status === 'ride_accepted' && c.title === 'signor' ? 'Accompagnato' : s.label;
  return <span className={`pill ${s.tone}`}>{label}</span>;
}

function CaseList({ cases, selectedId, onSelect, onCall, onLoadSample }: {
  cases: Case[]; selectedId: string | null; onSelect: (id: string) => void; onCall: (c: Case) => void; onLoadSample: () => void;
}) {
  if (!cases.length) {
    return (
      <section className="panel list empty">
        <h2>Nessuna persona in elenco</h2>
        <p>Importa il CSV con le persone che non si sono presentate allo screening. Ogni riga diventa una telefonata.</p>
        <button className="btn primary" onClick={onLoadSample}>Carica i dati di esempio</button>
      </section>
    );
  }
  return (
    <section className="panel list" aria-label="Persone da contattare">
      <h2>Da contattare</h2>
      <ul className="cases">
        {cases.map((c) => {
          const slot = slotShort(c.slot_at);
          const sel = c.id === selectedId;
          return (
            <li key={c.id} className={`case ${sel ? 'sel' : ''} tone-${STATUS[c.status].tone}`}>
              <button className="case-main" onClick={() => onSelect(c.id)} aria-current={sel}>
                <span className="case-name">{c.first_name} {c.last_name}</span>
                <span className="case-meta">{c.screening}, {c.centre.split(',')[0]}</span>
              </button>
              <span className="case-slot"><b>{slot.day}</b>{slot.time}</span>
              <span className="case-tr" title={c.transport ? transportLabel(c) : 'Trasporto non ancora scelto'}>
                {c.transport ? <TransportIcon t={c.transport} /> : <span className="dash" aria-hidden>·</span>}
              </span>
              <StatusPill c={c} />
              <button className="btn row-call" onClick={() => onCall(c)} aria-label={`Chiama ora ${c.first_name} ${c.last_name}`} title="Chiama ora">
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

  if (!c) return <section className="panel detail empty"><p>Seleziona una persona per seguire la chiamata.</p></section>;
  const tone = STATUS[c.status].tone;

  async function mark(attended: boolean) {
    try { await api.attendance(c!.id, attended); } catch (e) { toast((e as Error).message, 'warn'); }
  }

  return (
    <section className={`panel detail tone-${tone}`} aria-label={`Dettaglio di ${c.first_name} ${c.last_name}`}>
      <div className="detail-head">
        <div>
          <p className="who">{c.title === 'signora' ? 'Sig.ra' : 'Sig.'} {c.first_name} {c.last_name} <span>{c.phone}</span></p>
          <h2 className="headline" aria-live="polite">{headline(c)}</h2>
        </div>
      </div>

      <dl className="facts">
        <div><dt>Appuntamento</dt><dd>{slotLong(c.slot_at)}</dd></div>
        <div><dt>Dove</dt><dd>{c.centre}</dd></div>
        <div><dt>Arrivo</dt><dd>{c.transport ? transportLabel(c) : 'Da chiedere al telefono'}</dd></div>
      </dl>

      <div className="detail-body">
        <div className="timeline-wrap">
          <h3>Cronologia</h3>
          {events.length === 0
            ? <p className="muted">Ancora nessuna chiamata. Premi «Chiama» per iniziare.</p>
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
          <span>Il giorno dell’appuntamento:</span>
          <button className="btn ghost small" onClick={() => mark(true)}>Segna presente</button>
          <button className="btn ghost small" onClick={() => mark(false)}>Segna assente</button>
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
      else toast(`Tasto non inviato: ${(e as Error).message}`, 'warn');
    }
  }
  return (
    <div className="keypad-wrap">
      <h3>Tastiera di prova</h3>
      <p className="muted small">Simula i tasti premuti al telefono, se la linea non funziona.</p>
      <div className="keypad" role="group" aria-label="Tastiera telefonica simulata">
        {KEYS.map((k) => <button key={k} className="key" onClick={() => press(k)}>{k}</button>)}
      </div>
      {offline && <p className="offline" role="alert">Modulo voce non attivo. I tasti funzioneranno quando sarà collegato.</p>}
      <button className="btn call wide" onClick={() => onCall(c)}><PhoneIcon /> Chiama {c.first_name}</button>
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
    <section className="phone-col" aria-label="Telefono del volontario">
      <h2 className="side-title">Telefono del volontario</h2>
      <div className={`phone ${note && note.state === 'new' ? 'ringing' : ''}`} key={buzz}>
        <div className="phone-notch" aria-hidden />
        <div className="phone-screen">
          <p className="phone-time">{now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</p>
          <p className="phone-date">{cap(now.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
          {note ? (
            <div className={`push ${note.state}`} role="alert">
              <p className="push-app">Volontari di quartiere · ora</p>
              <p className="push-title">{note.title}</p>
              <p className="push-body">{note.body}</p>
              {note.state === 'new' && (
                <div className="push-actions">
                  <button onClick={() => respond('accept')}>Accetto</button>
                  <button onClick={() => respond('decline')}>Non posso</button>
                </div>
              )}
              {note.state === 'accepted' && <p className="push-done">Hai accettato. Grazie, {note.volunteerName}!</p>}
              {note.state === 'declined' && <p className="push-done">Hai rifiutato. Il coordinatore chiederà a un altro volontario.</p>}
            </div>
          ) : (
            <p className="phone-idle">Nessuna richiesta. Quando qualcuno chiede di essere accompagnato, la notifica arriva qui e sul telefono del volontario.</p>
          )}
        </div>
      </div>
    </section>
  );
}

const KIND: Record<Ride['kind'], string> = { walk: 'A piedi', car: 'In auto', kit: 'Kit a domicilio' };
const RIDE_STATUS: Record<Ride['status'], string> = {
  pending: 'Da approvare', approved: 'Approvato', dispatched: 'Volontario avvisato',
  accepted: 'Accettato', declined: 'Rifiutato: riassegna', expired: 'Scaduto',
};

function RidesPanel({ rides, cases, autoApprove, toast }: { rides: Ride[]; cases: Case[]; autoApprove: boolean; toast: (t: string, tone?: Toast['tone']) => void }) {
  const byId = new Map(cases.map((c) => [c.id, c]));
  async function approve(id: string) {
    try { await api.approve(id); } catch (e) { toast((e as Error).message, 'warn'); }
  }
  return (
    <section className="panel rides" aria-label="Accompagnamenti">
      <h2 className="side-title">Accompagnamenti</h2>
      {rides.length === 0 ? <p className="muted small">Nessuna richiesta per ora.</p> : (
        <ul>
          {rides.map((r) => {
            const c = byId.get(r.case_id);
            const p = slotShort(r.pickup_at);
            return (
              <li key={r.id} className={`ride ${r.status}`}>
                <div>
                  <p className="ride-who">{c ? `${c.first_name} ${c.last_name}` : r.case_id}</p>
                  <p className="ride-meta">{KIND[r.kind]}, ritiro {p.day} {p.time}{r.volunteer_name ? `, ${r.volunteer_name}` : ''}</p>
                </div>
                {(r.status === 'pending' || r.status === 'declined')
                  ? <button className="btn primary small" onClick={() => approve(r.id)}>{r.status === 'declined' ? 'Riassegna' : 'Approva'}</button>
                  : <span className={`ride-status ${r.status}`}>{RIDE_STATUS[r.status]}</span>}
              </li>
            );
          })}
        </ul>
      )}
      {autoApprove && <p className="muted small">Modalità demo: le richieste partono da sole a fine chiamata.</p>}
    </section>
  );
}
