import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { User, Save, History, Stethoscope, CalendarCheck, Shield } from "lucide-react";
import api from "../lib/api";
import { useToast } from "../components/ToastProvider";
import { Card, Badge } from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function PatientProfile() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["my-patient-profile"],
    queryFn: () => api.get("/patients/me").then((r) => r.data.data),
    retry: 1,
  });

  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (data?.profile) {
      setDraft({
        name: data.profile.name || "",
        phone: data.profile.phone || "",
        dateOfBirth: data.profile.dateOfBirth ? data.profile.dateOfBirth.split("T")[0] : "",
        gender: data.profile.gender || "",
        bloodGroup: data.profile.bloodGroup || "",
        address: data.profile.address || "",
        city: data.profile.city || "",
        emergencyContactName: data.profile.emergencyContactName || "",
        emergencyContactPhone: data.profile.emergencyContactPhone || "",
        allergies: (data.profile.allergies || []).join(", "),
        chronicConditions: (data.profile.chronicConditions || []).join(", "),
      });
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => api.patch("/patients/me", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-patient-profile"] });
      toast.success("Profile saved.");
    },
    onError: (err) => toast.error(err?.response?.data?.message || "Couldn't save your profile."),
  });

  if (isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-sm text-[var(--color-urgent)]">
          Couldn't load your profile{error?.response?.data?.message ? `: ${error.response.data.message}` : "."}
        </p>
        <Button className="mt-4" size="sm" onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }

  if (isLoading || !draft) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-[var(--color-ink-soft)]">Loading…</div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex items-center gap-2">
        <User className="text-[var(--color-primary)]" size={26} />
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">My profile</h1>
      </div>
      <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
        Only you can edit this. Admins can view it to help manage your care, but no one else can see it.
      </p>

      <Card className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
          <Input label="Phone" value={draft.phone} onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))} />
          <Input
            label="Date of birth"
            type="date"
            value={draft.dateOfBirth}
            onChange={(e) => setDraft((d) => ({ ...d, dateOfBirth: e.target.value }))}
          />
          <div>
            <span className="mb-1.5 block text-sm font-medium text-[var(--color-ink-soft)]">Gender</span>
            <select
              value={draft.gender}
              onChange={(e) => setDraft((d) => ({ ...d, gender: e.target.value }))}
              className="w-full rounded-xl border border-[var(--color-border)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
            >
              <option value="">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-medium text-[var(--color-ink-soft)]">Blood group</span>
            <select
              value={draft.bloodGroup}
              onChange={(e) => setDraft((d) => ({ ...d, bloodGroup: e.target.value }))}
              className="w-full rounded-xl border border-[var(--color-border)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
            >
              <option value="">Unknown</option>
              {BLOOD_GROUPS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <Input label="City" value={draft.city} onChange={(e) => setDraft((d) => ({ ...d, city: e.target.value }))} />
        </div>

        <Input label="Address" value={draft.address} onChange={(e) => setDraft((d) => ({ ...d, address: e.target.value }))} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Emergency contact name"
            value={draft.emergencyContactName}
            onChange={(e) => setDraft((d) => ({ ...d, emergencyContactName: e.target.value }))}
          />
          <Input
            label="Emergency contact phone"
            value={draft.emergencyContactPhone}
            onChange={(e) => setDraft((d) => ({ ...d, emergencyContactPhone: e.target.value }))}
          />
        </div>

        <Input
          label="Allergies (comma-separated)"
          placeholder="e.g. Penicillin, Peanuts"
          value={draft.allergies}
          onChange={(e) => setDraft((d) => ({ ...d, allergies: e.target.value }))}
        />
        <Input
          label="Chronic conditions (comma-separated)"
          placeholder="e.g. Asthma, Hypertension"
          value={draft.chronicConditions}
          onChange={(e) => setDraft((d) => ({ ...d, chronicConditions: e.target.value }))}
        />

        <Button
          loading={saveMutation.isPending}
          onClick={() =>
            saveMutation.mutate({
              ...draft,
              // The backend stores these as Date/enum fields that only accept
              // a real value or null — an empty string fails validation and
              // silently blocks the *entire* save. Send null instead when
              // the field was left blank.
              dateOfBirth: draft.dateOfBirth || null,
              gender: draft.gender || null,
              bloodGroup: draft.bloodGroup || null,
              allergies: draft.allergies.split(",").map((a) => a.trim()).filter(Boolean),
              chronicConditions: draft.chronicConditions.split(",").map((c) => c.trim()).filter(Boolean),
            })
          }
        >
          <Save size={15} /> Save profile
        </Button>
      </Card>

      <div className="mt-8 flex items-center gap-2">
        <History className="text-[var(--color-primary)]" size={20} />
        <h2 className="font-display text-lg font-semibold">My history</h2>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Card className="text-center">
          <p className="font-display text-2xl font-semibold">{data.history.symptomCheckCount}</p>
          <p className="text-xs text-[var(--color-ink-soft)]">symptom checks</p>
        </Card>
        <Card className="text-center">
          <p className="font-display text-2xl font-semibold">{data.history.appointmentCount}</p>
          <p className="text-xs text-[var(--color-ink-soft)]">appointments</p>
        </Card>
      </div>

      {data.history.recentSymptomChecks?.length > 0 && (
        <div className="mt-6">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink-soft)]">
            <Stethoscope size={14} /> Recent symptom checks
          </p>
          <div className="mt-2 space-y-2">
            {data.history.recentSymptomChecks.map((log) => (
              <Card key={log._id} className="py-3 text-sm">
                <p className="font-medium">{log.matchedIllness || "No clear match"}</p>
                <p className="text-xs text-[var(--color-ink-soft)]">{log.symptoms?.join(", ")}</p>
                <p className="mt-1 text-xs text-[var(--color-ink-soft)]">{format(new Date(log.createdAt), "MMM d, yyyy")}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {data.history.recentAppointments?.length > 0 && (
        <div className="mt-6">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink-soft)]">
            <CalendarCheck size={14} /> Recent appointments
          </p>
          <div className="mt-2 space-y-2">
            {data.history.recentAppointments.map((appt) => (
              <Card key={appt._id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium">{appt.doctor?.user?.name || "Doctor"}</p>
                  <p className="text-xs text-[var(--color-ink-soft)]">
                    {format(new Date(appt.date), "MMM d, yyyy")} · {appt.timeSlot}
                  </p>
                </div>
                <Badge tone={appt.status}>{appt.status}</Badge>
              </Card>
            ))}
          </div>
        </div>
      )}

      <p className="mt-8 flex items-center gap-1.5 text-xs text-[var(--color-ink-soft)]">
        <Shield size={13} /> This profile is private — only visible to you and platform admins.
      </p>
    </div>
  );
}
