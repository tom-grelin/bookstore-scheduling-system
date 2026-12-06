import React, { useState } from 'react';
import type { AnalyticsSummary } from '../utils/schedulingEngine';
import { CONFIG } from '../config';

interface OverviewTabProps {
  analytics: AnalyticsSummary;
  demoDate: string;
  onNavigateTab: (tab: 'overview' | 'automation' | 'records' | 'process' | 'brief') => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  analytics,
  demoDate,
  onNavigateTab,
}) => {
  const [scenarioPct, setScenarioPct] = useState<20 | 40 | 60>(40);

  const baselineLongLeadNoShows = analytics.longLeadNoShowCount; // 55
  const baselineLongLeadTotal = analytics.longLeadTotal; // 278
  const avoidedNoShows = Math.round((baselineLongLeadNoShows * scenarioPct) / 100);
  const projectedNoShows = baselineLongLeadNoShows - avoidedNoShows;
  const projectedRatePct = ((projectedNoShows / baselineLongLeadTotal) * 100).toFixed(1);

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-teal-800">
            Staff &amp; Management View · Team 1 · Case 3 Neighborhood Bookstore · Snapshot {CONFIG.SNAPSHOT_DATE}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
            Management Overview
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Diagnostic summary of {analytics.pastBookingsCount.toLocaleString()} past bookings and{' '}
            {analytics.totalUniqueSessions.toLocaleString()} sessions, paired with our live prototype
            status as of <span className="font-mono text-slate-800">{demoDate}</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('automation')}
          className="px-4 py-2 text-sm font-medium text-white bg-teal-800 hover:bg-teal-900 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open Interactive Prototype
        </button>
      </div>

      {/* 4-Column Baseline KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Past No-Show Share</p>
          <p className="mt-1.5 text-3xl font-semibold text-slate-900 font-mono tabular-nums">
            {analytics.pastNoShowRatePct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {analytics.pastNoShowCount} of {analytics.pastBookingsCount.toLocaleString()} past bookings
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Advance Booking No-Shows (&gt;14d)</p>
          <p className="mt-1.5 text-3xl font-semibold text-amber-700 font-mono tabular-nums">
            {analytics.longLeadNoShowRatePct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {analytics.longLeadNoShowCount} of {analytics.longLeadTotal} (vs.{' '}
            {analytics.shortLeadNoShowRatePct.toFixed(1)}% for &le;14d)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Session Overlap Rate</p>
          <p className="mt-1.5 text-3xl font-semibold text-slate-900 font-mono tabular-nums">
            {analytics.overlapRatePct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {analytics.overlapSessionsCount} of {analytics.totalUniqueSessions} unique sessions
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Group Event Seats Booked</p>
          <p className="mt-1.5 text-3xl font-semibold text-slate-900 font-mono tabular-nums">
            {analytics.groupSeatSharePct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {analytics.groupTotalBookedSeats} of {analytics.groupTotalOfferedSeats.toLocaleString()} seats (
            {analytics.groupSessionsCount} sessions)
          </p>
        </div>
      </div>

      {/* Manager's Belief Diagnosis */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <h2 className="text-base font-semibold text-slate-900">
            Diagnosis of Manager&apos;s Belief
          </h2>
          <span className="text-xs font-semibold text-amber-800">Verdict: Partly Supported</span>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          No-shows are a verified problem (<strong>{analytics.pastNoShowCount}/{analytics.pastBookingsCount} = {analytics.pastNoShowRatePct}%</strong> overall, jumping to{' '}
          <strong>{analytics.longLeadNoShowCount}/{analytics.longLeadTotal} = {analytics.longLeadNoShowRatePct}%</strong> on bookings made &gt;14 days ahead), but the data cannot show that Rina&apos;s proposed <strong>$10 no-show fee</strong> would reduce no-shows. Our prototype replaces inconsistent manual reminders with automated 7-day reminders, 48-hour confirmation requests, and 24-hour auto-cancellation with seat reopening.
        </p>
      </section>

      {/* Three Colab Findings with Visual Comparison Bars */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Finding 1 */}
        <article className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Finding 1 · Overlaps (Cells B6–B7)</p>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                {analytics.overlapSessionsCount} of {analytics.totalUniqueSessions} sessions ({analytics.overlapRatePct}%)
              </h3>
            </div>

            <div className="space-y-2.5 pt-1 text-xs tabular-nums">
              <div className="space-y-1">
                <div className="flex justify-between text-slate-700">
                  <span>Saturdays</span>
                  <span className="font-mono font-medium text-slate-900">
                    {analytics.saturdayOverlapCount}/{analytics.saturdaySessionsCount} ({analytics.saturdayOverlapRatePct}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-slate-700"
                    style={{ width: `${Math.min(100, analytics.saturdayOverlapRatePct * 3)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-700">
                  <span>Phone bookings</span>
                  <span className="font-mono font-medium text-slate-900">
                    {analytics.phoneOverlapCount}/{analytics.phoneSessionsCount} ({analytics.phoneOverlapRatePct}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-slate-500"
                    style={{ width: `${Math.min(100, analytics.phoneOverlapRatePct * 3)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Email &amp; In-store</span>
                  <span className="font-mono text-slate-700">
                    {analytics.digitalInStoreOverlapCount}/{analytics.digitalInStoreSessionsCount} ({analytics.digitalInStoreOverlapRatePct}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-slate-400"
                    style={{ width: `${Math.min(100, analytics.digitalInStoreOverlapRatePct * 3)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            Addressed in booking form by greying out unavailable staff, rooms, and time slots.
          </p>
        </article>

        {/* Finding 2 */}
        <article className="bg-white border border-teal-700/40 rounded-lg p-5 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-teal-800">Finding 2 · Selected Problem (Cell B2)</p>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                {analytics.longLeadNoShowRatePct}% no-show rate (&gt;14d lead)
              </h3>
            </div>

            <div className="space-y-2.5 pt-1 text-xs tabular-nums">
              <div className="space-y-1">
                <div className="flex justify-between text-slate-800 font-medium">
                  <span>&gt;14 days in advance</span>
                  <span className="font-mono text-amber-700">
                    {analytics.longLeadNoShowCount}/{analytics.longLeadTotal} ({analytics.longLeadNoShowRatePct}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-amber-600"
                    style={{ width: `${Math.min(100, analytics.longLeadNoShowRatePct * 3)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-700">
                  <span>&le;14 days in advance</span>
                  <span className="font-mono text-slate-900">
                    {analytics.shortLeadNoShowCount}/{analytics.shortLeadTotal} ({analytics.shortLeadNoShowRatePct}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-teal-700"
                    style={{ width: `${Math.min(100, analytics.shortLeadNoShowRatePct * 3)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            Addressed via 7-day reminder, 48h confirmation request, and 24h auto-cancellation.
          </p>
        </article>

        {/* Finding 3 */}
        <article className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Finding 3 · Group Events (Cell B9)</p>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                {analytics.groupTotalBookedSeats} of {analytics.groupTotalOfferedSeats.toLocaleString()} seats ({analytics.groupSeatSharePct}%)
              </h3>
            </div>

            <div className="space-y-2 pt-1 text-xs tabular-nums">
              {analytics.groupByService.map((row) => (
                <div key={row.service_name} className="space-y-1">
                  <div className="flex justify-between text-slate-700">
                    <span>{row.service_name} ({row.sessions})</span>
                    <span className="font-mono text-slate-900">{row.avgFillPct.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-teal-800"
                      style={{ width: `${Math.min(100, row.avgFillPct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            Addressed via live Seat Availability tracking and automatic seat reopening.
          </p>
        </article>
      </section>

      {/* Business Value Scenario Estimate */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Scenario Estimate (Not a Measured Result)
            </h2>
            <p className="text-xs text-slate-600">
              Applies 20%–60% assumption range to {baselineLongLeadNoShows} no-shows among {baselineLongLeadTotal} bookings made &gt;14d ahead.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0">
            {([20, 40, 60] as const).map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setScenarioPct(pct)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scenarioPct === pct
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-xs text-slate-500">Baseline (&gt;14d)</span>
            <p className="font-semibold text-slate-900 font-mono tabular-nums">
              {baselineLongLeadNoShows}/{baselineLongLeadTotal} ({analytics.longLeadNoShowRatePct}%)
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500">Scenario Estimate: Fewer No-Shows</span>
            <p className="font-semibold text-teal-800 font-mono tabular-nums">
              {avoidedNoShows} fewer ({scenarioPct}% assumption)
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500">Scenario Estimate: New Rate</span>
            <p className="font-semibold text-slate-900 font-mono tabular-nums">
              {projectedNoShows}/{baselineLongLeadTotal} ({projectedRatePct}%)
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
