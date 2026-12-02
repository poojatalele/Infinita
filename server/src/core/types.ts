export type CaseStatus =
  | 'imported' | 'calling' | 'identity_confirmed'
  | 'confirmed' | 'rescheduled' | 'callback_requested' | 'wrong_number' | 'no_answer'
  | 'ride_pending' | 'ride_dispatched' | 'ride_accepted'
  | 'attended' | 'not_attended';

export type Transport = 'alone' | 'walk' | 'car' | 'home';

export interface Case {
  id: string;
  first_name: string;
  last_name: string;
  title: 'signora' | 'signor';
  phone: string;
  screening: string;
  centre: string;
  slot_at: string;
  alt_slot_at: string;
  address: string;
  status: CaseStatus;
  transport: Transport | null;
  updated_at: string;
}

export type EventType =
  | 'call.started' | 'call.ringing' | 'call.answered' | 'call.key'
  | 'call.identity_confirmed' | 'call.wrong_number'
  | 'slot.confirmed' | 'slot.rescheduled' | 'callback.requested'
  | 'transport.chosen' | 'guardrail.health_referral' | 'call.ended'
  | 'ride.created' | 'ride.approved' | 'ride.dispatched' | 'ride.accepted' | 'ride.declined'
  | 'attendance.marked' | 'call.error';

export interface EventRow {
  id: number;
  case_id: string;
  at: string;
  type: EventType;
  payload: Record<string, unknown>;
}

export type RideKind = 'walk' | 'car' | 'kit';
export type RideStatus = 'pending' | 'approved' | 'dispatched' | 'accepted' | 'declined' | 'expired';

export interface Ride {
  id: string;
  case_id: string;
  kind: RideKind;
  status: RideStatus;
  volunteer_id: string | null;
  pickup_at: string;
  created_at: string;
}

export interface Volunteer {
  id: string;
  name: string;
  phone: string;
  ntfy_topic: string;
  kind: 'student' | 'driver';
  languages: string;
  active: number;
}
