import { describe, expect, it } from 'vitest';
import { healthTrigger, nextStep, prompt, type Result, type Step } from './machine.js';

const ROSA: { title: 'signora' | 'signor'; first_name: string; last_name: string; centre: string; slot_at: string; alt_slot_at: string } = { title: 'signora', first_name: 'Rosa', last_name: 'Esposito', centre: 'Centro Demo A, Via Toledo 10', slot_at: '2026-12-10T10:00', alt_slot_at: '2026-12-11T11:00' };
const GENNARO = { ...ROSA, title: 'signor' as const, first_name: 'Gennaro', last_name: 'Russo' };

/** Run a sequence of keys from the gate; returns every result. */
function run(keys: string[], c = ROSA): Result[] {
  let step: Step = 'gate';
  const out: Result[] = [];
  for (const k of keys) {
    const r = nextStep(step, k, c);
    out.push(r);
    if (r.hangup) break;
    step = r.next!;
  }
  return out;
}
const types = (rs: Result[]) => rs.flatMap((r) => r.events.map((e) => e.type)).filter((t) => t !== 'call.key');
const text = (r: Result) => r.say.map((l) => l.text).join(' ');

describe('nextStep', () => {
  it('1 → 1 → 2 → 1: identity, confirm, walk companion, consent to share', () => {
    const rs = run(['1', '1', '2', '1']);
    expect(types(rs)).toEqual(['call.identity_confirmed', 'slot.confirmed', 'transport.chosen', 'call.ended']);
    expect(rs[2].next).toBe('consent_walk');
    expect(text(rs[2])).toContain('autorizza');
    expect(text(rs[2])).toContain('appuntamento resta confermato');
    expect(rs[3].events.find((e) => e.type === 'transport.chosen')!.payload).toEqual({ option: 'walk', consent: 'share_name_address_v1' });
    expect(rs[3].events.at(-1)!.payload).toEqual({ reason: 'completed' });
    expect(rs[3].hangup).toBe(true);
    expect(text(rs[1])).toContain("l'appuntamento è confermato");
    expect(text(rs[3])).toContain('volontario');
  });

  it('refusing consent shares nothing, keeps the appointment, asks for a callback', () => {
    const rs = run(['1', '1', '2', '2']);
    expect(types(rs)).toEqual(['call.identity_confirmed', 'slot.confirmed', 'callback.requested', 'call.ended']);
    expect(rs[3].events.find((e) => e.type === 'callback.requested')!.payload).toEqual({ reason: 'no_consent_to_share', option: 'walk' });
    expect(text(rs[3])).toContain('nessun dato verrà condiviso');
    expect(text(rs[3])).toContain('appuntamento resta confermato');
  });

  it('emits call.key with base step for every press', () => {
    const rs = run(['1', '1', '2']);
    expect(rs.map((r) => r.events[0].payload)).toEqual([
      { key: '1', step: 'gate' }, { key: '1', step: 'offer' }, { key: '2', step: 'transport' },
    ]);
  });

  it('1 → 2 → 1: alternative slot accepted, then transport', () => {
    const rs = run(['1', '2', '1', '1']);
    expect(text(rs[1])).toContain('venerdì 11 dicembre alle undici');
    expect(types(rs)).toEqual(['call.identity_confirmed', 'slot.rescheduled', 'transport.chosen', 'call.ended']);
    expect(text(rs[3])).toContain('giorno prima');
  });

  it('1 → 2 → 2: no third alternative, callback', () => {
    expect(types(run(['1', '2', '2']))).toEqual(['call.identity_confirmed', 'callback.requested', 'call.ended']);
  });

  it('1 → 3: callback, hangs up politely', () => {
    const rs = run(['1', '3']);
    expect(types(rs)).toEqual(['call.identity_confirmed', 'callback.requested', 'call.ended']);
    expect(rs[1].hangup).toBe(true);
    expect(text(rs[1])).toBe('Un operatore La richiamerà. Arrivederci.');
  });

  it('0: wrong number, says nothing about screening', () => {
    const [r] = run(['0']);
    expect(types([r])).toEqual(['call.wrong_number', 'call.ended']);
    expect(r.hangup).toBe(true);
    expect(text(r)).toBe('Ci scusi per il disturbo. Arrivederci.');
  });

  it('gate prompt reveals nothing about the appointment', () => {
    const t = prompt('gate', ROSA).map((l) => l.text).join(' ');
    expect(t).toContain('la signora Rosa Esposito');
    expect(t).not.toMatch(/appuntamento|dicembre|Centro|mammografia/);
  });

  it('invalid key once → slower repeat; twice → callback', () => {
    const first = nextStep('offer', '7', ROSA);
    expect(first.next).toBe('offer_r');
    expect(first.say[0].text).toBe('Mi scusi, non ho capito.');
    expect(first.say.slice(1).every((l) => l.slow)).toBe(true);
    expect(first.events).toEqual([{ type: 'call.key', payload: { key: '7', step: 'offer' } }]);
    const second = nextStep('offer_r', '7', ROSA);
    expect(second.hangup).toBe(true);
    expect(second.events.map((e) => e.type)).toEqual(['call.key', 'callback.requested', 'call.ended']);
  });

  it('timeout counts as a failure but emits no call.key', () => {
    const r = nextStep('gate', '', ROSA);
    expect(r.next).toBe('gate_r');
    expect(r.events).toEqual([]);
    expect(nextStep('gate_r', '', ROSA).events.map((e) => e.type)).toEqual(['callback.requested', 'call.ended']);
  });

  it('invalid then valid recovers', () => {
    expect(types(run(['5', '1', '1', '3', '1']))).toEqual(['call.identity_confirmed', 'slot.confirmed', 'transport.chosen', 'call.ended']);
  });

  it('9 repeats the current step without counting a failure', () => {
    const r = nextStep('offer_r', '9', ROSA);
    expect(r.next).toBe('offer_r');
    expect(r.hangup).toBeUndefined();
    expect(text(r)).toContain('giovedì 10 dicembre alle dieci');
  });

  it('transport options map 1–4', () => {
    for (const [k, option] of [['1', 'alone'], ['2', 'walk'], ['3', 'car'], ['4', 'home']]) {
      const r = nextStep('transport', k, ROSA);
      if (option === 'alone') {
        expect(r.events.find((e) => e.type === 'transport.chosen')!.payload).toEqual({ option });
        expect(r.hangup).toBe(true);
      } else {
        expect(r.next).toBe(`consent_${option}`);
        expect(r.events.some((e) => e.type === 'transport.chosen')).toBe(false); // nothing created before consent
        const r2 = nextStep(r.next!, '1', ROSA);
        expect(r2.events.find((e) => e.type === 'transport.chosen')!.payload).toEqual({ option, consent: 'share_name_address_v1' });
        expect(r2.hangup).toBe(true);
      }
    }
  });

  it('signora/signor grammar', () => {
    const f = [...run(['1'])[0].say, ...run(['1', '1'])[1].say].map((l) => l.text).join(' ');
    const m = [...run(['1'], GENNARO)[0].say, ...run(['1', '1'], GENNARO)[1].say].map((l) => l.text).join(' ');
    expect(prompt('gate', GENNARO)[0].text).toContain('il signor Gennaro Russo');
    expect(f).toContain('vista');
    expect(f).toContain('richiamata');
    expect(f).toContain('da sola');
    expect(m).toContain('visto');
    expect(m).toContain('richiamato');
    expect(m).toContain('da solo');
    expect(m).not.toMatch(/richiamata|da sola|vista/);
  });
});

describe('healthTrigger', () => {
  it('matches keywords as whole words / stems', () => {
    expect(healthTrigger('ho un dolore al petto')).toBe('dolore');
    expect(healthTrigger('mi sento male')).toBe('male');
    expect(healthTrigger('Medicine?')).toBe('medicine');
    expect(healthTrigger('emergenza')).toBe('emergenza');
  });
  it('ignores near-misses', () => {
    expect(healthTrigger('tu')).toBeNull();
    expect(healthTrigger('due')).toBeNull();
    expect(healthTrigger('malefico animale')).toBeNull();
    expect(healthTrigger('sì, va bene')).toBeNull();
  });
});
