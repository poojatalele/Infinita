import type { Case, CaseEvent, CaseStatus, Transport } from './types';
import { getLang, locale, tr } from './i18n';

export type Tone = 'quiet' | 'live' | 'good' | 'care' | 'muted';

type L = { it: string; en: string };
const STATUS_DEF: Record<CaseStatus, { label: L; tone: Tone }> = {
  imported: { label: { it: 'Da chiamare', en: 'To call' }, tone: 'quiet' },
  calling: { label: { it: 'In chiamata', en: 'Calling' }, tone: 'live' },
  identity_confirmed: { label: { it: 'Al telefono', en: 'On the phone' }, tone: 'live' },
  confirmed: { label: { it: 'Confermato', en: 'Confirmed' }, tone: 'good' },
  rescheduled: { label: { it: 'Spostato', en: 'Rescheduled' }, tone: 'good' },
  callback_requested: { label: { it: 'Da richiamare', en: 'Call back' }, tone: 'care' },
  wrong_number: { label: { it: 'Numero errato', en: 'Wrong number' }, tone: 'muted' },
  no_answer: { label: { it: 'Non risponde', en: 'No answer' }, tone: 'muted' },
  ride_pending: { label: { it: 'Cerca accompagnatore', en: 'Finding companion' }, tone: 'care' },
  ride_dispatched: { label: { it: 'Volontario avvisato', en: 'Volunteer notified' }, tone: 'care' },
  ride_accepted: { label: { it: 'Accompagnata', en: 'Companion found' }, tone: 'good' },
  attended: { label: { it: 'Presente', en: 'Attended' }, tone: 'good' },
  not_attended: { label: { it: 'Assente', en: 'Missed' }, tone: 'muted' },
};

export function statusTone(s: CaseStatus): Tone { return STATUS_DEF[s].tone; }
export function statusLabel(c: Case): string {
  if (c.status === 'ride_accepted' && c.title === 'signor' && getLang() === 'it') return 'Accompagnato';
  return tr(STATUS_DEF[c.status].label);
}

const TRANSPORT: Record<Transport, L> = {
  alone: { it: 'Va da sola', en: 'Going alone' },
  walk: { it: 'A piedi, con un volontario', en: 'On foot, with a volunteer' },
  car: { it: 'In auto, con un autista', en: 'By car, with a driver' },
  home: { it: 'Non può uscire: kit a domicilio', en: 'Can’t go out: home test kit' },
};

export function transportText(t: Transport | string): string {
  return TRANSPORT[t as Transport] ? tr(TRANSPORT[t as Transport]) : String(t);
}
export function transportLabel(c: Case): string {
  if (!c.transport) return '';
  const t = transportText(c.transport);
  return c.title === 'signor' && getLang() === 'it' ? t.replace('da sola', 'da solo') : t;
}

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-12-10T10:00" → "giovedì 10 dicembre, 10:00" / "Thursday 10 December, 10:00" (no timezone maths) */
export function slotLong(iso: string): string {
  const [d, t] = iso.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, day)).getUTCDay();
  return getLang() === 'it' ? `${GIORNI[wd]} ${day} ${MESI[m - 1]}, ${t}` : `${DAYS[wd]} ${day} ${MONTHS[m - 1]}, ${t}`;
}
export function slotShort(iso: string): { day: string; time: string } {
  const [d, t] = iso.split('T');
  const [, m, day] = d.split('-').map(Number);
  const mon = getLang() === 'it' ? MESI[m - 1] : MONTHS[m - 1];
  return { day: `${day} ${mon.slice(0, 3)}`, time: t };
}
export const clock = (iso: string) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** One editorial sentence describing where this person is. */
export function headline(c: Case): string {
  const n = c.first_name;
  const f = c.title === 'signora';
  if (getLang() === 'en') {
    const them = f ? 'her' : 'him';
    switch (c.status) {
      case 'imported': return `${n} missed the screening. Nobody has called ${them} yet.`;
      case 'calling': return `We’re calling ${n}.`;
      case 'identity_confirmed': return `${n} is on the phone.`;
      case 'confirmed': return `${n} confirmed the appointment.`;
      case 'rescheduled': return `${n} picked another day.`;
      case 'callback_requested': return `${n} wants to talk to a person. Call ${them} back.`;
      case 'wrong_number': return `The number for ${n} is wrong.`;
      case 'no_answer': return `${n} didn’t answer. We’ll try again.`;
      case 'ride_pending': return `${n} confirmed. We’re finding someone to go with ${them}.`;
      case 'ride_dispatched': return `We’ve notified a volunteer for ${n}.`;
      case 'ride_accepted': return `${n} won’t go alone.`;
      case 'attended': return `${n} made it to the appointment.`;
      case 'not_attended': return `${n} didn’t come. A coordinator will contact ${them}.`;
    }
  }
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

const KEY_STEP: Record<string, L> = {
  gate: { it: 'identità', en: 'identity' },
  offer: { it: 'appuntamento', en: 'appointment' },
  alt: { it: 'nuovo giorno', en: 'new day' },
  transport: { it: 'trasporto', en: 'transport' },
  consent_walk: { it: 'consenso', en: 'consent' },
  consent_car: { it: 'consenso', en: 'consent' },
  consent_home: { it: 'consenso', en: 'consent' },
};

export interface EventView { text: string; kind?: 'key' | 'guard' | 'good' | 'volunteer' | 'warn'; detail?: string; key?: string }

export function describeEvent(e: CaseEvent): EventView {
  const p = e.payload ?? {};
  const T = (it: string, en: string) => tr({ it, en });
  switch (e.type) {
    case 'call.started': return { text: T('Chiamata avviata', 'Call started') };
    case 'call.ringing': return { text: T('Il telefono squilla', 'Phone ringing') };
    case 'call.answered': return { text: T('Ha risposto', 'Answered') };
    case 'call.key': return { text: T('Ha premuto', 'Pressed'), kind: 'key', key: String(p.key ?? '?'), detail: KEY_STEP[p.step] ? tr(KEY_STEP[p.step]) : p.step };
    case 'call.identity_confirmed': return { text: T('Identità confermata, può parlare in privato', 'Identity confirmed, can talk privately'), kind: 'good' };
    case 'call.wrong_number': return { text: T('Numero sbagliato: nessun dato comunicato', 'Wrong number: nothing disclosed'), kind: 'warn' };
    case 'slot.confirmed': return { text: T('Appuntamento confermato', 'Appointment confirmed'), kind: 'good' };
    case 'slot.rescheduled': return { text: T('Appuntamento spostato al giorno alternativo', 'Moved to the alternative day'), kind: 'good' };
    case 'callback.requested': return p.reason === 'no_consent_to_share' ? { text: T('Nessun consenso a condividere i dati: appuntamento confermato, operatore richiama', 'No consent to share data: appointment kept, coordinator will call'), kind: 'warn' } : { text: T('Chiede di parlare con un operatore', 'Asked to speak to a person'), kind: 'warn' };
    case 'transport.chosen': return { text: `${T('Trasporto', 'Transport')}: ${transportText(p.option)}`, detail: p.consent ? T('consenso alla condivisione registrato', 'consent to share recorded') : undefined, kind: p.consent ? 'good' : undefined };
    case 'guardrail.health_referral': return { text: T('Guard-rail: rinvio al medico', 'Guard-rail: referred to their doctor'), kind: 'guard', detail: p.trigger ? `${T('parola rilevata', 'keyword detected')}: «${p.trigger}»` : undefined };
    case 'call.ended': return { text: T('Chiamata terminata', 'Call ended'), detail: p.reason && p.reason !== 'completed' ? String(p.reason) : undefined };
    case 'ride.created': return { text: T('Richiesta di accompagnamento creata', 'Companion request created'), kind: 'volunteer' };
    case 'ride.approved': return { text: p.by === 'auto' ? T('Approvata (modalità demo)', 'Approved (demo mode)') : T('Approvata dal coordinatore', 'Approved by the coordinator'), kind: 'volunteer' };
    case 'ride.dispatched': return { text: `${T('Volontario avvisato', 'Volunteer notified')}: ${p.volunteerName}`, kind: 'volunteer', detail: p.push === 'sent' ? T('notifica inviata al telefono', 'push sent to phone') : T('notifica simulata', 'simulated notification') };
    case 'ride.accepted': return { text: `${p.volunteerName} ${T('ha accettato', 'accepted')}`, kind: 'good' };
    case 'ride.declined': return { text: `${p.volunteerName} ${T('non può: serve un altro volontario', 'can’t: another volunteer needed')}`, kind: 'warn' };
    case 'attendance.marked': return { text: p.attended ? T('Presente all’appuntamento', 'Attended the appointment') : T('Assente all’appuntamento', 'Missed the appointment'), kind: p.attended ? 'good' : 'warn' };
    case 'call.error': return { text: T('Errore nella chiamata', 'Call error'), kind: 'warn', detail: [p.step, p.reason].filter(Boolean).join(' · ') };
    default: return { text: e.type };
  }
}
