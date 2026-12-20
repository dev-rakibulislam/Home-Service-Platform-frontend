# AGENTS.md — FixItNow Assignment 5 Frontend

# must follow
- read the "req.md" file before change anything
- see api documentation name "api-doc.md" for changing or adding any new feature

> **Read this file before changing any code.**
>
> This document is the working guide for AI coding agents and human contributors.
> It describes the repository **as it actually exists**, not the assignment's
> desired end state. Do not assume a feature works because a route, component,
> or checklist entry exists.
>
> **Last verified:** 2026-12-08
> **Verified against:** the current frontend source tree and the backend at
> `../assignment-4` (Express + Prisma API).
> **Important:** Running `bunx tsc --noEmit` and `bun run build` currently
> **fails**. See [§15](#15-existing-bugs-and-incomplete-features) for evidence.

---

## Status Legend

| Status | Meaning |
| --- | --- |
| **DONE** | Source implementation exists and appears wired correctly. Runtime behavior may still need manual verification. |
| **PARTIAL** | Some implementation exists, but a required part is missing, broken, or not connected. |
| **TODO** | No implementation found in the frontend. |
| **NEEDS TESTING** | Code exists, but correctness depends on runtime/backend behavior that has not been verified. |
| **PLACEHOLDER** | A route exists but renders only placeholder content. |

---

## 1. Project Overview

FixItNow is a home-service marketplace frontend. Customers browse services and
technicians, choose an available time slot, and create bookings. Technicians
manage availability, services, their profile, and incoming bookings. Admins are
supposed to manage users, bookings, and categories.

This repository is **Assignment 5: frontend only**. It consumes the backend API
from Assignment 4 at `../assignment-4`. The backend is the source of truth for
authentication, authorization, validation, booking state, and payment state.

### Current state at a glance

- Public marketing pages and service browsing exist.
- Login and customer registration work through the backend API, using httpOnly
  cookies.
- Customer dashboard exists but its bookings list calls endpoints that do not
  exist on the backend.
- Technician dashboard, availability management, service CRUD, profile editing,
  and accept/reject actions exist, but the booking lifecycle is incomplete.
- Payment integration is **entirely absent** from the frontend.
- Admin pages are **placeholders**.
- Reviews are **absent** from the frontend.
- The production build, `bunx tsc --noEmit`, and `bun run lint` pass.
- Next.js Proxy (`src/proxy.ts`, formerly middleware) protects dashboard routes
  and auth pages using the httpOnly `accessToken` cookie validated against the
  backend `/auth/me`; there are no global error/not-found/loading routes and no
  automated test suite.

### Authoritative files

| Purpose | File |
| --- | --- |
| Assignment requirements | `todo.md` (gitignored, but present) |
| Frontend API base URL | `.env.local` |
| API client | `src/lib/apiClient.ts` |
| Backend reference | `../assignment-4/src/app.ts` and `../assignment-4/src/modules/**` |
| Backend enums | `../assignment-4/prisma/schema/enum.prisma` |
| Backend database models | `../assignment-4/prisma/schema/*.prisma` |

### Verified vs. assumed

**Verified by source inspection:**

- Route files, components, API calls, hooks, and validation schemas in this repo.
- Backend route registrations, validators, Prisma schema, auth middleware, and
  payment/booking service logic.
- Current TypeScript, Biome, and production-build failures.

**Assumptions / not verified at runtime:**

- That the backend is running locally at `http://localhost:5000`.
- That cookies are accepted by the browser in the local development setup.
  The backend sets `secure: true` cookies; localhost is normally treated as a
  secure context by modern browsers, but this has not been exercised here.
- That the deployed backend referenced in the commented `.env.local` line
  behaves the same as the local assignment-4 code. Treat the local source as
  authoritative.

---

## 2. Tech Stack

| Area | Choice | Notes |
| --- | --- | --- |
| Framework | **Next.js 16.3.4** | App Router, Turbopack build |
| UI runtime | **React 19.2.8** | React Server Components enabled |
| Language | **TypeScript 5**, `strict: true` | Path alias `@/*` → `src/*` |
| Styling | **Tailwind CSS v4** | `@tailwindcss/postcss`; CSS variables in `src/app/globals.css` |
| Component system | **shadcn/ui**, style `radix-sera` | Components live in `src/components/ui` |
| Primitive library | **radix-ui** | Shared Radix package |
| Server state | **TanStack Query v5** | Provider in `src/providers/query.provider.tsx` |
| Forms | **TanStack Form v1** | Used in login/signup; many other forms use local state |
| Validation | **Zod v4** | Auth schemas exist; service schemas exist but are not used by UI |
| HTTP client | **ofetch** | `credentials: "include"`; no Bearer-token handling |
| Toasts | **sonner** | `<Toaster />` in root layout |
| Icons | **lucide-react** | Used throughout |
| Dates | **date-fns** installed but unused | Native `Date` is used instead |
| Theming | **next-themes** | Only used by the sonner wrapper |
| Lint/format | **Biome 2.4.2** | `bun run lint`, `bun run format` |
| Tests | **None** | No test runner or test files |
| Package manager | **Bun** | `bun.lock` is committed |

**Not installed:** React Hook Form, Axios, Stripe SDK, any SSLCommerz SDK, any
testing library. Do not add a dependency casually; reuse what is present.

### Scripts

```bash
bun dev             # next dev
bun run build       # next build (currently fails type checking)
bun start           # next start
bun run lint        # biome check (currently fails)
bun run format      # biome format --write
bunx tsc --noEmit   # manual type check (currently fails)
```

`npx` was not available in the verification environment. Use `bunx` or the
project's local binaries.

---

## 3. Actual Architecture

### Directory layout

```text
src/
├── app/
│   ├── (public)/
│   │   ├── (authentication)/        # /login, /register
│   │   ├── (marketing)/             # /about-us, /privacy-policy
│   │   ├── services/                # listing, details, booking
│   │   ├── technicians/             # technician listing only
│   │   ├── layout.tsx               # public navbar + footer
│   │   └── page.tsx                 # home page
│   ├── dashboard/
│   │   ├── admin/                   # guard + placeholders
│   │   ├── customer/                # overview, bookings, profile
│   │   ├── technician/              # overview, bookings, availability, services, profile
│   │   ├── layout.tsx               # sidebar shell
│   │   └── page.tsx                 # role-based redirect
│   ├── globals.css
│   └── layout.tsx                   # root layout, fonts, metadata, providers
├── api/                             # raw API functions (ofetch)
├── components/
│   ├── auth/                        # RoleGuard, logout
│   ├── bookings/                    # booking form
│   ├── dashboard/                   # sidebar, nav-user, profile forms
│   ├── form/                        # login/signup forms
│   ├── public/                      # home/nav/footer sections
│   ├── service/                     # service grid/header
│   ├── shared/                      # small shared pieces
│   ├── technician/                  # technician card
│   └── ui/                          # shadcn/ui primitives
├── config/                          # navigation, site metadata
├── hooks/                           # TanStack Query hooks
├── lib/                             # API client, availability, utils
├── providers/                       # QueryClientProvider
├── type/                            # shared booking types
└── validation/                      # Zod schemas
```

### Data flow

```text
Page / component
  → hook from src/hooks
    → function in src/api
      → ofetch client (src/lib/apiClient.ts)
        → Express API at NEXT_PUBLIC_BACKEND_BASE_URL
          → httpOnly cookies authenticate the request
```

### Architectural facts

- Pages that use hooks or browser APIs are marked `"use client"`. The root
  layout and public marketing pages are server components where possible.
- `src/proxy.ts` (Next.js 16's Proxy/middleware convention) runs on
  `/dashboard`, `/dashboard/*`, `/login`, and `/register`. It reads the httpOnly
  `accessToken` cookie server-side, validates it via backend `GET /auth/me`,
  redirects unauthenticated users to `/login?callbackUrl=...`, sends role
  mismatches to the user's own dashboard, and sends authenticated users away
  from `/login` and `/register`. `RoleGuard` remains a client-side fallback.
- There are **no** server actions and **no** route handlers under `app/api`.
- There is **no** global `error.tsx`, `not-found.tsx`, or route-level
  `loading.tsx`.
- API functions are centralized in `src/api`; components generally do not call
  `ofetch` directly.
- The TanStack Query client is a browser singleton with a 60-second
  `staleTime`; there is no custom retry/error policy.
- Most dashboards use query invalidation after mutations, but several mutations
  do not expose success/error toasts.
- The repository uses an external `cn` package. `src/lib/utils.ts` re-exports
  `cn` from `"cn"`, and UI components import `cn` from `"cn"` directly. Follow
  the existing import style unless deliberately standardizing it.

---

## 4. Verified Implementation Inventory

### 4.1 Public and authentication routes

| Route | File | What it does | Status |
| --- | --- | --- | --- |
| `/` | `src/app/(public)/page.tsx` | Hero, featured services, how-it-works | DONE |
| `/services` | `src/app/(public)/services/page.tsx` | Service listing, client-side search, filters, pagination | PARTIAL |
| `/services/[id]` | `src/app/(public)/services/[id]/page.tsx` | Service details, technician summary, weekly availability, book button | DONE |
| `/services/[id]/booking` | `src/app/(public)/services/[id]/booking/page.tsx` | Auth-gated booking page with availability and summary | DONE |
| `/technicians` | `src/app/(public)/technicians/page.tsx` | Technician listing cards | PARTIAL |
| `/about-us` | `src/app/(public)/(marketing)/about-us/page.tsx` | Marketing content | DONE |
| `/privacy-policy` | `src/app/(public)/(marketing)/privacy-policy/page.tsx` | Marketing content | DONE |
| `/login` | `src/app/(public)/(authentication)/login/page.tsx` | Login form | DONE |
| `/register` | `src/app/(public)/(authentication)/register/page.tsx` | Customer registration form | PARTIAL |

Notable gaps:

- `/technicians/[id]` does **not** exist.
- The technician card's “Book Service” button is non-functional.
- Registration supports `CUSTOMER` and `TECHNICIAN` role selection with
  conditional technician fields and Zod validation; after success it fetches
  `user`, notifies, and redirects to the role's dashboard.

### 4.2 Dashboard routes

| Route | File | What it does | Status |
| --- | --- | --- | --- |
| `/dashboard` | `src/app/dashboard/page.tsx` | Redirects to role-specific dashboard | DONE |
| `/dashboard/customer` | `src/app/dashboard/customer/page.tsx` | Recent bookings, quick actions | PARTIAL |
| `/dashboard/customer/bookings` | `src/app/dashboard/customer/bookings/page.tsx` | Booking list, filters, stats | PARTIAL |
| `/dashboard/customer/profile` | `src/app/dashboard/customer/profile/page.tsx` | Read-only profile | PARTIAL |
| `/dashboard/technician` | `src/app/dashboard/technician/page.tsx` | Stats and recent bookings | PARTIAL |
| `/dashboard/technician/bookings` | `src/app/dashboard/technician/bookings/page.tsx` | Booking cards, accept/reject | PARTIAL |
| `/dashboard/technician/availability` | `src/app/dashboard/technician/availability/page.tsx` | Availability create/delete/list | DONE |
| `/dashboard/technician/services` | `src/app/dashboard/technician/services/page.tsx` | Technician service CRUD list | DONE |
| `/dashboard/technician/services/create` | `src/app/dashboard/technician/services/create/page.tsx` | Create service | DONE |
| `/dashboard/technician/services/[id]/edit` | `src/app/dashboard/technician/services/[id]/edit/page.tsx` | Edit service | PARTIAL |
| `/dashboard/technician/profile` | `src/app/dashboard/technician/profile/page.tsx` | Technician account + profile edit | PARTIAL |
| `/dashboard/admin` | `src/app/dashboard/admin/page.tsx` | Placeholder (“admin dd”) | PLACEHOLDER |
| `/dashboard/admin/users` | `src/app/dashboard/admin/users/page.tsx` | Placeholder (“users”) | PLACEHOLDER |

Missing dashboard routes referenced by existing UI:

- `/dashboard/customer/bookings/[id]` — links exist in customer overview and
  booking list, but the route does not exist.
- `/dashboard/profile` — linked from the public navbar, but the route does not
  exist.
- `/dashboard/admin/technicians`, `/dashboard/admin/bookings`,
  `/dashboard/admin/services`, `/dashboard/admin/settings` — present in
  `src/config/navigation.ts`, but no route files exist.

### 4.3 API modules

| File | Functions | Backend endpoints called |
| --- | --- | --- |
| `src/api/auth.api.ts` | `userLogin`, `userRegister`, `userLogout`, `getMe` | `POST /auth/login`, `POST /auth/register`, `POST /auth/logout`, `GET /auth/me` |
| `src/api/service.api.ts` | `HomePageServiceList`, `ServiceList`, `ServiceDetails`, `createService`, `MyServiceList`, `deleteService`, `updateService` | `GET /services/homepage/`, `GET /services/`, `GET /services/:id`, `POST /services`, `GET /services/my-services`, `DELETE /services/:id`, `PATCH /services/:id` |
| `src/api/booking.api.ts` | `getMyRecentBookings`, `createBooking`, `getMyCusBookings`, `getCustomerBookings` | `GET /booking/my-bookings/recent`, `POST /booking`, `GET /bookings?...`, `GET /booking/my-bookings?...` |
| `src/api/technician.api.ts` | `getAvailableTechnicians`, `updateTechnicianProfile`, `createAvailability`, `getMyAvailability`, `deleteAvailability`, `getMyBookings`, `updateMyBooking` | `GET /technician`, `PUT /technician/update-profile`, `POST /technician/`, `GET /technician/availability`, `DELETE /technician/availability/:id`, `GET /technician/bookings`, `POST /technician/update-booking/:id` |
| `src/api/category.api.ts` | `getAllCategory` | `GET /category` |

### 4.4 Hooks

| File | Hooks |
| --- | --- |
| `src/hooks/auth.hook.ts` | `useLogin`, `useRegister`, `useGetMe`, `useLogout` |
| `src/hooks/booking.hook.ts` | `useCreateBooking`, `useGetMyBookings(params)`, `useGetCustomerBookings(page, limit)` |
| `src/hooks/category.hook.ts` | `useGetCategory`, `useGetMyRecentBookings` |
| `src/hooks/service.hook.ts` | `useGetServices`, `useGetServicesDetails`, `useGetAllServices`, `useGetMyServices`, `useCreateService`, `useDeleteService`, `useUpdateService` |
| `src/hooks/technician.hook.ts` | `useGetAvailableTechnicians`, `useUpdateTechnicianProfile`, `useGetMyAvailability`, `useCreateAvailability`, `useDeleteAvailability`, `useGetMyBookings()`, `useUpdateMyBooking` |

**Known hook barrel bug:** `src/hooks/index.ts` re-exports both
`booking.hook.ts` and `technician.hook.ts`, and both export a
`useGetMyBookings`. This produces `TS2308` and breaks the technician dashboard
build. The two hooks have different signatures.

### 4.5 Reusable components

- `RoleGuard` — client-side role gate.
- `LogoutButton` — mutation + query cache clear + redirect.
- `Navbar`, `Footer`, `Hero`, `FeaturedServices`, `HowItWorks`.
- `ServicesHeader`, `ServicesGrid`, `TechnicianCard`.
- `BookingForm` — date/time selection from weekly availability.
- `DashboardSidebar`, `NavUser`.
- `TechnicianProfile`, `ProfileForm` (the latter is unused).
- shadcn/ui primitives: button, input, label, textarea, select, card, badge,
  avatar, dropdown-menu, sheet, sidebar, skeleton, spinner, separator, field,
  navigation-menu, tooltip, sonner.

---

## 5. Assignment Checklist

Legend: **DONE**, **PARTIAL**, **TODO**, **NEEDS TESTING**.

### Phase 01 — Setup and Architecture

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Next.js + TypeScript + App Router | DONE | Next 16.3.4, App Router under `src/app` |
| Tailwind CSS + shadcn/ui | DONE | Tailwind v4, `components.json`, UI primitives |
| ofetch / HTTP client | DONE | `src/lib/apiClient.ts` |
| TanStack Query | DONE | Provider + hooks |
| Zod | DONE | Auth schemas and service schemas |
| React Hook Form | TODO | Not installed; TanStack Form is used instead |
| date-fns | DONE | Installed, but unused |
| Lucide React | DONE | Used throughout |
| Environment variables | DONE | `.env.local` defines `NEXT_PUBLIC_BACKEND_BASE_URL` |
| `next/image` remote patterns | TODO | `next.config.ts` is empty; only local images are used |
| Centralized API client with credentials | DONE | `credentials: "include"` |
| TanStack Query provider | DONE | Root layout wraps `QueryProvider` |
| Reusable folder structure | DONE | Different names than suggested, but coherent |
| Global layout, fonts, metadata | DONE | `src/app/layout.tsx` |
| Toast system | DONE | sonner |

### Phase 02 — Design System and Shared Components

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Color palette, typography, spacing | DONE | Tailwind tokens + CSS variables in `globals.css` |
| Button | DONE | `src/components/ui/button.tsx` |
| Input | DONE | `src/components/ui/input.tsx` |
| Select | DONE | `src/components/ui/select.tsx` |
| Textarea | DONE | `src/components/ui/textarea.tsx` |
| Card | DONE | `src/components/ui/card.tsx` |
| Dialog | TODO | No dialog primitive; native `window.confirm` is used |
| Dropdown | DONE | `src/components/ui/dropdown-menu.tsx` |
| Sheet | DONE | `src/components/ui/sheet.tsx` |
| Booking status badge | PARTIAL | `Badge` exists; status mappings are duplicated and inconsistent |
| Skeleton loaders | DONE | `skeleton.tsx`, used in technician pages |
| Empty state component | PARTIAL | Ad hoc markup + `SectionMessage`; no shared empty-state API |
| Error state component | PARTIAL | Ad hoc error cards; no shared error boundary |
| DataTable | TODO | No shared table component |
| Pagination component | PARTIAL | Bespoke pagination in `ServicesGrid`; customer page has separate controls |
| Responsive Navbar and Footer | DONE | Public layout |
| Dashboard Sidebar and Header | DONE | `dashboard/layout.tsx`, `sidebar.tsx` |

### Phase 03 — Authentication and Authorization

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Registration page UI | DONE | `signup-form.tsx` |
| Role selection (`CUSTOMER` / `TECHNICIAN`) | DONE | Role selector; technician fields shown conditionally and validated |
| Login page UI | DONE | `login-form.tsx` |
| React Hook Form + Zod | PARTIAL | TanStack Form + Zod is used instead |
| Integrate `POST /auth/register` | DONE | `userRegister` |
| Integrate `POST /auth/login` | DONE | `userLogin` |
| Cookie-based auth handling | DONE | Backend sets httpOnly cookies; ofetch includes credentials |
| AuthProvider or `useAuth` hook | DONE | `useGetMe` hook (no React context) |
| Role-based Next.js middleware | DONE | `src/proxy.ts` validates `accessToken` against backend `/auth/me` and redirects by role |
| Protect customer routes | DONE | Proxy role check + client `RoleGuard` fallback |
| Protect technician routes | DONE | Proxy role check + client `RoleGuard` fallback |
| Protect admin routes | PARTIAL | Proxy role check + `RoleGuard`; page content is placeholder |
| Implement logout | DONE | `LogoutButton` |
| Handle 401 and 403 responses | PARTIAL | Redirects via guards; no centralized interceptor |
| Redirect authenticated users to their dashboard | DONE | Auth layout and `/dashboard` redirect |

### Phase 04 — Public Website

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Homepage hero | DONE | `components/public/hero.tsx` |
| Featured services | DONE | `futuredService.tsx` |
| Top-rated technicians section | TODO | Commented out in `src/app/(public)/page.tsx` |
| How-it-works section | DONE | `howItWorks.tsx` |
| CTA and footer | DONE | `footer.tsx` |
| Integrate `GET /api/services` | DONE | Homepage and listing use `/services/homepage/` and `/services/` |
| Services listing page | DONE | `/services` |
| Integrate `GET /api/categories` | PARTIAL | Hook exists and is used in technician service forms, not in the public category filter |
| Integrate `GET /api/technicians` | DONE | `/technicians` |
| Search | PARTIAL | Client-side filtering of the current page only; backend `searchTerm` is not sent |
| Category filter | PARTIAL | Sends category **name** as `category`; backend expects `categoryId` UUID. Categories are derived from the current page. |
| Location filter | TODO | Sent as `location`; active backend route ignores it |
| Rating filter | TODO | Sent as `minRating`; active backend route ignores it |
| Price range filter | TODO | Sent as `maxPrice`; active backend route ignores it |
| Sorting | TODO | No UI; backend supports `sortBy`/`sortOrder` |
| Responsive service grid | DONE | Tailwind responsive grid |
| Loading skeletons and error handling | PARTIAL | Listing has skeletons/error; technicians page only shows “Loading...” |

### Phase 05 — Technician Profile and Booking

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Technician profile page | PARTIAL | Technician information is embedded in service details; no `/technicians/[id]` page |
| Integrate `GET /api/technicians/:id` | TODO | Frontend has no API function or page for this endpoint |
| Display bio, skills, experience | PARTIAL | Displayed in service details and cards, not a dedicated profile |
| Display ratings and reviews | PARTIAL | Rating is displayed; reviews are not implemented |
| Display service pricing | DONE | Service details |
| Booking form | DONE | `components/bookings/booking-form.tsx` |
| Service selection | PARTIAL | Booking starts from a service details page; no selector |
| Date picker | DONE | Native date input |
| Fetch technician availability | DONE | Availability comes from service details response |
| Available vs. booked slots | PARTIAL | Slots are generated from weekly availability; existing bookings are not subtracted client-side |
| Time-slot selection | DONE | Buttons generated in 30-minute increments |
| Booking form validation | PARTIAL | Manual checks; no Zod schema; relies on backend for conflicts |
| Integrate booking creation API | DONE | `POST /booking` |
| Success/error toast | DONE | sonner |
| Redirect after booking | DONE | Redirects to `/dashboard/customer/bookings`, whose API is currently broken |

### Phase 06 — Customer Dashboard

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Customer dashboard layout | DONE | `customer/layout.tsx` + shared dashboard shell |
| Customer overview page | DONE | Recent bookings + quick actions |
| Integrate `GET /api/bookings` | PARTIAL | Calls nonexistent `/booking/my-bookings`; backend list is `GET /booking` |
| Booking statistics | PARTIAL | Counts only the current page, not all bookings |
| Booking history list | PARTIAL | UI exists, but the list endpoint is broken |
| Status badges | PARTIAL | Includes `REJECTED`, which is not a backend enum and causes type errors |
| Booking details page | TODO | Links point to a route that does not exist |
| Conditional cancel button | TODO | Absent |
| Booking cancellation API | TODO | No frontend call; backend endpoint also does not mutate status |
| Integrate `GET /api/payments` | TODO | Absent |
| Payment history table | TODO | Absent |
| Payment status and transaction details | TODO | Absent |
| Review submission form | TODO | Absent |
| Reviews only for completed bookings | TODO | Absent |
| Review submission API | TODO | Absent |

### Phase 07 — Technician Dashboard

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Technician dashboard layout | DONE | `technician/layout.tsx` |
| Overview statistics cards | DONE | Total/pending/accepted/in-progress/completed |
| Upcoming jobs | PARTIAL | Recent bookings by creation date; no upcoming-date filter |
| Pending booking requests | PARTIAL | List filtering exists; `/technician/pending-booking` is not used |
| Integrate `GET /api/technician/profile` | TODO | Backend has no such route; `GET /auth/me` is used |
| Technician profile edit form | DONE | Bio, experience, hourly rate, skills |
| Skills and experience fields | DONE | `TechnicianProfile` |
| Pricing management | DONE | Hourly rate + service prices |
| Profile picture upload | TODO | Absent |
| Profile update API | DONE | `PUT /technician/update-profile` |
| Integrate `GET /api/technician/availability` | DONE | `useGetMyAvailability` |
| Availability calendar | PARTIAL | List/form, not a calendar |
| Working-hour selection | DONE | Day + start/end time |
| Unavailable time blocks | TODO | No blocked-time model/UI |
| Availability create/update/delete | PARTIAL | Create and delete exist; no update |
| Technician booking management table | PARTIAL | Card list, not a table |
| Integrate `GET /api/technician/bookings` | DONE | `useGetMyBookings()` (blocked by barrel conflict) |
| Accept booking | DONE | `status: "ACCEPTED"` |
| Decline booking | DONE | `status: "CANCELLED"` |
| Mark in-progress | TODO | No UI; backend only allows updates while booking is `PENDING` |
| Mark completed | TODO | No UI and no backend endpoint for accepted/in-progress bookings |
| Optimistic updates or invalidation | DONE | Query invalidation after mutation |

### Phase 08 — Payment Integration

| Requirement | Status |
| --- | --- |
| Payment initiation page | TODO |
| Booking and payment summary | TODO |
| Pay Now button for `ACCEPTED` bookings | TODO |
| Integrate payment creation | TODO |
| Handle SSLCommerz redirect URL | TODO |
| `/payment/success` page | TODO |
| `/payment/cancel` page | TODO |
| Handle payment status from backend | TODO |
| Prevent payment for invalid booking states | TODO |
| Payment loading and error states | TODO |

Backend payment endpoints exist, but no frontend code calls them.

### Phase 09 — Admin Dashboard

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Admin dashboard layout | PARTIAL | Guard + shared shell exist; content is placeholder |
| Global statistics cards | TODO | Absent |
| Admin statistics API | TODO | No backend statistics endpoint |
| Total users/bookings/revenue | TODO | Absent |
| User management table | TODO | Placeholder page |
| Integrate `GET /api/admin/users` | TODO | Backend endpoint exists |
| User search | TODO | Absent |
| User pagination | TODO | Absent |
| Ban user | TODO | Absent |
| Unban user | TODO | Absent |
| Category management page | TODO | Absent |
| Integrate `GET /api/admin/category` | TODO | Backend endpoint exists |
| Create category form | TODO | Backend `POST /category` exists |
| Edit category | TODO | No backend endpoint |
| Delete category | TODO | No backend endpoint |

### Phase 10 — Error Handling and UX

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Global `error.tsx` | TODO | Absent |
| Global `not-found.tsx` | TODO | Absent |
| Route-level `loading.tsx` | TODO | Absent |
| Handle API network errors | PARTIAL | Some pages show error cards; many rely on generic messages |
| Handle validation errors | PARTIAL | Auth errors shown via field errors; service forms use `alert()` |
| Toasts for all mutations | PARTIAL | Many mutations have toasts; delete-service and some updates do not |
| Confirmation dialogs | PARTIAL | Native `window.confirm`, not a design-system dialog |
| Disabled/loading states | DONE | Most forms and buttons disable while pending |
| Responsive mobile navigation | DONE | Sheet-based mobile menu |
| Keyboard accessibility | NEEDS TESTING | No systematic audit |
| Labels and accessible controls | PARTIAL | Most forms have labels; some controls lack explicit descriptions |
| Prevent duplicate submissions | DONE | `isPending` guards on most forms |
| Empty data states | PARTIAL | Present in several dashboards; not centralized |

### Phase 11 — Testing and Finalization

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Registration and login | NEEDS TESTING | No automated tests; backend must be running |
| Role-based route protection | NEEDS TESTING | Client-side only |
| Public service browsing | NEEDS TESTING | Backend-dependent |
| Search and filters | NEEDS TESTING | Filters are misaligned with backend contract |
| Technician profile page | TODO | No dedicated page |
| Booking creation | NEEDS TESTING | Logic exists; backend availability rules apply |
| Unavailable slot prevention | NEEDS TESTING | Client generates slots; backend rejects conflicts |
| Booking cancellation | TODO | No frontend UI; backend no-op |
| Technician accept/decline | NEEDS TESTING | UI exists |
| Job lifecycle transitions | TODO | In-progress/completed missing |
| Payment redirect and return flow | TODO | Entire flow absent |
| Review submission | TODO | Entire flow absent |
| Admin user management | TODO | Placeholder |
| Category management | TODO | Absent |
| Mobile responsiveness | NEEDS TESTING | No manual device pass recorded |
| All dashboard routes | NEEDS TESTING | Build currently fails |
| Browser console errors | NEEDS TESTING | Several `console.log` statements remain |
| TypeScript checks | TODO | `bunx tsc --noEmit` fails with 7 errors |
| Biome lint/format check | TODO | 103 errors, 52 warnings, 1 info |
| Production build | TODO | `bun run build` fails type checking |
| Fix critical bugs | TODO | See §15 |
| README with setup instructions | TODO | README is still the default create-next-app text |
| Deploy frontend | NEEDS TESTING | No deployment evidence in repository |

---

## 6. Backend API Integration

### 6.1 Connection details

| Item | Value |
| --- | --- |
| Base URL | `process.env.NEXT_PUBLIC_BACKEND_BASE_URL` |
| Current local value | `http://localhost:5000/api/v1` |
| Commented production value | `https://trusted-home-service-platform.vercel.app/api/v1` |
| Auth transport | httpOnly `accessToken` cookie (backend also accepts `Authorization: Bearer`) |
| Credentials | `credentials: "include"` in ofetch |
| API prefixes | `/api/v1/auth`, `/api/v1/admin`, `/api/v1/category`, `/api/v1/technician`, `/api/v1/booking`, `/api/v1/payment`, `/api/v1/services`, `/api/v1/review` |
| CORS | Backend allows `http://localhost:3000` and a deployed frontend origin, with credentials |
| Response envelope | `{ success, message, data, metaData?, errorDetails? }` |

The client throws at module load if `NEXT_PUBLIC_BACKEND_BASE_URL` is missing.
`.env.local` is gitignored, so a fresh clone must create it.

Backend error responses use the same envelope. Validation errors arrive in
`errorDetails` (usually an array of `{ path, message }`). The backend often
returns `201` for successes beyond resource creation (including login, profile
reads, and category reads).

### 6.2 Auth endpoints (verified from backend routes)

| Method + path | Auth | Request | Response / notes |
| --- | --- | --- | --- |
| `POST /auth/register` | Public | `{ name, email, password, role?, phoneNumber?, address?, userName?, bio?, hourlyRate?, experienceYears?, skills? }` | Sets `accessToken` and `refreshToken` cookies. Returns `{ accessToken, refreshToken }` with `201`. `role` defaults to `CUSTOMER`. Technician fields are required when `role === "TECHNICIAN"`. |
| `POST /auth/login` | Public | `{ email, password }` | Sets cookies. Returns `{ accessToken, refreshToken }` with `201`. |
| `POST /auth/logout` | Public | — | Clears both cookies. `200`. |
| `GET /auth/me` | Any authenticated role | — | User without password, including `technicianProfile`. Backend returns `201`. |

**Security warning:** the backend register validator accepts
`role: "ADMIN"` and does not restrict who may register as an admin. This is a
backend issue, not something the frontend currently exposes in its UI.

### 6.3 Service endpoints

| Method + path | Auth | Request | Response / notes |
| --- | --- | --- | --- |
| `GET /services/` | Public | Query: `page`, `limit`, `searchTerm`, `categoryId`, `sortBy` (`createdAt`/`price`/`name`), `sortOrder` (`asc`/`desc`) | Returns active services from available/active technicians with rating ≥ 4.1. `data` is an array; `metaData` has `page`, `limit`, `total`, `totalPages`. |
| `GET /services/homepage/` | Public | — | Up to 6 active services from available/active technicians with rating ≥ 4.1. |
| `GET /services/:id` | Public | — | Service details (active only) with category name and technician profile data. |
| `POST /services/` | `TECHNICIAN` | `{ name (6–32), description (6–255), price > 0, duration positive int, categoryId UUID }` | Creates a service owned by the authenticated technician. Returns `201`. |
| `GET /services/my-services` | `TECHNICIAN` | `page`, `limit` | Technician's own services, including category and booking count. `metaData` is the pagination object. |
| `PATCH /services/:id` | `TECHNICIAN` | Partial service payload | Ownership-checked. Returns updated service with category. |
| `DELETE /services/:id` | `TECHNICIAN` | — | Ownership-checked. Hard-deletes if no bookings exist; otherwise sets `isActive: false`. |

**Important implementation detail:** `src/modules/service/service.route.ts`
registers `POST /` twice (once with validation, once without) and registers
`GET /` only to `getServicesController`. The older `getAllService` function that
accepts `category` (name), `location`, `minRating`, and `maxPrice` is **not
mounted**. As a result:

- The services page's category/location/rating/price filters are ignored by the
  active backend route.
- The frontend must send `categoryId`, `searchTerm`, `sortBy`, and `sortOrder`
  for server-side filtering/sorting.
- The server list response does not include service descriptions, `isActive`,
  technician IDs, or technician user objects. The current UI uses fallbacks, but
  types overstate what is returned.

### 6.4 Technician endpoints

| Method + path | Auth | Request | Response / notes |
| --- | --- | --- | --- |
| `GET /technician/` | Public | Optional `location`, `minRating`, `maxRate`, `minExperience` | Available technician profiles. Includes user name/address/email. Omits `isAvailable`, timestamps, and does not filter by technician `status`. |
| `GET /technician/:id` | Public | — | Technician profile with services. Does not include the user relation. |
| `POST /technician/` | `TECHNICIAN` | `{ dayOfWeek, startTime "HH:mm", endTime "HH:mm" }` | Creates an availability slot. `201`. |
| `GET /technician/availability` | `TECHNICIAN` | — | Current technician's availability slots. |
| `DELETE /technician/availability/:id` | `TECHNICIAN` | — | Deletes an owned availability slot. |
| `PUT /technician/update-profile` | `TECHNICIAN` | `{ bio?, hourlyRate?, experienceYears?, skills? }` | Updates profile. Backend returns `201`. |
| `GET /technician/pending-booking` | `TECHNICIAN` | — | **Bug:** returns all `PENDING` bookings, not just the requesting technician's. |
| `GET /technician/bookings` | `TECHNICIAN` | — | All bookings for the technician, including customer and service. |
| `POST /technician/update-booking/:id` | `TECHNICIAN` | `{ status: BookingStatus }` | Only bookings owned by the technician and currently `PENDING` can be updated. The validator accepts every enum value, but the frontend only uses `ACCEPTED` and `CANCELLED`. |

There is no `GET /technician/profile` endpoint. Use `GET /auth/me` for the
technician's own account/profile data.

### 6.5 Booking endpoints

| Method + path | Auth | Request | Response / notes |
| --- | --- | --- | --- |
| `POST /booking/` | `CUSTOMER` | `{ serviceId, bookingDate "YYYY-MM-DD", bookingTime "HH:mm" }` | Creates a `PENDING` booking. Requires an availability slot covering the time; rejects a conflicting `PENDING`/`ACCEPTED`/`IN_PROGRESS` booking at the same datetime. `201`. |
| `GET /booking/` | `CUSTOMER` | `page`, `limit`, `status`, `sortOrder` | Returns `data: { bookings, metaData }` (nested). This is the correct customer booking-list endpoint. |
| `GET /booking/my-bookings/recent` | `CUSTOMER` | — | Last 5 bookings, shape: `{ id, bookingDate, status, price, service, technician: { id, name } }`. |
| `GET /booking/:id` | `CUSTOMER` | — | Booking with technician availability. **No ownership check** — any customer can read any booking by ID. |
| `POST /booking/cancel/:id` | `CUSTOMER` | — | Validates existence and rejects `IN_PROGRESS`/`COMPLETED`, but **does not update the status**. No ownership check. Effectively a no-op cancellation. |

Frontend mismatches:

- `getMyCusBookings` calls `GET /bookings?...` (plural). No such backend route.
- `getCustomerBookings` calls `GET /booking/my-bookings?...`. No such backend
  route.
- The correct list endpoint is `GET /booking/`, and its payload is nested under
  `data`, not a top-level `data` array.
- The frontend includes `REJECTED` in customer status unions and UI. The backend
  Prisma enum has no `REJECTED`.

### 6.6 Payment endpoints

| Method + path | Auth | Request | Response / notes |
| --- | --- | --- | --- |
| `POST /payment/` | `CUSTOMER` | `{ bookingId UUID, provider: "STRIPE" \| "SSLCOMMERZ" }` | Booking must belong to the user and be `ACCEPTED`. Already-paid bookings return a message with `paymentUrl: null`. Otherwise creates/updates a `PENDING` payment and returns `{ transactionId, paymentUrl }`. `201`. |
| `POST /payment/success` | Public | SSLCommerz payload, including `tran_id` and `val_id` (form-urlencoded) | Verifies via SSLCommerz, marks payment `PAID`, and sets booking to `IN_PROGRESS`. Returns `{ paymentStatus, bookingStatus }`. |
| `POST /payment/fail` | Public | SSLCommerz payload including `tran_id` | Verifies the failed transaction and marks payment `FAILED`. |
| `GET /payment/` | `CUSTOMER` | — | **Bug:** queries `Payment` with `where: { id: userId }`, so it normally returns nothing. |
| `GET /payment/:id` | `CUSTOMER` | — | Single payment by ID; no ownership check. |

The payment validator accepts `STRIPE`, but the Prisma enum only contains
`SSLCOMMERZ`, and the service always uses SSLCommerz. Send `SSLCOMMERZ` only.

Backend `.env` currently points `success_url` and `fail_url` at the **backend**
(`http://localhost:3000/api/v1/payment/success` and `.../fail`, despite the
backend running on port 5000). These are not frontend pages. A complete payment
flow needs a deliberate redirect/landing strategy; do not assume a frontend
payment page already receives the callback.

### 6.7 Review, category, and admin endpoints

| Method + path | Auth | Request | Response / notes |
| --- | --- | --- | --- |
| `POST /review/:id` | `CUSTOMER` | `{ rating 1–5 int, comment 1–255 }` | `:id` is the booking ID. Booking must belong to the customer and be `COMPLETED`; one review per booking. Updates technician average rating. `201`. |
| `GET /category/` | Public | — | Category list. Backend returns `201`. |
| `POST /category/` | `ADMIN` | `{ name 6–32, description 6–255 }` | Creates a category. `201`. |
| `GET /admin/users` | `ADMIN` | — | All users with technician profiles. **Backend does not omit passwords.** |
| `PATCH /admin/users/:id` | `ADMIN` | `{ status: "UNBAN" \| "BAN" }` | Updates user status. |
| `GET /admin/bookings` | `ADMIN` | `status`, `customerId`, `technicianId`, `page`, `limit`, `fromDate`, `toDate` | Paginated bookings with customer/technician/service summaries. |
| `GET /admin/category` | `ADMIN` | — | Category list. |

### 6.8 API integration rules

- Never invent an endpoint, payload field, or response shape. Verify it in
  `../assignment-4/src/modules/**` first.
- Prefer the active route in `*.route.ts`; dead/unmounted controllers are not a
  contract.
- Keep API functions in `src/api` and query/mutation logic in `src/hooks`.
- Normalize the backend envelope in one place when fixing response-shape bugs;
  do not scatter ad hoc `data.data` handling across pages.
- Do not add mock API responses or fallback data that makes a broken integration
  look functional. Surface the error instead.

---

## 7. Authentication and Authorization Rules

### Backend authentication

- Tokens are set as httpOnly cookies named `accessToken` and `refreshToken`.
- Access token lifetime is configured as `1d`; refresh token lifetime is `7d`.
- Backend middleware accepts either `Authorization: Bearer <token>` or the
  `accessToken` cookie.
- Middleware loads the user from the database on every protected request and
  checks the `status` claim against the current DB status.
- Banned users (`status === "BAN"`) receive `403`.
- There is **no refresh endpoint**. The refresh cookie is set but never used by
  the frontend. When the access token expires, the user must log in again.
- Cookies are set with `secure: true` and `sameSite: "lax"`. Local development
  depends on the browser accepting secure cookies on localhost.

### Role matrix (backend-enforced)

| Capability | CUSTOMER | TECHNICIAN | ADMIN |
| --- | --- | --- | --- |
| Register/login/logout | Public | Public | Public |
| View own profile (`/auth/me`) | Yes | Yes | Yes |
| Browse public services/technicians/categories | Yes | Yes | Yes |
| Create booking | Yes | No | No |
| List own bookings | Yes | No | No |
| Cancel booking | Endpoint exists, non-functional | No | No |
| Create payment | Yes (accepted bookings) | No | No |
| Create review | Yes (completed bookings) | No | No |
| Manage availability | No | Yes | No |
| Update technician profile | No | Yes | No |
| Create/update/delete own services | No | Yes | No |
| View/update own technician bookings | No | Yes | No |
| Manage all users | No | No | Yes |
| View all bookings | No | No | Yes |
| View admin categories | No | No | Yes |
| Create category | No | No | Yes |

### Frontend authorization

- `RoleGuard` calls `useGetMe`, redirects unauthenticated users to
  `/login?callbackUrl=...`, and redirects authenticated users with the wrong
  role to their role-specific dashboard.
- Customer, technician, and admin layouts wrap children in `RoleGuard` with the
  appropriate role list.
- The public authentication layout redirects already-authenticated users to
  their role-specific dashboard.
- `/dashboard` redirects to the role-specific dashboard.
- `src/proxy.ts` protects dashboard routes and auth pages before rendering. It
  forwards the httpOnly `accessToken` cookie server-side to backend
  `GET /auth/me`; it never reads tokens from client JavaScript or decodes
  unverified JWTs. Backend authorization remains the real security boundary.
- There is no centralized 401/403 interceptor. Expired sessions redirect via
  proxy/guards and fail API calls with page-level error handling.

---

## 8. Booking Lifecycle and Status Mapping

### Backend enum (`BookingStatus`)

```text
PENDING | ACCEPTED | IN_PROGRESS | COMPLETED | CANCELLED
```

There is **no `REJECTED`** status in the backend.

### Actual backend transitions

| From | Action / endpoint | To | Notes |
| --- | --- | --- | --- |
| — | `POST /booking/` (customer) | `PENDING` | Requires a matching availability slot and no time conflict. |
| `PENDING` | `POST /technician/update-booking/:id` (technician) | `ACCEPTED` | Frontend “Accept”. |
| `PENDING` | `POST /technician/update-booking/:id` (technician) | `CANCELLED` | Frontend “Reject” (misleadingly labelled). |
| `PENDING` | Same endpoint, any enum value | Any status | Backend validator allows any `BookingStatus`, so the API technically permits `PENDING → COMPLETED`, etc. The frontend does not use this. |
| `ACCEPTED` | `POST /payment/` then SSLCommerz success | `IN_PROGRESS` | Payment success marks the booking in progress. |
| `IN_PROGRESS` | — | `COMPLETED` | **No endpoint exists.** |
| `PENDING` / `ACCEPTED` | `POST /booking/cancel/:id` (customer) | Nothing | Endpoint validates but does not change status. |
| Any | Admin | — | Admin can view bookings but has no status-update endpoint. |

### Frontend status mapping

| Frontend location | Allowed statuses | Problem |
| --- | --- | --- |
| `src/type/booking.ts` | Includes `REJECTED` | Backend cannot return `REJECTED`; type mismatch |
| `src/api/booking.api.ts` | Includes `REJECTED` | Same mismatch |
| `src/api/technician.api.ts` | Backend enum only | Correct |
| Customer bookings page | Includes `REJECTED` in filters/styles | Causes `TS2353`/`TS7053` errors |
| Technician bookings page | Backend enum only | Correct |

### Scheduling semantics

- `bookingDate` is sent as `YYYY-MM-DD`; `bookingTime` as `HH:mm`.
- Backend combines them into a `DateTime`.
- Availability matching uses the day of week and checks that the requested time
  falls between `startTime` and `endTime`.
- Backend conflict detection only checks the **exact same datetime** for active
  statuses, not the full service duration.
- The frontend generates 30-minute slots and stops when adding the service
  duration would exceed the availability window. It does not know existing
  bookings; the server is the final authority.
- Backend stores only `bookingDate` (datetime); there is no separate
  `bookingTime` column. The technician booking type lacks `bookingTime`, and the
  technician page formats time from `bookingDate`.

### Status display conventions

- Use backend values exactly: `PENDING`, `ACCEPTED`, `IN_PROGRESS`, `COMPLETED`,
  `CANCELLED`.
- Do not add `REJECTED` unless the backend enum is changed.
- If product language says “Reject”, map it to `CANCELLED` and label the UI
  accordingly without changing the API contract.
- Centralize status colors/labels when touching status UI; the current mappings
  are duplicated in multiple pages.

---

## 9. Payment Workflow

### Backend flow (verified)

1. A customer has an `ACCEPTED` booking.
2. Frontend calls `POST /payment/` with
   `{ bookingId, provider: "SSLCOMMERZ" }`.
3. Backend verifies booking ownership and `ACCEPTED` status, creates or reuses a
   `Payment` row, initializes SSLCommerz, and returns
   `{ transactionId, paymentUrl }`.
4. Frontend redirects the browser to `paymentUrl`.
5. SSLCommerz redirects/posts to backend-configured `success_url` or `fail_url`.
6. Backend verifies the transaction, updates payment status, and on success
   updates the booking to `IN_PROGRESS`.
7. The customer should return to a meaningful frontend result page.

### Current frontend state

- No payment API module.
- No payment hooks.
- No “Pay Now” UI.
- No `/payment/success` route.
- No `/payment/cancel` route.
- No payment history in the customer dashboard.
- No display of payment status or transaction ID.

### Backend payment data model

```text
Payment {
  id, transactionId, bookingId, bankTranId?, validationId?,
  amount, currency, provider, status, paidAt?,
  cardBrand?, cardType?, cardIssuer?, cardCategory?, riskLevel?
}
```

Enums:

```text
PaymentProvider = SSLCOMMERZ
PaymentStatus   = PENDING | PAID | FAILED
```

### Rules and cautions

- Only `ACCEPTED` bookings can be paid.
- Use `SSLCOMMERZ`; `STRIPE` is accepted by the validator but not supported by
  the database enum/service.
- The frontend must not mark a payment successful based on a URL query alone.
  The backend verification endpoint is authoritative.
- The backend success/fail URLs are currently backend URLs, not frontend pages.
  Any change to those URLs must be coordinated with the backend configuration.
- `GET /payment/` is broken; do not build payment history yet without fixing or
  confirming it.
- `GET /payment/:id` works but has no ownership check. Do not rely on it as an
  authorization boundary.

---

## 10. Customer Features

### Implemented

- Customer-only dashboard route protection via `RoleGuard`.
- Overview with recent bookings and quick actions.
- Booking list UI with statistics, status filter, refresh, and pagination.
- Read-only profile page showing name, email, phone, address, role, and status.
- Booking creation from a service details page, with date/time selection.

### Broken or incomplete

- Booking list calls a nonexistent endpoint, so it will show an error/empty state
  against the real backend.
- Booking detail links point to a missing route.
- Cancellation UI and functional cancellation are absent.
- Payment history and “Pay Now” are absent.
- Review submission is absent.
- Profile editing is absent; the `ProfileForm` component exists but is unused and
  has no submit handler.
- Statistics count only the current page.
- Customer status UI includes the nonexistent `REJECTED` status.

### Key files

- `src/app/dashboard/customer/**`
- `src/api/booking.api.ts`
- `src/hooks/booking.hook.ts`
- `src/hooks/category.hook.ts` (`useGetMyRecentBookings`)
- `src/components/bookings/booking-form.tsx`

---

## 11. Technician Features

### Implemented

- Technician-only dashboard route protection.
- Overview with booking counts and recent bookings.
- Booking list with customer/service details and status filters.
- Accept and reject actions while a booking is `PENDING`.
- Availability create/delete/list.
- Service list, create, edit, and delete.
- Profile edit for bio, experience, hourly rate, and skills.
- Query invalidation after most mutations.
- Confirmation prompts for destructive/important actions.

### Broken or incomplete

- Duplicate `useGetMyBookings` export breaks type checking for technician pages.
- “Reject” sends `CANCELLED`, which is correct for the backend but may confuse
  users; no `REJECTED` status exists.
- No mark-in-progress or mark-completed actions. Backend has no transition for
  accepted bookings.
- No profile picture upload.
- Availability is a list/form, not a calendar; no update action; no blocked
  times.
- `/technician/pending-booking` is unused and backend-scoped incorrectly.
- Service create/edit use `alert()` for validation and manual state instead of
  Zod/TanStack Form.
- Edit service does not receive `categoryId` from `GET /services/:id`, so the
  category select starts empty.
- Service create’s Cancel link points to `/dashboard/technician/service`
  (singular), which does not exist. Edit’s back/cancel links also use the
  singular path.
- Profile update expects `technicianProfile` from `GET /auth/me`; if the backend
  profile is missing, the page renders `null`.
- No payments/reviews visibility for technicians.

### Key files

- `src/app/dashboard/technician/**`
- `src/api/technician.api.ts`
- `src/api/service.api.ts`
- `src/hooks/technician.hook.ts`
- `src/hooks/service.hook.ts`
- `src/components/dashboard/profile/technician-profile.tsx`

---

## 12. Admin Features

### Implemented

- Admin-only dashboard route protection.
- Shared dashboard shell/sidebar.
- Admin navigation entries in `src/config/navigation.ts`.
- Placeholder pages for `/dashboard/admin` and `/dashboard/admin/users`.

### Not implemented

- Statistics cards or admin statistics API.
- User table, search, pagination, ban/unban.
- Booking management.
- Category management.
- Technician/service/settings pages referenced by navigation.
- Any use of the existing backend admin endpoints.

Because the backend already exposes `GET /admin/users`, `PATCH /admin/users/:id`,
`GET /admin/bookings`, and `GET /admin/category`, the admin dashboard can be
built without inventing endpoints. `POST /category` exists for category
creation; category edit/delete do not.

---

## 13. UI/UX Conventions

- **Design system:** shadcn/ui (`radix-sera`) with Tailwind utility classes and
  CSS-variable color tokens (`background`, `foreground`, `primary`, `muted`,
  `card`, etc.). Prefer existing primitives over raw HTML controls.
- **Icons:** `lucide-react`. Keep icon sizing consistent (`size-4`, `size-5`).
- **Toasts:** `sonner`, usually `toast.success`, `toast.error`, `toast.info`.
- **Currency:** Bangladeshi taka, formatted with `৳` and
  `Number(value).toLocaleString("en-BD")`.
- **Dates:** native `Date` plus `toLocaleDateString("en-BD", ...)`. `date-fns` is
  installed but unused; do not introduce a second date convention without a
  reason.
- **Loading:** skeletons for larger dashboard sections, `Loading`/`Spinner` for
  full-page or button states.
- **Layout:** public pages use a max-width container (`max-w-7xl`) with responsive
  padding. Dashboards use the shared sidebar shell.
- **Marketing visual language:** teal/blue accents, large rounded cards,
  gradients, generous spacing.
- **Responsive behavior:** mobile-first Tailwind breakpoints; mobile navigation
  uses `Sheet`.
- **Confirmation:** currently `window.confirm`; a design-system dialog is a
  future improvement, not an established pattern.
- **Do not** add a new global style system, CSS framework, or component library
  without explicit approval.

---

## 14. Coding Standards

### TypeScript

- `strict` mode is enabled. Do not weaken it or add blanket `any` to silence
  errors.
- Use the `@/*` path alias for imports from `src`.
- Prefer explicit types for API payloads and responses. The current code has many
  `any` values; new code should reduce them, not add more.
- Keep shared domain types in `src/type` or the relevant API module. Do not
  duplicate enums across files.
- When importing a type only, use `import type` where practical.

### React and Next.js

- Add `"use client"` only when a file uses hooks, browser APIs, or event
  handlers.
- Keep data fetching in hooks; keep raw HTTP calls in `src/api`.
- Use TanStack Query for server state, caching, and invalidation.
- Do not fetch the same data independently in sibling components when a hook
  already exists.
- Prefer composition and existing UI primitives over new bespoke widgets.
- Do not add server actions or route handlers unless the task requires them and
  the architecture is discussed first.

### Forms and validation

- Auth forms use TanStack Form + Zod. New forms should follow that pattern.
- Service create/edit currently use local state and `alert()`; if you touch them,
  migrate to Zod + inline field errors + sonner, not more `alert()` calls.
- Always show field-level validation where possible, and show API errors near
  the form or via toast.
- Disable submit buttons while a mutation is pending.

### API code

- Keep endpoint paths in `src/api` modules.
- Match the backend's actual payload and response shape. If the response is
  nested (`data.bookings`), normalize it in the hook or API function rather than
  in every page.
- Use query keys that include all filters/pagination inputs.
- Invalidate the narrowest relevant query after mutations.
- Do not silently swallow errors.

### Styling

- Use Tailwind utility classes and CSS variables.
- Follow the surrounding spacing/rounding/color patterns.
- Keep responsive classes on new layouts.
- Do not introduce inline styles unless necessary.

### Formatting and linting

- Biome is the formatter/linter. Run `bun run format` before finishing.
- `bun run lint` is currently failing; do not assume a clean baseline. Fix errors
  in files you touch, and record unrelated failures.
- Do not disable lint rules broadly. Use targeted, justified suppressions only.

### File and naming conventions

- Pages: `page.tsx`; layouts: `layout.tsx`.
- Components: PascalCase filenames in feature folders; shadcn primitives keep
  their existing lowercase names.
- Hooks: `use*.ts` / `use*` exports.
- API functions: camelCase verbs (`getMe`, `createBooking`).
- Keep route folders lowercase and kebab-case when multiword.

---

## 15. Existing Bugs and Incomplete Features

This section records verified issues. Do not treat them as design decisions.

### 15.1 Build and type-check failures (verified 2026-12-08)

`bunx tsc --noEmit` reports 7 errors:

1. `src/app/dashboard/customer/bookings/page.tsx:42` — `REJECTED` is not in the
   `BookingStatus` type imported from `@/api`.
2. `src/app/dashboard/customer/bookings/page.tsx:103` — indexing a
   `Record<BookingStatus, string>` with a status that includes `REJECTED`.
3. `src/app/dashboard/customer/bookings/page.tsx:199` — indexing
   `Partial<Record<BookingStatus, number>>` with `REJECTED`.
4. `src/app/dashboard/customer/bookings/page.tsx:200` — same as above.
5. `src/app/dashboard/technician/bookings/page.tsx:240` — `useGetMyBookings`
   resolves to the booking-hook signature requiring one argument.
6. `src/app/dashboard/technician/page.tsx:75` — same duplicate-export problem.
7. `src/hooks/index.ts:4` — duplicate export `useGetMyBookings` from
   `booking.hook` and `technician.hook`.

`bun run build` fails at the “Running TypeScript” step with the same errors.

### 15.2 Lint/format failures (verified 2026-12-08)

`bun run lint` (`biome check`) reports:

- **103 errors**
- **52 warnings**
- **1 info**

Major categories:

- 57 unsorted imports/exports (`assist/source/organizeImports`).
- 36 formatter differences.
- Array-index keys in several components.
- Extra hook dependencies (`setOpenMobile`).
- `==` usage.
- Unexplained `any` values.
- `suppressions/incorrect` warnings.
- `noDocumentCookie`, `noImgElement`, and accessibility findings.

The failures are repository-wide; do not claim a clean lint run until fixed.

### 15.3 API contract and data bugs

| Severity | Bug | Impact |
| --- | --- | --- |
| Critical | Customer booking list calls `GET /bookings` and `GET /booking/my-bookings`, neither of which exists. | Customer booking history never loads against the real backend. |
| Critical | Backend `GET /booking/` returns `data: { bookings, metaData }`; frontend expects top-level `data[]` and `metaData`. | Even after fixing the URL, the UI would show no bookings. |
| High | `useGetMyBookings` is exported twice from the hooks barrel. | Type-check/build failure; technician pages call the wrong signature. |
| High | Frontend sends service filters `category` (name), `location`, `minRating`, `maxPrice`; active backend route expects `categoryId`, `searchTerm`, `sortBy`, `sortOrder`. | Category/location/rating/price filters do nothing. |
| High | Customer status UI includes `REJECTED`; backend has no such enum. | Type errors and impossible UI states. |
| High | Backend cancel endpoint does not change booking status. | Customers cannot actually cancel bookings. |
| High | No endpoint or UI to complete an accepted/in-progress booking. | Technician job lifecycle stops at `IN_PROGRESS`. |
| High | Backend `GET /technician/pending-booking` returns all pending bookings. | Cross-technician data exposure if used. |
| High | `POST /technician/update-booking/:id` accepts any `BookingStatus` while pending. | API permits invalid transitions (e.g., pending → completed). |
| High | Backend `GET /booking/:id` and `GET /payment/:id` lack ownership checks. | Cross-customer data exposure. |
| High | Backend `GET /admin/users` returns password hashes. | Sensitive data exposure if admin UI is built naively. |
| Medium | Backend register permits `role: "ADMIN"`. | Privilege escalation through direct API calls. |
| Medium | Backend payment validator accepts `STRIPE`, but DB enum/service only supports SSLCommerz. | Misleading contract; use `SSLCOMMERZ`. |
| Medium | Backend `GET /payment/` queries `Payment.id` with the user ID. | Payment history is effectively broken. |
| Medium | `POST /services/` is registered twice. | Redundant/confusing route registration. |
| Medium | `GET /services/:id` does not return `categoryId`; edit service form expects it. | Edit form category starts empty and requires reselection. |
| Medium | `GET /services/` select omits `description`, `isActive`, `technician.id`, and `technician.user`. | Frontend types claim fields that are absent at runtime. |
| Medium | `GET /technician/` omits `isAvailable` and does not filter `status = ACTIVE`. | Listing may include unavailable/pending technicians and lacks a field the UI might expect. |
| Medium | Backend success/fail payment URLs point to backend JSON endpoints, not frontend pages. | Redirected users leave the app; no result UI. |
| Low | Navbar profile link points to `/dashboard/profile`, which does not exist. | 404 for profile menu item. |
| Low | Customer detail links point to a nonexistent route. | 404 from overview and booking list. |
| Low | Technician service create/edit Cancel/Back links use `/dashboard/technician/service` (singular). | 404. |
| Low | TechnicianCard “Book Service” button has no handler/link. | Dead CTA. |
| Low | `console.log` remains in public pages and signup form. | Noise in production console. |
| Low | `alert()` is used for service form validation. | Inconsistent UX; blocks the browser. |
| Low | `NavUser` expects `avatar`, but backend user field is `image`; sidebar passes `data.data`. | Avatar falls back to “FTN”; non-fatal. |
| Low | `ProfileForm` is unused and has no submit handler. | Dead code; don't assume it works. |
| Low | Signup form claims an 8-character minimum while schema allows 6. | Inconsistent copy. |
| Low | Customer statistics count only the current page. | Misleading totals/pending counts. |
| Low | Services page categories are derived only from the current page. | Category filter options are incomplete and unstable across pages. |

### 15.4 Dead or misleading code

- `getMyCusBookings` in `src/api/booking.api.ts` is not used.
- The top-rated technicians section in the home page is commented out.
- `ProfileForm` is unused.
- `useGetMyBookings(params)` from `booking.hook.ts` is effectively unused; the
  technician hook of the same name is intended for technician pages.
- Backend service list controller `getServiceController`/`getAllService` is not
  mounted.
- `GET /technician/pending-booking` exists but is unused by the frontend.

### 15.5 Backend environment mismatch

- Backend `.env` has `success_url`/`fail_url` pointing at port `3000` under
  `/api/v1/payment/...`, while the backend itself runs on port `5000` and the
  frontend also uses port `3000`. Do not assume these URLs are reachable or
  correct.
- Frontend `.env.local` is gitignored and points to localhost. A missing env file
  crashes the API client at import time.

---

## 16. Missing Features

The following are absent and must be built deliberately:

1. **Payment flow**
   - Initiation UI from accepted bookings.
   - Payment API module and hooks.
   - Redirect handling.
   - `/payment/success` and `/payment/cancel` pages.
   - Payment status/history.
   - Invalid-state guards.

2. **Customer completion**
   - Functional booking list against `GET /booking/`.
   - Booking detail page and API call.
   - Cancellation UI plus a backend fix or explicit confirmation of behavior.
   - Profile editing (customer fields).
   - Reviews for completed bookings.

3. **Technician completion**
   - Mark in-progress / completed lifecycle.
   - Profile picture upload.
   - Availability update/blocked times.
   - Job filtering by date/status and proper pending-request source.
   - Service form validation migration off `alert()`.

4. **Admin dashboard**
   - Statistics.
   - User list/search/pagination/ban-unban.
   - Booking management.
   - Category management (create; read).
   - Admin-only layout/navigation correctness.

5. **Public site completion**
   - Dedicated technician profile route.
   - Working technician card CTA.
   - Server-side search/filter/sort wired to the real query parameters.
   - Top-rated technicians section.
   - Category filter sourced from `GET /category`.

6. **Platform quality**
   - ~~Middleware route protection~~ Done via `src/proxy.ts`.
   - Global `error.tsx`, `not-found.tsx`, route `loading.tsx`.
   - Centralized API error handling.
   - Accessible dialogs instead of `window.confirm`.
   - Automated tests and a real README.

---

## 17. Prioritized Roadmap

### P0 — Restore a healthy baseline

1. Fix the duplicate `useGetMyBookings` export (rename one hook or stop
   re-exporting both).
2. Remove `REJECTED` from frontend booking types/UI or add a coordinated
   backend enum change. Prefer removing it.
3. Fix remaining TypeScript errors so `bunx tsc --noEmit` and `bun run build`
   pass.
4. Triage Biome errors in touched files; run `bun run format`.
5. Add a real README with setup, env, backend, and run instructions.

### P1 — Repair core customer/technician data flows

1. Change customer booking list to `GET /booking/` and normalize
   `data.bookings` + `data.metaData`.
2. Fix customer statistics to use backend totals or fetch all pages.
3. Add booking detail route and use `GET /booking/:id`.
4. Fix service filters to use `categoryId`, `searchTerm`, `sortBy`, `sortOrder`;
   source categories from `GET /category`.
5. Fix service list/detail response types to match actual backend selects.
6. Fix edit-service `categoryId` by returning it from the backend or loading it
   from the technician's service list.
7. Fix broken links (`/dashboard/profile`, service singular paths, booking
   detail).
8. Replace `alert()` with inline validation + toasts.

### P2 — Complete the booking lifecycle

1. Add UI for in-progress/completed transitions.
2. Add or coordinate a backend endpoint for accepted → in-progress → completed.
3. Implement customer cancellation UI, but first fix backend cancellation or
   document its intended behavior.
4. Decide whether “reject” should remain `CANCELLED` or become a new backend
   status; do not change the enum unilaterally.
5. Add technician pending-request UI using a correctly scoped endpoint (fix the
   backend query first).

### P3 — Payment integration

1. Add payment API/hooks and a “Pay Now” action for `ACCEPTED` bookings.
2. Handle `paymentUrl` redirect.
3. Coordinate SSLCommerz success/fail URLs with the backend.
4. Build frontend result pages and verify status server-side.
5. Add payment history after fixing `GET /payment/`.

### P4 — Reviews and admin

1. Review form on completed bookings.
2. Review submission and technician rating refresh.
3. Admin users table, search, pagination, ban/unban.
4. Admin bookings and categories.
5. Admin statistics (requires backend support).

### P5 — UX, security, and testing

1. Global error/not-found/loading routes.
2. Accessible confirmation dialogs.
3. 401/403 handling and session-expiry UX.
4. Middleware or server-side route protection if required by the assignment.
5. Mobile/keyboard/accessibility pass.
6. Manual end-to-end test matrix and automated tests where practical.
7. Deployment verification.

---

## 18. AI Coding Agent Instructions

These rules are mandatory for future agents.

### Before implementing

1. **Inspect before implementing.** Read the relevant page, API module, hook,
   type, validation schema, and the corresponding backend route/service.
2. **Never rebuild a working feature.** If a feature already exists, extend or
   fix it.
3. **Never overwrite working code without a reason.** If you must replace
   something, explain why and preserve behavior.
4. **Reuse existing components, API functions, hooks, utilities, and styles.**
   Search `src/components`, `src/api`, `src/hooks`, `src/lib`, and `src/validation`
   first.
5. **Follow the current architecture.** API calls go in `src/api`; query logic
   goes in `src/hooks`; pages compose components; shadcn primitives live in
   `src/components/ui`.
6. **Do not invent backend APIs, payload fields, response fields, or enums.**
   Verify them in `../assignment-4/src/modules/**` and
   `../assignment-4/prisma/schema/**`.
7. **Do not use mock data as real data.** Do not stub a broken endpoint with
   fake bookings, fake payments, or fake users. If the backend is unavailable,
   show an honest loading/error state.
8. **Preserve existing functionality.** Do not delete routes, hooks, or
   components merely because they look unused until you verify usage and intent.
9. **Implement incrementally.** Make the smallest coherent change, then verify
   it.
10. **Ask before major architecture changes.** This includes adding middleware,
    changing the auth model, introducing a new state library, changing the
    backend contract, or restructuring the route tree.

### While implementing

- Read the actual file before editing it.
- Keep edits localized and consistent with surrounding code.
- Do not run destructive git operations or rewrite unrelated files.
- Do not modify `.env.local` values to point at production unless the user asks.
- Do not change the backend repository unless the task explicitly includes
  backend work. If a backend fix is required, report it clearly.
- Do not add dependencies without checking whether an existing package already
  covers the need.
- If a requirement is ambiguous, ask instead of guessing.

### Verification after implementing

Run, at minimum:

```bash
bun run format
bun run lint
bunx tsc --noEmit
bun run build
```

If a command fails for pre-existing reasons, report the exact failure and
separate it from failures introduced by your change. Do not claim success based
only on source inspection.

Manual checks should include:

- Login, logout, and role redirects.
- Customer booking list and detail.
- Technician booking actions.
- Service create/edit/delete.
- Availability create/delete.
- Payment initiation/return if touched.
- Mobile layout for changed pages.
- Browser console for new errors.

### Reporting

When finished, report:

1. **Created files** (absolute or repo-relative paths).
2. **Modified files**, with a one-line reason for each.
3. **Features implemented** and their status.
4. **Verification commands and results**.
5. **Known remaining issues or assumptions**.
6. **Checklist updates** (see below).

### Checklist maintenance

- Update the relevant status in this file when a feature is completed or a bug
  is fixed.
- Update `todo.md` phase checkboxes only when the underlying requirement is
  actually complete and verified, not merely scaffolded.
- If you discover a new contract mismatch, add it to §15 rather than leaving it
  as tribal knowledge.

### Hard “do not” list

- Do not rebuild authentication, the sidebar, the design system, or the service
  CRUD from scratch.
- Do not replace TanStack Query with another data layer.
- Do not replace TanStack Form with React Hook Form unless the user requests it.
- Do not introduce mock API servers or hardcoded data.
- Do not add `REJECTED` to backend-facing types.
- Do not assume `/booking/my-bookings` or `/bookings` exists.
- Do not assume `GET /payment/` works.
- Do not assume the payment success/fail URLs point at this frontend.
- Do not assume admin pages are implemented because their navigation entries
  exist.
- Do not make broad formatting-only commits that obscure functional changes.

---

## 19. Testing and Completion Criteria

### 19.1 Required commands

```bash
bun install
bun run format
bun run lint
bunx tsc --noEmit
bun run build
bun dev
```

The backend must also be running (Assignment 4) with a reachable database and
matching CORS configuration.

### 19.2 Environment checklist

- `.env.local` exists and defines `NEXT_PUBLIC_BACKEND_BASE_URL`.
- Backend is running at the configured URL.
- Backend CORS allows the frontend origin (`http://localhost:3000` by default).
- Backend database is seeded with users, categories, services, and availability.
- Test accounts exist for `CUSTOMER`, `TECHNICIAN`, and `ADMIN`.
- No production credentials are committed.

### 19.3 Manual test matrix

#### Authentication

- [ ] Register a customer.
- [ ] Confirm the account is created with role `CUSTOMER`.
- [ ] Login with valid credentials.
- [ ] Reject invalid credentials with a useful message.
- [ ] Confirm httpOnly cookies are set.
- [ ] Logout clears cookies and redirects to `/login`.
- [ ] Authenticated users are redirected away from `/login` and `/register`.
- [ ] Customer cannot open technician/admin dashboards.
- [ ] Technician cannot open customer/admin dashboards.
- [ ] Admin cannot open customer/technician dashboards.
- [ ] Banned users are rejected by the API.

#### Public site

- [ ] Home page loads hero, featured services, and how-it-works.
- [ ] Services page loads data and pagination.
- [ ] Search filters visible services.
- [ ] Category filter sends an ID and changes results.
- [ ] Location/rating/price filters either work or are removed/hidden until
      supported.
- [ ] Service details load for a valid ID and show an error for an invalid ID.
- [ ] Technician listing loads.
- [ ] Technician card CTA navigates to a real profile or booking flow.

#### Booking

- [ ] Booking page requires authentication.
- [ ] Only available days/times are selectable.
- [ ] Past dates are rejected.
- [ ] Conflicting bookings are rejected by the backend.
- [ ] Successful booking appears in the customer dashboard.
- [ ] Booking appears in the correct technician's dashboard.
- [ ] Booking status starts as `PENDING`.
- [ ] Technician can accept a pending booking.
- [ ] Technician can decline a pending booking.
- [ ] Accepted booking can be paid.
- [ ] In-progress/completed transitions work (once implemented).
- [ ] Cancellation works (once implemented).
- [ ] Unauthorized users cannot read/modify another user's booking.

#### Payments

- [ ] Pay Now appears only for `ACCEPTED` bookings.
- [ ] Payment initialization returns a gateway URL.
- [ ] Browser redirects to SSLCommerz.
- [ ] Success returns to a frontend page that verifies status server-side.
- [ ] Failed/cancelled payment is reflected correctly.
- [ ] Payment is `PAID` only after backend verification.
- [ ] Booking becomes `IN_PROGRESS` after successful payment.
- [ ] Payment history loads after the backend list bug is fixed.

#### Technician

- [ ] Availability can be created and deleted.
- [ ] Availability prevents invalid time ranges.
- [ ] Service can be created with a valid category.
- [ ] Service can be edited and deleted.
- [ ] Profile fields update and persist.
- [ ] Booking lists show only the technician's bookings.
- [ ] Query invalidation refreshes the list after actions.

#### Admin

- [ ] Admin dashboard shows real statistics.
- [ ] User list loads without exposing password hashes.
- [ ] Search/pagination work.
- [ ] Ban/unban works.
- [ ] Booking list loads.
- [ ] Category list/create works.
- [ ] Unsupported category edit/delete is not shown.

#### UX and accessibility

- [ ] No `alert()` or `console.log` in production paths.
- [ ] All mutations show success/error feedback.
- [ ] Destructive actions require confirmation.
- [ ] Buttons disable while pending.
- [ ] Forms show field-level errors.
- [ ] Empty/loading/error states exist for each data view.
- [ ] Mobile navigation and layouts work at 375px, 768px, and 1280px.
- [ ] Keyboard can reach and operate interactive controls.
- [ ] Images have appropriate alt text.

### 19.4 Definition of done for the assignment

The project is ready only when:

- [ ] All public pages work against the real backend.
- [ ] Customer, technician, and admin flows work end-to-end.
- [ ] Role-based route protection works (and backend permissions are enforced).
- [ ] Booking status transitions follow valid backend rules.
- [ ] Payment redirect and result handling work.
- [ ] Reviews work for completed bookings.
- [ ] Admin user and category management work.
- [ ] Forms show validation and API errors.
- [ ] Loading, empty, and error states are handled.
- [ ] Layout works on mobile, tablet, and desktop.
- [ ] `bunx tsc --noEmit` passes.
- [ ] `bun run lint` passes (or all remaining findings are explicitly waived).
- [ ] `bun run build` passes.
- [ ] README has accurate setup and run instructions.
- [ ] The frontend is deployed and verified against the deployed backend.

### 19.5 Final note

This repository is in an active, partially implemented state. The most valuable
next step is **not** adding new screens; it is repairing the broken contracts,
type errors, and build failures so existing screens can be trusted. After that,
implement one vertical slice at a time (for example: customer booking list →
booking detail → cancellation), verify it end-to-end, and update this document.
