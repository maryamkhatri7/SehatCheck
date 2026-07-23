import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, User, Star, Banknote, RotateCcw, Info } from "lucide-react";
import { Card, Badge } from "../ui/Card";
import Button from "../ui/Button";
import PulseLine from "../PulseLine";
import DoctorAvatar from "../DoctorAvatar";

export default function ReportStep({ result, onStartOver }) {
  const {
    patientInfo,
    symptomsReport,
    suggestedSpecialty,
    urgencyLevel,
    message,
    recommendedDoctors,
    possibleConditions,
    conditionsDisclaimer,
  } = result;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="border-2 border-[var(--color-primary)]/20">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--color-primary)]">
              Health Report
            </p>
            <h1 className="font-display text-2xl font-semibold">Your Assessment Summary</h1>
          </div>
          <Badge tone={urgencyLevel}>{urgencyLevel}</Badge>
        </div>

        <div className="mt-4 flex gap-6 text-sm text-[var(--color-ink-soft)]">
          {patientInfo?.age != null && <span>Age: {patientInfo.age}</span>}
          {patientInfo?.gender && <span className="capitalize">Gender: {patientInfo.gender}</span>}
        </div>

        <div className="mt-6">
          <PulseLine urgency={urgencyLevel} height={70} />
        </div>

        <div className="mt-6 flex items-start gap-3">
          {urgencyLevel === "emergency" ? (
            <AlertTriangle className="mt-0.5 shrink-0 text-[var(--color-urgent)]" size={20} />
          ) : (
            <CheckCircle2 className="mt-0.5 shrink-0 text-[var(--color-success)]" size={20} />
          )}
          <p className="text-[var(--color-ink)]">{message}</p>
        </div>

        <div className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
            Reported symptoms
          </h2>
          <div className="mt-3 space-y-3">
            {symptomsReport.map((s) => (
              <div
                key={s.name}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium capitalize">{s.name}</span>
                  <Badge tone="confirmed">{s.category}</Badge>
                </div>
                {s.answers?.length > 0 && (
                  <ul className="mt-2 space-y-1 text-sm text-[var(--color-ink-soft)]">
                    {s.answers.map((a, idx) => (
                      <li key={idx}>
                        <span className="text-[var(--color-ink)]">{a.question}</span> — {a.answer}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>

        <p className="mt-6 text-xs text-[var(--color-ink-soft)]">
          This report offers general guidance only and does not replace
          professional medical advice or an in-person diagnosis.
        </p>
      </Card>

      {possibleConditions?.length > 0 && (
        <Card className="mt-6 border border-[var(--color-gold)]/30 bg-[var(--color-gold-soft)]/40">
          <div className="flex items-center gap-2">
            <Info size={18} className="text-[var(--color-gold)]" />
            <h2 className="font-display text-lg font-semibold">
              Commonly associated conditions
            </h2>
          </div>
          <p className="mt-1 text-xs text-[var(--color-ink-soft)]">{conditionsDisclaimer}</p>
          <div className="mt-4 space-y-3">
            {possibleConditions.map((c) => (
              <div key={c.name} className="rounded-xl border border-[var(--color-border)] bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{c.name}</span>
                  <Badge tone="urgent">{c.matchPercent}% pattern match</Badge>
                </div>
                <p className="mt-2 text-sm text-[var(--color-ink-soft)]">{c.description}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {urgencyLevel !== "emergency" && recommendedDoctors?.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display text-xl font-semibold">
            Recommended {suggestedSpecialty}s for you
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {recommendedDoctors.map((doc) => (
              <Card key={doc._id} className="flex flex-col">
                <div className="flex items-center gap-3">
                  <DoctorAvatar photoUrl={doc.photoUrl} name={doc.user?.name} className="h-12 w-12" />
                  <div className="flex items-center gap-2">
                    <User size={16} className="text-[var(--color-primary)]" />
                    <span className="font-medium">{doc.user?.name}</span>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm text-[var(--color-ink-soft)]">
                  <span className="flex items-center gap-1 text-[var(--color-gold)]">
                    <Star size={13} fill="currentColor" /> {doc.ratingAverage?.toFixed(1) || "New"}
                  </span>
                  <span className="flex items-center gap-1 font-mono">
                    <Banknote size={13} /> Rs. {doc.fee}
                  </span>
                </div>
                <Link to={`/doctors/${doc._id}`}>
                  <Button className="mt-4 w-full" size="sm">
                    Book appointment
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        </div>
      )}

      {urgencyLevel === "emergency" && (
        <Card className="mt-6 border-2 border-[var(--color-urgent)] bg-[var(--color-urgent-soft)]">
          <p className="font-medium text-[var(--color-urgent)]">
            Please seek emergency care immediately — visit your nearest ER or
            call emergency services rather than waiting for an appointment.
          </p>
        </Card>
      )}

      <Button variant="ghost" className="mt-6" onClick={onStartOver}>
        <RotateCcw size={15} /> Start a new check
      </Button>
    </motion.div>
  );
}
