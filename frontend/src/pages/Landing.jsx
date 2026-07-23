import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Stethoscope,
  CalendarCheck,
  ShieldCheck,
  Search,
  ClipboardList,
  UserCheck,
  Quote,
} from "lucide-react";
import api from "../lib/api";
import PulseLine from "../components/PulseLine";
import CountUp from "../components/CountUp";
import Button from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import DoctorAvatar from "../components/DoctorAvatar";

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: "Tell us what's wrong",
    text: "Search symptoms as you type, add your own if it's not listed, and answer a few doctor-style follow-up questions.",
  },
  {
    icon: ClipboardList,
    title: "Get your report",
    text: "A clear urgency reading — routine, urgent, or emergency — plus which specialty fits your symptoms.",
  },
  {
    icon: UserCheck,
    title: "Book with confidence",
    text: "Pick from real open slots with a verified specialist and lock in your appointment instantly.",
  },
];

// avatar paths point at images already in frontend/public/images/doctors/ —
// swap any of these to a different filename in that folder if you'd
// rather use someone else's photo for a given testimonial.
const TESTIMONIALS = [
  {
    name: "Sana R.",
    role: "Patient, Lahore",
    avatar: "/images/doctors/dr-sana-basit.jpg",
    quote:
      "I typed in my symptoms half-asleep at 2am and actually got a clear next step instead of just panic-Googling.",
  },
  {
    name: "Dr. Imran H.",
    role: "Cardiologist",
    avatar: "/images/doctors/dr-imran-haider.jpg",
    quote:
      "Patients arrive having already answered the basics, so our first consultation goes straight to what matters.",
  },
  {
    name: "Ayesha K.",
    role: "Patient, Karachi",
    avatar: "/images/doctors/dr-ayesha-khan.jpg",
    quote:
      "Booking took under two minutes and I could see the doctor's actual open slots instead of guessing.",
  },
];

export default function Landing() {
  const { data: stats } = useQuery({
    queryKey: ["public-stats"],
    queryFn: () => api.get("/stats/public").then((r) => r.data.data),
    retry: 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  });

  const statItems = [
    { label: "Verified doctors", value: stats?.doctorCount },
    { label: "Patients helped", value: stats?.patientCount },
    { label: "Appointments booked", value: stats?.appointmentCount },
    { label: "Specialties covered", value: 13 },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* Dark hero band for visual drama */}
      <div className="relative overflow-hidden bg-[var(--color-dark)]">
        <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-[var(--color-primary)]/40 blur-3xl" />
        <div className="pointer-events-none absolute -top-20 right-0 h-80 w-80 rounded-full bg-[var(--color-gold)]/25 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 md:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="mb-4 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-gold)]">
              Know before you go to the clinic
            </span>
            <h1 className="font-display text-4xl font-semibold leading-[1.1] tracking-tight text-white sm:text-5xl">
              Read your symptoms like a vital sign.
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
              Tell us what you're feeling. Our triage engine reads the pattern,
              tells you how urgent it is, and books you straight into the right
              specialist's calendar — no guesswork, no waiting rooms full of
              wrong appointments.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/symptom-checker">
                <Button size="lg" data-cursor="Start →">Check my symptoms</Button>
              </Link>
              <Link to="/doctors">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/20 bg-white/5 text-white hover:border-white/40 hover:text-white"
                >
                  Browse doctors
                </Button>
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="space-y-4"
          >
            <PulseLine urgency="routine" height={90} />
            <PulseLine urgency="urgent" height={90} />
            <PulseLine urgency="emergency" height={90} />
            <p className="text-center text-xs text-white/50">
              Three signals, one honest answer — routine, urgent, or emergency.
            </p>
          </motion.div>
        </div>
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
        {/* Stats bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="-mt-12 grid grid-cols-2 gap-4 rounded-2xl border border-[var(--color-border)] bg-white p-6 shadow-xl sm:grid-cols-4"
        >
          {statItems.map((s) => (
            <div key={s.label} className="text-center">
              <p className="font-display text-3xl font-semibold text-[var(--color-primary)]">
                {s.value !== undefined && s.value !== null ? (
                  <CountUp value={s.value} />
                ) : (
                  <span className="animate-soft-pulse inline-block h-8 w-10 rounded-md bg-[var(--color-border)] align-middle" aria-label="Loading" />
                )}
                {s.label !== "Specialties covered" && s.value ? "+" : ""}
              </p>
              <p className="mt-1 text-xs text-[var(--color-ink-soft)]">{s.label}</p>
            </div>
          ))}
        </motion.div>

        {/* Feature cards */}
        <div className="mt-24 grid gap-6 md:grid-cols-3">
          {[
            { icon: Stethoscope, title: "Guided triage", text: "Pick your symptoms from a clear checklist — get a specialty recommendation, not a diagnosis." },
            { icon: CalendarCheck, title: "Real-time slots", text: "See only the time slots a doctor actually has open, and lock yours in without double-booking clashes." },
            { icon: ShieldCheck, title: "Verified doctors only", text: "Every doctor is reviewed by an admin before appearing publicly — no unverified profiles." },
          ].map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
            >
              <Card className="h-full transition-shadow hover:shadow-md">
                <f.icon className="text-[var(--color-primary)]" size={26} />
                <h3 className="font-display mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-[var(--color-ink-soft)]">{f.text}</p>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* How it works */}
        <div className="mt-28">
          <h2 className="font-display text-center text-3xl font-semibold">How it works</h2>
          <div className="relative mt-12 grid gap-8 md:grid-cols-3">
            <div className="absolute left-0 right-0 top-8 hidden h-px bg-[var(--color-border)] md:block" />
            {HOW_IT_WORKS.map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.12 }}
                className="relative text-center"
              >
                <div className="relative z-10 mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[var(--color-primary)] bg-white">
                  <step.icon className="text-[var(--color-primary)]" size={26} />
                </div>
                <h3 className="font-display mt-5 text-lg font-semibold">{step.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm text-[var(--color-ink-soft)]">
                  {step.text}
                </p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Testimonials */}
        <div className="mt-28">
          <motion.img
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            src="/images/h1c.jpg"
            alt="Doctor consulting a patient"
            className="mb-16 h-72 w-full rounded-3xl object-cover object-top sm:h-96"
          />

          <h2 className="font-display text-center text-3xl font-semibold">
            What people are saying
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="h-full">
                  <Quote className="text-[var(--color-primary)]/30" size={28} />
                  <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink)]">
                    "{t.quote}"
                  </p>
                  <div className="mt-4 flex items-center gap-3 border-t border-[var(--color-border)] pt-3">
                    <DoctorAvatar name={t.name} photoUrl={t.avatar} className="h-9 w-9" />
                    <div>
                      <p className="text-sm font-medium">{t.name}</p>
                      <p className="text-xs text-[var(--color-ink-soft)]">{t.role}</p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-[var(--color-ink-soft)]">
            Illustrative quotes for demo purposes.
          </p>
        </div>

        {/* Final CTA */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-28 rounded-3xl bg-[var(--color-ink)] px-8 py-14 text-center"
        >
          <h2 className="font-display text-3xl font-semibold text-white">
            Not sure where to start?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-white/70">
            It takes under two minutes to go from "something feels off" to a
            booked appointment with the right specialist.
          </p>
          <Link to="/symptom-checker">
            <Button size="lg" className="mt-6">
              Check my symptoms now
            </Button>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
