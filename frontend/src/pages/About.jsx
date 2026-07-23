import { motion } from "framer-motion";
import { Activity, Stethoscope, ShieldCheck, Users } from "lucide-react";
import { Card } from "../components/ui/Card";

export default function About() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2">
          <Activity className="text-[var(--color-primary)]" size={26} />
          <h1 className="font-display text-3xl font-semibold">About SehatCheck</h1>
        </div>

        <p className="mt-5 text-[var(--color-ink-soft)] leading-relaxed">
          SehatCheck is a guided symptom-checking and doctor-booking platform,
          built to feel less like filling out a form and more like a real
          conversation with a clinician before your actual appointment. Tell us
          what's wrong, answer a few relevant follow-up questions, and get a
          clear next step — whether that's a routine visit, an urgent one, or
          straight to the ER.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Card>
            <Stethoscope className="text-[var(--color-primary)]" size={22} />
            <h3 className="mt-3 font-display font-semibold">Guided, not guessy</h3>
            <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
              Follow-up questions mirror what a doctor would actually ask.
            </p>
          </Card>
          <Card>
            <ShieldCheck className="text-[var(--color-primary)]" size={22} />
            <h3 className="mt-3 font-display font-semibold">Verified doctors</h3>
            <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
              Every doctor profile is reviewed by an admin before going live.
            </p>
          </Card>
          <Card>
            <Users className="text-[var(--color-primary)]" size={22} />
            <h3 className="mt-3 font-display font-semibold">Built for both sides</h3>
            <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
              Patients get clarity; doctors get context before the visit even starts.
            </p>
          </Card>
        </div>

        <p className="mt-8 text-sm text-[var(--color-ink-soft)]">
          This is a student/portfolio project built to demonstrate a full,
          production-style healthcare booking flow — it is not a licensed
          medical service, and nothing here replaces professional medical
          advice.
        </p>
      </motion.div>
    </div>
  );
}
