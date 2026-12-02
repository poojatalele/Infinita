/**
 * Deterministic call state machine. Pure: no I/O, no clock, no LLM.
 * Shared by the Twilio webhooks and the browser-keypad fallback (/api/sim).
 */
import type { Case, EventType, Transport } from '../core/types.js';
import { italianDateTime } from './italianDate.js';

export type BaseStep = 'gate' | 'offer' | 'alt' | 'transport' | 'consent_walk' | 'consent_car' | 'consent_home';
/** A step plus whether the caller has already failed once on it ("_r" = retry). */
export type Step = BaseStep | `${BaseStep}_r`;

/** One spoken line. `id` set = static prompt (pre-generated file); unset = per-case dynamic text. */
export interface Line { id?: string; text: string; slow?: boolean }
export interface MachineEvent { type: EventType; payload?: Record<string, unknown> }
export interface Result { say: Line[]; events: MachineEvent[]; next?: Step; hangup?: true }

type CaseLike = Pick<Case, 'title' | 'first_name' | 'last_name' | 'centre' | 'slot_at' | 'alt_slot_at'>;

const STEPS: BaseStep[] = ['gate', 'offer', 'alt', 'transport', 'consent_walk', 'consent_car', 'consent_home'];
export function isStep(s: string): s is Step {
  return STEPS.includes(s.replace(/_r$/, '') as BaseStep);
}
const base = (s: Step): BaseStep => s.replace(/_r$/, '') as BaseStep;
const isRetry = (s: Step) => s.endsWith('_r');

const female = (c: CaseLike) => c.title !== 'signor';
const g = (c: CaseLike, f: string, m: string) => (female(c) ? f : m);
const sx = (c: CaseLike) => (female(c) ? 'f' : 'm');

// ---------- Lines ----------
export const STATIC = {
  gate_menu: 'Se è Lei e può parlare in privato, prema uno. Se abbiamo sbagliato numero, prema zero.',
  offer_menu_f: 'Per confermare, prema uno. Per cambiare giorno, prema due. Per essere richiamata da un operatore, prema tre. Per riascoltare, prema nove.',
  offer_menu_m: 'Per confermare, prema uno. Per cambiare giorno, prema due. Per essere richiamato da un operatore, prema tre. Per riascoltare, prema nove.',
  alt_menu_f: 'Per confermare, prema uno. Per essere richiamata da un operatore, prema tre. Per riascoltare, prema nove.',
  alt_menu_m: 'Per confermare, prema uno. Per essere richiamato da un operatore, prema tre. Per riascoltare, prema nove.',
  confirmed: "Perfetto, l'appuntamento è confermato.",
  transport_menu_f: 'Come preferisce arrivare? Se va da sola, prema uno. Se desidera qualcuno che La accompagni a piedi, prema due. Se ha bisogno di un\'auto, prema tre. Se non può uscire di casa, prema quattro.',
  transport_menu_m: 'Come preferisce arrivare? Se va da solo, prema uno. Se desidera qualcuno che La accompagni a piedi, prema due. Se ha bisogno di un\'auto, prema tre. Se non può uscire di casa, prema quattro.',
  bye_alone: "Grazie, Le ricorderemo l'appuntamento il giorno prima. Arrivederci.",
  bye_volunteer: 'Va bene. Un volontario della nostra associazione La accompagnerà. Riceverà una conferma. Grazie e arrivederci.',
  bye_home: 'Va bene. Un operatore La contatterà per trovare insieme la soluzione migliore. Arrivederci.',
  bye_wrong_number: 'Ci scusi per il disturbo. Arrivederci.',
  bye_callback: 'Un operatore La richiamerà. Arrivederci.',
  consent: "Solo per organizzare l'accompagnamento, autorizza l'ASL a condividere il Suo nome e indirizzo con il volontario assegnato dell'associazione? Per autorizzare, prema uno. Per parlare con un operatore, prema due. Il Suo appuntamento resta confermato.",
  bye_no_consent: "Va bene, nessun dato verrà condiviso. Il Suo appuntamento resta confermato. Un operatore La richiamerà per organizzare l'arrivo. Arrivederci.",
  not_understood: 'Mi scusi, non ho capito.',
  health_referral: 'Per informazioni sulla Sua salute, si rivolga al Suo medico. In caso di emergenza, chiami il centododici.',
} as const;
export type StaticId = keyof typeof STATIC;
const s = (id: StaticId, slow = false): Line => (slow ? { id, text: STATIC[id], slow } : { id, text: STATIC[id] });

export function greetingText(c: CaseLike): string {
  return `Buongiorno, questa è una chiamata automatica. Parlo con ${g(c, 'la signora', 'il signor')} ${c.first_name} ${c.last_name}?`;
}
export function offerText(c: CaseLike): string {
  return `Non L'abbiamo ${g(c, 'vista', 'visto')} al Suo ultimo appuntamento di prevenzione, quindi Le abbiamo riservato un nuovo appuntamento: ${italianDateTime(c.slot_at)}, presso ${c.centre}.`;
}
export function altText(c: CaseLike): string {
  return `In alternativa, possiamo offrirLe: ${italianDateTime(c.alt_slot_at)}, presso ${c.centre}.`;
}

/** What the bot says when it enters a step (or repeats it). */
export function prompt(step: Step, c: CaseLike): Line[] {
  const slow = isRetry(step);
  const dyn = (text: string): Line => (slow ? { text, slow } : { text });
  switch (base(step)) {
    case 'gate': return [dyn(greetingText(c)), s('gate_menu', slow)];
    case 'offer': return [dyn(offerText(c)), s(`offer_menu_${sx(c)}`, slow)];
    case 'alt': return [dyn(altText(c)), s(`alt_menu_${sx(c)}`, slow)];
    case 'transport': return [s(`transport_menu_${sx(c)}`, slow)];
    case 'consent_walk': case 'consent_car': case 'consent_home': return [s('consent', slow)];
  }
}

/** All per-case dynamic lines, for pre-generating audio on /api/calls/start. */
export function dynamicLines(c: CaseLike): string[] {
  return [greetingText(c), offerText(c), altText(c)];
}

// ---------- Transitions ----------
const ended: MachineEvent = { type: 'call.ended', payload: { reason: 'completed' } };
const TRANSPORT_KEYS: Record<string, Transport> = { '1': 'alone', '2': 'walk', '3': 'car', '4': 'home' };

function hangup(say: Line[], events: MachineEvent[]): Result {
  return { say, events: [...events, ended], hangup: true };
}
function callback(events: MachineEvent[]): Result {
  return hangup([s('bye_callback')], [...events, { type: 'callback.requested' }]);
}
function goTo(next: Step, c: CaseLike, events: MachineEvent[], before: Line[] = []): Result {
  return { say: [...before, ...prompt(next, c)], events, next };
}

/**
 * @param step current step (the one whose menu the caller just heard)
 * @param key  the digit pressed, or '' for no input / timeout
 */
export function nextStep(step: Step, key: string, c: CaseLike): Result {
  const b = base(step);
  const k = String(key ?? '').trim().slice(0, 1);
  const events: MachineEvent[] = k ? [{ type: 'call.key', payload: { key: k, step: b } }] : [];

  const invalid = (): Result =>
    isRetry(step)
      ? callback(events)
      : goTo(`${b}_r`, c, events, [s('not_understood')]);

  switch (b) {
    case 'gate':
      if (k === '1') return goTo('offer', c, [...events, { type: 'call.identity_confirmed' }]);
      if (k === '0') return hangup([s('bye_wrong_number')], [...events, { type: 'call.wrong_number' }]);
      if (k === '9') return goTo(step, c, events);
      return invalid();

    case 'offer':
      if (k === '1') return goTo('transport', c, [...events, { type: 'slot.confirmed' }], [s('confirmed')]);
      if (k === '2') return goTo('alt', c, events);
      if (k === '3') return callback(events);
      if (k === '9') return goTo(step, c, events);
      return invalid();

    case 'alt':
      if (k === '1') return goTo('transport', c, [...events, { type: 'slot.rescheduled' }], [s('confirmed')]);
      if (k === '2' || k === '3') return callback(events); // no third alternative
      if (k === '9') return goTo(step, c, events);
      return invalid();

    case 'transport': {
      const option = TRANSPORT_KEYS[k];
      if (option === 'alone') return hangup([s('bye_alone')], [...events, { type: 'transport.chosen', payload: { option } }]);
      // Anything that involves a volunteer needs a separate, explicit consent before name/address are shared.
      if (option) return goTo(`consent_${option}` as Step, c, events);
      if (k === '9') return goTo(step, c, events);
      return invalid();
    }

    case 'consent_walk':
    case 'consent_car':
    case 'consent_home': {
      const option = b.slice('consent_'.length) as Transport;
      if (k === '1') {
        return hangup([s(option === 'home' ? 'bye_home' : 'bye_volunteer')],
          [...events, { type: 'transport.chosen', payload: { option, consent: 'share_name_address_v1' } }]);
      }
      if (k === '2') return hangup([s('bye_no_consent')], [...events, { type: 'callback.requested', payload: { reason: 'no_consent_to_share', option } }]);
      if (k === '9') return goTo(step, c, events);
      return invalid();
    }
  }
}

// ---------- Health guard-rail (speech only; keyword match, never an LLM) ----------
const HEALTH_STEMS = ['dolore', 'male', 'sangue', 'medicin', 'sintom', 'emergenz', 'malatt', 'petto', 'febbre'];
/** Returns the matched word, or null. Whole words only: stems must start a word; "male" must be the whole word. */
export function healthTrigger(transcript: string): string | null {
  const words = transcript.toLowerCase().normalize('NFC').split(/[^\p{L}]+/u).filter(Boolean);
  for (const w of words) {
    for (const stem of HEALTH_STEMS) {
      const exact = stem === 'male' || stem === 'petto' || stem === 'sangue';
      if (exact ? w === stem : w.startsWith(stem)) return w;
    }
  }
  return null;
}
export function healthReferral(step: Step, c: CaseLike, trigger: string): Result {
  return {
    say: [s('health_referral'), ...prompt(step, c)],
    events: [{ type: 'guardrail.health_referral', payload: { trigger } }],
    next: step,
  };
}
