import React from 'react';
import { CONFIG } from '../config';

export const ClientBriefTab: React.FC = () => {
  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-teal-800">
          Case 3: Neighborhood Bookstore · Synthetic Classroom Data · Snapshot {CONFIG.SNAPSHOT_DATE}
        </p>
        <h1 className="text-2xl font-semibold text-slate-900 mt-0.5">
          Client Brief &amp; Approved Requirement Cards
        </h1>
      </div>

      {/* Client Briefing + Managerial Objective */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Client Briefing</h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            A neighborhood bookstore offers one-to-one appointments (book consultations, gift
            recommendations, tutoring, special-order pickups) and group events (reading club,
            children&apos;s story time, writing workshops, author Q&amp;A). Customers book by phone, email, or
            in store, and staff previously typed each booking into a shared spreadsheet.
          </p>
          <p className="text-sm text-slate-700 leading-relaxed">
            <strong>Managerial objective:</strong> Make scheduling reliable — no double-booked staff
            or rooms, fewer no-shows, and better use of event seats.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Scope &amp; Project Constraints</h2>
          <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
            <li>Synthetic classroom records only; no real customers, payments, or logins.</li>
            <li>All date calculations anchor to snapshot date <span className="font-mono">{CONFIG.SNAPSHOT_DATE}</span> and the Demo Date simulator.</li>
            <li>Simulated bookings and status changes persist in browser <span className="font-mono">localStorage</span> and clear via <strong>Reset demo data</strong>.</li>
            <li>No $10 no-show fee field is included (explicitly rejected in Team Decision Log #3).</li>
          </ul>
        </div>
      </section>

      {/* Approved Requirement Cards 1 & 2 */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="border-b border-slate-100 pb-3">
            <p className="text-xs font-medium text-teal-800">Requirement Card 1</p>
            <h2 className="text-lg font-semibold text-slate-900">
              Automated Email Reminder &amp; Confirmation System
            </h2>
          </div>
          <dl className="space-y-2 text-xs text-slate-700">
            <div>
              <dt className="font-semibold text-slate-900">Users &amp; Triggers</dt>
              <dd>Booking staff &amp; customers · 7 days before session and 2 days (48h) before session.</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">Business Rules</dt>
              <dd>
                Send a 7-day reminder to the outbox. Send a 48h confirmation request setting status to{' '}
                <strong>Awaiting confirmation</strong>. Bookings made less than 48h before the session
                are automatically marked <strong>Confirmed</strong> (Codex Decision Log #2). Customer
                can select Confirm or Cancel within 24 hours.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">Connection to Requirement 2</dt>
              <dd>
                Supplies live <span className="font-mono">confirmation_status</span> so Requirement 2 knows
                which unconfirmed bookings to auto-cancel after 24 hours.
              </dd>
            </div>
          </dl>
        </article>

        <article className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="border-b border-slate-100 pb-3">
            <p className="text-xs font-medium text-teal-800">Requirement Card 2</p>
            <h2 className="text-lg font-semibold text-slate-900">
              Automatic Booking Cancellation &amp; Seat Availability System
            </h2>
          </div>
          <dl className="space-y-2 text-xs text-slate-700">
            <div>
              <dt className="font-semibold text-slate-900">Users &amp; Trigger</dt>
              <dd>Booking staff, manager &amp; customers · Past the 24-hour limit after the 48h request.</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">Business Rules</dt>
              <dd>
                If unconfirmed past the 24h limit, automatically set status to{' '}
                <strong>Auto-cancelled</strong>, block late confirmations with an error message, send a
                cancellation notice, and release the seat/timeslot back into open availability. Confirmed
                reservations remain active.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">Persistence &amp; Verification</dt>
              <dd>
                Evaluates automatically on page load, on Demo Date changes, and on manual check; saves
                updates to <span className="font-mono">localStorage</span>.
              </dd>
            </div>
          </dl>
        </article>
      </section>

      {/* QA Test Walkthrough Reference */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">QA Verification Guide (Tests 1–8)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-medium">#</th>
                <th className="py-2 pr-3 font-medium">Req.</th>
                <th className="py-2 pr-3 font-medium">Type</th>
                <th className="py-2 pr-3 font-medium">Test Steps</th>
                <th className="py-2 font-medium">Expected Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="py-2.5 pr-3 font-mono">1</td>
                <td className="py-2.5 pr-3 font-mono">R1</td>
                <td className="py-2.5 pr-3">Normal</td>
                <td className="py-2.5 pr-3">Create booking with lead_days = 10 (Nov 10); move demo date to Nov 3 (7d out).</td>
                <td className="py-2.5">System flags booking as Reminder sent and logs 7-day reminder in Outbox.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-mono">2</td>
                <td className="py-2.5 pr-3 font-mono">R1</td>
                <td className="py-2.5 pr-3">Normal</td>
                <td className="py-2.5 pr-3">Create Reading club booking for 2026-11-10; move demo date to 2026-11-08 (48h out).</td>
                <td className="py-2.5">48h confirmation request appears in Outbox; status shows Awaiting confirmation.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-mono">3</td>
                <td className="py-2.5 pr-3 font-mono">R1</td>
                <td className="py-2.5 pr-3">Normal</td>
                <td className="py-2.5 pr-3">Click Confirm on the 2026-11-08 confirmation request.</td>
                <td className="py-2.5">Status updates to Confirmed and persists across page refresh.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-mono">4</td>
                <td className="py-2.5 pr-3 font-mono">R2</td>
                <td className="py-2.5 pr-3">Normal</td>
                <td className="py-2.5 pr-3">Leave an unconfirmed Nov 10 booking and move demo date to 2026-11-09 (past 24h limit).</td>
                <td className="py-2.5">Status updates to Auto-cancelled and reopens the seat/timeslot.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-mono">5</td>
                <td className="py-2.5 pr-3 font-mono">R2</td>
                <td className="py-2.5 pr-3">Failure</td>
                <td className="py-2.5 pr-3">Click Confirm on the expired request past the 24h limit (on 2026-11-09).</td>
                <td className="py-2.5">System blocks confirmation and displays an inline error alert.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-mono">6</td>
                <td className="py-2.5 pr-3 font-mono">R1/R2</td>
                <td className="py-2.5 pr-3">Edge</td>
                <td className="py-2.5 pr-3">Create a booking &lt;24h/&lt;48h before session (e.g. Nov 1 while on Oct 31) and run cancel check.</td>
                <td className="py-2.5">Booking is automatically marked Confirmed and never auto-cancelled.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-mono">7</td>
                <td className="py-2.5 pr-3 font-mono">Data</td>
                <td className="py-2.5 pr-3">Accuracy</td>
                <td className="py-2.5 pr-3">Compare Management Overview KPIs against Colab notebook cells B2, B6–B7, B9.</td>
                <td className="py-2.5">Exact match: 131/1,300 (10.1%), 55/278 (19.8%), 63/748 (8.4%), 799/2,094 (38.2%).</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-mono">8</td>
                <td className="py-2.5 pr-3 font-mono">All</td>
                <td className="py-2.5 pr-3">Regression</td>
                <td className="py-2.5 pr-3">Refresh page, verify all tabs work, then click Reset demo data.</td>
                <td className="py-2.5">Refresh retains simulated state; Reset clears simulated records and returns to 2026-10-31.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
