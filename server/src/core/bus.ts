import { EventEmitter } from 'node:events';
export const bus = new EventEmitter();
bus.setMaxListeners(100);
export interface BusMessage { type: string; caseId: string; at: string; payload: Record<string, unknown>; case: unknown; ride?: unknown }
