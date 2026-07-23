import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams, Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Star, Briefcase, Banknote } from "lucide-react";
import api from "../lib/api";
import { Card } from "../components/ui/Card";
import Button from "../components/ui/Button";
import DoctorAvatar from "../components/DoctorAvatar";
import Tooltip from "../components/ui/Tooltip";
import { SPECIALTIES, SPECIALTY_INFO } from "../lib/specialties";
import { useAuthStore } from "../store/authStore";

export default function Doctors() {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const specialty = searchParams.get("specialty") || "";
  const [search, setSearch] = useState("");

  // Booking is a patient-only flow — doctors/admin manage doctor
  // records from their own dashboards instead.
  if (user?.role === "doctor") return <Navigate to="/doctor/dashboard" replace />;
  if (user?.role === "admin") return <Navigate to="/admin/dashboard" replace />;

  const { data, isLoading } = useQuery({
    queryKey: ["doctors", specialty],
    queryFn: () =>
      api
        .get("/doctors", { params: specialty ? { specialty } : {} })
        .then((r) => r.data.data),
  });

  const doctors = (data || []).filter((d) =>
    d.user.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-2xl font-semibold sm:text-3xl">Find a doctor</h1>
      <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
        Browse by specialty and book directly into an open slot.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          onClick={() => setSearchParams({})}
          className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
            !specialty
              ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
              : "border-[var(--color-border)] bg-white hover:border-[var(--color-primary)]"
          }`}
        >
          All
        </button>
        {SPECIALTIES.map((s) => (
          <Tooltip key={s} text={SPECIALTY_INFO[s]}>
            <button
              onClick={() => setSearchParams({ specialty: s })}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                specialty === s
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                  : "border-[var(--color-border)] bg-white hover:border-[var(--color-primary)]"
              }`}
            >
              {s}
            </button>
          </Tooltip>
        ))}
      </div>

      <input
        placeholder="Search by name…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mt-6 w-full max-w-sm rounded-xl border border-[var(--color-border)] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
      />

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          <p className="text-sm text-[var(--color-ink-soft)]">Loading doctors…</p>
        ) : doctors.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-soft)]">
            No doctors found for this filter yet.
          </p>
        ) : (
          doctors.map((doc, i) => (
            <motion.div
              key={doc._id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4 }}
              transition={{ delay: i * 0.04 }}
            >
              <Card className="flex h-full flex-col">
                <div className="flex items-start gap-3">
                  <DoctorAvatar photoUrl={doc.photoUrl} name={doc.user.name} className="h-14 w-14" />
                  <div className="flex flex-1 items-start justify-between">
                    <div>
                      <h3 className="font-display text-lg font-semibold">{doc.user.name}</h3>
                      <p className="text-sm text-[var(--color-primary)]">{doc.specialty}</p>
                    </div>
                    <div className="flex items-center gap-1 text-sm text-[var(--color-gold)]">
                      <Star size={14} fill="currentColor" />
                      {doc.ratingAverage?.toFixed(1) || "New"}
                    </div>
                  </div>
                </div>

                <p className="mt-3 flex-1 text-sm text-[var(--color-ink-soft)] line-clamp-3">
                  {doc.bio || "No bio provided yet."}
                </p>

                <div className="mt-4 flex items-center justify-between text-sm text-[var(--color-ink-soft)]">
                  <span className="flex items-center gap-1">
                    <Briefcase size={14} /> {doc.experienceYears} yrs
                  </span>
                  <span className="flex items-center gap-1 font-mono">
                    <Banknote size={14} /> Rs. {doc.fee}
                  </span>
                </div>

                <Link to={`/doctors/${doc._id}`}>
                  <Button className="mt-4 w-full" variant="outline" data-cursor="View →">
                    View & Book
                  </Button>
                </Link>
              </Card>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
