# 🩺 SehatCheck

**A full-stack healthcare platform: guided symptom triage, doctor discovery & booking, and role-based tools for patients, doctors, and admins — built end-to-end on the MERN stack.**

> ⚠️ **Disclaimer:** SehatCheck gives specialty suggestions and general educational information only. It is **not a diagnosis** and does not replace professional medical advice. This is a portfolio/learning project — do not use it to make real medical decisions.

---

## 📖 What is this, really?

Most "symptom checker" side projects are a glorified dropdown menu. SehatCheck tries to actually behave like the first five minutes of a real consultation:

1. A patient describes what's wrong — not by picking from a static checklist, but by typing naturally, with live autocomplete surfacing matching symptoms and their medical category as they go.
2. The app asks the same kind of follow-up questions a doctor would — how long, how severe, any relevant history — and **escalates urgency in real time** based on the answers (e.g. "chest pain" + "history of heart disease" pushes the case straight to *emergency*).
3. The patient gets a real report: urgency level, a specialty recommendation, informational condition matches (always clearly disclaimed), and a list of real doctors they can book — into slots that are **structurally impossible to double-book**, enforced at the database level, not just the UI.
4. Every one of those checks feeds an analytics layer that doctors and admins can actually use — real usage data, real trends, no decorative fake charts.

Three different people use this app in three different ways, and the whole thing is built around that: a **patient** trying to figure out what to do, a **doctor** trying to run a practice, and an **admin** trying to keep the platform trustworthy.

---

## 👤 For Patients

- **Conversational symptom intake** — type a symptom and get live, categorized autocomplete suggestions (Cardiac, Respiratory, Digestive, Dental, Women's Health, etc.); can't find it listed? Add it as a custom symptom and it's still routed sensibly.
- **Doctor-style follow-up questions**, asked one at a time — duration, severity, and symptom-specific red flags (asthma history for shortness of breath, heart disease history for chest pain, and so on).
- **Age & gender-aware routing** — patients under 13 are automatically steered toward pediatric care for general complaints.
- **A full triage report**: urgency level (routine / urgent / emergency) with a reactive "vitals pulse-line" visual, a recommended specialty, and — where a symptom pattern plausibly matches a known condition — an **informational conditions card** (e.g. "72% pattern match: Common Cold") with a plain-language description and a clear "this is not a diagnosis" disclaimer.
- **Real-time doctor booking** — browse by specialty, see genuine ratings and experience, and book into a doctor's actual open slots.
- **Post-visit reviews** — rate a doctor after a completed appointment; the doctor's average updates live.
- A **personal dashboard** of upcoming and past appointments, with one-click cancellation (with a reason) and review prompts for completed visits.

## 👨‍⚕️ For Doctors

- A **dashboard** to manage weekly availability, and confirm / decline / complete incoming appointment requests — with the patient's reported symptoms visible up front.
- **Self-editable public profile** — bio, department, qualifications, consultation fee, and profile photo.
- A **pending-approval gate** — new doctor accounts see a clear "awaiting admin verification" screen instead of a broken dashboard until they're approved.
- Access to the **Analysis** dashboard: most-reported symptoms and trending conditions platform-wide, filterable by day / week / month / year / all-time — genuinely computed from logged usage, not mocked.
- **Admin circulars** land directly on their dashboard as a banner (e.g. "mandatory meeting Friday").

## 🛡️ For Admins

- **Doctor verification workflow** with a real three-state status (`pending` / `approved` / `rejected`) — not a boolean hack that leaves rejected doctors stuck in the pending queue.
- A **private, admin-only verification record** per doctor — CNIC, license/registration number, graduation degree + institution, specialization/masters, full work history, and internal notes — enforced `select: false` at the schema level, so it can't leak through a public API response even by accident, not just hidden in the UI.
- Full **public-profile editing** for any doctor (phone, fee, bio, experience, photo) directly from the admin panel, in addition to the admin-only fields.
- **Platform-wide appointment oversight** — every booking in the system, with a full detail modal (patient, doctor, symptoms, notes, cancellation reason) rather than a bare list.
- **User management** — list every patient and doctor, with account deletion (cascades doctor profile cleanup automatically).
- **Announcements** — send a circular that instantly appears on every doctor's dashboard; retire it later.
- The same **Analysis** dashboard doctors see, plus full doctor/user administration.
- A **Health Library CMS** covering 20+ conditions across General, Men's, Women's, and Children's Health — each with causes/risk factors, common symptoms, precautions, and clear "when to see a doctor" guidance.

---

## 📚 The Health Library

A categorized reference — not generated on the fly, not AI-guessed — covering things a symptom-matching engine alone won't: PCOS/PCOD, breast cancer awareness, fibroids, prostate health, HIV/AIDS, stroke, diabetes, childhood vaccination schedules, neonatal jaundice, and more. Every entry has the same structure: description, causes/risk factors, common symptoms, precautions, and when-to-see-a-doctor guidance — organized under **General / Men's Health / Women's Health / Children's Health**.

## 🦠 Informational Condition Matching

After a symptom check, the triage engine compares the reported pattern against known condition profiles (COVID-19, Dengue, Typhoid, Influenza, Food Poisoning, Malaria, Migraine, Allergic Reaction, and more) and — if there's a plausible match — surfaces it with a match percentage, a description, general transmission/recovery information, precautions, and home-care suggestions.

**What this deliberately does *not* do:** invent death tolls, recovery counts, or "future outbreak probability" for real diseases. Those would be fabricated statistics attached to real disease names, and could pass as genuine epidemiological data — a real misinformation risk. Every number shown anywhere in the app is either **genuine platform usage data** (this platform logged 12 checks matching Dengue this week) or **general, non-numeric educational content** — never a made-up claim about the real world.

---

## ⚙️ Tech Stack

**Frontend:** React (Vite), React Router, TanStack Query, Zustand, Tailwind CSS, Framer Motion, Recharts, React Hook Form + Zod

**Backend:** Node.js, Express, MongoDB + Mongoose, JWT (access + refresh tokens), Zod validation, rate limiting

**Notable engineering decisions:**
- **Race-condition-safe booking** — a MongoDB partial unique index on `(doctor, date, timeSlot)` for `pending`/`confirmed` appointments makes double-booking impossible even under concurrent requests, enforced by the database itself.
- **Adaptive intake engine** — symptoms carry their own follow-up question definitions and escalation rules; urgency is computed server-side in `utils/triageEngine.js`, not hardcoded per symptom.
- **Centralized error handling** — every controller uses an `asyncHandler` wrapper; one error-handling middleware normalizes Mongoose, Zod, and JWT errors into a consistent JSON shape.
- **Token refresh flow** — short-lived access tokens (15 min) + long-lived refresh tokens (7 days), refreshed transparently by an Axios interceptor so the user is never randomly logged out mid-session.
- **Schema-level privacy** — sensitive doctor fields are marked `select: false` in Mongoose, meaning they're excluded from query results *by default* rather than relying on the frontend to hide them.
- **Custom design system** — no UI kit template; a navy/gold visual identity, a bespoke animated cursor, and motion design built from scratch with Framer Motion.

---

## 🚀 Getting Started

### 0. You need MongoDB running first

**Option A — MongoDB Atlas (recommended, free, no install):**
1. Create a free account at [mongodb.com/cloud/atlas/register](https://www.mongodb.com/cloud/atlas/register)
2. Create a free M0 cluster
3. Under **Database Access**, create a user + password
4. Under **Network Access**, allow `0.0.0.0/0` for local development
5. Click **Connect → Drivers**, copy the connection string
6. Paste it as `MONGO_URI` in `backend/.env`

**Option B — Local MongoDB Community Server:**
1. Download from [mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)
2. Install as a service (starts automatically)
3. Leave `MONGO_URI=mongodb://localhost:27017/symptom-checker` as-is

### 1. Backend

```bash
cd backend
cp .env.example .env     # Windows: copy .env.example .env
npm install
```

Set `MONGO_URI` and JWT secrets in `.env`, then seed the database:

```bash
npm run seed
```

This creates 130+ symptoms, 44 doctors across 21+ specialties (with photos, qualifications, and admin-verification data), a Health Library, informational condition references, an admin account, and demo analytics history.

```bash
npm run dev
```

Runs on `http://localhost:5000`. Health check: `/api/health`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:5173`, proxying `/api` to the backend automatically.

### 3. Try it out

| Role | Login |
|---|---|
| Admin | `admin@sehatcheck.com` / `admin123` |
| Doctor (example) | check console output from `npm run seed` for the full list |
| Patient | sign up fresh, or use the symptom checker as a guest |

Run the symptom checker → get a triage report → book a doctor → log in as that doctor to confirm the appointment → log in as admin to see it all in the Analysis and Appointments views.

---

## 📁 Project Structure

```
backend/
  models/        Mongoose schemas (User, DoctorProfile, Appointment, Symptom, Illness, HealthCondition, Review, Announcement, SymptomLog)
  controllers/   Business logic per resource
  routes/        Express route definitions, grouped by role/permission
  middleware/    Auth (JWT + optional-auth), validation, error handling
  utils/         Triage engine, token generation, database seed script

frontend/
  src/pages/         Route-level views (Landing, SymptomChecker, Doctors, dashboards, Analysis, Health Library)
  src/components/    Shared UI (Modal, Toast, DoctorAvatar, custom cursor, symptom-checker wizard steps)
  src/store/         Zustand auth store
  src/lib/           Axios client with token-refresh interceptor
```

---

## 🔭 Possible Next Steps

- Socket.io real-time notifications when a doctor confirms/cancels
- Email reminders for upcoming appointments
- Patient-side saved report history
- Location-aware analytics (city-level trend filtering)

---

*Built as a full-stack portfolio project. Not a licensed medical service — always consult a real doctor.*
