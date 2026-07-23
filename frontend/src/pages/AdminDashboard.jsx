import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import {
  Users,
  Stethoscope,
  Clock4,
  CalendarCheck,
  Check,
  X,
  ShieldCheck,
  Search,
  Trash2,
  Megaphone,
  TrendingUp,
  Eye,
  UserPlus,
  Plus,
  Pencil,
  Calendar,
  Clock,
  FileText,
} from "lucide-react";
import api from "../lib/api";
import { useToast } from "../components/ToastProvider";
import DoctorAvatar from "../components/DoctorAvatar";
import Modal from "../components/Modal";
import Tooltip from "../components/ui/Tooltip";
import { SPECIALTIES, SPECIALTY_INFO } from "../lib/specialties";
import { Card, Badge } from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

function StatCard({ icon: Icon, label, value, tone = "primary", i = 0 }) {
  const toneClasses = {
    primary: "bg-[var(--color-primary-soft)] text-[var(--color-primary)]",
    gold: "bg-[var(--color-gold-soft)] text-[var(--color-gold)]",
    success: "bg-[var(--color-success-soft)] text-[var(--color-success)]",
  };
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
      <Card className="flex items-center gap-4 transition-shadow hover:shadow-md">
        <div className={`rounded-xl p-3 ${toneClasses[tone]}`}>
          <Icon size={22} />
        </div>
        <div>
          <p className="font-display text-2xl font-semibold">{value ?? "—"}</p>
          <p className="text-xs text-[var(--color-ink-soft)]">{label}</p>
        </div>
      </Card>
    </motion.div>
  );
}

const TABS = [
  { key: "pending", label: "Pending" },
  { key: "all", label: "All doctors" },
  { key: "appointments", label: "Appointments" },
  { key: "users", label: "Users" },
  { key: "library", label: "Health Library" },
  { key: "announcements", label: "Announcements" },
];

export default function AdminDashboard() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState("pending");
  const [search, setSearch] = useState("");
  const [rejectingId, setRejectingId] = useState(null);
  const [reason, setReason] = useState("");
  const [announcementForm, setAnnouncementForm] = useState({ title: "", message: "" });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [openPatientId, setOpenPatientId] = useState(null);
  const [openDoctorId, setOpenDoctorId] = useState(null);
  const [patientNotesDraft, setPatientNotesDraft] = useState("");
  const [doctorAdminDraft, setDoctorAdminDraft] = useState({
    name: "", phone: "", specialty: "", fee: "", experienceYears: "", bio: "", qualifications: "", department: "",
    licenseNumber: "", adminNotes: "", cnic: "", graduationDegree: "", graduationInstitution: "",
    specializationDegree: "", specializationInstitution: "", workHistory: "",
  });
  const [addDoctorOpen, setAddDoctorOpen] = useState(false);
  const [newDoctor, setNewDoctor] = useState({
    name: "", email: "", password: "", phone: "", specialty: "", fee: "", experienceYears: "", bio: "", licenseNumber: "",
    department: "", cnic: "", graduationDegree: "", graduationInstitution: "", specializationDegree: "", specializationInstitution: "", workHistory: "",
  });
  const [libraryEditItem, setLibraryEditItem] = useState(null); // null = closed, {} = new, {...illness} = edit
  const [librarySearch, setLibrarySearch] = useState("");

  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => api.get("/admin/stats").then((r) => r.data.data),
  });

  const { data: pendingDoctors, isLoading: pendingLoading } = useQuery({
    queryKey: ["admin-pending-doctors"],
    queryFn: () => api.get("/admin/doctors/pending").then((r) => r.data.data),
  });

  const { data: allDoctors, isLoading: allLoading } = useQuery({
    queryKey: ["admin-all-doctors"],
    queryFn: () => api.get("/admin/doctors").then((r) => r.data.data),
  });

  const { data: appointments, isLoading: appointmentsLoading } = useQuery({
    queryKey: ["admin-appointments"],
    queryFn: () => api.get("/admin/appointments").then((r) => r.data.data),
    enabled: tab === "appointments",
  });

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => api.get("/admin/users").then((r) => r.data.data),
    enabled: tab === "users",
  });

  const { data: announcements, isLoading: announcementsLoading } = useQuery({
    queryKey: ["announcements"],
    queryFn: () => api.get("/announcements").then((r) => r.data.data),
    enabled: tab === "announcements",
  });

  const { data: patientDetail, isFetching: patientDetailLoading } = useQuery({
    queryKey: ["admin-patient-detail", openPatientId],
    queryFn: () =>
      api.get(`/admin/patients/${openPatientId}`).then((r) => {
        setPatientNotesDraft(r.data.data.adminNotes || "");
        return r.data.data;
      }),
    enabled: !!openPatientId,
  });

  const { data: doctorDetail, isFetching: doctorDetailLoading } = useQuery({
    queryKey: ["admin-doctor-detail", openDoctorId],
    queryFn: () =>
      api.get(`/admin/doctors/${openDoctorId}/full`).then((r) => {
        setDoctorAdminDraft({
          name: r.data.data.profile.user?.name || "",
          phone: r.data.data.profile.user?.phone || "",
          specialty: r.data.data.profile.specialty || "",
          fee: r.data.data.profile.fee ?? "",
          experienceYears: r.data.data.profile.experienceYears ?? "",
          bio: r.data.data.profile.bio || "",
          qualifications: (r.data.data.profile.qualifications || []).join(", "),
          department: r.data.data.profile.department || "",
          licenseNumber: r.data.data.licenseNumber || "",
          adminNotes: r.data.data.adminNotes || "",
          cnic: r.data.data.cnic || "",
          graduationDegree: r.data.data.graduationDegree || "",
          graduationInstitution: r.data.data.graduationInstitution || "",
          specializationDegree: r.data.data.specializationDegree || "",
          specializationInstitution: r.data.data.specializationInstitution || "",
          workHistory: (r.data.data.workHistory || []).join("\n"),
        });
        return r.data.data;
      }),
    enabled: !!openDoctorId,
  });

  const savePatientNotesMutation = useMutation({
    mutationFn: () => api.patch(`/admin/patients/${openPatientId}/notes`, { adminNotes: patientNotesDraft }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-patient-detail", openPatientId] }),
  });

  const saveDoctorAdminFieldsMutation = useMutation({
    mutationFn: () =>
      api.patch(`/admin/doctors/${openDoctorId}/admin-fields`, {
        ...doctorAdminDraft,
        fee: doctorAdminDraft.fee !== "" ? Number(doctorAdminDraft.fee) : undefined,
        experienceYears: doctorAdminDraft.experienceYears !== "" ? Number(doctorAdminDraft.experienceYears) : undefined,
        qualifications: doctorAdminDraft.qualifications.split(",").map((q) => q.trim()).filter(Boolean),
        workHistory: doctorAdminDraft.workHistory.split("\n").map((w) => w.trim()).filter(Boolean),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-doctor-detail", openDoctorId] });
      queryClient.invalidateQueries({ queryKey: ["admin-all-doctors"] });
      toast.success("Doctor profile updated.");
    },
  });

  const { data: libraryGrouped, isLoading: libraryLoading } = useQuery({
    queryKey: ["illness-library"],
    queryFn: () => api.get("/illness-library").then((r) => r.data.data),
    enabled: tab === "library",
  });

  const saveIllnessMutation = useMutation({
    mutationFn: (payload) =>
      payload._id
        ? api.patch(`/admin/illnesses/${payload._id}`, payload)
        : api.post("/admin/illnesses", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["illness-library"] });
      setLibraryEditItem(null);
      toast.success("Health Library updated.");
    },
    onError: (err) => toast.error(err?.response?.data?.message || "Couldn't save this entry."),
  });

  const deleteIllnessMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/illnesses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["illness-library"] });
      toast.info("Entry removed from Health Library.");
    },
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
    queryClient.invalidateQueries({ queryKey: ["admin-pending-doctors"] });
    queryClient.invalidateQueries({ queryKey: ["admin-all-doctors"] });
  };

  const approveMutation = useMutation({
    mutationFn: (id) => api.patch(`/admin/doctors/${id}/approve`),
    onSuccess: () => {
      invalidateAll();
      toast.success("Doctor approved — now visible on the public site.");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => api.patch(`/admin/doctors/${id}/reject`, { reason }),
    onSuccess: () => {
      invalidateAll();
      setRejectingId(null);
      setReason("");
      toast.info("Doctor marked as not approved.");
    },
  });

  const createDoctorMutation = useMutation({
    mutationFn: (payload) => api.post("/admin/doctors", payload),
    onSuccess: () => {
      invalidateAll();
      setAddDoctorOpen(false);
      setNewDoctor({
        name: "", email: "", password: "", phone: "", specialty: "", fee: "", experienceYears: "", bio: "", licenseNumber: "",
        department: "", cnic: "", graduationDegree: "", graduationInstitution: "", specializationDegree: "", specializationInstitution: "", workHistory: "",
      });
      toast.success("Doctor account created and approved.");
    },
    onError: (err) => toast.error(err?.response?.data?.message || "Couldn't create doctor account."),
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      invalidateAll();
      setConfirmDeleteId(null);
      toast.info("User deleted.");
    },
    onError: (err) => toast.error(err?.response?.data?.message || "Couldn't delete user"),
  });

  const createAnnouncementMutation = useMutation({
    mutationFn: (payload) => api.post("/announcements", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      setAnnouncementForm({ title: "", message: "" });
      toast.success("Announcement sent to all doctors.");
    },
  });

  const deactivateAnnouncementMutation = useMutation({
    mutationFn: (id) => api.patch(`/announcements/${id}/deactivate`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      toast.info("Announcement removed.");
    },
  });

  const filteredAllDoctors = useMemo(() => {
    if (!allDoctors) return [];
    if (!search.trim()) return allDoctors;
    const q = search.toLowerCase();
    return allDoctors.filter(
      (d) => d.user?.name?.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q)
    );
  }, [allDoctors, search]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-[var(--color-primary)]" size={26} />
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">Admin dashboard</h1>
        </div>
        <Link to="/symptom-trends">
          <Button variant="outline" size="sm">
            <TrendingUp size={15} /> View symptom trends
          </Button>
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={Users} label="Patients" value={stats?.patientCount} i={0} />
        <StatCard icon={Stethoscope} label="Approved doctors" value={stats?.approvedDoctorCount} tone="success" i={1} />
        <StatCard icon={Clock4} label="Pending doctors" value={stats?.pendingDoctorCount} tone="gold" i={2} />
        <StatCard icon={CalendarCheck} label="Total appointments" value={stats?.appointmentCount} i={3} />
      </div>

      {/* Tabs — scrolls horizontally on narrow screens instead of wrapping into a cramped multi-row pill */}
      <div className="scroll-x-mobile mt-10 flex flex-nowrap gap-1 rounded-full border border-[var(--color-border)] bg-white p-1 sm:flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
              tab === t.key ? "text-white" : "text-[var(--color-ink-soft)]"
            }`}
          >
            {tab === t.key && (
              <motion.div
                layoutId="admin-tab-pill"
                className="absolute inset-0 rounded-full bg-[var(--color-primary)]"
                transition={{ type: "spring", duration: 0.4 }}
              />
            )}
            <span className="relative z-10">
              {t.label}
              {t.key === "pending" && pendingDoctors?.length > 0 && (
                <span className="ml-1.5 rounded-full bg-[var(--color-urgent)] px-1.5 py-0.5 text-[10px] text-white">
                  {pendingDoctors.length}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === "pending" && (
          <motion.div key="pending" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="mt-6 space-y-3">
              {pendingLoading && <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>}
              {!pendingLoading && pendingDoctors?.length === 0 && (
                <Card className="text-center text-sm text-[var(--color-ink-soft)]">
                  No pending doctors right now — you're all caught up.
                </Card>
              )}
              {pendingDoctors?.map((doc, i) => (
                <motion.div key={doc._id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <DoctorAvatar
                          photoUrl={doc.photoUrl}
                          name={doc.user?.name}
                          background="C9862F"
                          className="h-12 w-12 ring-2 ring-[var(--color-gold-soft)]"
                        />
                        <div>
                          <p className="font-medium">{doc.user?.name}</p>
                          <p className="text-sm text-[var(--color-primary)]">{doc.specialty}</p>
                          <p className="text-xs text-[var(--color-ink-soft)]">{doc.user?.email}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" loading={approveMutation.isPending} onClick={() => approveMutation.mutate(doc._id)} data-cursor="Approve">
                          <Check size={14} /> Approve
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setRejectingId(rejectingId === doc._id ? null : doc._id)}>
                          <X size={14} /> Reject
                        </Button>
                      </div>
                    </div>

                    {rejectingId === doc._id && (
                      <div className="mt-4 flex flex-col gap-2 border-t border-[var(--color-border)] pt-4 sm:flex-row">
                        <input
                          autoFocus
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Reason (shown to the doctor)…"
                          className="flex-1 rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                        />
                        <Button size="sm" variant="danger" loading={rejectMutation.isPending} onClick={() => rejectMutation.mutate({ id: doc._id, reason })}>
                          Confirm reject
                        </Button>
                      </div>
                    )}
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {tab === "all" && (
          <motion.div key="all" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-soft)]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name or specialty…"
                  className="w-full rounded-xl border border-[var(--color-border)] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[var(--color-primary)]"
                />
              </div>
              <Button size="sm" onClick={() => setAddDoctorOpen(true)}>
                <UserPlus size={15} /> Add doctor
              </Button>
            </div>

            <div className="mt-4 space-y-2">
              {allLoading && <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>}
              {filteredAllDoctors.map((doc) => (
                <Card key={doc._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <DoctorAvatar photoUrl={doc.photoUrl} name={doc.user?.name} className="h-10 w-10" />
                    <div>
                      <p className="text-sm font-medium">{doc.user?.name}</p>
                      <p className="text-xs text-[var(--color-ink-soft)]">{doc.specialty} · Rs. {doc.fee} · {doc.experienceYears || 0} yrs exp.</p>
                      <p className="text-xs text-[var(--color-ink-soft)]">{doc.user?.email} · {doc.user?.phone || "no phone"}</p>
                      {doc.qualifications?.length > 0 && (
                        <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">{doc.qualifications.join(", ")}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        doc.status === "approved"
                          ? "completed"
                          : doc.status === "rejected"
                          ? "cancelled"
                          : "pending"
                      }
                    >
                      {doc.status === "approved"
                        ? "Approved"
                        : doc.status === "rejected"
                        ? "Rejected"
                        : "Pending"}
                    </Badge>
                    <button
                      onClick={() => setOpenDoctorId(doc._id)}
                      className="rounded-lg p-2 text-[var(--color-ink-soft)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)]"
                      title="View full profile (admin only)"
                    >
                      <Eye size={16} />
                    </button>
                  </div>
                </Card>
              ))}
              {filteredAllDoctors.length === 0 && !allLoading && (
                <p className="text-sm text-[var(--color-ink-soft)]">No doctors match "{search}".</p>
              )}
            </div>
          </motion.div>
        )}

        {tab === "appointments" && (
          <motion.div key="appointments" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="mt-6 space-y-2">
              {appointmentsLoading && <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>}
              {appointments?.length === 0 && (
                <Card className="text-center text-sm text-[var(--color-ink-soft)]">No appointments yet.</Card>
              )}
              {appointments?.map((appt) => (
                <button key={appt._id} onClick={() => setSelectedAppointment(appt)} className="block w-full text-left">
                  <Card className="flex flex-wrap items-center justify-between gap-3 py-3 transition-shadow hover:shadow-md">
                    <div>
                      <p className="text-sm font-medium">
                        {appt.patient?.name || "Deleted patient"}{" "}
                        <span className="text-[var(--color-ink-soft)]">→</span>{" "}
                        {appt.doctor?.user?.name || "Deleted doctor"}
                      </p>
                      <p className="text-xs text-[var(--color-ink-soft)]">
                        {appt.doctor?.specialty || "—"} · {format(new Date(appt.date), "MMM d, yyyy")} · {appt.timeSlot}
                      </p>
                      {appt.status === "cancelled" && appt.cancelReason && (
                        <p className="mt-1 text-xs text-[var(--color-urgent)]">
                          Cancelled: {appt.cancelReason}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={appt.status}>{appt.status}</Badge>
                      <Eye size={15} className="text-[var(--color-ink-soft)]" />
                    </div>
                  </Card>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        <Modal
          open={!!selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          title="Appointment details"
        >
          {selectedAppointment && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge tone={selectedAppointment.status}>{selectedAppointment.status}</Badge>
                <span className="text-xs text-[var(--color-ink-soft)]">
                  Booked {format(new Date(selectedAppointment.createdAt), "MMM d, yyyy 'at' h:mm a")}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-[var(--color-bg)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">Patient</p>
                  <p className="mt-1 font-medium">{selectedAppointment.patient?.name || "Deleted patient"}</p>
                  <p className="text-xs text-[var(--color-ink-soft)]">{selectedAppointment.patient?.email || "—"}</p>
                </div>
                <div className="rounded-xl bg-[var(--color-bg)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">Doctor</p>
                  <p className="mt-1 font-medium">{selectedAppointment.doctor?.user?.name || "Deleted doctor"}</p>
                  <p className="text-xs text-[var(--color-primary)]">{selectedAppointment.doctor?.specialty || "—"}</p>
                </div>
              </div>

              <div className="flex gap-4 rounded-xl bg-[var(--color-bg)] p-4 text-sm">
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} className="text-[var(--color-ink-soft)]" />
                  {format(new Date(selectedAppointment.date), "MMM d, yyyy")}
                </span>
                <span className="flex items-center gap-1.5 font-mono">
                  <Clock size={14} className="text-[var(--color-ink-soft)]" />
                  {selectedAppointment.timeSlot}
                </span>
              </div>

              {selectedAppointment.symptoms?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                    Symptoms reported
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {selectedAppointment.symptoms.map((s) => (
                      <span key={s} className="rounded-full bg-[var(--color-primary-soft)] px-2.5 py-1 text-xs text-[var(--color-primary)] capitalize">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedAppointment.notes && (
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                    <FileText size={13} /> Patient notes
                  </p>
                  <p className="mt-1 text-sm text-[var(--color-ink-soft)]">{selectedAppointment.notes}</p>
                </div>
              )}

              {selectedAppointment.status === "cancelled" && (
                <div className="rounded-xl border border-[var(--color-urgent)]/30 bg-[var(--color-urgent-soft)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-urgent)]">
                    Cancellation reason
                  </p>
                  <p className="mt-1 text-sm">{selectedAppointment.cancelReason || "No reason provided."}</p>
                </div>
              )}
            </div>
          )}
        </Modal>

        {/* Admin-only patient detail — never visible to the patient, doctors, or anyone else */}
        <Modal open={!!openPatientId} onClose={() => setOpenPatientId(null)} title={patientDetail?.profile?.name || "Patient details"}>
          {patientDetailLoading ? (
            <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>
          ) : patientDetail ? (
            <div className="space-y-5">
              <div className="rounded-lg bg-[var(--color-gold)]/15 px-3 py-2 text-xs font-medium text-[var(--color-gold)]">
                Admin-only view — this information is not shown to the patient, doctors, or anyone else.
              </div>

              <div className="grid grid-cols-1 gap-3 text-sm xs:grid-cols-2 sm:grid-cols-2">
                <div className="min-w-0"><p className="text-xs text-[var(--color-ink-soft)]">Email</p><p className="break-words">{patientDetail.profile.email}</p></div>
                <div><p className="text-xs text-[var(--color-ink-soft)]">Phone</p><p>{patientDetail.profile.phone || "—"}</p></div>
                <div><p className="text-xs text-[var(--color-ink-soft)]">Joined</p><p>{format(new Date(patientDetail.profile.createdAt), "MMM d, yyyy")}</p></div>
                <div><p className="text-xs text-[var(--color-ink-soft)]">Account status</p><p>{patientDetail.profile.isActive ? "Active" : "Deactivated"}</p></div>
                <div><p className="text-xs text-[var(--color-ink-soft)]">Date of birth</p><p>{patientDetail.profile.dateOfBirth ? format(new Date(patientDetail.profile.dateOfBirth), "MMM d, yyyy") : "—"}</p></div>
                <div><p className="text-xs text-[var(--color-ink-soft)]">Gender</p><p className="capitalize">{patientDetail.profile.gender || "—"}</p></div>
                <div><p className="text-xs text-[var(--color-ink-soft)]">Blood group</p><p>{patientDetail.profile.bloodGroup || "—"}</p></div>
                <div><p className="text-xs text-[var(--color-ink-soft)]">City</p><p>{patientDetail.profile.city || "—"}</p></div>
                <div className="col-span-2"><p className="text-xs text-[var(--color-ink-soft)]">Address</p><p>{patientDetail.profile.address || "—"}</p></div>
                <div><p className="text-xs text-[var(--color-ink-soft)]">Emergency contact</p><p>{patientDetail.profile.emergencyContactName || "—"} {patientDetail.profile.emergencyContactPhone ? `(${patientDetail.profile.emergencyContactPhone})` : ""}</p></div>
                <div><p className="text-xs text-[var(--color-ink-soft)]">Allergies</p><p>{patientDetail.profile.allergies?.join(", ") || "—"}</p></div>
                <div className="col-span-2"><p className="text-xs text-[var(--color-ink-soft)]">Chronic conditions</p><p>{patientDetail.profile.chronicConditions?.join(", ") || "—"}</p></div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[var(--color-bg)] p-3 text-center">
                  <p className="font-display text-xl font-semibold">{patientDetail.activity.symptomCheckCount}</p>
                  <p className="text-xs text-[var(--color-ink-soft)]">symptom checks</p>
                </div>
                <div className="rounded-xl bg-[var(--color-bg)] p-3 text-center">
                  <p className="font-display text-xl font-semibold">{patientDetail.activity.appointmentCount}</p>
                  <p className="text-xs text-[var(--color-ink-soft)]">appointments</p>
                </div>
              </div>

              {patientDetail.activity.recentSymptomChecks?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">Recent symptom checks</p>
                  <div className="mt-2 space-y-2">
                    {patientDetail.activity.recentSymptomChecks.map((log) => (
                      <div key={log._id} className="rounded-lg border border-[var(--color-border)] p-2.5 text-xs">
                        <p className="font-medium">{log.matchedIllness || "No clear match"} {log.city ? `· ${log.city}` : ""}</p>
                        <p className="text-[var(--color-ink-soft)]">{log.symptoms?.join(", ")}</p>
                        <p className="mt-1 text-[var(--color-ink-soft)]">{format(new Date(log.createdAt), "MMM d, yyyy")}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                  Internal admin note (only admins can see this)
                </p>
                <textarea
                  value={patientNotesDraft}
                  onChange={(e) => setPatientNotesDraft(e.target.value)}
                  rows={3}
                  placeholder="e.g. flagged for follow-up, verification pending…"
                  className="mt-2 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                />
                <Button size="sm" className="mt-2" loading={savePatientNotesMutation.isPending} onClick={() => savePatientNotesMutation.mutate()}>
                  Save note
                </Button>
              </div>
            </div>
          ) : null}
        </Modal>

        {/* Admin-only doctor detail — license number & internal notes never shown elsewhere */}
        <Modal open={!!openDoctorId} onClose={() => setOpenDoctorId(null)} title={doctorDetail?.profile?.user?.name || "Doctor details"}>
          {doctorDetailLoading ? (
            <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>
          ) : doctorDetail ? (
            <div className="space-y-5">
              <div className="rounded-lg bg-[var(--color-gold)]/15 px-3 py-2 text-xs font-medium text-[var(--color-gold)]">
                Admin-only view — license number and notes below are never shown to other doctors or patients.
              </div>

              <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="min-w-0"><p className="text-xs text-[var(--color-ink-soft)]">Email (login — not editable here)</p><p className="break-words">{doctorDetail.profile.user?.email}</p></div>
                <div><p className="text-xs text-[var(--color-ink-soft)]">Rating</p><p>{doctorDetail.reviewStats.ratingAverage?.toFixed(1) || "—"} ({doctorDetail.reviewStats.ratingCount || 0})</p></div>
              </div>
              <p className="text-xs text-[var(--color-ink-soft)]">Total appointments: {doctorDetail.appointmentCount}</p>

              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                Public profile — what patients &amp; other doctors see
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Name" value={doctorAdminDraft.name} onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, name: e.target.value }))} />
                <Input label="Phone" value={doctorAdminDraft.phone} onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, phone: e.target.value }))} />
                <div>
                  <span className="mb-1.5 block text-sm font-medium text-[var(--color-ink-soft)]">Specialty</span>
                  <select
                    value={doctorAdminDraft.specialty}
                    onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, specialty: e.target.value }))}
                    className="w-full rounded-xl border border-[var(--color-border)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
                  >
                    {SPECIALTIES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <Input label="Fee (Rs.)" type="number" value={doctorAdminDraft.fee} onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, fee: e.target.value }))} />
                <Input label="Years of experience" type="number" value={doctorAdminDraft.experienceYears} onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, experienceYears: e.target.value }))} />
                <Input label="Department (optional)" value={doctorAdminDraft.department} onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, department: e.target.value }))} />
              </div>
              <Input
                label="Education / qualifications (comma-separated, patient-visible)"
                value={doctorAdminDraft.qualifications}
                onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, qualifications: e.target.value }))}
              />
              <div>
                <span className="mb-1.5 block text-sm font-medium text-[var(--color-ink-soft)]">Bio</span>
                <textarea
                  rows={2}
                  value={doctorAdminDraft.bio}
                  onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, bio: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                  License / registration number (admin-only)
                </p>
                <input
                  value={doctorAdminDraft.licenseNumber}
                  onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, licenseNumber: e.target.value }))}
                  placeholder="PMDC / license number"
                  className="mt-2 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                  CNIC / national ID (admin-only)
                </p>
                <input
                  value={doctorAdminDraft.cnic}
                  onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, cnic: e.target.value }))}
                  placeholder="42101-1234567-1"
                  className="mt-2 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                  Graduation (admin-only)
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <input
                    value={doctorAdminDraft.graduationDegree}
                    onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, graduationDegree: e.target.value }))}
                    placeholder="Degree — e.g. MBBS, BDS"
                    className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                  />
                  <input
                    value={doctorAdminDraft.graduationInstitution}
                    onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, graduationInstitution: e.target.value }))}
                    placeholder="Institution — e.g. Dow Medical College"
                    className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                  Specialization / masters (admin-only)
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <input
                    value={doctorAdminDraft.specializationDegree}
                    onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, specializationDegree: e.target.value }))}
                    placeholder="Degree — e.g. FCPS (Cardiology)"
                    className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                  />
                  <input
                    value={doctorAdminDraft.specializationInstitution}
                    onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, specializationInstitution: e.target.value }))}
                    placeholder="Institution — e.g. Aga Khan University Hospital"
                    className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                  Work history — one per line (admin-only)
                </p>
                <textarea
                  value={doctorAdminDraft.workHistory}
                  onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, workHistory: e.target.value }))}
                  rows={3}
                  placeholder={"Civil Hospital Karachi (2015-2018)\nAga Khan University Hospital (2018-present)"}
                  className="mt-2 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                  Internal admin note (only admins can see this)
                </p>
                <textarea
                  value={doctorAdminDraft.adminNotes}
                  onChange={(e) => setDoctorAdminDraft((d) => ({ ...d, adminNotes: e.target.value }))}
                  rows={3}
                  placeholder="e.g. verification documents pending…"
                  className="mt-2 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <Button size="sm" loading={saveDoctorAdminFieldsMutation.isPending} onClick={() => saveDoctorAdminFieldsMutation.mutate()}>
                Save all changes
              </Button>
            </div>
          ) : null}
        </Modal>

        {/* Admin adds a doctor directly — created pre-approved, skips the pending queue */}
        <Modal open={addDoctorOpen} onClose={() => setAddDoctorOpen(false)} title="Add a doctor">
          <div className="space-y-3">
            <p className="text-xs text-[var(--color-ink-soft)]">
              This creates an approved doctor account immediately — it won't go through the pending review queue.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <input placeholder="Full name" value={newDoctor.name} onChange={(e) => setNewDoctor((d) => ({ ...d, name: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="Email" type="email" value={newDoctor.email} onChange={(e) => setNewDoctor((d) => ({ ...d, email: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="Temporary password" type="text" value={newDoctor.password} onChange={(e) => setNewDoctor((d) => ({ ...d, password: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="Phone" value={newDoctor.phone} onChange={(e) => setNewDoctor((d) => ({ ...d, phone: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <select value={newDoctor.specialty} onChange={(e) => setNewDoctor((d) => ({ ...d, specialty: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]">
                <option value="">Select specialty</option>
                {SPECIALTIES.map((s) => (
                  <option key={s} value={s} title={SPECIALTY_INFO[s]}>{s}</option>
                ))}
              </select>
              <input placeholder="Consultation fee (Rs.)" type="number" value={newDoctor.fee} onChange={(e) => setNewDoctor((d) => ({ ...d, fee: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="Years of experience" type="number" value={newDoctor.experienceYears} onChange={(e) => setNewDoctor((d) => ({ ...d, experienceYears: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="License / registration number" value={newDoctor.licenseNumber} onChange={(e) => setNewDoctor((d) => ({ ...d, licenseNumber: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="CNIC / national ID" value={newDoctor.cnic} onChange={(e) => setNewDoctor((d) => ({ ...d, cnic: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="Department (optional)" value={newDoctor.department} onChange={(e) => setNewDoctor((d) => ({ ...d, department: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="Graduation degree (e.g. MBBS)" value={newDoctor.graduationDegree} onChange={(e) => setNewDoctor((d) => ({ ...d, graduationDegree: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="Graduation institution" value={newDoctor.graduationInstitution} onChange={(e) => setNewDoctor((d) => ({ ...d, graduationInstitution: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="Specialization degree (e.g. FCPS)" value={newDoctor.specializationDegree} onChange={(e) => setNewDoctor((d) => ({ ...d, specializationDegree: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="Specialization institution" value={newDoctor.specializationInstitution} onChange={(e) => setNewDoctor((d) => ({ ...d, specializationInstitution: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
            </div>
            <textarea placeholder="Work history, one per line (e.g. Civil Hospital Karachi 2015-2018)" rows={2} value={newDoctor.workHistory} onChange={(e) => setNewDoctor((d) => ({ ...d, workHistory: e.target.value }))} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
            <textarea placeholder="Short bio (optional)" rows={2} value={newDoctor.bio} onChange={(e) => setNewDoctor((d) => ({ ...d, bio: e.target.value }))} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
            <Button
              className="w-full"
              loading={createDoctorMutation.isPending}
              disabled={!newDoctor.name || !newDoctor.email || !newDoctor.password || !newDoctor.specialty}
              onClick={() =>
                createDoctorMutation.mutate({
                  ...newDoctor,
                  fee: newDoctor.fee ? Number(newDoctor.fee) : 0,
                  experienceYears: newDoctor.experienceYears ? Number(newDoctor.experienceYears) : 0,
                  workHistory: newDoctor.workHistory.split("\n").map((w) => w.trim()).filter(Boolean),
                })
              }
            >
              Create doctor account
            </Button>
          </div>
        </Modal>

        {/* Admin add/edit a Health Library entry */}
        <Modal open={!!libraryEditItem} onClose={() => setLibraryEditItem(null)} title={libraryEditItem?._id ? "Edit condition" : "Add condition"} maxWidth="max-w-2xl">
          {libraryEditItem && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input placeholder="Name" value={libraryEditItem.name} onChange={(e) => setLibraryEditItem((i) => ({ ...i, name: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
                <input placeholder="Category (e.g. Viral, Gynecological)" value={libraryEditItem.category} onChange={(e) => setLibraryEditItem((i) => ({ ...i, category: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
                <select value={libraryEditItem.demographic} onChange={(e) => setLibraryEditItem((i) => ({ ...i, demographic: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]">
                  <option value="general">General</option>
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="kids">Kids</option>
                </select>
                <select value={libraryEditItem.spreadStatus} onChange={(e) => setLibraryEditItem((i) => ({ ...i, spreadStatus: e.target.value }))} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]">
                  <option value="not-infectious">Not infectious</option>
                  <option value="seasonal">Seasonal</option>
                  <option value="endemic">Ongoing / endemic</option>
                  <option value="outbreak-prone">Outbreak-prone</option>
                  <option value="rare">Rare / sporadic</option>
                </select>
              </div>
              <textarea placeholder="Short description" rows={2} value={libraryEditItem.description} onChange={(e) => setLibraryEditItem((i) => ({ ...i, description: e.target.value }))} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <textarea placeholder="General info (transmission, course, etc.)" rows={2} value={libraryEditItem.generalInfo} onChange={(e) => setLibraryEditItem((i) => ({ ...i, generalInfo: e.target.value }))} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="Symptom keywords, comma-separated" value={libraryEditItem.symptomKeywords} onChange={(e) => setLibraryEditItem((i) => ({ ...i, symptomKeywords: e.target.value }))} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <input placeholder="Key symptoms, comma-separated" value={libraryEditItem.keySymptoms} onChange={(e) => setLibraryEditItem((i) => ({ ...i, keySymptoms: e.target.value }))} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <textarea placeholder="Precautions, one per line" rows={2} value={libraryEditItem.precautions} onChange={(e) => setLibraryEditItem((i) => ({ ...i, precautions: e.target.value }))} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <textarea placeholder="Home care tips, one per line" rows={2} value={libraryEditItem.homeCareTips} onChange={(e) => setLibraryEditItem((i) => ({ ...i, homeCareTips: e.target.value }))} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <textarea placeholder="Why this is more common today (lifestyle factors), one per line" rows={2} value={libraryEditItem.lifestyleFactors} onChange={(e) => setLibraryEditItem((i) => ({ ...i, lifestyleFactors: e.target.value }))} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <textarea placeholder="See a doctor if…, one per line" rows={2} value={libraryEditItem.whenToSeeADoctor} onChange={(e) => setLibraryEditItem((i) => ({ ...i, whenToSeeADoctor: e.target.value }))} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]" />
              <label className="flex items-center gap-2 text-sm text-[var(--color-ink-soft)]">
                <input type="checkbox" checked={!!libraryEditItem.weatherSensitive} onChange={(e) => setLibraryEditItem((i) => ({ ...i, weatherSensitive: e.target.checked }))} />
                Show live weather context for this condition in Analysis
              </label>
              <Button
                className="w-full"
                loading={saveIllnessMutation.isPending}
                disabled={!libraryEditItem.name || !libraryEditItem.category || !libraryEditItem.description}
                onClick={() =>
                  saveIllnessMutation.mutate({
                    ...libraryEditItem,
                    symptomKeywords: libraryEditItem.symptomKeywords.split(",").map((s) => s.trim()).filter(Boolean),
                    keySymptoms: libraryEditItem.keySymptoms.split(",").map((s) => s.trim()).filter(Boolean),
                    precautions: libraryEditItem.precautions.split("\n").map((s) => s.trim()).filter(Boolean),
                    homeCareTips: libraryEditItem.homeCareTips.split("\n").map((s) => s.trim()).filter(Boolean),
                    lifestyleFactors: libraryEditItem.lifestyleFactors.split("\n").map((s) => s.trim()).filter(Boolean),
                    whenToSeeADoctor: libraryEditItem.whenToSeeADoctor.split("\n").map((s) => s.trim()).filter(Boolean),
                  })
                }
              >
                {libraryEditItem._id ? "Save changes" : "Add to library"}
              </Button>
            </div>
          )}
        </Modal>

        {tab === "users" && (
          <motion.div key="users" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="mt-6 space-y-2">
              {usersLoading && <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>}
              {users?.map((u) => (
                <Card key={u._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium">{u.name}</p>
                    <p className="text-xs text-[var(--color-ink-soft)]">{u.email} · {u.role}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="confirmed">{u.role}</Badge>
                    {u.role === "patient" && (
                      <button
                        onClick={() => setOpenPatientId(u._id)}
                        className="rounded-lg p-2 text-[var(--color-ink-soft)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)]"
                        title="View full patient details (admin only)"
                      >
                        <Eye size={16} />
                      </button>
                    )}
                    {confirmDeleteId === u._id ? (
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="danger" loading={deleteUserMutation.isPending} onClick={() => deleteUserMutation.mutate(u._id)}>
                          Confirm
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteId(null)}>
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(u._id)}
                        className="rounded-lg p-2 text-[var(--color-ink-soft)] hover:bg-[var(--color-urgent-soft)] hover:text-[var(--color-urgent)]"
                        title="Delete user"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </motion.div>
        )}

        {tab === "library" && (
          <motion.div key="library" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-soft)]" />
                <input
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder="Search conditions…"
                  className="w-full rounded-xl border border-[var(--color-border)] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[var(--color-primary)]"
                />
              </div>
              <Button
                size="sm"
                onClick={() =>
                  setLibraryEditItem({
                    name: "", category: "", demographic: "general", spreadStatus: "not-infectious",
                    description: "", generalInfo: "", symptomKeywords: "", keySymptoms: "",
                    precautions: "", homeCareTips: "", whenToSeeADoctor: "", lifestyleFactors: "",
                    weatherSensitive: false,
                  })
                }
              >
                <Plus size={15} /> Add condition
              </Button>
            </div>

            <div className="mt-4 space-y-2">
              {libraryLoading && <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>}
              {["general", "men", "women", "kids"].map((demo) => {
                const list = (libraryGrouped?.[demo] || []).filter((i) =>
                  i.name.toLowerCase().includes(librarySearch.toLowerCase())
                );
                if (list.length === 0) return null;
                return (
                  <div key={demo}>
                    <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">{demo}</p>
                    {list.map((illness) => (
                      <Card key={illness._id} className="mt-2 flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{illness.name}</p>
                          <p className="line-clamp-1 text-xs text-[var(--color-ink-soft)]">{illness.description}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            onClick={() =>
                              setLibraryEditItem({
                                ...illness,
                                symptomKeywords: (illness.symptomKeywords || []).join(", "),
                                keySymptoms: (illness.keySymptoms || []).join(", "),
                                precautions: (illness.precautions || []).join("\n"),
                                homeCareTips: (illness.homeCareTips || []).join("\n"),
                                whenToSeeADoctor: (illness.whenToSeeADoctor || []).join("\n"),
                                lifestyleFactors: (illness.lifestyleFactors || []).join("\n"),
                              })
                            }
                            className="rounded-lg p-2 text-[var(--color-ink-soft)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)]"
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => deleteIllnessMutation.mutate(illness._id)}
                            className="rounded-lg p-2 text-[var(--color-ink-soft)] hover:bg-[var(--color-urgent-soft)] hover:text-[var(--color-urgent)]"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </Card>
                    ))}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {tab === "announcements" && (
          <motion.div key="announcements" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Card className="mt-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <Megaphone size={18} className="text-[var(--color-primary)]" /> Send a circular to all doctors
              </h2>
              <div className="mt-4 space-y-3">
                <input
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                  placeholder="Title (e.g. Mandatory meeting on Friday)"
                  className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
                />
                <textarea
                  value={announcementForm.message}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, message: e.target.value })}
                  placeholder="Message details…"
                  rows={3}
                  className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
                />
                <Button
                  loading={createAnnouncementMutation.isPending}
                  disabled={!announcementForm.title || !announcementForm.message}
                  onClick={() => createAnnouncementMutation.mutate(announcementForm)}
                >
                  Send to all doctors
                </Button>
              </div>
            </Card>

            <div className="mt-4 space-y-2">
              {announcementsLoading && <p className="text-sm text-[var(--color-ink-soft)]">Loading…</p>}
              {announcements?.map((a) => (
                <Card key={a._id} className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{a.title}</p>
                    <p className="mt-1 text-sm text-[var(--color-ink-soft)]">{a.message}</p>
                    <p className="mt-2 text-xs text-[var(--color-ink-soft)]">
                      {format(new Date(a.createdAt), "MMM d, yyyy")}
                    </p>
                  </div>
                  <button
                    onClick={() => deactivateAnnouncementMutation.mutate(a._id)}
                    className="text-[var(--color-ink-soft)] hover:text-[var(--color-urgent)]"
                    title="Remove announcement"
                  >
                    <X size={16} />
                  </button>
                </Card>
              ))}
              {announcements?.length === 0 && (
                <p className="text-sm text-[var(--color-ink-soft)]">No announcements sent yet.</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
