import { useEffect, useMemo, useState } from 'react';
import { CONFIG } from './config';
import {
  BASELINE_BOOKINGS,
  BASELINE_OUTCOMES,
  CUSTOMERS,
  ROOMS,
  SERVICES,
  STAFF,
} from './data/bookstoreData';
import type { Booking, BookingChannel, OutboxMessage } from './types';
import { diffDays, getWeekday, timesOverlap, toMinutes } from './utils/dateUtils';
import {
  cancelBookingAction,
  computeAnalytics,
  computeSessionSummaries,
  confirmBookingAction,
  evaluateScheduleLifecycle,
} from './utils/schedulingEngine';
import { OverviewTab } from './components/OverviewTab';
import { AutomationWorkspaceTab } from './components/AutomationWorkspaceTab';
import { ExploreRecordsTab } from './components/ExploreRecordsTab';
import { ProcessTab } from './components/ProcessTab';
import { ClientBriefTab } from './components/ClientBriefTab';

type TabId = 'overview' | 'automation' | 'records' | 'process' | 'brief';

interface PersistedDemoState {
  demoDate: string;
  bookings: Booking[];
  outbox: OutboxMessage[];
}

function getInitialState(): PersistedDemoState {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedDemoState;
      if (
        parsed &&
        typeof parsed.demoDate === 'string' &&
        Array.isArray(parsed.bookings) &&
        Array.isArray(parsed.outbox)
      ) {
        const evaluated = evaluateScheduleLifecycle(
          parsed.bookings,
          parsed.outbox,
          parsed.demoDate,
          SERVICES
        );
        return {
          demoDate: parsed.demoDate,
          bookings: evaluated.bookings,
          outbox: evaluated.outbox,
        };
      }
    }
  } catch {
    // Fall back to clean baseline state
  }

  const initial = evaluateScheduleLifecycle(
    BASELINE_BOOKINGS,
    [],
    CONFIG.SNAPSHOT_DATE,
    SERVICES
  );
  return {
    demoDate: CONFIG.SNAPSHOT_DATE,
    bookings: initial.bookings,
    outbox: initial.outbox,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [state, setState] = useState<PersistedDemoState>(() => getInitialState());
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in constrained environments
    }
  }, [state]);

  const analytics = useMemo(
    () => computeAnalytics(state.bookings, SERVICES),
    [state.bookings]
  );

  const sessionSummaries = useMemo(
    () => computeSessionSummaries(state.bookings, SERVICES),
    [state.bookings]
  );

  const handleChangeDemoDate = (nextDate: string) => {
    setResetNotice(null);
    setState((prev) => {
      const evaluated = evaluateScheduleLifecycle(
        prev.bookings,
        prev.outbox,
        nextDate,
        SERVICES
      );
      return {
        demoDate: nextDate,
        bookings: evaluated.bookings,
        outbox: evaluated.outbox,
      };
    });
  };

  const handleRunLifecycleCheck = () => {
    setResetNotice(null);
    setState((prev) => {
      const evaluated = evaluateScheduleLifecycle(
        prev.bookings,
        prev.outbox,
        prev.demoDate,
        SERVICES
      );
      return {
        ...prev,
        bookings: evaluated.bookings,
        outbox: evaluated.outbox,
      };
    });
  };

  const handleResetDemoData = () => {
    try {
      localStorage.removeItem(CONFIG.STORAGE_KEY);
    } catch {
      // Ignore
    }
    const fresh = evaluateScheduleLifecycle(
      BASELINE_BOOKINGS,
      [],
      CONFIG.SNAPSHOT_DATE,
      SERVICES
    );
    setState({
      demoDate: CONFIG.SNAPSHOT_DATE,
      bookings: fresh.bookings,
      outbox: fresh.outbox,
    });
    setResetNotice(
      `Demo data reset to baseline snapshot (${CONFIG.SNAPSHOT_DATE}). All simulated bookings and outbox actions cleared.`
    );
  };

  const handleCreateSimulatedBooking = (input: {
    mode: 'group' | 'appointment';
    sessionId?: string;
    serviceId: string;
    staffId: string;
    room: string;
    bookingDate: string;
    startTime: string;
    customerId: string;
    bookedVia: BookingChannel;
  }): { ok: true; message: string } | { ok: false; error: string } => {
    setResetNotice(null);
    const leadDays = diffDays(input.bookingDate, state.demoDate);
    if (leadDays < 0) {
      return {
        ok: false,
        error: `Cannot create booking for ${input.bookingDate}: date is earlier than current demo date (${state.demoDate}).`,
      };
    }

    const service = SERVICES.find((s) => s.service_id === input.serviceId);
    const customer = CUSTOMERS.find((c) => c.customer_id === input.customerId) ?? CUSTOMERS[0];
    if (!service) {
      return { ok: false, error: 'Selected service was not found.' };
    }

    let targetSessionId = input.sessionId ?? '';

    if (input.mode === 'group') {
      const summary = sessionSummaries.find((s) => s.session_id === targetSessionId);
      if (!summary) {
        return { ok: false, error: 'Selected group session was not found.' };
      }
      if (summary.available_seats <= 0) {
        return {
          ok: false,
          error: `No open seats remaining in ${summary.service_name} (${summary.session_id}) on ${summary.booking_date}.`,
        };
      }
    } else {
      const staffMember = STAFF.find((st) => st.staff_id === input.staffId);
      const roomObj = ROOMS.find((r) => r.room === input.room);
      if (!staffMember || !roomObj) {
        return { ok: false, error: 'Selected staff member or room was not found.' };
      }
      if (!service.eligible_roles.includes(staffMember.staff_role)) {
        return {
          ok: false,
          error: `${staffMember.staff_name} (${staffMember.staff_role}) is not eligible to run ${service.service_name}.`,
        };
      }
      const weekday = getWeekday(input.bookingDate);
      if (!staffMember.work_days.includes(weekday)) {
        return {
          ok: false,
          error: `${staffMember.staff_name} is off shift on ${weekday}.`,
        };
      }
      const startM = toMinutes(input.startTime);
      const endM = startM + service.duration_minutes;
      if (
        startM < toMinutes(staffMember.shift_start) ||
        endM > toMinutes(staffMember.shift_end)
      ) {
        return {
          ok: false,
          error: `Time ${input.startTime} is outside ${staffMember.staff_name}'s shift (${staffMember.shift_start}–${staffMember.shift_end}).`,
        };
      }
      const conflict = state.bookings.find(
        (b) =>
          b.booking_date === input.bookingDate &&
          b.booking_status !== 'Cancelled' &&
          b.booking_status !== 'Auto-cancelled' &&
          (b.staff_id === input.staffId || b.room === input.room) &&
          timesOverlap(b.start_time, b.duration_minutes, input.startTime, service.duration_minutes)
      );
      if (conflict) {
        return {
          ok: false,
          error: `Scheduling conflict with ${conflict.booking_id} (${conflict.start_time}, ${conflict.room}). Choose another time, staff member, or room.`,
        };
      }

      // Reuse a reopened 1-to-1 session ID if booking the exact reopened slot, otherwise mint a new session ID
      const existingReopened = sessionSummaries.find(
        (s) =>
          s.category === 'Appointment' &&
          s.booking_date === input.bookingDate &&
          s.start_time === input.startTime &&
          s.room === input.room &&
          s.staff_id === input.staffId &&
          s.available_seats > 0
      );
      if (existingReopened) {
        targetSessionId = existingReopened.session_id;
      } else {
        const nextSesNum =
          state.bookings.reduce((max, b) => {
            const n = Number(b.session_id.replace('SES-', ''));
            return Number.isFinite(n) && n > max ? n : max;
          }, 748) + 1;
        targetSessionId = `SES-${String(nextSesNum).padStart(3, '0')}`;
      }
    }

    const nextBkNum =
      state.bookings.reduce((max, b) => {
        const n = Number(b.booking_id.replace('BK-', ''));
        return Number.isFinite(n) && n > max ? n : max;
      }, 1452) + 1;
    const newBookingId = `BK-${String(nextBkNum).padStart(4, '0')}`;
    const isShortLead = leadDays < CONFIG.AUTO_CONFIRM_LESS_THAN_DAYS;

    const newBooking: Booking = {
      booking_id: newBookingId,
      session_id: targetSessionId,
      customer_id: customer.customer_id,
      customer_email: customer.email,
      service_id: service.service_id,
      staff_id: input.staffId,
      room: input.room,
      booking_date: input.bookingDate,
      start_time: input.startTime,
      duration_minutes: service.duration_minutes,
      created_date: state.demoDate,
      lead_days: leadDays,
      booked_via: input.bookedVia,
      booking_status: isShortLead ? 'Confirmed' : 'Booked',
      confirmation_status: isShortLead ? 'Confirmed' : 'Pending',
      reminder_7d_sent: false,
      auto_confirmed_short_lead: isShortLead,
      confirmed_date: isShortLead ? state.demoDate : undefined,
      simulated: true,
    };

    const nextBookings = [newBooking, ...state.bookings];
    const evaluated = evaluateScheduleLifecycle(
      nextBookings,
      state.outbox,
      state.demoDate,
      SERVICES
    );

    setState((prev) => ({
      ...prev,
      bookings: evaluated.bookings,
      outbox: evaluated.outbox,
    }));

    const finalCreated = evaluated.bookings.find((b) => b.booking_id === newBookingId);
    if (isShortLead) {
      return {
        ok: true,
        message: `Simulated booking ${newBookingId} created for ${service.service_name} (${input.bookingDate}). Because lead time is ${leadDays} day(s) (<48h), it was automatically marked Confirmed.`,
      };
    }

    return {
      ok: true,
      message: `Simulated booking ${newBookingId} created for ${service.service_name} (${input.bookingDate}, lead_days = ${leadDays}). Current status: ${finalCreated?.confirmation_status ?? 'Pending'}.`,
    };
  };

  const handleConfirmFromOutbox = (
    bookingId: string
  ): { ok: true; message: string } | { ok: false; error: string } => {
    setResetNotice(null);
    const res = confirmBookingAction(
      state.bookings,
      state.outbox,
      bookingId,
      state.demoDate,
      SERVICES
    );
    if (!res.ok) {
      return res;
    }
    setState((prev) => ({
      ...prev,
      bookings: res.bookings,
      outbox: res.outbox,
    }));
    return {
      ok: true,
      message: `Booking ${bookingId} confirmed on ${state.demoDate}. Reservation remains active and saved.`,
    };
  };

  const handleCancelFromOutbox = (bookingId: string) => {
    setResetNotice(null);
    setState((prev) => {
      const next = cancelBookingAction(
        prev.bookings,
        prev.outbox,
        bookingId,
        prev.demoDate,
        SERVICES
      );
      return {
        ...prev,
        bookings: next.bookings,
        outbox: next.outbox,
      };
    });
  };

  const navItems: { id: TabId; label: string }[] = [
    { id: 'overview', label: 'Management overview' },
    { id: 'automation', label: 'Reminders & Seats' },
    { id: 'records', label: 'Explore records' },
    { id: 'process', label: 'Current process' },
    { id: 'brief', label: 'Client brief' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Three-Zone Top Navigation Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('overview');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Neighborhood Bookstore
          </a>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-teal-800 border-teal-800 font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (Reset demo data) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleResetDemoData}
              className="px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset demo data
            </button>
          </div>
        </div>

        {/* Mobile navigation row (< md only) */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  active
                    ? 'text-teal-800 border-teal-800 font-semibold'
                    : 'text-slate-600 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {resetNotice && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between gap-4 bg-white border border-slate-300 rounded-lg px-4 py-2.5 text-xs text-slate-700"
          >
            <span>{resetNotice}</span>
            <button
              type="button"
              onClick={() => setResetNotice(null)}
              className="font-medium underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewTab
            analytics={analytics}
            demoDate={state.demoDate}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'automation' && (
          <AutomationWorkspaceTab
            demoDate={state.demoDate}
            onChangeDemoDate={handleChangeDemoDate}
            onRunLifecycleCheck={handleRunLifecycleCheck}
            bookings={state.bookings}
            outbox={state.outbox}
            sessionSummaries={sessionSummaries}
            analytics={analytics}
            services={SERVICES}
            staff={STAFF}
            rooms={ROOMS}
            customers={CUSTOMERS}
            onCreateSimulatedBooking={handleCreateSimulatedBooking}
            onConfirmFromOutbox={handleConfirmFromOutbox}
            onCancelFromOutbox={handleCancelFromOutbox}
          />
        )}

        {activeTab === 'records' && (
          <ExploreRecordsTab
            bookings={state.bookings}
            outcomes={BASELINE_OUTCOMES}
            services={SERVICES}
            staff={STAFF}
            rooms={ROOMS}
          />
        )}

        {activeTab === 'process' && <ProcessTab />}

        {activeTab === 'brief' && <ClientBriefTab />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Neighborhood Bookstore · Synthetic Teaching Prototype · Snapshot {CONFIG.SNAPSHOT_DATE}
          </span>
          <span>
            Simulated records stored locally in this browser only · Demo date: {state.demoDate}
          </span>
        </div>
      </footer>
    </div>
  );
}
