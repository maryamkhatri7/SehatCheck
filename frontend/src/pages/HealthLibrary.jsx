import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, ChevronRight, Search, Users, User, Baby, Globe, Repeat, Radio, AlertTriangle, HeartPulse, Info } from "lucide-react";
import api from "../lib/api";
import Modal from "../components/Modal";
import Tooltip from "../components/ui/Tooltip";
import { Card, Badge } from "../components/ui/Card";

const TABS = [
  { key: "general", label: "General", icon: Globe, hint: "Conditions that can affect anyone" },
  { key: "men", label: "Men", icon: User, hint: "Conditions specific to male health" },
  { key: "women", label: "Women", icon: Users, hint: "Conditions specific to female health" },
  { key: "kids", label: "Kids & Infants", icon: Baby, hint: "Conditions relevant to children and newborns" },
];

const SPREAD_STATUS = {
  seasonal: { label: "Seasonal", icon: Repeat, tone: "pending", hint: "Recurs predictably every year" },
  endemic: { label: "Ongoing / endemic", icon: Radio, tone: "confirmed", hint: "Circulates at a steady background level" },
  "outbreak-prone": { label: "Outbreak-prone", icon: AlertTriangle, tone: "cancelled", hint: "Occurs in localized outbreaks (sanitation/vaccination linked)" },
  rare: { label: "Rare / sporadic", icon: Info, tone: "routine", hint: "Uncommon, no predictable pattern" },
  "not-infectious": { label: "Not infectious", icon: HeartPulse, tone: "completed", hint: "Chronic, lifestyle, or genetic — not spread person-to-person" },
};

function ListSection({ title, items, tone = "primary" }) {
  if (!items?.length) return null;
  const dotClass = tone === "urgent" ? "bg-[var(--color-urgent)]" : "bg-[var(--color-primary)]";
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">{title}</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2 text-sm leading-relaxed">
            <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function HealthLibrary() {
  const [tab, setTab] = useState("general");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(null);
  const [openName, setOpenName] = useState(null);

  const { data: grouped, isLoading } = useQuery({
    queryKey: ["illness-library"],
    queryFn: () => api.get("/illness-library").then((r) => r.data.data),
  });

  const { data: detail, isFetching: detailLoading } = useQuery({
    queryKey: ["illness-library-detail", openName],
    queryFn: () => api.get(`/illness-library/${encodeURIComponent(openName)}`).then((r) => r.data.data),
    enabled: !!openName,
  });

  const items = useMemo(() => {
    let list = grouped?.[tab] || [];
    if (statusFilter) list = list.filter((i) => i.spreadStatus === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((i) => i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q));
    }
    return list;
  }, [grouped, tab, statusFilter, search]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex items-center gap-2">
        <BookOpen className="text-[var(--color-primary)]" size={26} />
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Health Library</h1>
      </div>
      <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
        General educational information about common conditions, organized by
        who they typically affect. Not a diagnosis — always confirm with a doctor.
      </p>
      <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
        Note on infectious conditions: we show factual spread patterns (seasonal, ongoing,
        outbreak-prone) — this platform doesn't predict or forecast future outbreaks or
        new viruses, since that would be speculation, not fact.
      </p>

      <div className="mt-6 flex gap-1 overflow-x-auto rounded-full border border-[var(--color-border)] bg-white p-1">
        {TABS.map((t) => (
          <Tooltip key={t.key} text={t.hint}>
            <button
              onClick={() => setTab(t.key)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                tab === t.key ? "bg-[var(--color-primary)] text-white" : "text-[var(--color-ink-soft)]"
              }`}
            >
              <t.icon size={14} /> {t.label}
            </button>
          </Tooltip>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-soft)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conditions…"
            className="w-full rounded-xl border border-[var(--color-border)] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[var(--color-primary)]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(SPREAD_STATUS).map(([key, s]) => (
            <Tooltip key={key} text={s.hint}>
              <button
                onClick={() => setStatusFilter((cur) => (cur === key ? null : key))}
                className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                  statusFilter === key
                    ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                    : "border-[var(--color-border)] text-[var(--color-ink-soft)] hover:border-[var(--color-primary)]"
                }`}
              >
                <s.icon size={12} /> {s.label}
              </button>
            </Tooltip>
          ))}
        </div>
      </div>

      <div className="mt-6 space-y-2">
        {isLoading && <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>}
        {!isLoading && items.length === 0 && (
          <p className="text-sm text-[var(--color-ink-soft)]">No conditions match your search/filter.</p>
        )}
        <AnimatePresence mode="popLayout">
          {items.map((illness, i) => {
            const status = SPREAD_STATUS[illness.spreadStatus] || SPREAD_STATUS["not-infectious"];
            return (
              <motion.button
                key={illness.name}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15, delay: Math.min(i, 8) * 0.02 }}
                onClick={() => setOpenName(illness.name)}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--color-border)] bg-white px-4 py-3 text-left hover:border-[var(--color-primary)] hover:shadow-sm"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">{illness.name}</p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[var(--color-ink-soft)]">{illness.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone="confirmed">{illness.category}</Badge>
                  <span className="hidden items-center gap-1 rounded-full px-2 py-0.5 text-[10px] sm:flex" title={status.hint}>
                    <status.icon size={11} className="text-[var(--color-ink-soft)]" />
                  </span>
                  <ChevronRight size={14} className="text-[var(--color-ink-soft)]" />
                </div>
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>

      <Modal open={!!openName} onClose={() => setOpenName(null)} title={openName || ""}>
        {detailLoading ? (
          <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>
        ) : detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="pending">{detail.category}</Badge>
              {detail.spreadStatus && SPREAD_STATUS[detail.spreadStatus] && (
                <Badge tone={SPREAD_STATUS[detail.spreadStatus].tone}>{SPREAD_STATUS[detail.spreadStatus].label}</Badge>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">Description</p>
              <p className="mt-1 text-sm leading-relaxed">{detail.description}</p>
            </div>

            {detail.generalInfo && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">General info</p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-soft)]">{detail.generalInfo}</p>
              </div>
            )}

            {detail.keySymptoms?.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">Key symptoms</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {detail.keySymptoms.map((s) => (
                    <span key={s} className="rounded-full bg-[var(--color-primary-soft)] px-2.5 py-1 text-xs capitalize text-[var(--color-primary)]">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {detail.lifestyleFactors?.length > 0 && (
              <ListSection title="Why this is more common today" items={detail.lifestyleFactors} />
            )}

            <ListSection title="Do — precautions" items={detail.precautions} />
            <ListSection title="Don't — avoid these" items={detail.avoidActions} tone="urgent" />
            <ListSection title="Home care / general tips" items={detail.homeCareTips} />
            <ListSection title="See a doctor if" items={detail.whenToSeeADoctor} tone="urgent" />

            <p className="text-xs italic text-[var(--color-ink-soft)]">{detail.disclaimer}</p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
