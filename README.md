# RideFlow — Car Rental Management System

Built for **Sqrock IT Solutions — Web Development Internship, Project Phase 1, Task 1**.

A responsive car rental website where visitors can browse a fleet, filter and search for a car, view full specs on a details page, and submit a booking with validated form data. No frameworks — plain HTML, CSS and JavaScript.

## How to run it

No build step or server required.

1. Unzip the folder.
2. Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari).

Everything — routing between "pages," filtering, and booking storage — runs client-side.

## Project structure

```
RideFlow/
├── index.html        All views/markup (single page, JS-driven navigation)
├── css/
│   └── style.css      All styling, theming and responsive rules
├── js/
│   ├── data.js         Fleet inventory (10 cars, 6 categories)
│   └── app.js          Router, rendering, filters, booking + validation, storage
└── README.md
```

## Features (mapped to the brief)

- **Homepage** — hero, fleet stats, "Why RideFlow" section, featured cars, a 3-step "How It Works," and a closing call-to-action.
- **Car listing** — 10 cars with image (icon), name, brand, price/day, fuel type, seats, transmission and live availability status.
- **Search & filter** — text search, category filter, fuel type filter, a max-price slider, and sort (price, rating, name), all combined live with vanilla JS.
- **Booking form** — name, email, phone, pickup/return dates, car selection, optional notes; validates every field on blur and on submit, with inline error messages.
- **Responsive design** — breakpoints for mobile, tablet and desktop.
- **Navbar & footer** — sticky nav with a mobile menu, footer with contact details and social links.

### Bonus features included

- **Dark mode** toggle (persisted in `localStorage`).
- **Car details page** for each vehicle, reached from any car card.
- **Booking history** ("My Bookings") — saved bookings persist in `localStorage`, each with a generated reference code (e.g. `DE-7K2M9P`) and a cancel action.
- **Animation** — scroll-reveal on the homepage sections and smooth view transitions.

## Design notes

The visual language draws from highway signage and dashboard instrumentation — a condensed display face for headlines, a monospace face for prices/specs (styled like a license plate), amber/asphalt as the primary palette, and a small "gauge dot" used consistently for availability status.

## Possible next steps

Login/signup UI and an admin dashboard were left out of this pass to keep the core booking flow solid, but the data layer (`data.js`) and booking storage (`app.js`) are structured so either could be added later without a rewrite.
