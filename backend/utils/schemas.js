import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["patient", "doctor"]),
  phone: z.string().optional(),
  // required only if role === doctor, checked in controller
  specialty: z.string().optional(),
  fee: z.number().optional(),
  experienceYears: z.number().optional(),
  bio: z.string().optional(),
  photoUrl: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const triageSchema = z.object({
  age: z.coerce.number().min(0).max(120).optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  symptoms: z
    .array(
      z.object({
        name: z.string().min(1),
        isCustom: z.boolean().optional().default(false),
        answers: z.record(z.string(), z.string()).optional().default({}),
      })
    )
    .min(1, "Add at least one symptom"),
});

export const bookAppointmentSchema = z.object({
  doctorId: z.string().min(1, "doctorId is required"),
  date: z.string().min(1, "date is required"), // "2026-07-15"
  timeSlot: z.string().min(1, "timeSlot is required"), // "09:00-09:30"
  symptoms: z.array(z.string()).optional().default([]),
  notes: z.string().max(1000).optional(),
});

export const availabilitySchema = z.object({
  availability: z.array(
    z.object({
      day: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
      startTime: z.string(),
      endTime: z.string(),
      slotDurationMinutes: z.number().default(30),
    })
  ),
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(["confirmed", "completed", "cancelled"]),
  cancelReason: z.string().optional(),
});
