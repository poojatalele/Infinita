import type { Case, CaseEvent, CaseStatus, Transport } from './types';

export type Tone = 'quiet' | 'live' | 'good' | 'care' | 'muted';

export const STATUS: Record<CaseStatus, { label: string; tone: Tone }> = {
  imported: { label: 'Da chiamare', tone: 'quiet' },
  calling: { label: 'In chiamata', tone: 'live' },
  identity_confirmed: { label: 'Al telefono', tone: 'live' },
  confirmed: { label: 'Confermato', tone: 'good' },
  rescheduled: { label: 'Spostato', tone: 'good' },
  callback_requested: { label: 'Da richiamare', tone: 'care' },
  wrong_number: { label: 'Numero errato', tone: 'muted' },
  no_answer: { label: 'Non risponde', tone: 'muted' },
  ride_pending: { label: 'Cerca accompagnatore', tone: 'care' },
  ride_dispatched: { label: 'Volontario avvisato', tone: 'care' },
  ride_accepted: { label: 'Accompagnata', tone: 'good' },
  attended: { label: 'Presente', tone: 'good' },
  not_attended: { label: 'Assente', tone: 'muted' },
};

export const TRANSPORT: Record<Transport, string> = {
  alone: 'Va da sola',
  walk: 'A piedi, con un volontario',
  car: 'In auto, con un autista',
  home: 'Non può uscire: kit a domicilio',
};

export function transportLabel(c: Case): string {
  if (!c.transport) return '';
  const t = TRANSPORT[c.transport];
  return c.title === 'signor' ? t.replace('da sola', 'da solo') : t;
}

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

/** "2026-12-10T10:00" → "giovedì 10 dicembre, 10:00" (local slot time, no timezone maths) */
export function slotLong(iso: string): string {
  const [d, t] = iso.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, day)).getUTCDay();
  return `${GIORNI[wd]} ${day} ${MESI[m - 1]}, ${t}`;
}
export function slotShort(iso: string): { day: string; time: string } {
  const [d, t] = iso.split('T');
  const [, m, day] = d.split('-').map(Number);
  return { day: `${day} ${MESI[m - 1].slice(0, 3)}`, time: t };
}
export const clock = (iso: string) => new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** One editorial sentence describing where this person is. */
export function headline(c: Case): string {
  const n = c.first_name;
  const f = c.title === 'signora';
  switch (c.status) {
    case 'imported': return `${n} non si è presentat${f ? 'a' : 'o'} allo screening. Nessuno l’ha ancora chiamat${f ? 'a' : 'o'}.`;
    case 'calling': return `Stiamo chiamando ${n}.`;
    case 'identity_confirmed': return `${n} è al telefono.`;
    case 'confirmed': return `${n} ha confermato l’appuntamento.`;
    case 'rescheduled': return `${n} ha scelto un altro giorno.`;
    case 'callback_requested': return `${n} vuole parlare con una persona. Va richiamat${f ? 'a' : 'o'}.`;
    case 'wrong_number': return `Il numero di ${n} non è corretto.`;
    case 'no_answer': return `${n} non ha risposto. Riproveremo.`;
    case 'ride_pending': return `${n} ha confermato. Cerchiamo chi l’accompagni.`;
    case 'ride_dispatched': return `Abbiamo avvisato un volontario per ${n}.`;
    case 'ride_accepted': return `${n} non andrà da sol${f ? 'a' : 'o'}.`;
    case 'attended': return `${n} è venut${f ? 'a' : 'o'} all’appuntamento.`;
    case 'not_attended': return `${n} non è venut${f ? 'a' : 'o'}. Un operatore ${f ? 'la' : 'lo'} ricontatterà.`;
  }
}

const KEY_STEP: Record<string, string> = { gate: 'identità', offer: 'appuntamento', alt: 'nuovo giorno', transport: 'trasporto' };

export interface EventView { text: string; kind?: 'key' | 'guard' | 'good' | 'volunteer' | 'warn'; detail?: string; key?: string }

export function describeEvent(e: CaseEvent): EventView {
  const p = e.payload ?? {};
  switch (e.type) {
    case 'call.started': return { text: 'Chiamata avviata' };
    case 'call.ringing': return { text: 'Il telefono squilla' };
    case 'call.answered': return { text: 'Ha risposto' };
    case 'call.key': return { text: 'Ha premuto', kind: 'key', key: String(p.key ?? '?'), detail: KEY_STEP[p.step] ?? p.step };
    case 'call.identity_confirmed': return { text: 'Identità confermata, può parlare in privato', kind: 'good' };
    case 'call.wrong_number': return { text: 'Numero sbagliato: nessun dato comunicato', kind: 'warn' };
    case 'slot.confirmed': return { text: 'Appuntamento confermato', kind: 'good' };
    case 'slot.rescheduled': return { text: 'Appuntamento spostato al giorno alternativo', kind: 'good' };
    case 'callback.requested': return { text: 'Chiede di parlare con un operatore', kind: 'warn' };
    case 'transport.chosen': return { text: `Trasporto: ${TRANSPORT[p.option as Transport] ?? p.option}` };
    case 'guardrail.health_referral': return { text: 'Guard-rail: rinvio al medico', kind: 'guard', detail: p.trigger ? `parola rilevata: «${p.trigger}»` : undefined };
    case 'call.ended': return { text: 'Chiamata terminata', detail: p.reason && p.reason !== 'completed' ? String(p.reason) : undefined };
    case 'ride.created': return { text: 'Richiesta di accompagnamento creata', kind: 'volunteer' };
    case 'ride.approved': return { text: p.by === 'auto' ? 'Approvata (modalità demo)' : 'Approvata dal coordinatore', kind: 'volunteer' };
    case 'ride.dispatched': return { text: `Volontario avvisato: ${p.volunteerName}`, kind: 'volunteer', detail: p.push === 'sent' ? 'notifica inviata al telefono' : 'notifica simulata' };
    case 'ride.accepted': return { text: `${p.volunteerName} ha accettato`, kind: 'good' };
    case 'ride.declined': return { text: `${p.volunteerName} non può: serve un altro volontario`, kind: 'warn' };
    case 'attendance.marked': return { text: p.attended ? 'Presente all’appuntamento' : 'Assente all’appuntamento', kind: p.attended ? 'good' : 'warn' };
    default: return { text: e.type };
  }
}
