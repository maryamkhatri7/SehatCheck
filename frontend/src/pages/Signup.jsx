import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useToast } from "../components/ToastProvider";
import { Card } from "../components/ui/Card";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import { SPECIALTIES } from "../lib/specialties";


const baseSchema = {
  name: z.string().min(2, "Name is too short"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
  phone: z.string().optional(),
};

const patientSchema = z.object(baseSchema);
const doctorSchema = z.object({
  ...baseSchema,
  specialty: z.string().min(1, "Select a specialty"),
  fee: z.coerce.number().min(0, "Fee must be positive"),
  experienceYears: z.coerce.number().min(0),
  photoUrl: z.string().url("Enter a valid image URL").optional().or(z.literal("")),
});

export default function Signup() {
  const [role, setRole] = useState("patient");
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const toast = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(role === "doctor" ? doctorSchema : patientSchema) });

  const mutation = useMutation({
    mutationFn: (payload) => api.post("/auth/signup", { ...payload, role }),
    onSuccess: ({ data }) => {
      setAuth(data.data);
      toast.success(
        role === "doctor"
          ? "Account created! It's pending admin approval."
          : "Account created — welcome to SehatCheck!"
      );
      navigate(role === "doctor" ? "/doctor/dashboard" : "/dashboard");
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Signup failed");
    },
  });

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-10 sm:px-6 sm:py-16">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full">
        <h1 className="font-display text-center text-3xl font-semibold">Create your account</h1>

        <div className="mt-6 flex rounded-full border border-[var(--color-border)] bg-white p-1">
          {["patient", "doctor"].map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              type="button"
              className={`flex-1 rounded-full py-2 text-sm font-medium capitalize transition-colors ${
                role === r
                  ? "bg-[var(--color-primary)] text-white"
                  : "text-[var(--color-ink-soft)]"
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <Card className="mt-6">
          <form className="space-y-4" onSubmit={handleSubmit((data) => mutation.mutate(data))}>
            <Input label="Full name" error={errors.name?.message} {...register("name")} />
            <Input
              label="Email"
              type="email"
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              label="Password"
              type="password"
              error={errors.password?.message}
              {...register("password")}
            />
            <Input label="Phone (optional)" {...register("phone")} />

            {role === "doctor" && (
              <>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-[var(--color-ink-soft)]">
                    Specialty
                  </span>
                  <select
                    className="w-full rounded-xl border border-[var(--color-border)] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
                    {...register("specialty")}
                  >
                    <option value="">Select specialty</option>
                    {SPECIALTIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {errors.specialty && (
                    <span className="mt-1 block text-xs text-[var(--color-urgent)]">
                      {errors.specialty.message}
                    </span>
                  )}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Consultation fee (Rs.)"
                    type="number"
                    error={errors.fee?.message}
                    {...register("fee")}
                  />
                  <Input
                    label="Years of experience"
                    type="number"
                    error={errors.experienceYears?.message}
                    {...register("experienceYears")}
                  />
                </div>
                <Input
                  label="Profile photo URL (optional)"
                  placeholder="https://…"
                  error={errors.photoUrl?.message}
                  {...register("photoUrl")}
                />
                <p className="rounded-lg bg-[var(--color-gold-soft)] px-3 py-2 text-xs text-[var(--color-gold)]">
                  New doctor accounts need admin approval before they appear
                  publicly and can accept bookings.
                </p>
              </>
            )}

            {mutation.isError && (
              <p className="text-sm text-[var(--color-urgent)]">
                {mutation.error?.response?.data?.message || "Signup failed"}
              </p>
            )}

            <Button type="submit" className="w-full" loading={mutation.isPending}>
              Create account
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-sm text-[var(--color-ink-soft)]">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-[var(--color-primary)] hover:underline underline-offset-2">
            Log in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
