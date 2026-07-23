import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Calendar, Clock, Check, X, Settings2, Clock4, Image as ImageIcon, Megaphone, TrendingUp, UserCog } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useToast } from "../components/ToastProvider";
import DoctorAvatar from "../components/DoctorAvatar";
import { Card, Badge } from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function DoctorDashboard() {
  const queryClient = useQueryClient();
  const setDoctorProfile = useAuthStore((s) => s.setDoctorProfile);
  const storedProfile = useAuthStore((s) => s.doctorProfile);
  const toast = useToast();

  const [showAvailability, setShowAvailability] = useState(false);
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(storedProfile?.photoUrl || "");
  const [profileDraft, setProfileDraft] = useState({
    bio: storedProfile?.bio || "",
    qualifications: (storedProfile?.qualifications || []).join(", "),
    experienceYears: storedProfile?.experienceYears || "",
    fee: storedProfile?.fee || "",
    phone: "",
    department: storedProfile?.department || "",
  });
  const [availability, setAvailability] = useState([
    { day: "Mon", startTime: "09:00", endTime: "13:00", slotDurationMinutes: 30 },
  ]);

  // Refetch fresh approval status - admin may have approved since last login
  const { data: meData } = useQuery({
    queryKey: ["me"],
    queryFn: () => api.get("/auth/me").then((r) => r.data.data),
  });

  useEffect(() => {
    if (meData?.doctorProfile) {
      setDoctorProfile(meData.doctorProfile);
      setPhotoUrl(meData.doctorProfile.photoUrl || "");
      setProfileDraft({
        bio: meData.doctorProfile.bio || "",
        qualifications: (meData.doctorProfile.qualifications || []).join(", "),
        experienceYears: meData.doctorProfile.experienceYears ?? "",
        fee: meData.doctorProfile.fee ?? "",
        phone: meData.user?.phone || "",
        department: meData.doctorProfile.department || "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meData]);

  const currentProfile = meData?.doctorProfile || storedProfile;

  const { data: appointments, isLoading } = useQuery({
    queryKey: ["doctor-appointments"],
    queryFn: () => api.get("/appointments/doctor").then((r) => r.data.data),
    enabled: !!currentProfile?.isApproved,
  });

  const { data: announcements } = useQuery({
    queryKey: ["announcements"],
    queryFn: () => api.get("/announcements").then((r) => r.data.data),
    enabled: !!currentProfile?.isApproved,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/appointments/${id}/status`, { status }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["doctor-appointments"] });
      toast.success(`Appointment marked as ${variables.status}.`);
    },
  });

  const availabilityMutation = useMutation({
    mutationFn: (payload) => api.put("/doctors/me/availability", { availability: payload }),
    onSuccess: () => {
      setShowAvailability(false);
      toast.success("Availability updated.");
    },
  });

  const photoMutation = useMutation({
    mutationFn: (url) => api.patch("/doctors/me/profile", { photoUrl: url }),
    onSuccess: ({ data }) => {
      setDoctorProfile(data.data);
      toast.success("Profile photo updated.");
    },
  });

  const profileMutation = useMutation({
    mutationFn: (payload) => api.patch("/doctors/me/profile", payload),
    onSuccess: ({ data }) => {
      setDoctorProfile(data.data);
      queryClient.invalidateQueries({ queryKey: ["me"] });
      setShowProfileEdit(false);
      toast.success("Profile updated.");
    },
  });

  const addSlotRow = () =>
    setAvailability([
      ...availability,
      { day: "Mon", startTime: "09:00", endTime: "13:00", slotDurationMinutes: 30 },
    ]);

  const updateRow = (idx, field, value) => {
    const copy = [...availability];
    copy[idx][field] = value;
    setAvailability(copy);
  };

  const removeRow = (idx) => setAvailability(availability.filter((_, i) => i !== idx));

  // --- Pending approval gate ---
  if (currentProfile && !currentProfile.isApproved) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6 sm:py-24 text-center">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-gold-soft)]">
            <Clock4 size={28} className="text-[var(--color-gold)]" />
          </div>
          <h1 className="font-display mt-5 text-2xl font-semibold">
            Your account is pending approval
          </h1>
          <p className="mt-3 text-sm text-[var(--color-ink-soft)]">
            An admin needs to verify your profile before you appear publicly
            and can accept bookings. This usually doesn't take long — check
            back soon.
          </p>
          {currentProfile.rejectionReason && (
            <Card className="mt-6 border border-[var(--color-urgent)] bg-[var(--color-urgent-soft)] text-left">
              <p className="text-sm text-[var(--color-urgent)]">
                <strong>Note from admin:</strong> {currentProfile.rejectionReason}
              </p>
            </Card>
          )}
        </motion.div>
      </div>
    );
  }

  const list = appointments || [];
  const pending = list.filter((a) => a.status === "pending");
  const rest = list.filter((a) => a.status !== "pending");

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Doctor dashboard</h1>
        <div className="flex gap-2">
          <Link to="/symptom-trends">
            <Button variant="outline">
              <TrendingUp size={16} /> Symptom trends
            </Button>
          </Link>
          <Button variant="outline" onClick={() => setShowProfileEdit(!showProfileEdit)}>
            <UserCog size={16} /> Edit profile
          </Button>
          <Button variant="outline" onClick={() => setShowAvailability(!showAvailability)}>
            <Settings2 size={16} /> Set availability
          </Button>
        </div>
      </div>

      {announcements?.length > 0 && (
        <div className="mt-6 space-y-2">
          {announcements.map((a) => (
            <motion.div
              key={a._id}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-3 rounded-xl border border-[var(--color-gold)]/30 bg-[var(--color-gold-soft)] px-4 py-3"
            >
              <Megaphone size={18} className="mt-0.5 shrink-0 text-[var(--color-gold)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--color-ink)]">{a.title}</p>
                <p className="mt-0.5 text-sm text-[var(--color-ink-soft)]">{a.message}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Card className="mt-6 flex flex-wrap items-center gap-4">
        <DoctorAvatar photoUrl={photoUrl} name={currentProfile?.user?.name} className="h-16 w-16" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold">{currentProfile?.user?.name}</p>
          <p className="text-sm text-[var(--color-ink-soft)]">
            {currentProfile?.specialty} · {currentProfile?.experienceYears || 0} yrs experience · Rs. {currentProfile?.fee}
          </p>
          {currentProfile?.qualifications?.length > 0 && (
            <p className="mt-1 text-xs text-[var(--color-ink-soft)]">{currentProfile.qualifications.join(", ")}</p>
          )}
        </div>
      </Card>

      {showProfileEdit && (
        <Card className="mt-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Edit my profile</h2>
          <p className="text-xs text-[var(--color-ink-soft)]">
            This is what patients see when browsing doctors, and what the admin sees on your full record.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              className="flex-1"
              placeholder="Profile photo URL"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
            />
            <Button size="sm" loading={photoMutation.isPending} onClick={() => photoMutation.mutate(photoUrl)}>
              <ImageIcon size={14} /> Update photo
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Years of experience"
              type="number"
              value={profileDraft.experienceYears}
              onChange={(e) => setProfileDraft((d) => ({ ...d, experienceYears: e.target.value }))}
            />
            <Input
              label="Consultation fee (Rs.)"
              type="number"
              value={profileDraft.fee}
              onChange={(e) => setProfileDraft((d) => ({ ...d, fee: e.target.value }))}
            />
            <Input
              label="Phone"
              value={profileDraft.phone}
              onChange={(e) => setProfileDraft((d) => ({ ...d, phone: e.target.value }))}
            />
            <Input
              label="Education / qualifications (comma-separated)"
              placeholder="e.g. MBBS, FCPS (Medicine)"
              value={profileDraft.qualifications}
              onChange={(e) => setProfileDraft((d) => ({ ...d, qualifications: e.target.value }))}
            />
            <Input
              label="Department (optional)"
              placeholder="e.g. Cardiology Department, City Hospital"
              value={profileDraft.department}
              onChange={(e) => setProfileDraft((d) => ({ ...d, department: e.target.value }))}
            />
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-medium text-[var(--color-ink-soft)]">Bio</span>
            <textarea
              rows={3}
              value={profileDraft.bio}
              onChange={(e) => setProfileDraft((d) => ({ ...d, bio: e.target.value }))}
              className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
            />
          </div>
          <Button
            loading={profileMutation.isPending}
            onClick={() =>
              profileMutation.mutate({
                bio: profileDraft.bio,
                qualifications: profileDraft.qualifications.split(",").map((q) => q.trim()).filter(Boolean),
                experienceYears: profileDraft.experienceYears ? Number(profileDraft.experienceYears) : 0,
                fee: profileDraft.fee ? Number(profileDraft.fee) : 0,
                phone: profileDraft.phone,
                department: profileDraft.department,
              })
            }
          >
            Save profile
          </Button>
        </Card>
      )}

      {showAvailability && (
        <Card className="mt-6">
          <h2 className="font-display text-lg font-semibold">Weekly availability</h2>
          <div className="mt-4 space-y-3">
            {availability.map((row, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-2">
                <select
                  value={row.day}
                  onChange={(e) => updateRow(idx, "day", e.target.value)}
                  className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <input
                  type="time"
                  value={row.startTime}
                  onChange={(e) => updateRow(idx, "startTime", e.target.value)}
                  className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
                />
                <span className="text-sm text-[var(--color-ink-soft)]">to</span>
                <input
                  type="time"
                  value={row.endTime}
                  onChange={(e) => updateRow(idx, "endTime", e.target.value)}
                  className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
                />
                <select
                  value={row.slotDurationMinutes}
                  onChange={(e) => updateRow(idx, "slotDurationMinutes", Number(e.target.value))}
                  className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
                >
                  <option value={15}>15 min slots</option>
                  <option value={30}>30 min slots</option>
                  <option value={60}>60 min slots</option>
                </select>
                <button onClick={() => removeRow(idx)} className="text-[var(--color-ink-soft)] hover:text-[var(--color-urgent)]">
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-3">
            <Button variant="ghost" size="sm" onClick={addSlotRow}>+ Add day</Button>
            <Button
              size="sm"
              loading={availabilityMutation.isPending}
              onClick={() => availabilityMutation.mutate(availability)}
            >
              Save availability
            </Button>
          </div>
        </Card>
      )}

      {isLoading ? (
        <p className="mt-6 text-sm text-[var(--color-ink-soft)]">Loading…</p>
      ) : (
        <>
          <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
            Pending requests
          </h2>
          <div className="mt-3 space-y-3">
            {pending.length === 0 && (
              <p className="text-sm text-[var(--color-ink-soft)]">No pending requests.</p>
            )}
            {pending.map((appt, i) => (
              <motion.div key={appt._id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">
                      {appt.patient?.name}
                      {(appt.patient?.age || appt.patient?.gender) && (
                        <span className="ml-1.5 text-xs font-normal text-[var(--color-ink-soft)]">
                          ({appt.patient?.age ? `${appt.patient.age} yrs` : ""}{appt.patient?.age && appt.patient?.gender ? ", " : ""}{appt.patient?.gender || ""})
                        </span>
                      )}
                    </p>
                    <div className="mt-1 flex items-center gap-3 text-xs text-[var(--color-ink-soft)]">
                      <span className="flex items-center gap-1">
                        <Calendar size={13} /> {format(new Date(appt.date), "MMM d, yyyy")}
                      </span>
                      <span className="flex items-center gap-1 font-mono">
                        <Clock size={13} /> {appt.timeSlot}
                      </span>
                    </div>
                    {appt.symptoms?.length > 0 && (
                      <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                        Symptoms: {appt.symptoms.join(", ")}
                      </p>
                    )}
                    {appt.recentSymptomCheck && (
                      <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                        Recent check: {appt.recentSymptomCheck.matchedIllness || appt.recentSymptomCheck.symptoms?.join(", ") || "—"}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => statusMutation.mutate({ id: appt._id, status: "confirmed" })}
                    >
                      <Check size={14} /> Confirm
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => statusMutation.mutate({ id: appt._id, status: "cancelled" })}
                    >
                      <X size={14} /> Decline
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>

          <h2 className="mt-10 text-sm font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
            All appointments
          </h2>
          <div className="mt-3 space-y-3">
            {rest.map((appt) => (
              <Card key={appt._id} className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {appt.patient?.name}
                    {(appt.patient?.age || appt.patient?.gender) && (
                      <span className="ml-1.5 text-xs font-normal text-[var(--color-ink-soft)]">
                        ({appt.patient?.age ? `${appt.patient.age} yrs` : ""}{appt.patient?.age && appt.patient?.gender ? ", " : ""}{appt.patient?.gender || ""})
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-[var(--color-ink-soft)]">
                    {format(new Date(appt.date), "MMM d, yyyy")} · {appt.timeSlot}
                  </p>
                  {appt.recentSymptomCheck && (
                    <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                      Recent check: {appt.recentSymptomCheck.matchedIllness || appt.recentSymptomCheck.symptoms?.join(", ") || "—"}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={appt.status}>{appt.status}</Badge>
                  {appt.status === "confirmed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => statusMutation.mutate({ id: appt._id, status: "completed" })}
                    >
                      Mark completed
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
