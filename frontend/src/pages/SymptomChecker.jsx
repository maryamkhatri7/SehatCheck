import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import api from "../lib/api";
import SymptomIntakeStep from "../components/symptom-checker/SymptomIntakeStep";
import DemographicsStep from "../components/symptom-checker/DemographicsStep";
import FollowUpStep from "../components/symptom-checker/FollowUpStep";
import ReportStep from "../components/symptom-checker/ReportStep";

const STEPS = ["intake", "demographics", "followup", "report"];

export default function SymptomChecker() {
  const [step, setStep] = useState("intake");
  const [addedSymptoms, setAddedSymptoms] = useState([]);
  const [demographics, setDemographics] = useState({ age: "", gender: "", city: "" });
  const [result, setResult] = useState(null);

  const checkMutation = useMutation({
    mutationFn: (answersMap) =>
      api.post("/triage/check", {
        age: demographics.age ? Number(demographics.age) : undefined,
        gender: demographics.gender || undefined,
        city: demographics.city ? demographics.city.trim() : undefined,
        symptoms: addedSymptoms.map((s) => ({
          name: s.name,
          isCustom: s.isCustom,
          answers: answersMap[s.name] || {},
        })),
      }),
    onSuccess: ({ data }) => {
      setResult(data.data);
      setStep("report");
    },
  });

  const handleAdd = (symptom) => setAddedSymptoms((prev) => [...prev, symptom]);
  const handleRemove = (name) =>
    setAddedSymptoms((prev) => prev.filter((s) => s.name !== name));

  const startOver = () => {
    setAddedSymptoms([]);
    setDemographics({ age: "", gender: "", city: "" });
    setResult(null);
    setStep("intake");
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {step === "intake" && (
            <SymptomIntakeStep
              addedSymptoms={addedSymptoms}
              onAdd={handleAdd}
              onRemove={handleRemove}
              onContinue={() => setStep("demographics")}
            />
          )}

          {step === "demographics" && (
            <DemographicsStep
              age={demographics.age}
              gender={demographics.gender}
              city={demographics.city}
              onChange={setDemographics}
              onBack={() => setStep("intake")}
              onContinue={() => setStep("followup")}
            />
          )}

          {step === "followup" && (
            <FollowUpStep
              addedSymptoms={addedSymptoms}
              onBack={() => setStep("demographics")}
              onComplete={(answersMap) => checkMutation.mutate(answersMap)}
            />
          )}

          {step === "report" && result && (
            <ReportStep result={result} onStartOver={startOver} />
          )}

          {checkMutation.isPending && step === "followup" && (
            <p className="mt-4 text-center text-sm text-[var(--color-ink-soft)]">
              Generating your report…
            </p>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
