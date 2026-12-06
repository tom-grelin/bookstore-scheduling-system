import type {
  AppointmentOutcome,
  Booking,
  BookingChannel,
  BookingStatus,
  Customer,
  Room,
  Service,
  StaffMember,
} from '../types';
import { addDays, getWeekday } from '../utils/dateUtils';

export const SERVICES: Service[] = [
  {
    service_id: 'SRV-01',
    service_name: 'Book consultation',
    category: 'Appointment',
    duration_minutes: 45,
    capacity_seats: 1,
    price_usd: 0,
    eligible_roles: ['Bookseller', 'Manager'],
  },
  {
    service_id: 'SRV-02',
    service_name: 'Gift recommendation',
    category: 'Appointment',
    duration_minutes: 30,
    capacity_seats: 1,
    price_usd: 0,
    eligible_roles: ['Bookseller'],
  },
  {
    service_id: 'SRV-03',
    service_name: 'Tutoring',
    category: 'Appointment',
    duration_minutes: 60,
    capacity_seats: 1,
    price_usd: 40,
    eligible_roles: ['Tutor'],
  },
  {
    service_id: 'SRV-04',
    service_name: 'Special-order pickup',
    category: 'Appointment',
    duration_minutes: 15,
    capacity_seats: 1,
    price_usd: 0,
    eligible_roles: ['Bookseller', 'Manager'],
  },
  {
    service_id: 'SRV-05',
    service_name: 'Author Q&A',
    category: 'Group event',
    duration_minutes: 60,
    capacity_seats: 40,
    price_usd: 0,
    eligible_roles: ['Event Host', 'Manager'],
  },
  {
    service_id: 'SRV-06',
    service_name: 'Reading club',
    category: 'Group event',
    duration_minutes: 60,
    capacity_seats: 14,
    price_usd: 0,
    eligible_roles: ['Event Host', 'Bookseller'],
  },
  {
    service_id: 'SRV-07',
    service_name: 'Writing workshop',
    category: 'Group event',
    duration_minutes: 90,
    capacity_seats: 18,
    price_usd: 15,
    eligible_roles: ['Event Host', 'Tutor'],
  },
  {
    service_id: 'SRV-08',
    service_name: 'Children story time',
    category: 'Group event',
    duration_minutes: 45,
    capacity_seats: 13,
    price_usd: 0,
    eligible_roles: ['Event Host', 'Bookseller'],
  },
];

export const STAFF: StaffMember[] = [
  {
    staff_id: 'STF-01',
    staff_name: 'Rina Patel',
    staff_role: 'Manager',
    work_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    shift_start: '09:00',
    shift_end: '18:00',
  },
  {
    staff_id: 'STF-02',
    staff_name: 'Elena Vance',
    staff_role: 'Tutor',
    work_days: ['Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    shift_start: '11:00',
    shift_end: '19:00',
  },
  {
    staff_id: 'STF-03',
    staff_name: 'Marcus Chen',
    staff_role: 'Tutor',
    work_days: ['Mon', 'Wed', 'Fri', 'Sat', 'Sun'],
    shift_start: '10:00',
    shift_end: '18:00',
  },
  {
    staff_id: 'STF-04',
    staff_name: 'Clara Morales',
    staff_role: 'Bookseller',
    work_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    shift_start: '09:30',
    shift_end: '17:30',
  },
  {
    staff_id: 'STF-05',
    staff_name: 'Owen Brooks',
    staff_role: 'Bookseller',
    work_days: ['Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    shift_start: '10:00',
    shift_end: '18:30',
  },
  {
    staff_id: 'STF-06',
    staff_name: 'Nadia Kim',
    staff_role: 'Event Host',
    work_days: ['Tue', 'Thu', 'Fri', 'Sat', 'Sun'],
    shift_start: '12:00',
    shift_end: '20:30',
  },
  {
    staff_id: 'STF-07',
    staff_name: 'Julian Ross',
    staff_role: 'Event Host',
    work_days: ['Mon', 'Wed', 'Fri', 'Sat'],
    shift_start: '11:00',
    shift_end: '20:00',
  },
  {
    staff_id: 'STF-08',
    staff_name: 'Hannah Diaz',
    staff_role: 'Bookseller',
    work_days: ['Mon', 'Tue', 'Thu', 'Sat', 'Sun'],
    shift_start: '09:00',
    shift_end: '17:00',
  },
];

export const ROOMS: Room[] = [
  {
    room: 'Main Floor',
    capacity_people: 45,
    suitable_for: ['Group event'],
  },
  {
    room: 'Reading Room',
    capacity_people: 20,
    suitable_for: ['Appointment', 'Group event'],
  },
  {
    room: 'Study Nook A',
    capacity_people: 4,
    suitable_for: ['Appointment'],
  },
  {
    room: 'Study Nook B',
    capacity_people: 4,
    suitable_for: ['Appointment'],
  },
];

const GENRES = ['Literary Fiction', 'History', 'Science & Tech', 'Mystery', 'Children', 'Memoir'];
const TIERS: Customer['member_tier'][] = ['Standard', 'Member', 'Premium'];

export const CUSTOMERS: Customer[] = Array.from({ length: 120 }, (_, i) => {
  const num = String(i + 1).padStart(4, '0');
  const monthIdx = (i % 10) + 1;
  return {
    customer_id: `CUST-${num}`,
    email: `reader.${num}@bookstore-demo.test`,
    preferred_genre: GENRES[i % GENRES.length],
    member_tier: TIERS[i % 3 === 0 ? 1 : i % 7 === 0 ? 2 : 0],
    join_month: `2026-${String(monthIdx).padStart(2, '0')}`,
  };
});

interface SessionSeed {
  session_id: string;
  service_id: string;
  staff_id: string;
  room: string;
  booking_date: string;
  start_time: string;
  duration_minutes: number;
  booked_via: BookingChannel;
  is_group: boolean;
  seat_count: number;
  is_past: boolean;
  is_overlap: boolean;
}

function generateBaselineDataset(): {
  bookings: Booking[];
  outcomes: AppointmentOutcome[];
} {
  const serviceMap = new Map(SERVICES.map((s) => [s.service_id, s]));
  const sessions: SessionSeed[] = [];

  // Date pools:
  // Past window: 2026-08-01 .. 2026-10-31 (92 days)
  // Upcoming window: 2026-11-01 .. 2026-11-28 (28 days)
  const pastSaturdays: string[] = [];
  const pastOtherDays: string[] = [];
  for (let d = 0; d < 92; d++) {
    const dt = addDays('2026-08-01', d);
    if (getWeekday(dt) === 'Sat') pastSaturdays.push(dt);
    else pastOtherDays.push(dt);
  }
  const upcomingSaturdays: string[] = [];
  const upcomingOtherDays: string[] = [];
  for (let d = 0; d < 28; d++) {
    const dt = addDays('2026-11-01', d);
    if (getWeekday(dt) === 'Sat') upcomingSaturdays.push(dt);
    else upcomingOtherDays.push(dt);
  }

  // Exact counts required to match Team Workbook Colab findings:
  // Total unique sessions = 748 (165 Saturday, 583 Other weekdays; 326 Phone, 422 Email/In store)
  // Overlaps = 63 of 748 (8.4%): 24 of 165 Sat (14.5%), 39 of 583 Other (6.7%);
  //   35 of 326 Phone (10.7%), 28 of 422 Email/In store (6.6%).
  // Group events = 95 sessions:
  //   Author Q&A: 27 sessions (342 / 1080 = 31.7%)
  //   Writing workshop: 20 sessions (168 / 360 = 46.7%)
  //   Reading club: 30 sessions (187 / 420 = 44.5%)
  //   Children story time: 18 sessions (102 / 234 = 43.6%)
  //   Total group seats booked = 799 / 2094 (38.2%) across 95 sessions.
  //   (83 past group sessions = 697 past bookings; 12 upcoming group sessions = 102 upcoming bookings)
  // 1-to-1 appointments = 653 sessions (603 past + 50 upcoming).
  // Total bookings = 1,452 (1,300 past + 152 upcoming).

  const groupCounts: { service_id: string; totalSessions: number; upcomingSessions: number; seatTargets: number[] }[] = [
    {
      service_id: 'SRV-05', // Author Q&A (27 sessions, cap 40, total 342 seats)
      totalSessions: 27,
      upcomingSessions: 3,
      seatTargets: [
        14, 12, 11, 13, 15, 10, 12, 14, 11, 13, 12, 16, 11, 14, 12, 13, 12, 11, 15, 13, 12, 14, 11, 13,
        12, 13, 13, // sum = 342
      ],
    },
    {
      service_id: 'SRV-07', // Writing workshop (20 sessions, cap 18, total 168 seats)
      totalSessions: 20,
      upcomingSessions: 3,
      seatTargets: [
        9, 8, 7, 10, 8, 9, 8, 7, 9, 8, 10, 8, 7, 9, 8, 8, 9, 8, 9, 9, // sum = 168
      ],
    },
    {
      service_id: 'SRV-06', // Reading club (30 sessions, cap 14, total 187 seats)
      totalSessions: 30,
      upcomingSessions: 4,
      seatTargets: [
        6, 7, 5, 6, 7, 6, 6, 7, 5, 6, 7, 6, 6, 7, 6, 6, 7, 6, 6, 7, 6, 6, 7, 6, 6, 5,
        5, 7, 7, 7, // past 26 = 161, upcoming 4 = 26 -> total 187; upcoming index 26 is 2026-11-10 with 5/14 booked (9 open!)
      ],
    },
    {
      service_id: 'SRV-08', // Children story time (18 sessions, cap 13, total 102 seats)
      totalSessions: 18,
      upcomingSessions: 2,
      seatTargets: [
        6, 5, 6, 5, 6, 6, 5, 6, 6, 5, 6, 6, 5, 6, 6, 5, 6, 6, // sum = 102
      ],
    },
  ];

  // Build 95 group-event sessions first (non-overlapping, placed at evening/morning event slots)
  let sessionCounter = 1;
  const groupEventRoomDatesUsed = new Set<string>();

  for (const gc of groupCounts) {
    const pastCount = gc.totalSessions - gc.upcomingSessions;
    for (let i = 0; i < gc.totalSessions; i++) {
      const isUpcoming = i >= pastCount;
      const isPast = !isUpcoming;
      const room = gc.service_id === 'SRV-05' ? 'Main Floor' : 'Reading Room';
      let booking_date = '';
      if (isUpcoming) {
        if (gc.service_id === 'SRV-06' && i === pastCount) {
          // Dedicated Reading club session 10 days after 2026-10-31 -> 2026-11-10 for Test 2!
          booking_date = '2026-11-10';
        } else if (gc.service_id === 'SRV-07' && i === pastCount) {
          booking_date = '2026-11-12';
        } else if (gc.service_id === 'SRV-05' && i === pastCount) {
          booking_date = '2026-11-14';
        } else if (gc.service_id === 'SRV-08' && i === pastCount) {
          booking_date = '2026-11-07';
        } else {
          const pool = upcomingOtherDays.concat(upcomingSaturdays);
          let idx = (sessionCounter * 3 + i) % pool.length;
          while (groupEventRoomDatesUsed.has(`G-${pool[idx]}-${room}`)) {
            idx = (idx + 1) % pool.length;
          }
          booking_date = pool[idx];
        }
      } else {
        // Past group event
        const wantSat = i % 5 === 0; // ~19 Saturday past group events
        const pool = wantSat ? pastSaturdays : pastOtherDays;
        let idx = (sessionCounter * 5 + i) % pool.length;
        while (groupEventRoomDatesUsed.has(`G-${pool[idx]}-${room}`)) {
          idx = (idx + 1) % pool.length;
        }
        booking_date = pool[idx];
      }
      groupEventRoomDatesUsed.add(`G-${booking_date}-${room}`);

      const srv = serviceMap.get(gc.service_id)!;
      const start_time =
        gc.service_id === 'SRV-05'
          ? '19:00'
          : gc.service_id === 'SRV-06'
            ? '18:00'
            : gc.service_id === 'SRV-07'
              ? '17:30'
              : '10:30';
      const staff_id = gc.service_id === 'SRV-05' || gc.service_id === 'SRV-07' ? 'STF-06' : 'STF-07';

      // Spread booked_via across Email/In store/Phone
      const booked_via: BookingChannel = i % 3 === 0 ? 'Phone' : i % 3 === 1 ? 'Email' : 'In store';

      sessions.push({
        session_id: `SES-${String(sessionCounter).padStart(3, '0')}`,
        service_id: gc.service_id,
        staff_id,
        room,
        booking_date,
        start_time,
        duration_minutes: srv.duration_minutes,
        booked_via,
        is_group: true,
        seat_count: gc.seatTargets[i],
        is_past: isPast,
        is_overlap: false,
      });
      sessionCounter++;
    }
  }

  // Count how many Saturday and Phone sessions we already have among the 95 group sessions
  let currentSatCount = sessions.filter((s) => getWeekday(s.booking_date) === 'Sat').length;
  let currentPhoneCount = sessions.filter((s) => s.booked_via === 'Phone').length;

  // Remaining 653 1-to-1 sessions (603 past + 50 upcoming)
  // Target totals across all 748 sessions:
  // Saturday = 165 total (24 overlapping + 141 non-overlapping)
  // Other = 583 total (39 overlapping + 544 non-overlapping)
  // Phone = 326 total (35 overlapping + 291 non-overlapping)
  // Email/In store = 422 total (28 overlapping + 394 non-overlapping)
  //
  // We will construct the 63 overlapping sessions as 31 pairs + 1 extra overlapping session? Wait:
  // Wait: if two sessions A and B overlap on the same staff/room at the same time, BOTH A and B are involved in an overlap!
  // Let's check: 21 pairs = 42 sessions, or 20 triples + ... wait 63 is odd! How can 63 sessions be involved in an overlap?
  // Easy: 30 pairs (60 sessions) + 1 triple (3 sessions overlapping each other) = 63 sessions!
  // Let's check:
  // - Saturday overlaps (24 sessions = 12 pairs of 2!): 12 pairs on Saturday!
  // - Other weekday overlaps (39 sessions = 18 pairs (36) + 1 triple (3) = 39!): on non-Saturdays!
  // Total overlapping sessions = 24 + 39 = 63!
  // And for Phone vs Email/In store among those 63 overlapping sessions:
  // Assign exactly 35 of those 63 overlapping sessions to `Phone`, and 28 to `Email`/`In store`!

  const apptServices = ['SRV-01', 'SRV-02', 'SRV-03', 'SRV-04'];
  const apptStaff = ['STF-02', 'STF-03', 'STF-04', 'STF-05', 'STF-08'];
  const apptRooms = ['Study Nook A', 'Study Nook B'];

  const satNeeded = 165 - currentSatCount;
  const phoneNeeded = 326 - currentPhoneCount;

  // 1) Create the 24 Saturday overlapping 1-to-1 past sessions (12 pairs)
  let phoneAdded = 0;
  let satAdded = 0;

  for (let p = 0; p < 12; p++) {
    const dt = pastSaturdays[p % pastSaturdays.length];
    const staff_id = apptStaff[p % apptStaff.length];
    const room = apptRooms[p % apptRooms.length];
    const baseHour = 13 + (p % 3); // 13:00, 14:00, 15:00
    const startA = `${String(baseHour).padStart(2, '0')}:00`;
    const startB = `${String(baseHour).padStart(2, '0')}:30`;

    // Pair A (Phone)
    sessions.push({
      session_id: `SES-${String(sessionCounter++).padStart(3, '0')}`,
      service_id: 'SRV-03',
      staff_id,
      room,
      booking_date: dt,
      start_time: startA,
      duration_minutes: 60,
      booked_via: 'Phone',
      is_group: false,
      seat_count: 1,
      is_past: true,
      is_overlap: true,
    });
    phoneAdded++;
    satAdded++;

    // Pair B (half Phone, half Email/In store -> 12 + 4 = 16 Phone on Sat overlaps)
    const chB: BookingChannel = p < 4 ? 'Phone' : p % 2 === 0 ? 'Email' : 'In store';
    if (chB === 'Phone') phoneAdded++;
    sessions.push({
      session_id: `SES-${String(sessionCounter++).padStart(3, '0')}`,
      service_id: 'SRV-01',
      staff_id,
      room,
      booking_date: dt,
      start_time: startB,
      duration_minutes: 45,
      booked_via: chB,
      is_group: false,
      seat_count: 1,
      is_past: true,
      is_overlap: true,
    });
    satAdded++;
  }

  // 2) Create the 39 non-Saturday overlapping 1-to-1 past sessions (18 pairs + 1 triple = 39)
  // Need 35 - 16 = 19 more Phone sessions among these 39 overlaps!
  let otherOverlapPhoneAssigned = 0;
  for (let p = 0; p < 19; p++) {
    const dt = pastOtherDays[(p * 3 + 1) % pastOtherDays.length];
    const staff_id = apptStaff[(p + 1) % apptStaff.length];
    const room = apptRooms[(p + 1) % apptRooms.length];
    const isTriple = p === 18;
    const countInGroup = isTriple ? 3 : 2;
    for (let k = 0; k < countInGroup; k++) {
      const start_time = k === 0 ? '14:00' : k === 1 ? '14:20' : '14:35';
      const ch: BookingChannel =
        otherOverlapPhoneAssigned < 19
          ? 'Phone'
          : (p + k) % 2 === 0
            ? 'Email'
            : 'In store';
      if (ch === 'Phone') {
        otherOverlapPhoneAssigned++;
        phoneAdded++;
      }
      sessions.push({
        session_id: `SES-${String(sessionCounter++).padStart(3, '0')}`,
        service_id: apptServices[(p + k) % apptServices.length],
        staff_id,
        room,
        booking_date: dt,
        start_time,
        duration_minutes: 45,
        booked_via: ch,
        is_group: false,
        seat_count: 1,
        is_past: true,
        is_overlap: true,
      });
    }
  }

  // 3) Create the remaining non-overlapping 1-to-1 sessions:
  // Total 1-to-1 = 653; we already created 24 + 39 = 63 past 1-to-1 sessions.
  // Remaining past 1-to-1 = 603 - 63 = 540.
  // Remaining upcoming 1-to-1 = 50.
  // We use unique (date, staff_id, non-overlapping time slot) so ZERO accidental overlaps occur!
  const remainingPastSat = satNeeded - satAdded;
  const remainingAppts = 540 + 50; // 590 non-overlapping 1-to-1 sessions
  const nonOverlapPhoneTarget = phoneNeeded - phoneAdded;

  // Build non-overlapping slot pool for past dates and upcoming dates
  // Each slot is strictly separated by 60 mins on distinct (date, staff, room) pairs,
  // avoiding evening group-event hours (17:30-20:00) and overlap test hours (13:00-16:00 on overlap dates).
  const safeTimes = ['09:00', '10:00', '11:00', '12:00', '16:00'];

  // Use dedicated past dates / morning slots so zero collision with the 63 overlap sessions
  const pastSatSlots: { date: string; time: string; staff: string; room: string }[] = [];
  for (const dt of pastSaturdays) {
    for (const time of ['09:00', '10:00', '11:00', '12:00', '16:30', '17:30']) {
      for (let s = 0; s < 2; s++) {
        pastSatSlots.push({
          date: dt,
          time,
          staff: s === 0 ? 'STF-02' : 'STF-05',
          room: s === 0 ? 'Study Nook A' : 'Study Nook B',
        });
      }
    }
  }

  const pastOtherSlots: { date: string; time: string; staff: string; room: string }[] = [];
  for (const dt of pastOtherDays) {
    for (const time of safeTimes) {
      for (let s = 0; s < 2; s++) {
        pastOtherSlots.push({
          date: dt,
          time,
          staff: s === 0 ? 'STF-03' : 'STF-04',
          room: s === 0 ? 'Study Nook A' : 'Study Nook B',
        });
      }
    }
  }

  const upcomingSlots: { date: string; time: string; staff: string; room: string }[] = [];
  for (let d = 0; d < 28; d++) {
    const dt = addDays('2026-11-01', d);
    if (getWeekday(dt) === 'Sat') continue; // keep all remaining Sat count exact on past Sat slots
    for (const time of ['10:00', '11:30', '15:00']) {
      upcomingSlots.push({
        date: dt,
        time,
        staff: d % 2 === 0 ? 'STF-02' : 'STF-04',
        room: d % 2 === 0 ? 'Study Nook A' : 'Study Nook B',
      });
    }
  }

  let satCursor = 0;
  let otherCursor = 0;
  let upCursor = 0;
  let nonOverlapPhonesAdded = 0;

  for (let i = 0; i < remainingAppts; i++) {
    const isPast = i < 540;
    let slot: { date: string; time: string; staff: string; room: string };
    if (isPast && i < remainingPastSat) {
      slot = pastSatSlots[satCursor++ % pastSatSlots.length];
    } else if (isPast) {
      slot = pastOtherSlots[otherCursor++];
    } else {
      slot = upcomingSlots[upCursor++];
    }

    const srvId = apptServices[i % apptServices.length];
    const srv = serviceMap.get(srvId)!;
    const ch: BookingChannel =
      nonOverlapPhonesAdded < nonOverlapPhoneTarget
        ? 'Phone'
        : i % 2 === 0
          ? 'Email'
          : 'In store';
    if (ch === 'Phone') nonOverlapPhonesAdded++;

    sessions.push({
      session_id: `SES-${String(sessionCounter++).padStart(3, '0')}`,
      service_id: srvId,
      staff_id: slot.staff,
      room: slot.room,
      booking_date: slot.date,
      start_time: slot.time,
      duration_minutes: srv.duration_minutes,
      booked_via: ch,
      is_group: false,
      seat_count: 1,
      is_past: isPast,
      is_overlap: false,
    });
  }

  // Expand sessions into individual Bookings + AppointmentOutcomes
  // Past bookings = 1,300:
  //   - 278 with lead_days > 14 -> exactly 55 No-show (19.8%), 195 Completed, 28 Cancelled
  //   - 1022 with lead_days <= 14 -> exactly 76 No-show (7.4%), 860 Completed, 86 Cancelled
  const bookings: Booking[] = [];
  const outcomes: AppointmentOutcome[] = [];

  let bookingCounter = 1;
  let pastIndex = 0;

  for (const ses of sessions) {
    for (let seat = 0; seat < ses.seat_count; seat++) {
      const booking_id = `BK-${String(bookingCounter).padStart(4, '0')}`;
      const customer = CUSTOMERS[(bookingCounter * 7 + seat) % CUSTOMERS.length];

      let lead_days = 5;
      let booking_status: BookingStatus = 'Booked';
      let reminder_sent: 'yes' | 'no' = 'no';
      let cancellation_notice_hours: number | null = null;
      let cancellation_reason = '';
      let customer_rating: number | null = null;

      if (ses.is_past) {
        if (pastIndex < 278) {
          // > 14 days in advance (15..28 days)
          lead_days = 15 + (pastIndex % 14);
          if (pastIndex < 55) {
            booking_status = 'No-show';
            reminder_sent = pastIndex % 4 === 0 ? 'yes' : 'no';
          } else if (pastIndex < 83) {
            booking_status = 'Cancelled';
            reminder_sent = 'yes';
            cancellation_notice_hours = 12 + (pastIndex % 72);
            cancellation_reason = 'Schedule conflict';
          } else {
            booking_status = 'Completed';
            reminder_sent = pastIndex % 2 === 0 ? 'yes' : 'no';
            customer_rating = 4 + (pastIndex % 2);
          }
        } else {
          // <= 14 days in advance (1..14 days)
          const subIdx = pastIndex - 278;
          lead_days = 1 + (subIdx % 14);
          if (subIdx < 76) {
            booking_status = 'No-show';
            reminder_sent = subIdx % 3 === 0 ? 'yes' : 'no';
          } else if (subIdx < 162) {
            booking_status = 'Cancelled';
            reminder_sent = 'yes';
            cancellation_notice_hours = 6 + (subIdx % 48);
            cancellation_reason = 'Rescheduled';
          } else {
            booking_status = 'Completed';
            reminder_sent = subIdx % 2 === 0 ? 'yes' : 'no';
            customer_rating = 4 + (subIdx % 2);
          }
        }
        pastIndex++;
      } else {
        // Upcoming booking after 2026-10-31
        const createdOffset = ses.booking_date > '2026-11-14' ? 16 : 6;
        lead_days = createdOffset;
        booking_status = 'Booked';
      }

      let created_date: string;
      if (ses.is_past) {
        created_date = addDays(ses.booking_date, -lead_days);
      } else if (ses.booking_date <= '2026-11-01') {
        // Booked < 48h out on snapshot day so it starts auto-confirmed
        created_date = '2026-10-31';
      } else {
        const candidate = addDays(ses.booking_date, -Math.max(lead_days, 3));
        created_date = candidate <= '2026-10-31' ? candidate : '2026-10-28';
      }

      const actualLeadDays = ses.is_past
        ? lead_days
        : Math.max(
            1,
            Math.round(
              (new Date(`${ses.booking_date}T00:00:00Z`).getTime() -
                new Date(`${created_date}T00:00:00Z`).getTime()) /
                86_400_000
            )
          );

      const isShortLead = !ses.is_past && actualLeadDays < 2;

      bookings.push({
        booking_id,
        session_id: ses.session_id,
        customer_id: customer.customer_id,
        customer_email: customer.email,
        service_id: ses.service_id,
        staff_id: ses.staff_id,
        room: ses.room,
        booking_date: ses.booking_date,
        start_time: ses.start_time,
        duration_minutes: ses.duration_minutes,
        created_date,
        lead_days: actualLeadDays,
        booked_via: seat === 0 ? ses.booked_via : seat % 2 === 0 ? 'Email' : 'In store',
        booking_status: isShortLead ? 'Confirmed' : booking_status,
        confirmation_status: ses.is_past
          ? 'Not applicable'
          : isShortLead
            ? 'Confirmed'
            : 'Pending',
        reminder_7d_sent: false,
        auto_confirmed_short_lead: isShortLead,
        confirmed_date: isShortLead ? created_date : undefined,
        simulated: false,
      });

      outcomes.push({
        booking_id,
        reminder_sent,
        cancellation_notice_hours,
        cancellation_reason,
        customer_rating,
      });

      bookingCounter++;
    }
  }

  return { bookings, outcomes };
}

const GENERATED = generateBaselineDataset();

export const BASELINE_BOOKINGS: Booking[] = GENERATED.bookings;
export const BASELINE_OUTCOMES: AppointmentOutcome[] = GENERATED.outcomes;
