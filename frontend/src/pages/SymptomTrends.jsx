import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  CalendarClock,
  Stethoscope,
  Info,
  ChevronRight,
} from "lucide-react";
import api from "../lib/api";
import Modal from "../components/Modal";
import Tooltip from "../components/ui/Tooltip";
import { Card, Badge } from "../components/ui/Card";

const RANGE_OPTIONS = [
  { key: "month", label: "This month", hint: "Reports from the last calendar month" },
  { key: "year", label: "This year", hint: "Reports from the last 12 months" },
  { key: "all", label: "All time", hint: "Every report since the platform launched" },
];

function TrendBadge({ direction, percent }) {
  if (!direction || direction === "flat") {
    return (
      <span className="flex items-center gap-1 text-xs text-[var(--color-ink-soft)]">
        <Minus size={12} /> steady
      </span>
    );
  }
  const isUp = direction === "up";
  return (
    <span className={`flex items-center gap-1 text-xs font-medium ${isUp ? "text-[var(--color-urgent)]" : "text-[var(--color-success)]"}`}>
      {isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
      {percent}% vs last week
    </span>
  );
}

function ListSection({ title, items, tone = "primary" }) {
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

function WhyTrendingBlock({ data }) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">Why this may be common right now</p>

      {data.weather && (
        <div className="mt-2">
          <p className="text-sm">
            <span className="font-medium">{data.weather.city}</span> right now: {Math.round(data.weather.tempC)}°C,{" "}
            {data.weather.humidity}% humidity, {data.weather.condition}.
          </p>
          <ul className="mt-2 space-y-1.5">
            {data.weather.reasons.map((r) => (
              <li key={r} className="flex items-start gap-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-gold)]" />
                {r}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs italic text-[var(--color-ink-soft)]">{data.weather.disclaimer}</p>
        </div>
      )}

      {data.lifestyle && (
        <div className="mt-2">
          <p className="text-sm">{data.lifestyle.summary}</p>
          <ul className="mt-2 space-y-1.5">
            {data.lifestyle.factors.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-gold)]" />
                {f}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs italic text-[var(--color-ink-soft)]">{data.lifestyle.disclaimer}</p>
        </div>
      )}

      {data.note && <p className="mt-2 text-sm text-[var(--color-ink-soft)]">{data.note}</p>}
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, sub, tone = "primary" }) {
  const toneClasses = {
    primary: "bg-[var(--color-primary-soft)] text-[var(--color-primary)]",
    gold: "bg-[var(--color-gold-soft)] text-[var(--color-gold)]",
  };
  return (
    <Card className="flex items-center gap-4">
      <div className={`rounded-xl p-3 ${toneClasses[tone]}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="font-display text-xl font-semibold">{value ?? "—"}</p>
        <p className="text-xs text-[var(--color-ink-soft)]">{label}</p>
        {sub && <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">{sub}</p>}
      </div>
    </Card>
  );
}

export default function SymptomTrends() {
  const [range, setRange] = useState("month");
  const [city, setCity] = useState("");
  const [openSymptom, setOpenSymptom] = useState(null);
  const [openIllness, setOpenIllness] = useState(null);

  const { data: todayReport } = useQuery({
    queryKey: ["today-report"],
    queryFn: () => api.get("/analytics/today-report").then((r) => r.data.data),
  });

  const { data: topSymptoms, isLoading: symptomsLoading } = useQuery({
    queryKey: ["top-symptoms", range],
    queryFn: () => api.get("/analytics/top-symptoms", { params: { range } }).then((r) => r.data.data),
  });

  const { data: illnessOverview, isLoading: illnessLoading } = useQuery({
    queryKey: ["illness-overview"],
    queryFn: () => api.get("/analytics/illness-overview").then((r) => r.data.data),
  });

  const { data: symptomDetail, isFetching: symptomDetailLoading } = useQuery({
    queryKey: ["symptom-detail", openSymptom, range, city],
    queryFn: () =>
      api
        .get(`/analytics/symptom/${encodeURIComponent(openSymptom)}`, { params: { range, city: city || undefined } })
        .then((r) => r.data.data),
    enabled: !!openSymptom,
  });

  const { data: illnessDetail, isFetching: illnessDetailLoading } = useQuery({
    queryKey: ["illness-detail", openIllness, range, city],
    queryFn: () =>
      api
        .get(`/analytics/illness/${encodeURIComponent(openIllness)}`, { params: { range, city: city || undefined } })
        .then((r) => r.data.data),
    enabled: !!openIllness,
  });

  const maxSymptomCount = topSymptoms?.[0]?.count || 1;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex items-center gap-2">
        <Activity className="text-[var(--color-primary)]" size={26} />
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Analysis</h1>
      </div>
      <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
        Real, anonymized usage data from every symptom check run on the
        platform — no invented statistics, ever.
      </p>

      <div className="mt-4 flex flex-col items-start gap-2 sm:flex-row sm:items-center">
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="City for weather context (e.g. Karachi)"
          className="w-full max-w-xs rounded-xl border border-[var(--color-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
        />
        <span className="text-xs text-[var(--color-ink-soft)]">
          Used only to explain "why now" on weather-linked conditions below.
        </span>
      </div>

      {/* Today's Report */}
      <h2 className="mt-8 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
        Today's report
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <SummaryCard
          icon={CalendarClock}
          label="Checks today"
          value={todayReport?.checksToday}
          sub={
            todayReport
              ? `${todayReport.trend.direction === "up" ? "+" : todayReport.trend.direction === "down" ? "-" : ""}${todayReport.trend.percent}% vs yesterday`
              : undefined
          }
        />
        <SummaryCard icon={CalendarClock} label="Checks yesterday" value={todayReport?.checksYesterday} />
        <SummaryCard icon={Stethoscope} label="Top symptom today" value={todayReport?.topSymptomToday || "—"} tone="gold" />
        <SummaryCard icon={Info} label="Top informational match today" value={todayReport?.topIllnessToday || "—"} tone="gold" />
      </div>

      {/* Top symptoms - click opens a report modal */}
      <Card className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Most reported symptoms</h2>
          <div className="flex gap-1 rounded-full border border-[var(--color-border)] bg-white p-1">
            {RANGE_OPTIONS.map((opt) => (
              <Tooltip key={opt.key} text={opt.hint}>
                <button
                  onClick={() => setRange(opt.key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    range === opt.key ? "bg-[var(--color-primary)] text-white" : "text-[var(--color-ink-soft)]"
                  }`}
                >
                  {opt.label}
                </button>
              </Tooltip>
            ))}
          </div>
        </div>
        <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
          Click any symptom to open its full report — common causes and how long people typically had it.
        </p>

        <div className="mt-5 space-y-2">
          {symptomsLoading && <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>}
          {topSymptoms?.length === 0 && <p className="text-sm text-[var(--color-ink-soft)]">No data yet for this range.</p>}
          {topSymptoms?.map((s) => (
            <button
              key={s.symptom}
              onClick={() => setOpenSymptom(s.symptom)}
              className="w-full rounded-xl border border-[var(--color-border)] px-4 py-3 text-left hover:border-[var(--color-primary)]"
            >
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium capitalize">{s.symptom}</span>
                <span className="flex items-center gap-2 text-[var(--color-ink-soft)]">
                  {s.count} report{s.count === 1 ? "" : "s"}
                  <ChevronRight size={14} />
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-bg)]">
                <div
                  className="h-full rounded-full bg-[var(--color-primary)]"
                  style={{ width: `${Math.max(6, (s.count / maxSymptomCount) * 100)}%` }}
                />
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* Illness overview - click opens a report modal */}
      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold">What's going around</h2>
        <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
          Informational pattern-matching only — not confirmed diagnoses or
          real-world case counts. Click any condition for its full report.
        </p>

        {illnessLoading ? (
          <p className="mt-4 text-sm text-[var(--color-ink-soft)]">Loading…</p>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--color-bg)] p-3 text-center">
                <p className="font-display text-2xl font-semibold">{illnessOverview?.totalEverDetected ?? 0}</p>
                <p className="text-xs text-[var(--color-ink-soft)]">Distinct conditions ever detected</p>
              </div>
              <div className="rounded-xl bg-[var(--color-bg)] p-3 text-center">
                <p className="font-display text-2xl font-semibold">{illnessOverview?.currentlyTrendingCount ?? 0}</p>
                <p className="text-xs text-[var(--color-ink-soft)]">Active in the last 7 days</p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {illnessOverview?.trending?.length === 0 && (
                <p className="text-sm text-[var(--color-ink-soft)]">Nothing trending this week.</p>
              )}
              {illnessOverview?.trending?.map((item) => (
                <button
                  key={item.illness}
                  onClick={() => setOpenIllness(item.illness)}
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--color-border)] px-4 py-3 text-left hover:border-[var(--color-primary)]"
                >
                  <span className="text-sm font-medium">{item.illness}</span>
                  <div className="flex items-center gap-3">
                    <Badge tone="confirmed">{item.casesThisWeek} this week</Badge>
                    <TrendBadge direction={item.direction} percent={item.percent} />
                    <ChevronRight size={14} className="text-[var(--color-ink-soft)]" />
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </Card>

      {/* Symptom report modal */}
      <Modal open={!!openSymptom} onClose={() => setOpenSymptom(null)} title={openSymptom ? `Symptom report: ${openSymptom}` : ""}>
        {symptomDetailLoading ? (
          <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>
        ) : symptomDetail ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--color-bg)] p-3 text-center">
                <p className="font-display text-xl font-semibold">{symptomDetail.stats.totalAllTime}</p>
                <p className="text-xs text-[var(--color-ink-soft)]">reports all-time</p>
              </div>
              <div className="rounded-xl bg-[var(--color-bg)] p-3 text-center">
                <p className="font-display text-xl font-semibold">{symptomDetail.stats.casesInRange}</p>
                <p className="text-xs text-[var(--color-ink-soft)]">{symptomDetail.stats.rangeLabel}</p>
              </div>
            </div>
            <div className="flex justify-center">
              <TrendBadge direction={symptomDetail.stats.direction} percent={symptomDetail.stats.percent} />
            </div>

            {symptomDetail.whyTrending && (
              <WhyTrendingBlock data={symptomDetail.whyTrending} />
            )}

            {symptomDetail.commonCauses?.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                  Common causes (general info, not a diagnosis)
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {symptomDetail.commonCauses.map((c) => (
                    <span key={c} className="rounded-full bg-[var(--color-primary-soft)] px-2.5 py-1 text-xs text-[var(--color-primary)]">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {symptomDetail.precautions?.length > 0 && (
              <ListSection title="Do — precautions" items={symptomDetail.precautions} />
            )}
            {symptomDetail.avoidActions?.length > 0 && (
              <ListSection title="Don't — avoid these" items={symptomDetail.avoidActions} tone="urgent" />
            )}

            {symptomDetail.homeCareTips?.length > 0 && (
              <ListSection title="Home care / general relief measures" items={symptomDetail.homeCareTips} />
            )}

            {symptomDetail.durationBreakdown?.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                  How long people typically had it
                </p>
                <div className="mt-2 space-y-1.5">
                  {symptomDetail.durationBreakdown.map((d) => (
                    <div key={d.duration} className="flex items-center gap-2 text-xs">
                      <span className="w-28 shrink-0 text-[var(--color-ink-soft)]">{d.duration}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-bg)]">
                        <div
                          className="h-full rounded-full bg-[var(--color-gold)]"
                          style={{
                            width: `${Math.max(
                              6,
                              (d.count / Math.max(...symptomDetail.durationBreakdown.map((x) => x.count))) * 100
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="w-6 text-right text-[var(--color-ink-soft)]">{d.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <p className="text-xs italic text-[var(--color-ink-soft)]">{symptomDetail.disclaimer}</p>
          </div>
        ) : null}
      </Modal>

      {/* Illness report modal */}
      <Modal open={!!openIllness} onClose={() => setOpenIllness(null)} title={openIllness || ""}>
        {illnessDetailLoading ? (
          <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>
        ) : illnessDetail ? (
          <div className="space-y-5">
            <Badge tone="pending">{illnessDetail.category}</Badge>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">Description</p>
              <p className="mt-1 text-sm leading-relaxed">{illnessDetail.description}</p>
            </div>

            {illnessDetail.generalInfo && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                  Transmission &amp; general course
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-soft)]">{illnessDetail.generalInfo}</p>
              </div>
            )}

            {illnessDetail.whyTrending && <WhyTrendingBlock data={illnessDetail.whyTrending} />}

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">Key symptoms</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {illnessDetail.symptomKeywords?.map((s) => (
                  <span key={s} className="rounded-full bg-[var(--color-primary-soft)] px-2.5 py-1 text-xs capitalize text-[var(--color-primary)]">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            {illnessDetail.precautions?.length > 0 && (
              <ListSection title="Do — precautions" items={illnessDetail.precautions} />
            )}
            {illnessDetail.avoidActions?.length > 0 && (
              <ListSection title="Don't — avoid these" items={illnessDetail.avoidActions} tone="urgent" />
            )}

            {illnessDetail.homeCareTips?.length > 0 && (
              <ListSection title="Home care / general relief measures" items={illnessDetail.homeCareTips} />
            )}

            {illnessDetail.whenToSeeADoctor?.length > 0 && (
              <ListSection title="See a doctor if" items={illnessDetail.whenToSeeADoctor} tone="urgent" />
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--color-bg)] p-3 text-center">
                <p className="font-display text-xl font-semibold">{illnessDetail.stats.totalAllTime}</p>
                <p className="text-xs text-[var(--color-ink-soft)]">matches all-time (this platform)</p>
              </div>
              <div className="rounded-xl bg-[var(--color-bg)] p-3 text-center">
                <p className="font-display text-xl font-semibold">{illnessDetail.stats.casesInRange}</p>
                <p className="text-xs text-[var(--color-ink-soft)]">{illnessDetail.stats.rangeLabel}</p>
              </div>
            </div>

            <p className="text-xs italic text-[var(--color-ink-soft)]">{illnessDetail.disclaimer}</p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
