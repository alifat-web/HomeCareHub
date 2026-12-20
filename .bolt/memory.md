# Project memory

## Product intent & audience

- **HomeCareHub** — multilingual home-services marketplace (find, compare, book professionals) on the existing catalog; goal is a real, secure, production marketplace, not a prototype.
- Exactly three roles: Customer (default for all new registrations), Worker, Admin. Single admin account provisioned manually; no self-service role selection or promotion.

## Brand personality & voice

- Professional, trustworthy, service-oriented marketplace tone.
- All new UI (modals, forms, dashboards, notifications) localized in EN/RU/KK via the existing `src/i18n.ts` typed translation-key pattern.

## Visual design & UX direction

- Existing identity: blue (#1959d1) + white, rounded 2xl cards, extra-bold headings, soft shadows, `section-eyebrow`/`section-title` conventions, responsive soft-spaced layout, mobile-friendly.
- Dashboards must feel like natural extensions — reuse conventions, no redesign.
- Required UX patterns: loading, empty, and error states; form validation; confirmation dialogs; success notifications; full mobile responsiveness.
- No decorative/no-op interactive elements; every button functional or clearly marked unavailable.
- Auth modal (Sign In / Sign Up) must preserve booking context and resume the flow after login.

## Decisions, constraints & rationale

- Stack: React 18 + TS + Vite + Tailwind + lucide-react; Supabase (Auth, Postgres, Storage, Realtime); no new UI/icon packages.
- Current state: monolithic `src/App.tsx` (view-state routing), fallback catalog in `src/lib/catalog.ts` when Supabase env vars absent; Sign In / Book Now are stub toasts. Dashboards will be new separate files, not growth of `App.tsx`.
- Existing DB: `categories`, `providers`, `services`, `reviews` (RLS public read only); seeded with stable UUIDs; `*_en/_ru/_kk` translated columns. Extend via additive, idempotent SQL migrations only — never drop/rename existing tables or policies.
- Planned tables: `profiles`, `worker_applications`, `worker_documents`, `bookings`, `worker_availability`, `conversations`, `messages`, `notifications`, `favorites`.
- **Admin uniqueness (DB-enforced):** signup trigger sets `customer` unconditionally; approval functions hard-code transition to `worker` only; guard trigger rejects any change creating a second admin row. Provisioning: manual Supabase Dashboard user creation + one-time SQL to insert admin `profiles` row; documented, not automated.
- **Privileged-field protection:** column-level `GRANT UPDATE (full_name, phone, avatar_url)` on `profiles` only; `role`, `is_suspended`, `id` not grantable to authenticated role. No client INSERT grant (signup trigger only). Application status/admin notes not updatable by applicants; customer booking cancellations scoped by policy to own pending/accepted bookings.
- **SECURITY DEFINER hardening:** `SET search_path = public, auth`, schema-qualified names, `REVOKE EXECUTE FROM PUBLIC, anon` / grant to `authenticated` only, admin checks repeated inside function bodies, generic returns (no data leakage).
- **Booking conflict prevention:** exclusion constraint (`btree_gist`) on `provider_id` + `tsrange(scheduled_date+start_time, +end_time)` with `&&` for pending/accepted/in_progress — blocks any overlap, not just identical starts; `end_time` derived from service `duration_minutes` snapshot; frontend slot generation respects `worker_availability` windows; constraint is last-line defense for races.
- **Service ownership:** `providers.user_id` (nullable, unique) links approved workers to provider rows; RLS restricts service writes to own provider via `EXISTS` check; admin full rights via `is_admin()`.
- **Documents:** applicants see own application (incl. status/admin note) and document metadata only (column-level SELECT excluding `storage_path`); file bytes in private bucket, admin-only reads via server-generated short-lived signed URLs; re-upload replaces, no re-download.
- **Notifications:** in-app now (table + triggers on booking/message/application events, realtime badges); future email via edge function stamping `email_sent_at` — additive, no migration needed later.
- **Migrations/backups:** `IF NOT EXISTS`/`ADD COLUMN IF NOT EXISTS` (nullable/defaults), policies drop-and-recreate, re-runnable; seeded UUIDs allow clean replay; no destructive reverse scripts — rollback = not applying next migration; Supabase platform backups for DR. Report each phase's migrations; never claim a feature works unless frontend + DB + policies all implemented.
- **Timezone:** UTC (`timestamptz`) in DB; slot `date`/`time` are Almaty wall-clock; all display via shared `Intl.DateTimeFormat` with `timeZone: 'Asia/Almaty'`; "today" computed in Asia/Almaty for slot generation and date pickers.
- Booking rules unchanged: 8-step flow, full status set, service name+price snapshot, no fake payments. Messaging per-booking, realtime, RLS restricted to customer + assigned worker. Auth required only for booking/account features.
- Phased flow: inspect → architecture → plan → implement; after each phase run tsc, ESLint, production build. **No code or DB changes until user's final approval of Phase 1.** Phase 1 scope (proposed): profiles table, role helpers, signup trigger, admin-guard trigger, auth context, sign-in/sign-up modal.

## Open questions & assumptions

- How to link approved workers to existing seeded provider rows vs. extend `providers.user_id` — leaning `providers.user_id`, awaiting confirmation.
- Exact shape of reviews extension (nullable user FK + optional booking/service link) pending design.
- Availability/time-slot model for `worker_availability` (weekly recurrence vs. explicit dates) not yet specified; slot logic assumes weekly windows.
- Scope/mechanism of admin "support access" to conversations still needs a concrete authorization path.
- Notification delivery beyond in-app (email provider choice) deferred; architecture is additive-ready.
- Guard trigger's interplay with the manual provisioning migration (count-zero assumption) should be verified during Phase 1 implementation.