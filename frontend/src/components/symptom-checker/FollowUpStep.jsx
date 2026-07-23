import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Stethoscope } from "lucide-react";
import api from "../../lib/api";
import { Card } from "../ui/Card";
import Button from "../ui/Button";

export default function FollowUpStep({ addedSymptoms, onBack, onComplete }) {
  const [queue, setQueue] = useState(null); // null = loading
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { symptomName: { key: value } }
  const [currentAnswer, setCurrentAnswer] = useState("");

  const questionsMutation = useMutation({
    mutationFn: () =>
      api.post("/triage/questions", {
        symptomNames: addedSymptoms.filter((s) => !s.isCustom).map((s) => s.name),
      }),
    onSuccess: ({ data }) => {
      const flat = [];
      for (const symptom of data.data) {
        for (const q of symptom.followUpQuestions || []) {
          flat.push({ symptomName: symptom.name, ...q });
        }
      }
      setQueue(flat);
      if (flat.length === 0) onComplete({});
    },
  });

  useEffect(() => {
    questionsMutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!queue) {
    return (
      <div className="py-20 text-center text-sm text-[var(--color-ink-soft)]">
        Preparing a few follow-up questions…
      </div>
    );
  }

  const current = queue[index];
  const progress = Math.round(((index + 1) / queue.length) * 100);

  const submitAnswer = (value) => {
    const updated = {
      ...answers,
      [current.symptomName]: { ...(answers[current.symptomName] || {}), [current.key]: value },
    };
    setAnswers(updated);
    setCurrentAnswer("");

    if (index + 1 < queue.length) {
      setIndex(index + 1);
    } else {
      onComplete(updated);
    }
  };

  const skip = () => {
    if (index + 1 < queue.length) setIndex(index + 1);
    else onComplete(answers);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
        <motion.div
          className="h-full bg-[var(--color-primary)]"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>
      <p className="text-xs text-[var(--color-ink-soft)]">
        Question {index + 1} of {queue.length}
      </p>

      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.25 }}
        >
          <Card className="mt-4">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-[var(--color-primary-soft)] p-2">
                <Stethoscope size={18} className="text-[var(--color-primary)]" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-[var(--color-primary)]">
                  About your {current.symptomName}
                </p>
                <p className="mt-1 font-display text-lg font-medium">{current.question}</p>
              </div>
            </div>

            <div className="mt-6">
              {current.type === "boolean" && (
                <div className="flex gap-3">
                  <Button variant="outline" className="flex-1" onClick={() => submitAnswer("true")}>
                    Yes
                  </Button>
                  <Button variant="outline" className="flex-1" onClick={() => submitAnswer("false")}>
                    No
                  </Button>
                </div>
              )}

              {current.type === "select" && (
                <div className="flex flex-wrap gap-2">
                  {current.options.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => submitAnswer(opt)}
                      className="rounded-full border border-[var(--color-border)] bg-white px-4 py-2 text-sm hover:border-[var(--color-primary)]"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}

              {current.type === "text" && (
                <div className="flex gap-2">
                  <input
                    autoFocus
                    value={currentAnswer}
                    onChange={(e) => setCurrentAnswer(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && currentAnswer && submitAnswer(currentAnswer)}
                    className="flex-1 rounded-xl border border-[var(--color-border)] px-4 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
                    placeholder="Type your answer…"
                  />
                  <Button disabled={!currentAnswer} onClick={() => submitAnswer(currentAnswer)}>
                    Next
                  </Button>
                </div>
              )}
            </div>

            <button
              onClick={skip}
              className="mt-4 text-xs text-[var(--color-ink-soft)] underline underline-offset-2 hover:text-[var(--color-ink)]"
            >
              Prefer not to answer
            </button>
          </Card>
        </motion.div>
      </AnimatePresence>

      <Button variant="ghost" className="mt-4" onClick={onBack}>
        Back
      </Button>
    </motion.div>
  );
}
