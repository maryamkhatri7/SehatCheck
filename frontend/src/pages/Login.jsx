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

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export default function Login() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const toast = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: (payload) => api.post("/auth/login", payload),
    onSuccess: ({ data }) => {
      setAuth(data.data);
      toast.success(`Welcome back, ${data.data.user.name.split(" ")[0]}!`);
      navigate(
        data.data.user.role === "admin"
          ? "/admin/dashboard"
          : data.data.user.role === "doctor"
          ? "/doctor/dashboard"
          : "/dashboard"
      );
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Login failed");
    },
  });

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14 sm:px-6 sm:py-20">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full"
      >
        <h1 className="font-display text-center text-3xl font-semibold">Welcome back</h1>
        <p className="mt-2 text-center text-sm text-[var(--color-ink-soft)]">
          Log in to manage your appointments
        </p>

        <Card className="mt-8">
          <form
            className="space-y-4"
            onSubmit={handleSubmit((data) => mutation.mutate(data))}
          >
            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register("password")}
            />

            {mutation.isError && (
              <p className="text-sm text-[var(--color-urgent)]">
                {mutation.error?.response?.data?.message || "Login failed"}
              </p>
            )}

            <Button type="submit" className="w-full" loading={mutation.isPending}>
              Log in
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-sm text-[var(--color-ink-soft)]">
          Don't have an account?{" "}
          <Link to="/signup" className="font-medium text-[var(--color-primary)] hover:underline underline-offset-2">
            Sign up
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
