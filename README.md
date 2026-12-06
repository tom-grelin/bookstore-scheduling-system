# Neighborhood Bookstore — Scheduling & Confirmation System

An interactive scheduling prototype built for a Systems Analysis & Design project. It tackles high no-show rates on advance appointments by automating customer reminders, confirmation requests, and seat releases.

## Why We Built It
The bookstore manager wanted to charge a $10 no-show fee, so we analyzed 1,300+ historical booking records in Python (Pandas) to see what was actually driving missed appointments. We found that bookings made more than 14 days in advance had a **19.8% no-show rate**—more than double the **7.4%** rate for shorter lead times. Instead of a penalty fee, we designed an automated follow-up workflow projected to cut advance no-shows by 20%–60%.

## What It Does
* **7-Day & 48-Hour Follow-Ups:** Automatically sends a reminder 7 days before a session and a confirmation request 48 hours out (`Awaiting confirmation`). Bookings made less than 48 hours ahead auto-confirm immediately.
* **Auto-Cancellation & Seat Release:** If a booking isn't confirmed within 24 hours, the system blocks late confirmations, marks it `Auto-cancelled`, and reopens the seat in real time.
* **Demo Controls:** Includes a date stepper (`+1 Day`), simulated booking form, browser `localStorage` persistence, and a **Reset demo data** button.

## Quick Test
1. Go to the **Reminders & Cancellations** tab and create a simulated booking 10 days out from the **Simulated Demo Date**`.
2. Move the **Simulated Demo Date** forward to 7 days before the session, then 2 days (48h) before, to trigger the reminder and confirmation emails in the outbox.
3. Either click **Confirm** within 24 hours, or step past the 24-hour window to watch it auto-cancel and reopen the seat.

## Built With
* HTML, CSS, Vanilla JavaScript (`localStorage`)
* Python (Pandas) in Google Colab for the initial data analysis
