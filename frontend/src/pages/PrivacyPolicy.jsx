import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { Card } from "../components/ui/Card";

const SECTIONS = [
  {
    title: "What we collect",
    body: "Account details (name, email, phone), symptoms and follow-up answers you enter into the symptom checker, and appointment booking details. We never ask for payment card details on this platform.",
  },
  {
    title: "How we use it",
    body: "To route you to the right specialist, let you book real appointment slots, and — in anonymized/aggregated form — to show admins and doctors trends in what symptoms are being reported (never tied to your identity in those reports).",
  },
  {
    title: "Who can see your data",
    body: "Your name and booking details are visible to the doctor you book with. Anonymized symptom data may appear in aggregate analytics visible to admins/doctors, but individual patient identity is not shown there.",
  },
  {
    title: "Data retention",
    body: "Account and appointment data is kept as long as your account is active. You can request deletion of your account by contacting support.",
  },
  {
    title: "Your choices",
    body: "You can review or update your profile at any time from your dashboard, and can choose not to log in before using the symptom checker (in which case, no data is tied to a personal account).",
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-[var(--color-primary)]" size={26} />
          <h1 className="font-display text-3xl font-semibold">Privacy Policy</h1>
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
          This is a demo policy for a student/portfolio project and is not a
          legally binding document.
        </p>
      </motion.div>
    </div>
  );
}
