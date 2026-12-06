import { CONFIG } from '../config';
import type {
  Booking,
  BookingChannel,
  OutboxMessage,
  Service,
  SessionSummary,
} from '../types';
import { addDays, diffDays, getWeekday, timesOverlap } from './dateUtils';

export interface AnalyticsSummary {
  totalUniqueSessions: number;
  overlapSessionsCount: number;
  overlapRatePct: number;
  saturdaySessionsCount: number;
  saturdayOverlapCount: number;
  saturdayOverlapRatePct: number;
  otherWeekdaySessionsCount: number;
  otherWeekdayOverlapCount: number;
  otherWeekdayOverlapRatePct: number;
  phoneSessionsCount: number;
  phoneOverlapCount: number;
  phoneOverlapRatePct: number;
  digitalInStoreSessionsCount: number;
  digitalInStoreOverlapCount: number;
  digitalInStoreOverlapRatePct: number;

  pastBookingsCount: number;
  pastNoShowCount: number;
  pastNoShowRatePct: number;
  longLeadTotal: number;
  longLeadNoShowCount: number;
  longLeadNoShowRatePct: number;
  shortLeadTotal: number;
  shortLeadNoShowCount: number;
  shortLeadNoShowRatePct: number;

  groupSessionsCount: number;
  groupTotalOfferedSeats: number;
  groupTotalBookedSeats: number;
  groupSeatSharePct: number;
  groupAvgSessionFillPct: number;
  groupByService: {
    service_name: string;
    sessions: number;
    offeredSeats: number;
    bookedSeats: number;
    avgFillPct: number;
  }[];

  upcomingActiveCount: number;
  simulatedCount: number;
  reminder7dCount: number;
  awaitingConfirmationCount: number;
  confirmedUpcomingCount: number;
  autoCancelledCount: number;
  reopenedSeatsCount: number;
}

export function computeAnalytics(
  bookings: Booking[],
  services: Service[]
): AnalyticsSummary {
  const serviceMap = new Map(services.map((s) => [s.service_id, s]));
  const baselineBookings = bookings.filter((b) => !b.simulated);
  const sessionMap = new Map<
    string,
    {
      session_id: string;
      service_id: string;
      staff_id: string;
      room: string;
      booking_date: string;
      start_time: string;
      duration_minutes: number;
      booked_via: BookingChannel;
      count: number;
    }
  >();

  for (const b of baselineBookings) {
    const existing = sessionMap.get(b.session_id);
    if (!existing) {
      sessionMap.set(b.session_id, {
        session_id: b.session_id,
        service_id: b.service_id,
        staff_id: b.staff_id,
        room: b.room,
        booking_date: b.booking_date,
        start_time: b.start_time,
        duration_minutes: b.duration_minutes,
        booked_via: b.booked_via,
        count: 1,
      });
    } else {
      existing.count += 1;
    }
  }

  const sessions = Array.from(sessionMap.values());
  const byDate = new Map<string, typeof sessions>();
  for (const s of sessions) {
    const arr = byDate.get(s.booking_date) ?? [];
    arr.push(s);
    byDate.set(s.booking_date, arr);
  }

  const overlappingIds = new Set<string>();
  for (const daySessions of byDate.values()) {
    for (let i = 0; i < daySessions.length; i++) {
      for (let j = i + 1; j < daySessions.length; j++) {
        const a = daySessions[i];
        const b = daySessions[j];
        if (a.staff_id === b.staff_id || a.room === b.room) {
          if (timesOverlap(a.start_time, a.duration_minutes, b.start_time, b.duration_minutes)) {
            overlappingIds.add(a.session_id);
            overlappingIds.add(b.session_id);
          }
        }
      }
    }
  }

  const satSessions = sessions.filter((s) => getWeekday(s.booking_date) === 'Sat');
  const satOverlaps = satSessions.filter((s) => overlappingIds.has(s.session_id));
  const otherSessions = sessions.filter((s) => getWeekday(s.booking_date) !== 'Sat');
  const otherOverlaps = otherSessions.filter((s) => overlappingIds.has(s.session_id));
  const phoneSessions = sessions.filter((s) => s.booked_via === 'Phone');
  const phoneOverlaps = phoneSessions.filter((s) => overlappingIds.has(s.session_id));
  const digitalSessions = sessions.filter((s) => s.booked_via !== 'Phone');
  const digitalOverlaps = digitalSessions.filter((s) => overlappingIds.has(s.session_id));

  const pastBookings = baselineBookings.filter(
    (b) =>
      b.booking_status === 'Completed' ||
      b.booking_status === 'No-show' ||
      b.booking_status === 'Cancelled'
  );
  const pastNoShows = pastBookings.filter((b) => b.booking_status === 'No-show');
  const longLead = pastBookings.filter((b) => b.lead_days > 14);
  const longLeadNoShows = longLead.filter((b) => b.booking_status === 'No-show');
  const shortLead = pastBookings.filter((b) => b.lead_days <= 14);
  const shortLeadNoShows = shortLead.filter((b) => b.booking_status === 'No-show');

  const groupSessions = sessions.filter(
    (s) => serviceMap.get(s.service_id)?.category === 'Group event'
  );
  let totalOffered = 0;
  let totalBooked = 0;
  let sumFill = 0;
  const bySrv = new Map<
    string,
    { sessions: number; offered: number; booked: number; sumFill: number }
  >();

  for (const gs of groupSessions) {
    const srv = serviceMap.get(gs.service_id)!;
    const cap = srv.capacity_seats;
    totalOffered += cap;
    totalBooked += gs.count;
    const fill = gs.count / cap;
    sumFill += fill;

    const entry = bySrv.get(srv.service_name) ?? {
      sessions: 0,
      offered: 0,
      booked: 0,
      sumFill: 0,
    };
    entry.sessions += 1;
    entry.offered += cap;
    entry.booked += gs.count;
    entry.sumFill += fill;
    bySrv.set(srv.service_name, entry);
  }

  const groupByService = Array.from(bySrv.entries())
    .map(([service_name, val]) => ({
      service_name,
      sessions: val.sessions,
      offeredSeats: val.offered,
      bookedSeats: val.booked,
      avgFillPct: Number(((val.sumFill / val.sessions) * 100).toFixed(1)),
    }))
    .sort((a, b) => a.avgFillPct - b.avgFillPct);

  const upcoming = bookings.filter((b) => b.booking_date >= CONFIG.SNAPSHOT_DATE);
  const upcomingActive = upcoming.filter(
    (b) => b.booking_status !== 'Cancelled' && b.booking_status !== 'Auto-cancelled'
  );
  const autoCancelled = upcoming.filter((b) => b.booking_status === 'Auto-cancelled');

  return {
    totalUniqueSessions: sessions.length,
    overlapSessionsCount: overlappingIds.size,
    overlapRatePct: Number(((overlappingIds.size / sessions.length) * 100).toFixed(1)),
    saturdaySessionsCount: satSessions.length,
    saturdayOverlapCount: satOverlaps.length,
    saturdayOverlapRatePct: Number(((satOverlaps.length / satSessions.length) * 100).toFixed(1)),
    otherWeekdaySessionsCount: otherSessions.length,
    otherWeekdayOverlapCount: otherOverlaps.length,
    otherWeekdayOverlapRatePct: Number(((otherOverlaps.length / otherSessions.length) * 100).toFixed(1)),
    phoneSessionsCount: phoneSessions.length,
    phoneOverlapCount: phoneOverlaps.length,
    phoneOverlapRatePct: Number(((phoneOverlaps.length / phoneSessions.length) * 100).toFixed(1)),
    digitalInStoreSessionsCount: digitalSessions.length,
    digitalInStoreOverlapCount: digitalOverlaps.length,
    digitalInStoreOverlapRatePct: Number(((digitalOverlaps.length / digitalSessions.length) * 100).toFixed(1)),

    pastBookingsCount: pastBookings.length,
    pastNoShowCount: pastNoShows.length,
    pastNoShowRatePct: Number(((pastNoShows.length / pastBookings.length) * 100).toFixed(1)),
    longLeadTotal: longLead.length,
    longLeadNoShowCount: longLeadNoShows.length,
    longLeadNoShowRatePct: Number(((longLeadNoShows.length / longLead.length) * 100).toFixed(1)),
    shortLeadTotal: shortLead.length,
    shortLeadNoShowCount: shortLeadNoShows.length,
    shortLeadNoShowRatePct: Number(((shortLeadNoShows.length / shortLead.length) * 100).toFixed(1)),

    groupSessionsCount: groupSessions.length,
    groupTotalOfferedSeats: totalOffered,
    groupTotalBookedSeats: totalBooked,
    groupSeatSharePct: Number(((totalBooked / totalOffered) * 100).toFixed(1)),
    groupAvgSessionFillPct: Number(((sumFill / groupSessions.length) * 100).toFixed(1)),
    groupByService,

    upcomingActiveCount: upcomingActive.length,
    simulatedCount: bookings.filter((b) => b.simulated).length,
    reminder7dCount: upcoming.filter((b) => b.reminder_7d_sent).length,
    awaitingConfirmationCount: upcoming.filter(
      (b) => b.confirmation_status === 'Awaiting confirmation'
    ).length,
    confirmedUpcomingCount: upcoming.filter((b) => b.confirmation_status === 'Confirmed').length,
    autoCancelledCount: autoCancelled.length,
    reopenedSeatsCount: autoCancelled.length,
  };
}

export function computeSessionSummaries(
  bookings: Booking[],
  services: Service[]
): SessionSummary[] {
  const serviceMap = new Map(services.map((s) => [s.service_id, s]));
  const map = new Map<string, SessionSummary>();

  for (const b of bookings) {
    if (b.booking_date < CONFIG.SNAPSHOT_DATE) continue;
    const srv = serviceMap.get(b.service_id);
    if (!srv) continue;

    let entry = map.get(b.session_id);
    if (!entry) {
      entry = {
        session_id: b.session_id,
        service_id: b.service_id,
        service_name: srv.service_name,
        category: srv.category,
        staff_id: b.staff_id,
        room: b.room,
        booking_date: b.booking_date,
        start_time: b.start_time,
        duration_minutes: b.duration_minutes,
        capacity_seats: srv.capacity_seats,
        active_booked: 0,
        available_seats: srv.capacity_seats,
        auto_cancelled_count: 0,
        cancelled_count: 0,
        has_reopened_slot: false,
      };
      map.set(b.session_id, entry);
    }

    if (b.booking_status === 'Auto-cancelled') {
      entry.auto_cancelled_count += 1;
      entry.has_reopened_slot = true;
    } else if (b.booking_status === 'Cancelled') {
      entry.cancelled_count += 1;
      entry.has_reopened_slot = true;
    } else if (b.booking_status !== 'No-show') {
      entry.active_booked += 1;
    }

    entry.available_seats = Math.max(0, entry.capacity_seats - entry.active_booked);
  }

  return Array.from(map.values()).sort((a, b) => {
    if (a.has_reopened_slot !== b.has_reopened_slot) return a.has_reopened_slot ? -1 : 1;
    return a.booking_date === b.booking_date
      ? a.start_time.localeCompare(b.start_time)
      : a.booking_date.localeCompare(b.booking_date);
  });
}

/**
 * Pure, time-travel safe Requirement 1 & Requirement 2 lifecycle evaluator.
 * Recomputes automated reminders, 48h requests, and 24h auto-cancellations
 * deterministically for any demoDate (stepping forward OR backward).
 */
export function evaluateScheduleLifecycle(
  bookings: Booking[],
  _existingOutbox: OutboxMessage[],
  demoDate: string,
  services: Service[]
): { bookings: Booking[]; outbox: OutboxMessage[] } {
  const serviceMap = new Map(services.map((s) => [s.service_id, s]));
  const outbox: OutboxMessage[] = [];

  const updatedBookings = bookings.map((orig) => {
    if (orig.booking_date < CONFIG.SNAPSHOT_DATE) return orig;
    if (orig.booking_status === 'Completed' || orig.booking_status === 'No-show') return orig;

    const srvName = serviceMap.get(orig.service_id)?.service_name ?? orig.service_id;
    const daysUntil = diffDays(orig.booking_date, demoDate);

    // Start from a clean evaluation of automated fields while preserving user-triggered actions
    const b: Booking = { ...orig };

    // Rule 1A (Codex Decision Log #2 & Test 6): <48h lead time is always auto-confirmed
    if (b.lead_days < CONFIG.AUTO_CONFIRM_LESS_THAN_DAYS) {
      b.confirmation_status = 'Confirmed';
      b.booking_status = 'Confirmed';
      b.auto_confirmed_short_lead = true;
      b.confirmed_date = b.confirmed_date ?? b.created_date;
      b.reminder_7d_sent = false;
      b.auto_cancelled_date = undefined;
      b.reopened_slot = false;
      return b;
    }

    // Preserve manual cancellation if performed on or before demoDate
    if (b.manual_cancelled_date && b.manual_cancelled_date <= demoDate) {
      b.booking_status = 'Cancelled';
      b.confirmation_status = 'Cancelled';
      b.reopened_slot = true;
      outbox.push({
        id: `manualcancel-${b.booking_id}`,
        type: 'manual_cancellation',
        booking_id: b.booking_id,
        session_id: b.session_id,
        service_name: srvName,
        customer_email: b.customer_email,
        event_date: b.booking_date,
        start_time: b.start_time,
        sent_date: b.manual_cancelled_date,
        subject: `Cancelled & seat reopened: ${srvName} (${b.booking_id})`,
        body: `Customer cancelled reservation ${b.booking_id} for ${srvName} on ${b.booking_date} at ${b.start_time}. The seat is now open.`,
        status_label: 'Cancelled',
        simulated: Boolean(b.simulated),
      });
      return b;
    }

    // Preserve manual confirmation if performed on or before demoDate
    const isManuallyConfirmed = Boolean(b.confirmed_date && b.confirmed_date <= demoDate);

    // Reset automated flags before re-evaluating as of demoDate
    b.reminder_7d_sent = false;
    b.confirmation_requested_date = undefined;
    b.confirmation_deadline_date = undefined;
    b.auto_cancelled_date = undefined;
    b.reopened_slot = false;

    if (isManuallyConfirmed) {
      b.booking_status = 'Confirmed';
      b.confirmation_status = 'Confirmed';
    } else {
      b.booking_status = 'Booked';
      b.confirmation_status = 'Pending';
    }

    // Step 1: 7-day reminder
    if (daysUntil <= CONFIG.REMINDER_DAYS_BEFORE) {
      b.reminder_7d_sent = true;
      if (!isManuallyConfirmed && b.confirmation_status === 'Pending') {
        b.confirmation_status = 'Reminder sent';
      }
      const idealRemDate = addDays(b.booking_date, -CONFIG.REMINDER_DAYS_BEFORE);
      const sentDate =
        idealRemDate >= b.created_date && idealRemDate <= demoDate
          ? idealRemDate
          : demoDate;
      outbox.push({
        id: `rem7-${b.booking_id}`,
        type: 'reminder_7d',
        booking_id: b.booking_id,
        session_id: b.session_id,
        service_name: srvName,
        customer_email: b.customer_email,
        event_date: b.booking_date,
        start_time: b.start_time,
        sent_date: sentDate,
        subject: `7-day reminder: ${srvName} on ${b.booking_date} (${b.booking_id})`,
        body: `Reminder for ${b.booking_id} (${srvName}) on ${b.booking_date} at ${b.start_time} in ${b.room}. Confirmation will be requested 48h prior.`,
        status_label: isManuallyConfirmed ? 'Confirmed' : 'Reminder sent',
        simulated: Boolean(b.simulated),
      });
    }

    // Step 2: 48-hour confirmation request
    if (daysUntil <= CONFIG.CONFIRMATION_DAYS_BEFORE) {
      const deadlineDate = addDays(b.booking_date, -CONFIG.AUTO_CANCEL_DAYS_BEFORE);
      const idealReqDate = addDays(b.booking_date, -CONFIG.CONFIRMATION_DAYS_BEFORE);
      const reqDate =
        idealReqDate >= b.created_date && idealReqDate <= demoDate
          ? idealReqDate
          : demoDate;

      b.confirmation_requested_date = reqDate;
      b.confirmation_deadline_date = deadlineDate;

      // Step 3: Past 24h limit -> auto-cancel if still unconfirmed
      if (!isManuallyConfirmed && daysUntil <= CONFIG.AUTO_CANCEL_DAYS_BEFORE) {
        b.booking_status = 'Auto-cancelled';
        b.confirmation_status = 'Auto-cancelled';
        b.auto_cancelled_date = demoDate;
        b.reopened_slot = true;

        outbox.push({
          id: `conf48-${b.booking_id}`,
          type: 'confirmation_request',
          booking_id: b.booking_id,
          session_id: b.session_id,
          service_name: srvName,
          customer_email: b.customer_email,
          event_date: b.booking_date,
          start_time: b.start_time,
          sent_date: reqDate,
          deadline_date: deadlineDate,
          subject: `Action needed: Confirm ${srvName} on ${b.booking_date} (${b.booking_id})`,
          body: `Confirmation window closed on ${deadlineDate} (24h before session). No confirmation was received in time.`,
          status_label: 'Auto-cancelled',
          expired: true,
          simulated: Boolean(b.simulated),
        });

        outbox.push({
          id: `autocancel-${b.booking_id}`,
          type: 'auto_cancellation',
          booking_id: b.booking_id,
          session_id: b.session_id,
          service_name: srvName,
          customer_email: b.customer_email,
          event_date: b.booking_date,
          start_time: b.start_time,
          sent_date: demoDate,
          subject: `Auto-cancelled & seat reopened: ${srvName} (${b.booking_id})`,
          body: `No confirmation was received within 24 hours for ${b.booking_id}. Reservation was auto-cancelled and the seat was reopened.`,
          status_label: 'Auto-cancelled',
          simulated: Boolean(b.simulated),
        });
      } else {
        if (!isManuallyConfirmed) {
          b.confirmation_status = 'Awaiting confirmation';
        }
        outbox.push({
          id: `conf48-${b.booking_id}`,
          type: 'confirmation_request',
          booking_id: b.booking_id,
          session_id: b.session_id,
          service_name: srvName,
          customer_email: b.customer_email,
          event_date: b.booking_date,
          start_time: b.start_time,
          sent_date: reqDate,
          deadline_date: deadlineDate,
          subject: `Action needed: Confirm ${srvName} on ${b.booking_date} (${b.booking_id})`,
          body: `Your ${srvName} session is in 48 hours (${b.booking_date} at ${b.start_time}). Confirm by ${deadlineDate} or your seat will reopen automatically.`,
          status_label: isManuallyConfirmed ? 'Confirmed' : 'Awaiting confirmation',
          expired: false,
          simulated: Boolean(b.simulated),
        });
      }
    }

    if (isManuallyConfirmed && b.confirmed_date) {
      outbox.push({
        id: `receipt-${b.booking_id}`,
        type: 'confirmation_receipt',
        booking_id: b.booking_id,
        session_id: b.session_id,
        service_name: srvName,
        customer_email: b.customer_email,
        event_date: b.booking_date,
        start_time: b.start_time,
        sent_date: b.confirmed_date,
        subject: `Confirmed: ${srvName} on ${b.booking_date} (${b.booking_id})`,
        body: `Confirmed on ${b.confirmed_date}. Your reservation remains active.`,
        status_label: 'Confirmed',
        simulated: Boolean(b.simulated),
      });
    }

    return b;
  });

  // Sort outbox: simulated bookings first, then newest sent_date, then booking_id
  outbox.sort((a, b) => {
    if (a.simulated !== b.simulated) return a.simulated ? -1 : 1;
    if (a.sent_date !== b.sent_date) return b.sent_date.localeCompare(a.sent_date);
    return b.booking_id.localeCompare(a.booking_id);
  });

  return { bookings: updatedBookings, outbox };
}

export function confirmBookingAction(
  bookings: Booking[],
  outbox: OutboxMessage[],
  bookingId: string,
  demoDate: string,
  services: Service[]
): { ok: true; bookings: Booking[]; outbox: OutboxMessage[] } | { ok: false; error: string } {
  const target = bookings.find((b) => b.booking_id === bookingId);
  if (!target) {
    return { ok: false, error: `Booking ${bookingId} was not found.` };
  }

  const daysUntil = diffDays(target.booking_date, demoDate);
  const deadline = target.confirmation_deadline_date ?? addDays(target.booking_date, -1);

  if (
    target.booking_status === 'Auto-cancelled' ||
    daysUntil <= CONFIG.AUTO_CANCEL_DAYS_BEFORE
  ) {
    return {
      ok: false,
      error: `Confirmation blocked for ${bookingId}: the 24-hour confirmation limit expired on ${deadline}. This booking was auto-cancelled and the seat was reopened.`,
    };
  }

  if (target.booking_status === 'Cancelled') {
    return {
      ok: false,
      error: `Confirmation blocked for ${bookingId}: this booking was already cancelled.`,
    };
  }

  const updatedBookings = bookings.map((b) =>
    b.booking_id === bookingId
      ? {
          ...b,
          booking_status: 'Confirmed' as const,
          confirmation_status: 'Confirmed' as const,
          confirmed_date: demoDate,
        }
      : b
  );

  const reEvaluated = evaluateScheduleLifecycle(updatedBookings, outbox, demoDate, services);
  return { ok: true, bookings: reEvaluated.bookings, outbox: reEvaluated.outbox };
}

export function cancelBookingAction(
  bookings: Booking[],
  outbox: OutboxMessage[],
  bookingId: string,
  demoDate: string,
  services: Service[]
): { bookings: Booking[]; outbox: OutboxMessage[] } {
  const updatedBookings = bookings.map((b) =>
    b.booking_id === bookingId
      ? {
          ...b,
          booking_status: 'Cancelled' as const,
          confirmation_status: 'Cancelled' as const,
          manual_cancelled_date: demoDate,
          reopened_slot: true,
        }
      : b
  );

  return evaluateScheduleLifecycle(updatedBookings, outbox, demoDate, services);
}
