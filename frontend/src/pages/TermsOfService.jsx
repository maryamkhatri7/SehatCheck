import { motion } from "framer-motion";
import { FileText } from "lucide-react";
import { Card } from "../components/ui/Card";

const SECTIONS = [
  {
    title: "Not a medical diagnosis",
    body: "SehatCheck's symptom checker offers general guidance and specialty suggestions only. It does not diagnose conditions and is not a substitute for professional medical advice — always consult a qualified doctor.",
  },
  {
    title: "Emergencies",
    body: "If the app flags your symptoms as an emergency, or if you believe you're having a medical emergency, contact emergency services or go to the nearest ER immediately rather than waiting for an appointment.",
  },
  {
    title: "Doctor accounts",
    body: "Doctor accounts are reviewed by an admin before appearing publicly. SehatCheck does not independently verify medical licenses in this demo version — in a production deployment, license verification would be part of the approval process.",
  },
  {
    title: "Appointments",
    body: "Booking a slot reserves it pending the doctor's confirmation. Either party may cancel; please provide a reason so the other party understands why.",
  },
  {
    title: "Acceptable use",
    body: "Don't use this platform to submit false medical information, impersonate another person, or attempt to access accounts that aren't yours.",
  },
];

export default function TermsOfService() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2">
          <FileText className="text-[var(--color-primary)]" size={26} />
          <h1 className="font-display text-3xl font-semibold">Terms of Service</h1>
        </div>
        <p className="mt-2 text-sm text-[var(--color-ink-soft)]">Last updated: 2026</p>

        <div className="mt-8 space-y-5">
          {SECTIONS.map((s) => (
            <Card key={s.title}>
              <h2 className="font-display text-lg font-semibold">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">{s.body}</p>
            </Card>
          ))}
        </div>

        <p className="mt-8 text-xs text-[var(--color-ink-soft)]">
          This is a demo terms document for a student/portfolio project and is
          not a legally binding agreement.
        </p>
      </motion.div>
    </div>
  );
}
