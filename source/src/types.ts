export type BookingChannel = 'Phone' | 'Email' | 'In store';

export type BookingStatus =
  | 'Completed'
  | 'No-show'
  | 'Cancelled'
  | 'Booked'
  | 'Confirmed'
  | 'Auto-cancelled';

export type ConfirmationStatus =
  | 'Not applicable'
  | 'Pending'
  | 'Reminder sent'
  | 'Awaiting confirmation'
  | 'Confirmed'
  | 'Cancelled'
  | 'Auto-cancelled';

export interface Booking {
  booking_id: string;
  session_id: string;
  customer_id: string;
  customer_email: string;
  service_id: string;
  staff_id: string;
  room: string;
  booking_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  duration_minutes: number;
  created_date: string; // YYYY-MM-DD
  lead_days: number;
  booked_via: BookingChannel;
  booking_status: BookingStatus;
  confirmation_status: ConfirmationStatus;
  reminder_7d_sent: boolean;
  confirmation_requested_date?: string;
  confirmation_deadline_date?: string;
  confirmed_date?: string;
  manual_cancelled_date?: string;
  auto_cancelled_date?: string;
  auto_confirmed_short_lead?: boolean;
  reopened_slot?: boolean;
  simulated?: boolean;
}

export interface AppointmentOutcome {
  booking_id: string;
  reminder_sent: 'yes' | 'no';
  cancellation_notice_hours: number | null;
  cancellation_reason: string;
  customer_rating: number | null;
}

export interface Service {
  service_id: string;
  service_name: string;
  category: 'Appointment' | 'Group event';
  duration_minutes: number;
  capacity_seats: number;
  price_usd: number;
  eligible_roles: string[];
}

export interface StaffMember {
  staff_id: string;
  staff_name: string;
  staff_role: string;
  work_days: string[];
  shift_start: string;
  shift_end: string;
}

export interface Room {
  room: string;
  capacity_people: number;
  suitable_for: ('Appointment' | 'Group event')[];
}

export interface Customer {
  customer_id: string;
  email: string;
  preferred_genre: string;
  member_tier: 'Standard' | 'Member' | 'Premium';
  join_month: string;
}

export type OutboxMessageType =
  | 'reminder_7d'
  | 'confirmation_request'
  | 'confirmation_receipt'
  | 'auto_cancellation'
  | 'manual_cancellation';

export interface OutboxMessage {
  id: string;
  type: OutboxMessageType;
  booking_id: string;
  session_id: string;
  service_name: string;
  customer_email: string;
  event_date: string;
  start_time: string;
  sent_date: string;
  deadline_date?: string;
  subject: string;
  body: string;
  status_label: ConfirmationStatus;
  expired?: boolean;
  simulated: boolean;
}

export interface SessionSummary {
  session_id: string;
  service_id: string;
  service_name: string;
  category: 'Appointment' | 'Group event';
  staff_id: string;
  room: string;
  booking_date: string;
  start_time: string;
  duration_minutes: number;
  capacity_seats: number;
  active_booked: number;
  available_seats: number;
  auto_cancelled_count: number;
  cancelled_count: number;
  has_reopened_slot: boolean;
}
