export type Lang = 'en' | 'it';

function initialLang(): Lang {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'en' || q === 'it') return q;
    const s = localStorage.getItem('tci.lang');
    if (s === 'en' || s === 'it') return s;
  } catch { /* storage blocked */ }
  return 'en';
}

let current: Lang = initialLang();
export const getLang = () => current;
export function setLang(l: Lang) {
  current = l;
  document.documentElement.lang = l;
  try { localStorage.setItem('tci.lang', l); } catch { /* ignore */ }
}
document.documentElement.lang = current;

type Vars = Record<string, string | number>;
const fill = (s: string, v?: Vars) => (v ? s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? '')) : s);

const D = {
  tagline: {
    it: 'Chi ha saltato lo screening riceve una telefonata, un appuntamento e qualcuno che l’accompagni.',
    en: 'People who missed their screening get a phone call, an appointment and someone to go with them.',
  },
  live: { it: 'In diretta', en: 'Live' },
  reconnecting: { it: 'Riconnessione…', en: 'Reconnecting…' },
  demoMode: { it: 'Modalità demo', en: 'Demo mode' },
  demoModeTitle: { it: 'Le richieste vengono approvate automaticamente dopo la chiamata', en: 'Requests are approved automatically after the call' },
  importCsv: { it: 'Importa CSV', en: 'Import CSV' },
  resetDemo: { it: 'Ripristina demo', en: 'Reset demo' },
  summary: { it: 'Riepilogo', en: 'Summary' },
  tCalled: { it: 'Chiamati', en: 'Called' },
  tConfirmed: { it: 'Confermati', en: 'Confirmed' },
  tRides: { it: 'Accompagnamenti', en: 'Companions' },
  tAttended: { it: 'Presenze', en: 'Attended' },
  csvErrTitle: { it: 'Alcune righe del CSV non sono state importate.', en: 'Some CSV rows were not imported.' },
  row: { it: 'Riga', en: 'Row' },
  close: { it: 'Chiudi', en: 'Close' },
  footSynthetic: { it: 'Dati sintetici', en: 'Synthetic data' },
  footNonDiag: { it: 'Non diagnostico', en: 'Non-diagnostic' },
  footHuman: { it: 'Un operatore approva ogni azione', en: 'A human approves every action' },
  serverDown: { it: 'Server non raggiungibile: avvia il backend sulla porta 3001', en: 'Server unreachable: start the backend on port 3001' },
  volNotified: { it: '📱 Volontario avvisato: {name}', en: '📱 Volunteer notified: {name}' },
  volAccepted: { it: '✅ {name} ha accettato', en: '✅ {name} accepted' },
  volDeclinedToast: { it: '{name} non può. Serve un altro volontario.', en: '{name} can’t make it. Another volunteer is needed.' },
  guardToast: { it: 'Guard-rail: tema di salute, rinvio al medico', en: 'Guard-rail: health topic, referred to their doctor' },
  imported1: { it: '{n} persona importata', en: '{n} person imported' },
  importedN: { it: '{n} persone importate', en: '{n} people imported' },
  rowsToFix: { it: ', {n} righe da correggere', en: ', {n} rows to fix' },
  importFailed: { it: 'Importazione non riuscita: {msg}', en: 'Import failed: {msg}' },
  sampleLoaded: { it: '{n} persone di esempio caricate', en: '{n} sample people loaded' },
  resetConfirm: { it: 'Ripristinare la demo? Persone, chiamate e accompagnamenti verranno cancellati.', en: 'Reset the demo? People, calls and companions will be deleted.' },
  resetDone: { it: 'Demo ripristinata', en: 'Demo reset' },
  callStarted: { it: 'Chiamata a {name} avviata', en: 'Calling {name}' },
  voiceOffline: { it: 'Modulo voce non attivo: usa la tastiera di prova', en: 'Voice module offline: use the test keypad' },
  callFailed: { it: 'Chiamata non partita: {msg}', en: 'Call failed: {msg}' },
  emptyTitle: { it: 'Nessuna persona in elenco', en: 'No one on the list yet' },
  emptyText: { it: 'Importa il CSV con le persone che non si sono presentate allo screening. Ogni riga diventa una telefonata.', en: 'Import the CSV of people who missed their screening. Every row becomes a phone call.' },
  loadSample: { it: 'Carica i dati di esempio', en: 'Load sample data' },
  toContact: { it: 'Da contattare', en: 'To contact' },
  transportNotChosen: { it: 'Trasporto non ancora scelto', en: 'Transport not chosen yet' },
  callNow: { it: 'Chiama ora', en: 'Call now' },
  selectPerson: { it: 'Seleziona una persona per seguire la chiamata.', en: 'Select a person to follow the call.' },
  detailOf: { it: 'Dettaglio di {name}', en: 'Details for {name}' },
  mrs: { it: 'Sig.ra', en: 'Mrs' },
  mr: { it: 'Sig.', en: 'Mr' },
  fAppointment: { it: 'Appuntamento', en: 'Appointment' },
  fWhere: { it: 'Dove', en: 'Where' },
  fArrival: { it: 'Arrivo', en: 'Getting there' },
  askOnPhone: { it: 'Da chiedere al telefono', en: 'To ask on the call' },
  timeline: { it: 'Cronologia', en: 'Timeline' },
  noCallYet: { it: 'Ancora nessuna chiamata. Premi «Chiama» per iniziare.', en: 'No call yet. Press “Call” to start.' },
  onTheDay: { it: 'Il giorno dell’appuntamento:', en: 'On the day of the appointment:' },
  markPresent: { it: 'Segna presente', en: 'Mark attended' },
  markAbsent: { it: 'Segna assente', en: 'Mark missed' },
  keyNotSent: { it: 'Tasto non inviato: {msg}', en: 'Key not sent: {msg}' },
  testKeypad: { it: 'Tastiera di prova', en: 'Test keypad' },
  keypadHelp: { it: 'Simula i tasti premuti al telefono, se la linea non funziona.', en: 'Simulates phone key presses if the line fails.' },
  keypadAria: { it: 'Tastiera telefonica simulata', en: 'Simulated phone keypad' },
  keypadOffline: { it: 'Modulo voce non attivo. I tasti funzioneranno quando sarà collegato.', en: 'Voice module offline. Keys will work once it is connected.' },
  callName: { it: 'Chiama {name}', en: 'Call {name}' },
  volPhone: { it: 'Telefono del volontario', en: 'Volunteer’s phone' },
  pushApp: { it: 'Volontari di quartiere · ora', en: 'Neighbourhood volunteers · now' },
  accept: { it: 'Accetto', en: 'Accept' },
  decline: { it: 'Non posso', en: 'Can’t' },
  youAccepted: { it: 'Hai accettato. Grazie, {name}!', en: 'You accepted. Thank you, {name}!' },
  youDeclined: { it: 'Hai rifiutato. Il coordinatore chiederà a un altro volontario.', en: 'You declined. The coordinator will ask another volunteer.' },
  phoneIdle: { it: 'Nessuna richiesta. Quando qualcuno chiede di essere accompagnato, la notifica arriva qui e sul telefono del volontario.', en: 'No requests. When someone asks to be accompanied, the notification appears here and on the volunteer’s phone.' },
  ridesTitle: { it: 'Accompagnamenti', en: 'Companions' },
  noRides: { it: 'Nessuna richiesta per ora.', en: 'No requests yet.' },
  pickup: { it: 'ritiro', en: 'pickup' },
  reassign: { it: 'Riassegna', en: 'Reassign' },
  approve: { it: 'Approva', en: 'Approve' },
  autoNote: { it: 'Modalità demo: le richieste partono da sole a fine chiamata.', en: 'Demo mode: requests go out automatically when the call ends.' },
  kWalk: { it: 'A piedi', en: 'On foot' },
  kCar: { it: 'In auto', en: 'By car' },
  kKit: { it: 'Kit a domicilio', en: 'Home test kit' },
  rsPending: { it: 'Da approvare', en: 'Needs approval' },
  rsApproved: { it: 'Approvato', en: 'Approved' },
  rsDispatched: { it: 'Volontario avvisato', en: 'Volunteer notified' },
  rsAccepted: { it: 'Accettato', en: 'Accepted' },
  rsDeclined: { it: 'Rifiutato: riassegna', en: 'Declined: reassign' },
  rsExpired: { it: 'Scaduto', en: 'Expired' },
  langLabel: { it: 'Lingua', en: 'Language' },
} satisfies Record<string, Record<Lang, string>>;

export type Key = keyof typeof D;
export const t = (k: Key, v?: Vars) => fill(D[k][current], v);
/** pick inline: tr({it:'…', en:'…'}) */
export const tr = (o: Record<Lang, string>, v?: Vars) => fill(o[current], v);
export const locale = () => (current === 'it' ? 'it-IT' : 'en-GB');
