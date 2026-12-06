import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { CONFIG } from '../config';
import type {
  AppointmentOutcome,
  Booking,
  Room,
  Service,
  StaffMember,
} from '../types';

interface ExploreRecordsTabProps {
  bookings: Booking[];
  outcomes: AppointmentOutcome[];
  services: Service[];
  staff: StaffMember[];
  rooms: Room[];
}

type TableView = 'bookings' | 'services' | 'staff' | 'rooms';
type TimeFilter = 'all' | 'upcoming' | 'past' | 'simulated';

export const ExploreRecordsTab: React.FC<ExploreRecordsTabProps> = ({
  bookings,
  outcomes,
  services,
  staff,
  rooms,
}) => {
  const [tableView, setTableView] = useState<TableView>('bookings');
  const [search, setSearch] = useState('');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('upcoming');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const serviceMap = useMemo(() => new Map(services.map((s) => [s.service_id, s])), [services]);
  const staffMap = useMemo(() => new Map(staff.map((st) => [st.staff_id, st])), [staff]);
  const outcomeMap = useMemo(
    () => new Map(outcomes.map((o) => [o.booking_id, o])),
    [outcomes]
  );

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings
      .filter((b) => {
        if (timeFilter === 'upcoming' && b.booking_date < CONFIG.SNAPSHOT_DATE) return false;
        if (timeFilter === 'past' && b.booking_date >= CONFIG.SNAPSHOT_DATE) return false;
        if (timeFilter === 'simulated' && !b.simulated) return false;
        if (statusFilter !== 'all' && b.booking_status !== statusFilter) return false;
        if (!q) return true;
        const srvName = serviceMap.get(b.service_id)?.service_name.toLowerCase() ?? '';
        const stfName = staffMap.get(b.staff_id)?.staff_name.toLowerCase() ?? '';
        return (
          b.booking_id.toLowerCase().includes(q) ||
          b.session_id.toLowerCase().includes(q) ||
          b.customer_email.toLowerCase().includes(q) ||
          b.room.toLowerCase().includes(q) ||
          srvName.includes(q) ||
          stfName.includes(q)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.simulated) !== Boolean(b.simulated)) return a.simulated ? -1 : 1;
        return b.booking_date.localeCompare(a.booking_date);
      });
  }, [bookings, search, timeFilter, statusFilter, serviceMap, staffMap]);

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedBookings = filteredBookings.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-teal-800">
            Staff &amp; Management View · Baseline Explorer ({bookings.length.toLocaleString()} total bookings)
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 mt-0.5">Explore Records</h1>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0">
          {(
            [
              ['bookings', 'Bookings & Outcomes'],
              ['services', 'Services'],
              ['staff', 'Staff'],
              ['rooms', 'Rooms'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTableView(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tableView === id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tableView === 'bookings' && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          {/* Search & Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search booking ID, session, service, staff, room, or email..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                {(
                  [
                    ['upcoming', 'Upcoming'],
                    ['past', 'Past'],
                    ['simulated', 'Simulated'],
                    ['all', 'All'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setTimeFilter(val);
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      timeFilter === val
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter by booking status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white"
              >
                <option value="all">All statuses</option>
                <option value="Booked">Booked</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Auto-cancelled">Auto-cancelled</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Completed">Completed</option>
                <option value="No-show">No-show</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Booking ID</th>
                  <th className="py-2 pr-3 font-medium">Session</th>
                  <th className="py-2 pr-3 font-medium">Service</th>
                  <th className="py-2 pr-3 font-medium">Date &amp; Time</th>
                  <th className="py-2 pr-3 font-medium">Staff &amp; Room</th>
                  <th className="py-2 pr-3 font-medium text-right">Lead</th>
                  <th className="py-2 pr-3 font-medium">Channel</th>
                  <th className="py-2 pr-3 font-medium">Booking Status</th>
                  <th className="py-2 pr-3 font-medium">Confirmation</th>
                  <th className="py-2 font-medium">Reminder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedBookings.map((b) => {
                  const srv = serviceMap.get(b.service_id);
                  const stf = staffMap.get(b.staff_id);
                  const outcome = outcomeMap.get(b.booking_id);
                  const reminderLabel =
                    b.booking_date >= CONFIG.SNAPSHOT_DATE
                      ? b.reminder_7d_sent
                        ? '7d sent'
                        : 'Pending'
                      : outcome?.reminder_sent ?? 'no';

                  return (
                    <tr key={b.booking_id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-mono text-slate-900 whitespace-nowrap">
                        {b.booking_id}
                        {b.simulated && (
                          <span className="ml-1.5 font-sans font-semibold text-teal-800">
                            · Simulated
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-600 whitespace-nowrap">
                        {b.session_id}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-800 whitespace-nowrap">
                        {srv?.service_name ?? b.service_id}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                        {b.booking_date} {b.start_time}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">
                        {stf?.staff_name ?? b.staff_id} · {b.room}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-700">
                        {b.lead_days}d
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">
                        {b.booked_via}
                      </td>
                      <td
                        className={`py-2.5 pr-3 font-medium whitespace-nowrap ${
                          b.booking_status === 'Confirmed' || b.booking_status === 'Completed'
                            ? 'text-emerald-700'
                            : b.booking_status === 'Auto-cancelled' ||
                                b.booking_status === 'No-show' ||
                                b.booking_status === 'Cancelled'
                              ? 'text-red-700'
                              : 'text-slate-800'
                        }`}
                      >
                        {b.booking_status}
                      </td>
                      <td
                        className={`py-2.5 pr-3 font-medium whitespace-nowrap ${
                          b.confirmation_status === 'Confirmed'
                            ? 'text-emerald-700'
                            : b.confirmation_status === 'Awaiting confirmation'
                              ? 'text-amber-700'
                              : b.confirmation_status === 'Auto-cancelled' ||
                                  b.confirmation_status === 'Cancelled'
                                ? 'text-red-700'
                                : 'text-slate-500'
                        }`}
                      >
                        {b.confirmation_status}
                      </td>
                      <td className="py-2.5 text-slate-600 whitespace-nowrap">{reminderLabel}</td>
                    </tr>
                  );
                })}
                {pagedBookings.length === 0 && (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-slate-500">
                      No matching booking records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-600">
            <span className="tabular-nums">
              Showing {filteredBookings.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredBookings.length)} of{' '}
              {filteredBookings.length.toLocaleString()} record(s)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 border border-slate-200 rounded disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="font-mono tabular-nums">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 border border-slate-200 rounded disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      )}

      {tableView === 'services' && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-medium">Service ID</th>
                <th className="py-2 pr-4 font-medium">Service Name</th>
                <th className="py-2 pr-4 font-medium">Category</th>
                <th className="py-2 pr-4 font-medium text-right">Duration</th>
                <th className="py-2 pr-4 font-medium text-right">Capacity</th>
                <th className="py-2 pr-4 font-medium text-right">Price</th>
                <th className="py-2 font-medium">Eligible Roles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {services.map((s) => (
                <tr key={s.service_id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-mono text-slate-900">{s.service_id}</td>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">{s.service_name}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{s.category}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                    {s.duration_minutes} min
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                    {s.capacity_seats}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                    ${s.price_usd}
                  </td>
                  <td className="py-2.5 text-slate-600">{s.eligible_roles.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tableView === 'staff' && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-medium">Staff ID</th>
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Role</th>
                <th className="py-2 pr-4 font-medium">Work Days</th>
                <th className="py-2 font-medium">Shift Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.map((st) => (
                <tr key={st.staff_id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-mono text-slate-900">{st.staff_id}</td>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">{st.staff_name}</td>
                  <td className="py-2.5 pr-4 text-slate-700">{st.staff_role}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{st.work_days.join(', ')}</td>
                  <td className="py-2.5 font-mono tabular-nums text-slate-700">
                    {st.shift_start}–{st.shift_end}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tableView === 'rooms' && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-medium">Room Name</th>
                <th className="py-2 pr-4 font-medium text-right">Capacity (People)</th>
                <th className="py-2 font-medium">Suitable For</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rooms.map((rm) => (
                <tr key={rm.room} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-medium text-slate-900">{rm.room}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                    {rm.capacity_people}
                  </td>
                  <td className="py-2.5 text-slate-600">{rm.suitable_for.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
};
