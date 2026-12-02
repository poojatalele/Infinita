export type CaseStatus =
  | 'imported' | 'calling' | 'identity_confirmed'
  | 'confirmed' | 'rescheduled' | 'callback_requested' | 'wrong_number' | 'no_answer'
  | 'ride_pending' | 'ride_dispatched' | 'ride_accepted'
  | 'attended' | 'not_attended';
export type Transport = 'alone' | 'walk' | 'car' | 'home';

export interface Case {
  id: string; first_name: string; last_name: string; title: 'signora' | 'signor';
  phone: string; screening: string; centre: string; slot_at: string; alt_slot_at: string;
  address: string; status: CaseStatus; transport: Transport | null; updated_at: string;
}
export interface CaseEvent { id?: number; case_id: string; at: string; type: string; payload: Record<string, any> }
export interface Ride {
  id: string; case_id: string; kind: 'walk' | 'car' | 'kit';
  status: 'pending' | 'approved' | 'dispatched' | 'accepted' | 'declined' | 'expired';
  volunteer_id: string | null; volunteer_name?: string | null; pickup_at: string; created_at: string;
}
export interface StreamMsg { type: string; caseId: string; at: string; payload: Record<string, any>; case: Case; ride?: Ride; reason?: string }
