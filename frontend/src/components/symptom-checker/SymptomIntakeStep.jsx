import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { Search, X, Sparkles, LogIn } from "lucide-react";
import api from "../../lib/api";
import { useAuthStore } from "../../store/authStore";
import { Card, Badge } from "../ui/Card";
import Button from "../ui/Button";
import useDebouncedValue from "../../hooks/useDebouncedValue";

export default function SymptomIntakeStep({ addedSymptoms, onAdd, onRemove, onContinue }) {
  const [query, setQuery] = useState("");
  const [showNudge, setShowNudge] = useState(true);
  const debouncedQuery = useDebouncedValue(query, 250);
  const { isAuthenticated } = useAuthStore();

  const { data: suggestions } = useQuery({
    queryKey: ["symptom-search", debouncedQuery],
    queryFn: () =>
      api.get("/triage/symptoms/search", { params: { q: debouncedQuery } }).then((r) => r.data.data),
    enabled: debouncedQuery.trim().length > 1,
  });

  const alreadyAdded = (name) =>
    addedSymptoms.some((s) => s.name.toLowerCase() === name.toLowerCase());

  const handleAddMatched = (symptom) => {
    if (alreadyAdded(symptom.name)) return;
    onAdd({ name: symptom.name, category: symptom.category, isCustom: false });
    setQuery("");
  };

  const handleAddCustom = () => {
    const trimmed = query.trim();
    if (!trimmed || alreadyAdded(trimmed)) return;
    onAdd({ name: trimmed, category: "Unclassified", isCustom: true });
    setQuery("");
  };

  const noExactMatch =
    query.trim().length > 1 &&
    !(suggestions || []).some((s) => s.name.toLowerCase() === query.trim().toLowerCase());

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold sm:text-3xl">What are you feeling?</h1>
      <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
        Start typing a symptom — we'll show matches with their medical
        category. Can't find it? Add it as-is.
      </p>

      <Card className="relative mt-8 overflow-visible">
        <div className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-ink-soft)]"
          />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && noExactMatch) handleAddCustom();
            }}
            placeholder="e.g. chest pain, headache, skin rash…"
            className="w-full rounded-xl border border-[var(--color-border)] bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[var(--color-primary)]"
          />
        </div>

        <AnimatePresence>
          {query.trim().length > 1 && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute left-0 right-0 top-full z-20 mt-2 rounded-xl border border-[var(--color-border)] bg-white p-2 shadow-lg"
            >
              {(suggestions || []).map((s) => (
                <button
                  key={s._id}
                  onClick={() => handleAddMatched(s)}
                  disabled={alreadyAdded(s.name)}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--color-primary-soft)] disabled:opacity-40"
                >
                  <span className="capitalize">{s.name}</span>
                  <Badge tone="confirmed">{s.category}</Badge>
                </button>
              ))}

              {noExactMatch && (
                <button
                  onClick={handleAddCustom}
                  className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-[var(--color-border)] px-3 py-2 text-left text-sm text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                >
                  <Sparkles size={14} /> Add "{query.trim()}" as a custom symptom
                </button>
              )}

              {(suggestions || []).length === 0 && !noExactMatch && (
                <p className="px-3 py-2 text-sm text-[var(--color-ink-soft)]">Keep typing…</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-5 flex flex-wrap gap-2">
          {addedSymptoms.length === 0 && (
            <p className="text-sm text-[var(--color-ink-soft)]">No symptoms added yet.</p>
          )}
          {addedSymptoms.map((s) => (
            <motion.span
              key={s.name}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2 rounded-full border border-[var(--color-primary)] bg-[var(--color-primary-soft)] py-1.5 pl-4 pr-2 text-sm"
            >
              <span className="capitalize">{s.name}</span>
              <span className="text-xs text-[var(--color-primary)]">· {s.category}</span>
              <button
                onClick={() => onRemove(s.name)}
                className="rounded-full p-0.5 text-[var(--color-primary)] hover:bg-white"
              >
                <X size={13} />
              </button>
            </motion.span>
          ))}
        </div>
      </Card>

      {!isAuthenticated && showNudge && addedSymptoms.length >= 2 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 flex items-center justify-between rounded-xl border border-[var(--color-gold)]/40 bg-[var(--color-gold)]/10 px-4 py-3"
        >
          <p className="flex items-center gap-2 text-sm text-[var(--color-ink)]">
            <LogIn size={15} className="text-[var(--color-gold)]" />
            Log in so we can tailor guidance to your history and save this report.
          </p>
          <div className="flex items-center gap-2">
            <Link to="/login">
              <Button size="sm" variant="outline">Log in</Button>
            </Link>
            <button
              onClick={() => setShowNudge(false)}
              className="text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]"
            >
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}

      <Button
        className="mt-6 w-full"
        disabled={addedSymptoms.length === 0}
        onClick={onContinue}
      >
        Continue ({addedSymptoms.length} symptom{addedSymptoms.length === 1 ? "" : "s"})
      </Button>
    </div>
  );
}
