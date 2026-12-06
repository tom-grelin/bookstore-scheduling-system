export const CONFIG = {
  STORE_NAME: 'Neighborhood Bookstore',
  TEAM_NAME: 'Team 1',
  CASE_TITLE: 'Case 3: Neighborhood Bookstore',
  SNAPSHOT_DATE: '2026-10-31',
  REMINDER_DAYS_BEFORE: 7,
  CONFIRMATION_DAYS_BEFORE: 2, // 48h before session
  AUTO_CANCEL_DAYS_BEFORE: 1, // 24h after 48h confirmation request (24h before session)
  AUTO_CONFIRM_LESS_THAN_DAYS: 2, // < 48h lead time is auto-confirmed
  STORAGE_KEY: 'nb_bookstore_scheduling_demo_v1',
} as const;
