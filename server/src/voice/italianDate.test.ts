import { describe, expect, it } from 'vitest';
import { italianDateTime, numberWord } from './italianDate.js';

describe('italianDateTime', () => {
  it.each([
    ['2026-12-10T10:00', 'giovedì 10 dicembre alle dieci'],
    ['2026-12-11T11:00', 'venerdì 11 dicembre alle undici'],
    ['2026-12-09T09:30', 'mercoledì 9 dicembre alle nove e mezza'],
    ['2026-12-10T13:00', "giovedì 10 dicembre alle tredici"],
    ['2026-12-10T01:00', "giovedì 10 dicembre all'una"],
    ['2026-12-10T01:30', "giovedì 10 dicembre all'una e mezza"],
    ['2026-12-10T12:00', 'giovedì 10 dicembre a mezzogiorno'],
    ['2026-12-10T12:30', 'giovedì 10 dicembre a mezzogiorno e mezza'],
    ['2026-12-14T09:15', 'lunedì 14 dicembre alle nove e un quarto'],
    ['2026-12-12T10:45', 'sabato 12 dicembre alle dieci e quarantacinque'],
    ['2026-12-10T16:00', 'giovedì 10 dicembre alle sedici'],
    ['2026-12-01T08:00', 'martedì primo dicembre alle otto'],
    ['2027-01-03T09:00', 'domenica 3 gennaio alle nove'],
  ])('%s → %s', (iso, expected) => {
    expect(italianDateTime(iso)).toBe(expected);
  });

  it('throws on garbage', () => {
    expect(() => italianDateTime('domani')).toThrow();
  });
});

describe('numberWord', () => {
  it.each([[0, 'zero'], [1, 'uno'], [17, 'diciassette'], [21, 'ventuno'], [23, 'ventitré'], [28, 'ventotto'], [40, 'quaranta'], [59, 'cinquantanove']])(
    '%i → %s', (n, w) => expect(numberWord(n)).toBe(w));
});
