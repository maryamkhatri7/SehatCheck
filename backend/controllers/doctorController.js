import DoctorProfile from "../models/DoctorProfile.js";
import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import { asyncHandler } from "../middleware/errorHandler.js";

// @desc Get all doctors, optionally filtered by specialty/search
// @route GET /api/doctors?specialty=Cardiologist&search=ali
export const getDoctors = asyncHandler(async (req, res) => {
  const { specialty, search, maxFee, minExperience } = req.query;
  const filter = { isApproved: true };

  if (specialty) filter.specialty = specialty;
  if (maxFee) filter.fee = { $lte: Number(maxFee) };
  if (minExperience) filter.experienceYears = { $gte: Number(minExperience) };

  let query = DoctorProfile.find(filter).populate("user", "name email");

  const doctors = await query;

  const filtered = search
    ? doctors.filter((d) =>
        d.user.name.toLowerCase().includes(search.toLowerCase())
      )
    : doctors;

  res.status(200).json({ success: true, count: filtered.length, data: filtered });
});

// @desc Get single doctor profile with availability
// @route GET /api/doctors/:id
export const getDoctorById = asyncHandler(async (req, res) => {
  const doctor = await DoctorProfile.findOne({
    _id: req.params.id,
    isApproved: true,
  }).populate("user", "name email");
  if (!doctor) {
    res.statusCode = 404;
    throw new Error("Doctor not found or not yet approved");
  }
  res.status(200).json({ success: true, data: doctor });
});

// @desc Get available time slots for a doctor on a specific date
// @route GET /api/doctors/:id/slots?date=2026-07-15
export const getDoctorSlots = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!date) {
    res.statusCode = 400;
    throw new Error("date query param is required (YYYY-MM-DD)");
  }

  const doctor = await DoctorProfile.findById(req.params.id);
  if (!doctor) {
    res.statusCode = 404;
    throw new Error("Doctor not found");
  }

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const requestedDate = new Date(date);
  const dayName = dayNames[requestedDate.getDay()];

  const daySchedule = doctor.availability.find((a) => a.day === dayName);
  if (!daySchedule) {
    return res.status(200).json({ success: true, data: { slots: [] } });
  }

  // generate all possible slots for that day
  const slots = generateTimeSlots(
    daySchedule.startTime,
    daySchedule.endTime,
    daySchedule.slotDurationMinutes
  );

  // remove already-booked slots
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const booked = await Appointment.find({
    doctor: doctor._id,
    date: { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ["pending", "confirmed"] },
  }).select("timeSlot");

  const bookedSlots = new Set(booked.map((b) => b.timeSlot));
  const availableSlots = slots.filter((s) => !bookedSlots.has(s));

  res.status(200).json({ success: true, data: { slots: availableSlots } });
});

// @desc Update doctor's own availability
// @route PUT /api/doctors/me/availability
export const updateAvailability = asyncHandler(async (req, res) => {
  const { availability } = req.body;
  const doctor = await DoctorProfile.findOneAndUpdate(
    { user: req.user._id },
    { availability },
    { new: true, runValidators: true }
  );
  if (!doctor) {
    res.statusCode = 404;
    throw new Error("Doctor profile not found");
  }
  res.status(200).json({ success: true, data: doctor });
});

// @desc Update doctor's own profile — photo, bio, qualifications,
// experience, fee, and contact phone. This is the doctor's complete,
// self-editable profile.
// @route PATCH /api/doctors/me/profile
export const updateMyProfile = asyncHandler(async (req, res) => {
  const { photoUrl, bio, qualifications, experienceYears, fee, phone, department } = req.body;
  const update = {};
  if (photoUrl !== undefined) update.photoUrl = photoUrl;
  if (bio !== undefined) update.bio = bio;
  if (qualifications !== undefined) update.qualifications = qualifications;
  if (experienceYears !== undefined) update.experienceYears = experienceYears;
  if (fee !== undefined) update.fee = fee;
  if (department !== undefined) update.department = department;

  const doctor = await DoctorProfile.findOneAndUpdate(
    { user: req.user._id },
    update,
    { new: true, runValidators: true }
  );
  if (!doctor) {
    res.statusCode = 404;
    throw new Error("Doctor profile not found");
  }

  if (phone !== undefined) {
    await User.findByIdAndUpdate(req.user._id, { phone });
  }

  res.status(200).json({ success: true, data: doctor });
});

// --- helper: generate "HH:MM-HH:MM" slot strings between start and end ---
function generateTimeSlots(start, end, durationMinutes = 30) {
  const slots = [];
  const [startH, startM] = start.split(":").map(Number);
  const [endH, endM] = end.split(":").map(Number);

  let current = startH * 60 + startM;
  const endTotal = endH * 60 + endM;

  while (current + durationMinutes <= endTotal) {
    const next = current + durationMinutes;
    const format = (mins) =>
      `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(
        mins % 60
      ).padStart(2, "0")}`;
    slots.push(`${format(current)}-${format(next)}`);
    current = next;
  }
  return slots;
}
