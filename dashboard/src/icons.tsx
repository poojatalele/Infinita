import type { Transport } from './types';

const base = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export function TransportIcon({ t }: { t: Transport }) {
  switch (t) {
    case 'alone': return <svg {...base}><circle cx="12" cy="4.5" r="2" /><path d="M12 7v6l-3 7M12 13l3 7M8.5 10.5h7" /></svg>;
    case 'walk': return <svg {...base}><circle cx="8" cy="4.5" r="2" /><circle cx="16.5" cy="5.5" r="1.7" /><path d="M8 7v6l-2.5 7M8 13l2.5 7M5 10h6M16.5 7.5v5l-2 7.5M16.5 12.5l2 7.5" /></svg>;
    case 'car': return <svg {...base}><path d="M4 16v-4l2-5h12l2 5v4z" /><path d="M4 12h16" /><circle cx="7.5" cy="17" r="1.6" /><circle cx="16.5" cy="17" r="1.6" /></svg>;
    case 'home': return <svg {...base}><path d="M4 11l8-7 8 7v9H4z" /><path d="M10 20v-5h4v5" /></svg>;
  }
}
export const PhoneIcon = () => <svg {...base} width={18} height={18}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" /></svg>;
export const ShieldIcon = () => <svg {...base} width={18} height={18}><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg>;
export const UploadIcon = () => <svg {...base} width={18} height={18}><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></svg>;
