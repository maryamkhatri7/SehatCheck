import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { Calendar, Clock, X, Star } from "lucide-react";
import api from "../lib/api";
import { useToast } from "../components/ToastProvider";
import { Card, Badge } from "../components/ui/Card";
import Button from "../components/ui/Button";

function ReviewForm({ appointmentId, onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const toast = useToast();

  const mutation = useMutation({
    mutationFn: () => api.post("/reviews", { appointmentId, rating, comment }),
    onSuccess: () => {
      toast.success("Thanks for your review!");
      onSubmitted();
    },
    onError: (err) => toast.error(err?.response?.data?.message || "Couldn't submit review"),
  });

  return (
    <div className="mt-3 border-t border-[var(--color-border)] pt-3">
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onMouseEnter={() => setHoverRating(n)}
            onMouseLeave={() => setHoverRating(0)}
            onClick={() => setRating(n)}
          >
            <Star
              size={22}
              className={
                (hoverRating || rating) >= n
                  ? "fill-[var(--color-gold)] text-[var(--color-gold)]"
                  : "text-[var(--color-border)]"
              }
            />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="How was your appointment? (optional)"
        rows={2}
        className="mt-2 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
      />
      <Button
        size="sm"
        className="mt-2"
        disabled={rating === 0}
        loading={mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        Submit review
      </Button>
    </div>
  );
}

export default function PatientDashboard() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewedIds, setReviewedIds] = useState(new Set());

  const { data, isLoading } = useQuery({
    queryKey: ["my-appointments"],
    queryFn: () => api.get("/appointments/my").then((r) => r.data.data),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => api.patch(`/appointments/${id}/cancel`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
      toast.info("Appointment cancelled.");
    },
  });

  const appointments = data || [];
  const upcoming = appointments.filter((a) => ["pending", "confirmed"].includes(a.status));
  const past = appointments.filter((a) => ["completed", "cancelled"].includes(a.status));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-2xl font-semibold sm:text-3xl">My appointments</h1>

      {isLoading ? (
        <p className="mt-6 text-sm text-[var(--color-ink-soft)]">Loading…</p>
      ) : appointments.length === 0 ? (
        <Card className="mt-8 text-center">
          <p className="text-sm text-[var(--color-ink-soft)]">
            No appointments yet. Once you book one, it shows up here.
          </p>
        </Card>
      ) : (
        <>
          <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
            Upcoming
          </h2>
          <div className="mt-3 space-y-3">
            {upcoming.length === 0 && (
              <p className="text-sm text-[var(--color-ink-soft)]">No upcoming appointments.</p>
            )}
            {upcoming.map((appt, i) => (
              <motion.div key={appt._id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{appt.doctor?.user?.name}</p>
                    <p className="text-sm text-[var(--color-primary)]">{appt.doctor?.specialty}</p>
                    <div className="mt-1 flex items-center gap-3 text-xs text-[var(--color-ink-soft)]">
                      <span className="flex items-center gap-1">
                        <Calendar size={13} /> {format(new Date(appt.date), "MMM d, yyyy")}
                      </span>
                      <span className="flex items-center gap-1 font-mono">
                        <Clock size={13} /> {appt.timeSlot}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={appt.status}>{appt.status}</Badge>
                    <button
                      onClick={() => cancelMutation.mutate(appt._id)}
                      className="text-[var(--color-ink-soft)] hover:text-[var(--color-urgent)]"
                      title="Cancel appointment"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>

          <h2 className="mt-10 text-sm font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
            History
          </h2>
          <div className="mt-3 space-y-3">
            {past.length === 0 && (
              <p className="text-sm text-[var(--color-ink-soft)]">No past appointments.</p>
            )}
            {past.map((appt) => (
              <Card key={appt._id} className={appt.status === "cancelled" ? "opacity-60" : ""}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{appt.doctor?.user?.name}</p>
                    <p className="text-sm text-[var(--color-ink-soft)]">
                      {format(new Date(appt.date), "MMM d, yyyy")} · {appt.timeSlot}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={appt.status}>{appt.status}</Badge>
                    {appt.status === "completed" && !reviewedIds.has(appt._id) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setReviewingId(reviewingId === appt._id ? null : appt._id)}
                      >
                        <Star size={14} /> Leave a review
                      </Button>
                    )}
                  </div>
                </div>

                <AnimatePresence>
                  {reviewingId === appt._id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <ReviewForm
                        appointmentId={appt._id}
                        onSubmitted={() => {
                          setReviewingId(null);
                          setReviewedIds((prev) => new Set(prev).add(appt._id));
                        }}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
