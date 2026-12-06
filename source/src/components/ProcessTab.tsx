import React from 'react';

const AS_IS_STEPS = [
  {
    step: 1,
    who: 'Customer + Booking Staff',
    action: 'Customer calls, emails, or walks in to ask for a time.',
    pain: 'Time lost across 3 disconnected channels; details missed.',
  },
  {
    step: 2,
    who: 'Booking Staff',
    action: 'Staff member opens the shared spreadsheet and scans for a free-looking row.',
    pain: 'Manual scanning wastes time and risks accidental cell overwrites or deletions.',
  },
  {
    step: 3,
    who: 'Booking Staff',
    action: 'Booking is typed in by hand: staff, room, date, start time.',
    pain: 'Nothing checks overlaps, shifts, or eligible roles (8.4% overlap rate).',
  },
  {
    step: 4,
    who: 'Booking Staff',
    action: 'Reminders are sent only when someone remembers.',
    pain: 'Inconsistent outreach leads to 19.8% no-shows on bookings >14 days ahead.',
  },
  {
    step: 5,
    who: 'Booking Staff',
    action: 'Event seats are counted by hand on the day.',
    pain: 'Manual counting errors and no real-time visibility into reopened seats.',
  },
];

const TO_BE_STEPS = [
  {
    step: 1,
    who: 'Customer, Staff, Booking System',
    action: 'Booking records created_date and calculates lead_days = booking_date - created_date. Auto-confirms bookings made <48h ahead.',
    mode: 'Automated + Manual',
  },
  {
    step: 2,
    who: 'Booking System',
    action: 'Identifies upcoming bookings 7 days before the session and sends a simulated reminder email.',
    mode: 'Automated',
  },
  {
    step: 3,
    who: 'Booking System',
    action: 'Sends a confirmation request 48 hours before the session asking the customer to Confirm or Cancel.',
    mode: 'Automated',
  },
  {
    step: 4,
    who: 'Customer, Booking System',
    action: 'Customer selects Confirm or Cancel in the outbox, updating confirmation_status immediately.',
    mode: 'Automated + Manual',
  },
  {
    step: 5,
    who: 'Booking System',
    action: 'Automatically cancels unconfirmed bookings past the 24-hour limit and reopens the seat/timeslot.',
    mode: 'Automated',
  },
  {
    step: 6,
    who: 'Staff',
    action: 'Reviews newly reopened slots daily in Seat Availability so walk-in or waitlist customers can fill them.',
    mode: 'Manual',
  },
  {
    step: 7,
    who: 'Staff, Booking System',
    action: 'Logs final attendance and confirmation outcomes for manager review.',
    mode: 'Automated + Manual',
  },
];

const FIVE_COMPONENTS = [
  {
    component: 'Hardware',
    detail: 'Staff workstation computers/laptops at the counter for real-time schedule checks and browser persistence.',
  },
  {
    component: 'Software',
    detail: 'Browser-based scheduling & confirmation prototype tracking lead_days, 7-day reminders, 48h confirmations, and 24h auto-cancellations.',
  },
  {
    component: 'Data',
    detail: 'Bookings, appointment outcomes, services (capacity_seats), staff shifts, rooms, and synthetic customer email records.',
  },
  {
    component: 'Procedures',
    detail: 'Daily check of reopened slots, automated 7d/48h outreach, and <48h auto-confirm rule (no $10 fee field per Team Decision Log #3).',
  },
  {
    component: 'People',
    detail: 'Booking staff, tutors, event hosts, manager (Rina), and customers responding to confirmation prompts.',
  },
];

export const ProcessTab: React.FC = () => {
  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-teal-800">
          Baseline vs. Improved Operations · Team 1 Workbook Sections 1 &amp; 5
        </p>
        <h1 className="text-2xl font-semibold text-slate-900 mt-0.5">
          Current (As-Is) &amp; Improved (To-Be) Process
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* As-Is Process */}
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-lg font-semibold text-slate-900">
              As-Is Process (Baseline Spreadsheet Workflow)
            </h2>
            <p className="text-xs text-slate-500">5 manual steps with identified pain points</p>
          </div>
          <ol className="divide-y divide-slate-100">
            {AS_IS_STEPS.map((item) => (
              <li key={item.step} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-900">Step {item.step}</span>
                  <span>{item.who}</span>
                </div>
                <p className="text-sm text-slate-800">{item.action}</p>
                <p className="text-xs text-amber-800">Pain point: {item.pain}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* To-Be Process */}
        <section className="bg-white border border-teal-700/30 rounded-lg p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-lg font-semibold text-slate-900">
              To-Be Process (Integrated Requirements 1 &amp; 2)
            </h2>
            <p className="text-xs text-slate-500">7-step reminder, confirmation, and seat-reopening loop</p>
          </div>
          <ol className="divide-y divide-slate-100">
            {TO_BE_STEPS.map((item) => (
              <li key={item.step} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-teal-800">Step {item.step}</span>
                  <span>
                    {item.who} · {item.mode}
                  </span>
                </div>
                <p className="text-sm text-slate-800">{item.action}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Five IS Components */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Five Information System Components
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-4 font-medium w-36">Component</th>
                <th className="py-2 font-medium">Role in the Improved System</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {FIVE_COMPONENTS.map((row) => (
                <tr key={row.component}>
                  <td className="py-3 pr-4 font-semibold text-slate-900 align-top">
                    {row.component}
                  </td>
                  <td className="py-3 text-slate-700">{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
