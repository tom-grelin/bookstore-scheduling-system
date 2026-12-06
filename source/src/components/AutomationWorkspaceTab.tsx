import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Mail,
  RefreshCw,
  User,
} from 'lucide-react';
import { CONFIG } from '../config';
import type {
  Booking,
  BookingChannel,
  Customer,
  OutboxMessage,
  Room,
  Service,
  SessionSummary,
  StaffMember,
} from '../types';
import type { AnalyticsSummary } from '../utils/schedulingEngine';
import { addDays, diffDays, getWeekday, timesOverlap, toMinutes } from '../utils/dateUtils';

interface AutomationWorkspaceTabProps {
  demoDate: string;
  onChangeDemoDate: (nextDate: string) => void;
  onRunLifecycleCheck: () => void;
  bookings: Booking[];
  outbox: OutboxMessage[];
  sessionSummaries: SessionSummary[];
  analytics: AnalyticsSummary;
  services: Service[];
  staff: StaffMember[];
  rooms: Room[];
  customers: Customer[];
  onCreateSimulatedBooking: (input: {
    mode: 'group' | 'appointment';
    sessionId?: string;
    serviceId: string;
    staffId: string;
    room: string;
    bookingDate: string;
    startTime: string;
    customerId: string;
    bookedVia: BookingChannel;
  }) => { ok: true; message: string } | { ok: false; error: string };
  onConfirmFromOutbox: (bookingId: string) => { ok: true; message: string } | { ok: false; error: string };
  onCancelFromOutbox: (bookingId: string) => void;
}

type PerspectiveView = 'split' | 'staff' | 'client';
type OutboxFilter = 'all' | 'simulated' | 'confirmation_request' | 'auto_cancellation';
type SessionFilter = 'all' | 'reopened' | 'group';

const CANDIDATE_TIMES = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
  '17:30',
  '18:00',
] as const;

interface SlotAvailability {
  time: string;
  available: boolean;
  reason?: string;
}

function checkAppointmentSlot(
  date: string,
  time: string,
  service: Service,
  staffMember: StaffMember,
  room: Room,
  bookings: Booking[]
): SlotAvailability {
  if (!service.eligible_roles.includes(staffMember.staff_role)) {
    return { time, available: false, reason: 'Ineligible role' };
  }
  const weekday = getWeekday(date);
  if (!staffMember.work_days.includes(weekday)) {
    return { time, available: false, reason: `Off shift (${weekday})` };
  }
  if (!room.suitable_for.includes('Appointment')) {
    return { time, available: false, reason: 'Group events only' };
  }
  const startM = toMinutes(time);
  const endM = startM + service.duration_minutes;
  if (startM < toMinutes(staffMember.shift_start) || endM > toMinutes(staffMember.shift_end)) {
    return { time, available: false, reason: 'Outside shift' };
  }

  for (const b of bookings) {
    if (b.booking_date !== date) continue;
    if (b.booking_status === 'Cancelled' || b.booking_status === 'Auto-cancelled') continue;
    if (!timesOverlap(b.start_time, b.duration_minutes, time, service.duration_minutes)) continue;

    if (b.staff_id === staffMember.staff_id) {
      return { time, available: false, reason: `Staff booked (${b.booking_id})` };
    }
    if (b.room === room.room) {
      return { time, available: false, reason: `Room booked (${b.booking_id})` };
    }
  }

  return { time, available: true };
}

export const AutomationWorkspaceTab: React.FC<AutomationWorkspaceTabProps> = ({
  demoDate,
  onChangeDemoDate,
  onRunLifecycleCheck,
  bookings,
  outbox,
  sessionSummaries,
  analytics,
  services,
  staff,
  rooms,
  customers,
  onCreateSimulatedBooking,
  onConfirmFromOutbox,
  onCancelFromOutbox,
}) => {
  const readingClubNov10 = useMemo(
    () =>
      sessionSummaries.find(
        (s) => s.service_name === 'Reading club' && s.booking_date === '2026-11-10'
      ) ?? sessionSummaries.find((s) => s.category === 'Group event'),
    [sessionSummaries]
  );

  const [perspective, setPerspective] = useState<PerspectiveView>('split');
  const [mode, setMode] = useState<'group' | 'appointment'>('group');
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    readingClubNov10?.session_id ?? ''
  );

  const apptServices = useMemo(
    () => services.filter((s) => s.category === 'Appointment'),
    [services]
  );
  const [apptServiceId, setApptServiceId] = useState<string>('SRV-03');
  const [apptDate, setApptDate] = useState<string>(addDays(demoDate, 1));
  const [apptTime, setApptTime] = useState<string>('14:00');
  const [apptRoom, setApptRoom] = useState<string>('Study Nook A');
  const [apptStaffId, setApptStaffId] = useState<string>('STF-03');

  const [customerId, setCustomerId] = useState<string>(customers[0]?.customer_id ?? 'CUST-0001');
  const [bookedVia, setBookedVia] = useState<BookingChannel>('Phone');

  const [outboxFilter, setOutboxFilter] = useState<OutboxFilter>('all');
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>('all');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );

  // Ensure appointment date stays on or after demoDate
  useEffect(() => {
    if (apptDate < demoDate) {
      setApptDate(addDays(demoDate, 1));
    }
  }, [demoDate, apptDate]);

  const activeService = useMemo(
    () => apptServices.find((s) => s.service_id === apptServiceId) ?? apptServices[0],
    [apptServices, apptServiceId]
  );

  const apptRoomsList = useMemo(
    () => rooms.filter((r) => r.suitable_for.includes('Appointment')),
    [rooms]
  );

  // Compute availability for every staff member on (activeService, apptDate)
  const staffOptions = useMemo(() => {
    const wd = getWeekday(apptDate);
    return staff.map((st) => {
      if (!activeService.eligible_roles.includes(st.staff_role)) {
        return {
          staff: st,
          available: false,
          openSlotsCount: 0,
          reason: `Ineligible role (${st.staff_role})`,
        };
      }
      if (!st.work_days.includes(wd)) {
        return {
          staff: st,
          available: false,
          openSlotsCount: 0,
          reason: `Off shift on ${wd}`,
        };
      }
      let bestOpen = 0;
      for (const rm of apptRoomsList) {
        const count = CANDIDATE_TIMES.filter(
          (t) => checkAppointmentSlot(apptDate, t, activeService, st, rm, bookings).available
        ).length;
        if (count > bestOpen) bestOpen = count;
      }
      if (bestOpen === 0) {
        return {
          staff: st,
          available: false,
          openSlotsCount: 0,
          reason: 'Fully booked',
        };
      }
      return {
        staff: st,
        available: true,
        openSlotsCount: bestOpen,
        reason: `${bestOpen} open slot(s)`,
      };
    });
  }, [staff, activeService, apptDate, apptRoomsList, bookings]);

  // Auto-switch to an available staff member if the current one becomes unavailable
  useEffect(() => {
    const current = staffOptions.find((o) => o.staff.staff_id === apptStaffId);
    if (!current || !current.available) {
      const firstValid = staffOptions.find((o) => o.available);
      if (firstValid) setApptStaffId(firstValid.staff.staff_id);
    }
  }, [staffOptions, apptStaffId]);

  const activeStaff = useMemo(
    () => staff.find((st) => st.staff_id === apptStaffId) ?? staff[0],
    [staff, apptStaffId]
  );

  // Compute availability for EVERY room on (activeService, apptDate, activeStaff)
  const roomOptions = useMemo(() => {
    return rooms.map((rm) => {
      if (!rm.suitable_for.includes('Appointment')) {
        return {
          room: rm,
          available: false,
          openSlotsCount: 0,
          reason: 'Group events only',
        };
      }
      const openSlotsCount = CANDIDATE_TIMES.filter(
        (t) => checkAppointmentSlot(apptDate, t, activeService, activeStaff, rm, bookings).available
      ).length;
      if (openSlotsCount === 0) {
        return {
          room: rm,
          available: false,
          openSlotsCount: 0,
          reason: 'No open times',
        };
      }
      return {
        room: rm,
        available: true,
        openSlotsCount,
        reason: `${openSlotsCount} open slot(s)`,
      };
    });
  }, [rooms, apptDate, activeService, activeStaff, bookings]);

  // Auto-switch to an available room if the current one becomes unavailable
  useEffect(() => {
    const current = roomOptions.find((o) => o.room.room === apptRoom);
    if (!current || !current.available) {
      const firstValid = roomOptions.find((o) => o.available);
      if (firstValid) setApptRoom(firstValid.room.room);
    }
  }, [roomOptions, apptRoom]);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.room === apptRoom) ?? apptRoomsList[0],
    [rooms, apptRoom, apptRoomsList]
  );

  // Compute availability for every 30-minute time slot
  const timeSlots = useMemo(() => {
    return CANDIDATE_TIMES.map((t) =>
      checkAppointmentSlot(apptDate, t, activeService, activeStaff, activeRoom, bookings)
    );
  }, [apptDate, activeService, activeStaff, activeRoom, bookings]);

  // Auto-snap to first available time slot if current time is unavailable
  useEffect(() => {
    const current = timeSlots.find((s) => s.time === apptTime);
    if (!current || !current.available) {
      const firstOpen = timeSlots.find((s) => s.available);
      if (firstOpen) setApptTime(firstOpen.time);
    }
  }, [timeSlots, apptTime]);

  const hasAnyAvailableApptSlot = useMemo(
    () => timeSlots.some((s) => s.available),
    [timeSlots]
  );

  const upcomingGroupSessions = useMemo(
    () => sessionSummaries.filter((s) => s.category === 'Group event'),
    [sessionSummaries]
  );

  const activeSelectedSession = useMemo(
    () =>
      upcomingGroupSessions.find((s) => s.session_id === selectedSessionId) ??
      upcomingGroupSessions[0],
    [upcomingGroupSessions, selectedSessionId]
  );

  const previewBookingDate =
    mode === 'group' ? activeSelectedSession?.booking_date ?? demoDate : apptDate;
  const previewLeadDays = diffDays(previewBookingDate, demoDate);

  const canSubmit =
    previewLeadDays >= 0 &&
    (mode === 'group'
      ? Boolean(activeSelectedSession && activeSelectedSession.available_seats > 0)
      : hasAnyAvailableApptSlot &&
        Boolean(timeSlots.find((t) => t.time === apptTime && t.available)));

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'group') {
      if (!activeSelectedSession) {
        setFeedback({ kind: 'error', text: 'Select an upcoming group event session.' });
        return;
      }
      const res = onCreateSimulatedBooking({
        mode: 'group',
        sessionId: activeSelectedSession.session_id,
        serviceId: activeSelectedSession.service_id,
        staffId: activeSelectedSession.staff_id,
        room: activeSelectedSession.room,
        bookingDate: activeSelectedSession.booking_date,
        startTime: activeSelectedSession.start_time,
        customerId,
        bookedVia,
      });
      setFeedback(
        res.ok ? { kind: 'success', text: res.message } : { kind: 'error', text: res.error }
      );
    } else {
      const res = onCreateSimulatedBooking({
        mode: 'appointment',
        serviceId: apptServiceId,
        staffId: apptStaffId,
        room: apptRoom,
        bookingDate: apptDate,
        startTime: apptTime,
        customerId,
        bookedVia,
      });
      setFeedback(
        res.ok ? { kind: 'success', text: res.message } : { kind: 'error', text: res.error }
      );
    }
  };

  const handleBookOpenSeat = (ses: SessionSummary) => {
    if (ses.category === 'Group event') {
      setMode('group');
      setSelectedSessionId(ses.session_id);
    } else {
      setMode('appointment');
      setApptServiceId(ses.service_id);
      setApptStaffId(ses.staff_id);
      setApptRoom(ses.room);
      setApptDate(ses.booking_date);
      setApptTime(ses.start_time);
    }
    setFeedback({
      kind: 'success',
      text: `Loaded ${ses.service_name} on ${ses.booking_date} at ${ses.start_time} (${ses.available_seats} open seat). Submit the booking form to reserve.`,
    });
  };

  const filteredOutbox = useMemo(() => {
    return outbox.filter((msg) => {
      if (outboxFilter === 'simulated') return msg.simulated;
      if (outboxFilter === 'confirmation_request') return msg.type === 'confirmation_request';
      if (outboxFilter === 'auto_cancellation')
        return msg.type === 'auto_cancellation' || msg.type === 'manual_cancellation';
      return true;
    });
  }, [outbox, outboxFilter]);

  const filteredSessions = useMemo(() => {
    return sessionSummaries.filter((ses) => {
      if (sessionFilter === 'reopened') return ses.has_reopened_slot;
      if (sessionFilter === 'group') return ses.category === 'Group event';
      return true;
    });
  }, [sessionSummaries, sessionFilter]);

  const simulatedBookings = useMemo(
    () =>
      bookings
        .filter((b) => b.simulated)
        .sort((a, b) => b.booking_id.localeCompare(a.booking_id)),
    [bookings]
  );

  const timelineSteps = [
    { date: CONFIG.SNAPSHOT_DATE, label: 'Oct 31 · Snapshot' },
    { date: '2026-11-03', label: 'Nov 3 · 7d Reminder' },
    { date: '2026-11-08', label: 'Nov 8 · 48h Confirm' },
    { date: '2026-11-09', label: 'Nov 9 · Past 24h Limit' },
  ];

  const showStaffColumn = perspective === 'split' || perspective === 'staff';
  const showClientColumn = perspective === 'split' || perspective === 'client';

  return (
    <div className="space-y-6">
      {/* Prototype Simulation Controller + Perspective Switcher */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-teal-800">
              Interactive Proof-of-Concept · Simulated Locally (No Real Emails Sent)
            </p>
            <h1 className="text-2xl font-semibold text-slate-900">
              Reminders, Confirmations &amp; Seat Availability
            </h1>
            <p className="text-xs text-slate-600">
              Demonstrates how staff scheduling and customer confirmations stay synchronized without manual spreadsheets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-md px-3 py-1.5">
              <CalendarClock className="w-4 h-4 text-teal-800 shrink-0" />
              <label htmlFor="demo-date-input" className="text-xs font-medium text-slate-600">
                Simulated today:
              </label>
              <input
                id="demo-date-input"
                type="date"
                value={demoDate}
                min={CONFIG.SNAPSHOT_DATE}
                onChange={(e) => {
                  if (e.target.value) {
                    setFeedback(null);
                    onChangeDemoDate(e.target.value);
                  }
                }}
                className="text-sm font-mono font-semibold text-slate-900 bg-transparent focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                onRunLifecycleCheck();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-teal-800 hover:bg-teal-900 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Evaluate rules
            </button>
          </div>
        </div>

        {/* Timeline + Perspective Switcher Row */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 mr-1">Demo timeline:</span>
            {timelineSteps.map((step) => {
              const active = demoDate === step.date;
              return (
                <button
                  key={step.date}
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    onChangeDemoDate(step.date);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-teal-800 text-white border-teal-800'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {step.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                onChangeDemoDate(addDays(demoDate, 1));
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              +1 day
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-500">View:</span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              {(
                [
                  ['split', 'Staff + Client'],
                  ['staff', 'Staff View'],
                  ['client', 'Client View'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPerspective(val)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    perspective === val
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Inline Feedback Banner */}
      {feedback && (
        <div
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-start justify-between gap-4 rounded-lg border px-4 py-3 text-sm ${
            feedback.kind === 'error'
              ? 'bg-red-50 border-red-300 text-red-900'
              : 'bg-emerald-50 border-emerald-300 text-emerald-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.kind === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-red-700 mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Compact 4-Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-xs text-slate-500">7d Reminders Triggered</p>
          <p className="mt-0.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {analytics.reminder7dCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-xs text-slate-500">Awaiting Confirmation</p>
          <p className="mt-0.5 text-2xl font-semibold text-amber-700 font-mono tabular-nums">
            {analytics.awaitingConfirmationCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-xs text-slate-500">Confirmed</p>
          <p className="mt-0.5 text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
            {analytics.confirmedUpcomingCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-xs text-slate-500">Auto-Cancelled &amp; Reopened</p>
          <p className="mt-0.5 text-2xl font-semibold text-red-700 font-mono tabular-nums">
            {analytics.autoCancelledCount}
          </p>
        </div>
      </div>

      {/* Main Split / Single Workspace */}
      <div
        className={`grid grid-cols-1 gap-6 items-start ${
          perspective === 'split' ? 'xl:grid-cols-12' : ''
        }`}
      >
        {/* STAFF VIEW COLUMN */}
        {showStaffColumn && (
          <div className={`${perspective === 'split' ? 'xl:col-span-7' : ''} space-y-6`}>
            {/* Staff / Client Booking Form */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-800">
                    <Briefcase className="w-3.5 h-3.5 shrink-0" />
                    <span>Staff View (Counter) &amp; Client Booking Form</span>
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                    Create Booking (Unavailable Options Greyed Out)
                  </h2>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0">
                  <button
                    type="button"
                    onClick={() => setMode('group')}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      mode === 'group'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Group Event
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('appointment')}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      mode === 'appointment'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    1-to-1 Appointment
                  </button>
                </div>
              </div>

              {/* 1-Click Scenario Presets */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500">Demo presets:</span>
                <button
                  type="button"
                  onClick={() => {
                    setMode('group');
                    if (readingClubNov10) setSelectedSessionId(readingClubNov10.session_id);
                    setFeedback(null);
                  }}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded transition-colors cursor-pointer"
                >
                  Reading club · Nov 10 (10d lead)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('appointment');
                    setApptServiceId('SRV-03');
                    setApptDate(addDays(demoDate, 1));
                    setFeedback(null);
                  }}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded transition-colors cursor-pointer"
                >
                  Tomorrow · &lt;48h auto-confirm
                </button>
              </div>

              <form onSubmit={handleBookingSubmit} className="space-y-4">
                {mode === 'group' ? (
                  <div>
                    <label
                      htmlFor="group-session-select"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Upcoming Group Event Session (full sessions automatically disabled)
                    </label>
                    <select
                      id="group-session-select"
                      value={activeSelectedSession?.session_id ?? ''}
                      onChange={(e) => setSelectedSessionId(e.target.value)}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                    >
                      {upcomingGroupSessions.map((ses) => {
                        const isFull = ses.available_seats <= 0;
                        return (
                          <option
                            key={ses.session_id}
                            value={ses.session_id}
                            disabled={isFull}
                            className={isFull ? 'text-slate-400 bg-slate-100' : ''}
                          >
                            {ses.booking_date} {ses.start_time} · {ses.service_name} —{' '}
                            {isFull
                              ? 'Full (0 seats open)'
                              : `${ses.available_seats}/${ses.capacity_seats} seats open`}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="appt-service"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          1. Service
                        </label>
                        <select
                          id="appt-service"
                          value={apptServiceId}
                          onChange={(e) => setApptServiceId(e.target.value)}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                        >
                          {apptServices.map((s) => (
                            <option key={s.service_id} value={s.service_id}>
                              {s.service_name} ({s.duration_minutes} min)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="appt-date"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          2. Date ({getWeekday(apptDate)})
                        </label>
                        <input
                          id="appt-date"
                          type="date"
                          value={apptDate}
                          min={demoDate}
                          onChange={(e) => setApptDate(e.target.value)}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="appt-staff"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          3. Staff (ineligible / off-shift greyed out)
                        </label>
                        <select
                          id="appt-staff"
                          value={apptStaffId}
                          onChange={(e) => setApptStaffId(e.target.value)}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                        >
                          {staffOptions.map((opt) => (
                            <option
                              key={opt.staff.staff_id}
                              value={opt.staff.staff_id}
                              disabled={!opt.available}
                              className={!opt.available ? 'text-slate-400 bg-slate-100' : ''}
                            >
                              {opt.staff.staff_name} ({opt.staff.staff_role}) —{' '}
                              {opt.available ? opt.reason : `Unavailable: ${opt.reason}`}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="appt-room"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          4. Room (unsuitable / full greyed out)
                        </label>
                        <select
                          id="appt-room"
                          value={apptRoom}
                          onChange={(e) => setApptRoom(e.target.value)}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                        >
                          {roomOptions.map((opt) => (
                            <option
                              key={opt.room.room}
                              value={opt.room.room}
                              disabled={!opt.available}
                              className={!opt.available ? 'text-slate-400 bg-slate-100' : ''}
                            >
                              {opt.room.room} —{' '}
                              {opt.available ? opt.reason : `Unavailable: ${opt.reason}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Interactive Time Slot Grid with unavailable times greyed out */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-700">
                          5. Select Available Time Slot ({activeStaff.shift_start}–{activeStaff.shift_end} shift)
                        </span>
                        <span className="text-xs text-slate-500">
                          Greyed out = off shift or already booked
                        </span>
                      </div>

                      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-1.5">
                        {timeSlots.map((slot) => {
                          const isSelected = slot.available && apptTime === slot.time;
                          return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={!slot.available}
                              title={slot.available ? `Available at ${slot.time}` : slot.reason}
                              onClick={() => setApptTime(slot.time)}
                              className={`px-2 py-1.5 text-xs font-mono rounded border transition-colors whitespace-nowrap ${
                                isSelected
                                  ? 'bg-teal-800 text-white border-teal-800 font-semibold cursor-pointer'
                                  : slot.available
                                    ? 'bg-white text-slate-800 border-slate-300 hover:border-teal-700 hover:text-teal-900 cursor-pointer'
                                    : 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed opacity-65'
                              }`}
                            >
                              {slot.time}
                            </button>
                          );
                        })}
                      </div>

                      {!hasAnyAvailableApptSlot && (
                        <p className="text-xs text-red-700 font-medium">
                          No open time slots remain for {activeStaff.staff_name} in {activeRoom.room} on {apptDate}. Choose another date, staff member, or room.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label
                      htmlFor="booking-customer"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Customer Profile (Synthetic)
                    </label>
                    <select
                      id="booking-customer"
                      value={customerId}
                      onChange={(e) => setCustomerId(e.target.value)}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                    >
                      {customers.slice(0, 20).map((c) => (
                        <option key={c.customer_id} value={c.customer_id}>
                          {c.email}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="booking-channel"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Booking Channel
                    </label>
                    <select
                      id="booking-channel"
                      value={bookedVia}
                      onChange={(e) => setBookedVia(e.target.value as BookingChannel)}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                    >
                      <option value="Phone">Phone (Staff entry)</option>
                      <option value="In store">In store (Staff entry)</option>
                      <option value="Email">Email / Online</option>
                    </select>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Lead time from simulated today:{' '}
                    <strong className="font-mono tabular-nums">{previewLeadDays}d</strong>
                  </span>
                  {previewLeadDays >= 0 && previewLeadDays < CONFIG.AUTO_CONFIRM_LESS_THAN_DAYS ? (
                    <span className="font-medium text-emerald-700">
                      Rule: &lt;48h lead time · Auto-confirmed immediately
                    </span>
                  ) : previewLeadDays >= CONFIG.AUTO_CONFIRM_LESS_THAN_DAYS ? (
                    <span className="font-medium text-teal-800">
                      Rule: 7d reminder + 48h confirmation required
                    </span>
                  ) : (
                    <span className="font-medium text-red-700">Date is before simulated today</span>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className="px-4 py-2 text-sm font-medium text-white bg-teal-800 hover:bg-teal-900 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Create simulated booking
                  </button>
                </div>
              </form>

              {/* Simulated Bookings Tracker with Lifecycle Progress */}
              {simulatedBookings.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <h3 className="text-xs font-semibold text-slate-700">
                    Staff Tracker · Simulated Bookings ({simulatedBookings.length})
                  </h3>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                    {simulatedBookings.map((b) => {
                      const srvName =
                        services.find((s) => s.service_id === b.service_id)?.service_name ??
                        b.service_id;
                      const step7d = b.reminder_7d_sent || b.auto_confirmed_short_lead;
                      const step48h =
                        Boolean(b.confirmation_requested_date) || b.auto_confirmed_short_lead;
                      const stepFinal =
                        b.confirmation_status === 'Confirmed'
                          ? 'Confirmed'
                          : b.confirmation_status === 'Auto-cancelled'
                            ? 'Auto-cancelled'
                            : b.confirmation_status === 'Cancelled'
                              ? 'Cancelled'
                              : 'Pending';

                      return (
                        <div key={b.booking_id} className="px-3 py-2.5 space-y-1.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-slate-800">
                              <strong className="font-mono text-slate-900">{b.booking_id}</strong> ·{' '}
                              {srvName} ·{' '}
                              <span className="font-mono">
                                {b.booking_date} {b.start_time}
                              </span>
                            </span>
                            <span
                              className={`font-semibold ${
                                b.confirmation_status === 'Confirmed'
                                  ? 'text-emerald-700'
                                  : b.confirmation_status === 'Awaiting confirmation'
                                    ? 'text-amber-700'
                                    : b.confirmation_status === 'Auto-cancelled' ||
                                        b.confirmation_status === 'Cancelled'
                                      ? 'text-red-700'
                                      : 'text-slate-700'
                              }`}
                            >
                              {b.confirmation_status}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            <span className={step7d ? 'text-teal-800 font-medium' : ''}>
                              1. 7d Reminder {step7d ? '✓' : '—'}
                            </span>
                            <span aria-hidden="true">→</span>
                            <span className={step48h ? 'text-teal-800 font-medium' : ''}>
                              2. 48h Request {step48h ? '✓' : '—'}
                            </span>
                            <span aria-hidden="true">→</span>
                            <span
                              className={
                                stepFinal === 'Confirmed'
                                  ? 'text-emerald-700 font-semibold'
                                  : stepFinal === 'Auto-cancelled' || stepFinal === 'Cancelled'
                                    ? 'text-red-700 font-semibold'
                                    : ''
                              }
                            >
                              3. Outcome: {stepFinal}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Staff View: Seat Availability & Reopened Slots */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-800">
                    <Briefcase className="w-3.5 h-3.5 shrink-0" />
                    <span>Staff View · Operations Dashboard</span>
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                    Seat Availability &amp; Reopened Slots
                  </h2>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                  {(
                    [
                      ['all', 'All'],
                      ['reopened', 'Reopened Only'],
                      ['group', 'Group Events'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSessionFilter(val)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        sessionFilter === val
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">Service</th>
                      <th className="py-2 pr-3 font-medium">Date &amp; Time</th>
                      <th className="py-2 pr-3 font-medium">Room</th>
                      <th className="py-2 pr-3 font-medium text-right">Booked / Cap</th>
                      <th className="py-2 pr-3 font-medium text-right">Open Seats</th>
                      <th className="py-2 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSessions.slice(0, 15).map((ses) => {
                      const reopenedCount = ses.auto_cancelled_count + ses.cancelled_count;
                      return (
                        <tr key={ses.session_id} className="hover:bg-slate-50">
                          <td className="py-2.5 pr-3 text-slate-900 font-medium whitespace-nowrap">
                            {ses.service_name}
                            {reopenedCount > 0 && (
                              <span className="ml-1.5 text-teal-800 font-semibold">
                                · +{reopenedCount} reopened
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                            {ses.booking_date} {ses.start_time}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">
                            {ses.room}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-700">
                            {ses.active_booked} / {ses.capacity_seats}
                          </td>
                          <td
                            className={`py-2.5 pr-3 text-right font-mono tabular-nums font-semibold ${
                              ses.available_seats > 0 ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {ses.available_seats}
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap">
                            {ses.available_seats > 0 ? (
                              <button
                                type="button"
                                onClick={() => handleBookOpenSeat(ses)}
                                className="text-teal-800 hover:text-teal-950 font-medium underline cursor-pointer"
                              >
                                Book seat
                              </button>
                            ) : (
                              <span className="text-slate-400">Full</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredSessions.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">
                          No reopened slots yet. Leave an unconfirmed booking past the 24h limit to see its seat reopen here.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* CLIENT VIEW COLUMN */}
        {showClientColumn && (
          <section
            className={`${
              perspective === 'split' ? 'xl:col-span-5' : ''
            } bg-white border border-slate-200 rounded-lg p-5 space-y-4`}
          >
            <div className="space-y-3 border-b border-slate-100 pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                    <User className="w-3.5 h-3.5 shrink-0" />
                    <span>Client View · Customer Notification Preview</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Mail className="w-4 h-4 text-slate-700 shrink-0" />
                    <h2 className="text-base font-semibold text-slate-900">
                      Simulated Confirmation Inbox
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Mock preview of what the customer sees. No real emails are sent.
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                  {filteredOutbox.length} shown
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
                {(
                  [
                    ['all', 'All'],
                    ['simulated', `Your Demo (${simulatedBookings.length})`],
                    ['confirmation_request', '48h Confirm'],
                    ['auto_cancellation', 'Cancelled'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setOutboxFilter(val)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      outboxFilter === val
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 max-h-[760px] overflow-y-auto pr-1">
              {filteredOutbox.length === 0 ? (
                <div className="py-10 text-center space-y-1.5">
                  <p className="text-sm font-medium text-slate-700">
                    No simulated messages triggered as of {demoDate}
                  </p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Create a booking and advance the simulated date to Nov 3 (7d reminder) or Nov 8 (48h confirmation request) to preview the customer view.
                  </p>
                </div>
              ) : (
                filteredOutbox.slice(0, 40).map((msg) => {
                  const isConfirmReq = msg.type === 'confirmation_request';
                  const isAwaiting = msg.status_label === 'Awaiting confirmation';
                  const isExpiredAutoCancelled =
                    isConfirmReq && msg.status_label === 'Auto-cancelled';

                  return (
                    <article
                      key={msg.id}
                      className={`border rounded-md p-3.5 space-y-2 ${
                        msg.simulated
                          ? 'border-teal-700/40 bg-slate-50/60'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="truncate">
                          <strong className="font-mono text-slate-900">{msg.booking_id}</strong> ·
                          Preview {msg.simulated ? '· Your simulated booking' : ''}
                        </span>
                        <span
                          className={`font-semibold whitespace-nowrap shrink-0 ${
                            msg.status_label === 'Confirmed'
                              ? 'text-emerald-700'
                              : msg.status_label === 'Awaiting confirmation'
                                ? 'text-amber-700'
                                : msg.status_label === 'Auto-cancelled' ||
                                    msg.status_label === 'Cancelled'
                                  ? 'text-red-700'
                                  : 'text-slate-700'
                          }`}
                        >
                          {msg.status_label}
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-slate-900">{msg.subject}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{msg.body}</p>

                      <div className="text-xs text-slate-500 pt-1 border-t border-slate-100 tabular-nums">
                        Customer: {msg.customer_email} · Triggered {msg.sent_date}
                        {msg.deadline_date ? ` · 24h limit ${msg.deadline_date}` : ''}
                      </div>

                      {(isAwaiting || isExpiredAutoCancelled) && (
                        <div className="pt-1.5 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const res = onConfirmFromOutbox(msg.booking_id);
                              setFeedback(
                                res.ok
                                  ? { kind: 'success', text: res.message }
                                  : { kind: 'error', text: res.error }
                              );
                            }}
                            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              isExpiredAutoCancelled
                                ? 'bg-white text-slate-700 hover:bg-red-50 hover:text-red-800 border border-slate-300'
                                : 'bg-teal-800 text-white hover:bg-teal-900'
                            }`}
                          >
                            Confirm attendance
                          </button>
                          {isAwaiting && (
                            <button
                              type="button"
                              onClick={() => {
                                onCancelFromOutbox(msg.booking_id);
                                setFeedback({
                                  kind: 'success',
                                  text: `Cancelled ${msg.booking_id} and reopened the seat in Staff View.`,
                                });
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Cancel booking
                            </button>
                          )}
                          {isExpiredAutoCancelled && (
                            <span className="text-xs text-red-700">
                              Past 24h limit (blocked if clicked)
                            </span>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
