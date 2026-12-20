# Project memory

## Product intent & audience

- **HomeCareHub** — multilingual home-services marketplace (find, compare, book professionals) built on existing catalog; goal is a real, secure, production marketplace, not a prototype.
- Exactly three roles: Customer (default for all new registrations), Worker, Admin. Single admin account, provisioned manually via secure Supabase procedure; no self-service role selection or self-promotion.

## Brand personality & voice

- Professional, trustworthy, service-oriented marketplace tone.
- All new UI (modals, forms, dashboards, notifications) must be localized in EN/RU/KK via the existing `src/i18n.ts` typed translation-key pattern.

## Visual design & UX direction

- Existing identity: blue (#1959d1) + white, rounded 2xl cards, extra-bold headings, soft shadows, `section-eyebrow`/`section-title` conventions, soft-spaced responsive layout, mobile-friendly.
- New dashboards should feel like natural extensions — reuse component conventions, no redesign.
- Required UX patterns everywhere: loading states, empty states, error messages, form validation, confirmation dialogs, success notifications, full mobile responsiveness.
- No decorative/no-op interactive elements; every button must be functional or clearly marked unavailable.
- Professional auth modal (Sign In / Sign Up) must preserve booking context and resume the flow after login.

## Decisions, constraints & rationale

- Stack: React 18 + TS + Vite + Tailwind + lucide-react; Supabase (Auth, Postgres, Storage, Realtime) — no Django/other backends; no new UI/icon packages.
- Current architecture: monolithic `src/App.tsx` (view-state "routing", no router/auth yet), fallback catalog in `src/lib/catalog.ts` when Supabase env vars are absent; "Sign In"/"Book Now" are stub toasts — planned hook points.
- Existing DB: `categories`, `providers`, `services`, `reviews` (RLS on, public read only, writes denied); seeded with stable UUIDs; `*_en/_ru/_kk` translated columns; reviews store `reviewer_name`, not user-linked.
- Extend via incremental SQL migrations only; never recreate catalog tables. Planned new tables: `profiles`, `worker_applications`, `worker_documents`, `bookings`, `worker_availability`, `conversations`, `messages`, `notifications`, `favorites`.
- Security: server-side role control via RLS + secure DB functions; frontend never trusted for authorization; never expose service_role keys; identity docs in private Storage buckets, admin-only access; users can't change own roles; workers can't self-activate; only admin approves applications.
- Booking rules: 8-step flow (service → date → slot → address → contacts → description → review → confirm); statuses Pending/Accepted/Declined/In Progress/Completed/Cancelled by Customer/Cancelled by Worker; snapshot service name+price at creation; DB-level double-booking prevention; Asia/Almaty default timezone; no fake payments.
- Messaging: per-booking conversations, realtime text, timestamps, read status, image attachments, unread indicators; RLS restricts to customer + assigned worker (admin only via explicit support path).
- Worker application fields: name, phone, location, experience, skills, description, CV, ID document, optional portfolio photos. Statuses: Pending, Under Review, Interview, Additional Info Required, Approved, Rejected. Rejected/pending applicants stay Customers.
- Reviews table needs a nullable user reference for "My Reviews" + moderation without breaking seeded rows; providers must be linked to approved worker profiles for dashboard ownership.
- Dashboards as new separate files, not growth of `App.tsx`.
- Phased development: inspect → propose architecture/security model → plan → implement in phases; after each phase run tsc, ESLint, production build; report required migrations and Supabase settings. Never claim features work unless frontend + DB + policies are all implemented.
- Auth required only for booking and account features; public browsing stays unauthenticated.

## Open questions & assumptions

- How to link approved workers to existing seeded provider rows (extend `profiles` vs. relation on `providers`) — unresolved.
- Exact shape of reviews extension (nullable user FK + optional booking/service link) pending design.
- Admin account creation procedure details (secure Supabase-side setup) to be documented, not automated.
- Availability/time-slot model for `worker_availability` (weekly recurrence vs. explicit dates) not yet specified.
- Scope of admin "support access" to conversations needs a concrete authorization mechanism.
- Notification delivery (in-app only vs. future email/push) undecided for phase planning.