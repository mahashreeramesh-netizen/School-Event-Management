# EventSchool – School Event Management System

A web app for planning and running school events: create events, take registrations, check people in on the day, plan the schedule, book resources, coordinate volunteers, track the budget and keep the photos and feedback in one place.

| | |
|---|---|
| **Task ID** | WD-SCH-005 |
| **Student code** | DAS-SCH-005 |
| **Domain** | School Event Management (Education) |
| **Industry** | Education & Event Planning |
| **Company** | Data Alcott Systems – www.dataalcott.com |
| **Internship** | Free Web Development Internship Online |
| **Task link** | https://www.freeinternships.in/blog/ |
| **Live website** | https://mahashreeramesh-netizen.github.io/School-Event-Management/ |
| **Demo video (YouTube)** | https://youtu.be/JO2R0IymL8w |
| **Database** | Not required (JavaScript arrays + localStorage) |

---

## Project Overview

EventSchool is an event management platform made for a school. A principal (Admin), teachers (Coordinators) and student / parent helpers (Volunteers) sign in with their own role. Coordinators create events such as the Science Fair or Sports Day, open registrations, build the running order, request resources and assign volunteers. On the day, anyone at the gate can use the **Check-in Desk** to mark participants as arrived. After the event, photos and feedback are collected and the **Reports** page shows attendance, budget and a printable event report.

Everything is written in plain **HTML, CSS and JavaScript** – no frameworks, no build step and no server. Data is stored in JavaScript arrays and saved to `localStorage`, exactly as the task sheet suggests. Changes made in one browser tab show up in other open tabs straight away (handy for a check-in desk and a dashboard running side by side).

## Demo logins

Click a role on the login screen to fill these in automatically.

| Role | Email | Password | What they can do |
|---|---|---|---|
| Admin | admin@eventschool.in | admin123 | Everything, plus users & roles and school details |
| Coordinator | kavya@eventschool.in | coord123 | Create / edit events, schedule, resources, volunteers, budget, reports, email notices |
| Volunteer | arun@eventschool.in | vol123 | View events, register participants, check-in desk, "My Tasks", upload photos, feedback |

New accounts created with **Create account** start as Volunteers. The Admin can change their role on the Users & Roles page.

## Modules / Pages

| Module / Page | What it does |
|---|---|
| **Dashboard** | Greeting, upcoming / running events, registrations, check-ins, budget used, month calendar, notice board of the next events, registrations by category, budget check and a live "staffroom log" |
| **Event Creation** | Form with title, description, category, status, date (and end date for multi-day events), start / end time, venue, max participants, budget and an optional cover picture. Warns if the venue is already booked |
| **Event Listing** | All events as cards or a table, with search, category, status and upcoming / past filters, seat progress and CSV export |
| **Event Detail** | Banner, key facts, status change, register button and tabs for Overview, Schedule, Registrations, Volunteers, Resources, Budget, Photos and Feedback |
| **Registration Management** | Register students, teachers, parents, guest speakers and volunteers, edit / remove, filters, check-in status and CSV export. Seat limit and duplicate checks |
| **Check-in Desk** | Search by name, registration code or phone and check people in with one tap; live attendance ring and "just arrived" list |
| **Schedule Planning** | Sessions with speaker, time and location, shown as a timeline per day. Overlapping sessions in the same place are flagged |
| **Resource Management** | Venues, equipment, materials, transport and food per event with quantity, cost and status (Requested / Reserved / In Use / Returned). Stops double booking of a venue |
| **Volunteer Coordination** | Volunteers per event with role, contact, availability and a task checklist; volunteers tick off their own tasks under **My Tasks** |
| **Budget Tracking** | Income and expenses per event, planned vs spent, spending by category, over-budget warning and CSV export |
| **Photo Gallery** | Upload photos (resized in the browser), filter by event, lightbox with previous / next |
| **Reports** | Attendance report, budget report, printable per-event report and analytics charts. Export CSV or Print / Save as PDF |
| **Login / Register** | Sign in, create account, three roles (Admin, Coordinator, Volunteer) with different menus and permissions |

### Event categories, statuses and participant types

- **Categories:** Academic, Cultural, Sports, Workshop, Parent-Teacher, Celebration
- **Statuses:** Planning, Open for Registration, In Progress, Completed, Cancelled
- **Participant types:** Student, Teacher, Parent, Guest Speaker, Volunteer

## Features

### Core features
- [x] Event creation (create, view, edit, delete)
- [x] Event listing with search and filters
- [x] Event detail view
- [x] Registration management (add / view / edit / remove)
- [x] Schedule planning
- [x] Resource management
- [x] Volunteer coordination
- [x] Budget tracking
- [x] Photo gallery
- [x] Admin dashboard
- [x] Login / register with roles

### Bonus features
- [x] Export reports – CSV everywhere, Print / Save as PDF on the Reports page
- [x] Event calendar view (month view + day list)
- [x] Email notifications (simulated – saved to the Email Notices page)
- [x] Event analytics and charts (hand made with HTML / SVG, no library)
- [x] Check-in system
- [x] Feedback collection with star ratings
- [x] Dark mode toggle

### Extras I added
- Live sync between open tabs (registrations, check-ins and tasks update instantly)
- Venue clash warning when creating an event and when booking a venue
- Seat limit and duplicate registration check, auto registration codes (e.g. `ASF-031`)
- Global search in the top bar (events, participants, volunteers)
- Fully responsive with a slide-in menu on phones; tables turn into cards on small screens
- Works offline – fonts and icons are bundled in `vendor/`, nothing loads from a CDN

## Screenshots

| Login | Dashboard |
|---|---|
| ![Login](assets/screenshots/01-login.png) | ![Dashboard](assets/screenshots/02-dashboard.png) |

| Event Listing | Event Creation |
|---|---|
| ![Event listing](assets/screenshots/03-event-listing.png) | ![Event creation](assets/screenshots/04-event-creation.png) |

| Event Detail | Register a Participant |
|---|---|
| ![Event detail](assets/screenshots/05-event-detail.png) | ![Register](assets/screenshots/19-register-participant.png) |

| Registrations | Check-in Desk |
|---|---|
| ![Registrations](assets/screenshots/06-registrations.png) | ![Check-in](assets/screenshots/07-check-in-desk.png) |

| Schedule | Resources |
|---|---|
| ![Schedule](assets/screenshots/08-schedule.png) | ![Resources](assets/screenshots/09-resources.png) |

| Volunteers | Budget |
|---|---|
| ![Volunteers](assets/screenshots/10-volunteers.png) | ![Budget](assets/screenshots/11-budget.png) |

| Photo Gallery | Calendar |
|---|---|
| ![Gallery](assets/screenshots/12-photo-gallery.png) | ![Calendar](assets/screenshots/13-calendar.png) |

| Reports | Event Report |
|---|---|
| ![Reports](assets/screenshots/14-reports.png) | ![Event report](assets/screenshots/15-event-report.png) |

| Feedback | Email Notices |
|---|---|
| ![Feedback](assets/screenshots/16-feedback.png) | ![Emails](assets/screenshots/17-email-notices.png) |

| Users & Roles | Volunteer – My Tasks |
|---|---|
| ![Users](assets/screenshots/18-users-roles.png) | ![My tasks](assets/screenshots/22-volunteer-my-tasks.png) |

| Dark Mode | Dark Mode – Event |
|---|---|
| ![Dark mode](assets/screenshots/20-dark-mode.png) | ![Dark event](assets/screenshots/21-dark-event-detail.png) |

**Mobile view**

| Dashboard | Menu | Events |
|---|---|---|
| ![Mobile dashboard](assets/screenshots/23-mobile-dashboard.png) | ![Mobile menu](assets/screenshots/24-mobile-menu.png) | ![Mobile events](assets/screenshots/25-mobile-events.png) |

| Event Detail | Registrations | Calendar |
|---|---|---|
| ![Mobile detail](assets/screenshots/26-mobile-event-detail.png) | ![Mobile registrations](assets/screenshots/27-mobile-registrations.png) | ![Mobile calendar](assets/screenshots/28-mobile-calendar.png) |

## Technologies Used

| Technology | Used for |
|---|---|
| HTML5 | Page structure – one `index.html` with a `<section>` per module |
| CSS3 | Layout (grid + flexbox), theme variables, dark mode, media queries, print styles |
| JavaScript (ES6) | All logic: data, routing, forms, validation, charts, search, export |
| localStorage | Saving data in the browser + live sync between tabs (`storage` event) |
| Font Awesome 6 (bundled) | Icons |
| Baloo 2, Nunito, Kalam (bundled, SIL OFL) | Fonts |

No frameworks and no chart library – the bars, columns and donut charts are plain HTML / SVG.

## Folder Structure

```
school-event-management/
├── index.html            # page layout: login, sidebar, top bar, one section per module
├── css/
│   └── style.css         # theme (orange #F97316 / white / light orange #FED7AA), responsive, dark mode, print
├── js/
│   ├── utils.js          # helpers: dates, escaping, toasts, modal, CSV download, image resize
│   ├── art.js            # crest logo + SVG pictures for event banners and sample photos
│   ├── data.js           # sample data (events, registrations, schedules, resources, volunteers, budget, gallery...)
│   ├── store.js          # data layer: JS arrays + localStorage + live sync between tabs
│   ├── auth.js           # login, register, roles and permissions
│   ├── charts.js         # bar, column and donut charts
│   ├── events.js         # event listing, create / edit form, event detail
│   ├── people.js         # registrations, check-in desk, volunteers, my tasks, users, profile
│   ├── planning.js       # schedule, resources, budget, gallery, feedback
│   ├── reports.js        # reports, CSV / print export, simulated email notices
│   └── script.js         # router, sidebar, top bar, dashboard, calendar, app start
├── assets/
│   ├── favicon.svg
│   └── screenshots/      # screenshots used in this README
└── vendor/               # Font Awesome + fonts (so the site works without a CDN)
```

## Data Storage

As the task sheet says, no database is needed. Each collection is a JavaScript array of objects:

| Array | Fields |
|---|---|
| `events` | id, title, description, category, date, end_date, start_time, end_time, venue, status, max_participants, budget, image, organizer_id |
| `registrations` | id, event_id, code, participant_name, participant_type, class_section, email, phone, registration_date, check_in_status, checked_in_at |
| `schedules` | id, event_id, date, session_title, speaker, start_time, end_time, location |
| `resources` | id, event_id, resource_name, type, quantity, status, cost |
| `volunteers` | id, event_id, name, role, contact, email, availability, assigned_tasks |
| `budget` | id, event_id, category, description, amount, type (Income / Expense), date |
| `gallery` | id, event_id, image_url, caption, upload_date, uploaded_by |
| `users` | id, name, email, role, title, phone, password (hashed) |
| `feedback`, `notifications`, `activity`, `settings` | feedback ratings, simulated emails, activity log, school details |

The arrays are saved in `localStorage` under keys starting with `eventschool.`. Sample data is loaded on the first visit (dates are worked out from today, so there are always past, running and upcoming events). Use **Profile → Reset sample data** to start again.

## How to Run

1. Download or clone this repository.
2. Open `index.html` in Chrome, Edge or Firefox. That's it – no installation.
3. Sign in with one of the demo logins above.

Tip: open the app in two tabs, register a participant in one and watch the count change in the other.

## Deployment (GitHub Pages)

1. Push the files to a public GitHub repository (files at the root of the repo).
2. Repository → **Settings → Pages** → Source: *Deploy from a branch* → Branch `main`, folder `/ (root)` → Save.
3. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

## Learning Outcomes

- Splitting a bigger JavaScript app into small files with one job each
- Building a simple hash router so one HTML page behaves like many pages
- Designing a data layer so pages never touch `localStorage` directly
- Role based menus and permissions on the frontend
- Form validation (time ranges, seat limits, duplicate checks, venue clashes)
- Making tables, calendars and charts responsive without a framework
- Dark mode with CSS variables and print styles for reports

## Author

**Mahashree.R** – Free Web Development Internship, Data Alcott Systems

Task link: https://www.freeinternships.in/blog/
