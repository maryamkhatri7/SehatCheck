import { useState } from "react";
import { useParams, useNavigate, Navigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Briefcase, Banknote, Star, Clock, MessageSquare, Mail } from "lucide-react";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useToast } from "../components/ToastProvider";
import DoctorAvatar from "../components/DoctorAvatar";
import { Card } from "../components/ui/Card";
import Button from "../components/ui/Button";

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

export default function DoctorBooking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { isAuthenticated, user } = useAuthStore();

  if (user?.role === "doctor") return <Navigate to="/doctor/dashboard" replace />;
  if (user?.role === "admin") return <Navigate to="/admin/dashboard" replace />;

  const [date, setDate] = useState(todayISO());
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notes, setNotes] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [success, setSuccess] = useState(false);

  const { data: doctor, isLoading } = useQuery({
    queryKey: ["doctor", id],
    queryFn: () => api.get(`/doctors/${id}`).then((r) => r.data.data),
  });

  const { data: slotsData, isLoading: slotsLoading } = useQuery({
    queryKey: ["slots", id, date],
    queryFn: () => api.get(`/doctors/${id}/slots`, { params: { date } }).then((r) => r.data.data),
    enabled: !!date,
  });

  const { data: reviews } = useQuery({
    queryKey: ["doctor-reviews", id],
    queryFn: () => api.get(`/reviews/doctor/${id}`).then((r) => r.data.data),
  });

  const bookMutation = useMutation({
    mutationFn: (payload) => api.post("/appointments", payload),
    onSuccess: () => {
      setSuccess(true);
      toast.success("Appointment requested!");
      queryClient.invalidateQueries({ queryKey: ["slots", id, date] });
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || "Booking failed. Try another slot.";
      setBookingError(msg);
      toast.error(msg);
      queryClient.invalidateQueries({ queryKey: ["slots", id, date] });
      setSelectedSlot(null);
    },
  });

  const handleBook = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    setBookingError("");
    bookMutation.mutate({ doctorId: id, date, timeSlot: selectedSlot, notes });
  };

  if (isLoading) {
    return <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 text-sm text-[var(--color-ink-soft)]">Loading…</div>;
  }

  if (success) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6 sm:py-24 text-center">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <h1 className="font-display text-2xl font-semibold text-[var(--color-success)]">
            Appointment requested
          </h1>
          <p className="mt-3 text-sm text-[var(--color-ink-soft)]">
            Your slot on {date} at {selectedSlot} is reserved and pending the
            doctor's confirmation.
          </p>
          <Button className="mt-6" onClick={() => navigate("/dashboard")}>
            Go to my dashboard
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Card>
        <div className="flex items-start gap-4">
          <DoctorAvatar photoUrl={doctor.photoUrl} name={doctor.user.name} className="h-20 w-20" />
          <div className="flex flex-1 items-start justify-between">
            <div>
              <h1 className="font-display text-2xl font-semibold">{doctor.user.name}</h1>
              <p className="text-sm text-[var(--color-primary)]">{doctor.specialty}</p>
            </div>
            <div className="flex items-center gap-1 text-sm text-[var(--color-gold)]">
              <Star size={14} fill="currentColor" /> {doctor.ratingAverage?.toFixed(1) || "New"}
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm text-[var(--color-ink-soft)]">{doctor.bio}</p>

        {doctor.qualifications?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {doctor.qualifications.map((q) => (
              <span key={q} className="rounded-full bg-[var(--color-primary-soft)] px-2.5 py-1 text-xs text-[var(--color-primary)]">
                {q}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-5 text-sm text-[var(--color-ink-soft)]">
          <span className="flex items-center gap-1">
            <Briefcase size={14} /> {doctor.experienceYears} yrs experience
          </span>
          <span className="flex items-center gap-1 font-mono">
            <Banknote size={14} /> Rs. {doctor.fee} per visit
          </span>
          {doctor.user?.email && (
            <span className="flex items-center gap-1">
              <Mail size={14} /> {doctor.user.email}
            </span>
          )}
        </div>
        {doctor.department && (
          <p className="mt-2 text-xs text-[var(--color-ink-soft)]">{doctor.department}</p>
        )}
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold">Pick a date & time</h2>

        <input
          type="date"
          value={date}
          min={todayISO()}
          onChange={(e) => {
            setDate(e.target.value);
            setSelectedSlot(null);
          }}
          className="mt-4 rounded-xl border border-[var(--color-border)] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
        />

        <div className="mt-4">
          {slotsLoading ? (
            <p className="text-sm text-[var(--color-ink-soft)]">Loading slots…</p>
          ) : slotsData?.slots?.length === 0 ? (
            <p className="text-sm text-[var(--color-ink-soft)]">
              No available slots on this date. Try another day.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {slotsData?.slots?.map((slot) => (
                <button
                  key={slot}
                  onClick={() => setSelectedSlot(slot)}
                  className={`flex items-center gap-1.5 rounded-full border px-4 py-2 font-mono text-sm transition-colors ${
                    selectedSlot === slot
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                      : "border-[var(--color-border)] bg-white hover:border-[var(--color-primary)]"
                  }`}
                >
                  <Clock size={13} /> {slot}
                </button>
              ))}
            </div>
          )}
        </div>

        <textarea
          placeholder="Anything the doctor should know beforehand? (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="mt-5 w-full rounded-xl border border-[var(--color-border)] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
        />

        {bookingError && (
          <p className="mt-3 text-sm text-[var(--color-urgent)]">{bookingError}</p>
        )}

        <Button
          className="mt-5 w-full"
          disabled={!selectedSlot}
          loading={bookMutation.isPending}
          onClick={handleBook}
        >
          {isAuthenticated ? "Confirm appointment" : "Log in to book"}
        </Button>
      </Card>

      <div className="mt-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <MessageSquare size={18} className="text-[var(--color-primary)]" />
          Patient reviews {reviews?.length > 0 && `(${reviews.length})`}
        </h2>
        {(!reviews || reviews.length === 0) && (
          <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
            No reviews yet — be the first to book and share your experience.
          </p>
        )}
        <div className="mt-3 space-y-3">
          {reviews?.map((r) => (
            <Card key={r._id}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{r.patient?.name || "Patient"}</p>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={13}
                      className={
                        n <= r.rating
                          ? "fill-[var(--color-gold)] text-[var(--color-gold)]"
                          : "text-[var(--color-border)]"
                      }
                    />
                  ))}
                </div>
              </div>
              {r.comment && (
                <p className="mt-2 text-sm text-[var(--color-ink-soft)]">{r.comment}</p>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
