import Appointment from "../models/Appointment.js";
import DoctorProfile from "../models/DoctorProfile.js";
import SymptomLog from "../models/SymptomLog.js";
import { asyncHandler } from "../middleware/errorHandler.js";

// @desc Book an appointment (relies on DB unique index to prevent double-booking
//       even under concurrent requests)
// @route POST /api/appointments
export const bookAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, timeSlot, symptoms, notes } = req.body;

  const doctor = await DoctorProfile.findById(doctorId);
  if (!doctor) {
    res.statusCode = 404;
    throw new Error("Doctor not found");
  }
  if (!doctor.isApproved) {
    res.statusCode = 403;
    throw new Error("This doctor is not yet approved for bookings");
  }

  const normalizedDate = new Date(date);
  normalizedDate.setHours(0, 0, 0, 0);

  // The unique partial index on (doctor, date, timeSlot) for pending/confirmed
  // status means MongoDB itself rejects a duplicate booking — even if two
  // requests hit this line at the exact same millisecond, only one succeeds.
  try {
    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctorId,
      date: normalizedDate,
      timeSlot,
      symptoms: symptoms || [],
      notes,
      status: "pending",
    });

    res.status(201).json({ success: true, data: appointment });
  } catch (error) {
    if (error.code === 11000) {
      res.statusCode = 409;
      throw new Error(
        "This time slot was just booked by someone else. Please choose another slot."
      );
    }
    throw error;
  }
});

// @desc Get logged-in patient's appointments
// @route GET /api/appointments/my
export const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patient: req.user._id })
    .populate({
      path: "doctor",
      populate: { path: "user", select: "name" },
    })
    .sort({ date: -1 });

  res.status(200).json({ success: true, count: appointments.length, data: appointments });
});

// @desc Get appointments for the logged-in doctor
// @route GET /api/appointments/doctor
export const getDoctorAppointments = asyncHandler(async (req, res) => {
  const doctorProfile = await DoctorProfile.findOne({ user: req.user._id });
  if (!doctorProfile) {
    res.statusCode = 404;
    throw new Error("Doctor profile not found");
  }

  const appointments = await Appointment.find({ doctor: doctorProfile._id })
    .populate("patient", "name email phone gender dateOfBirth")
    .sort({ date: -1 })
    .lean();

  // For each unique patient, pull their most recent symptom-check summary
  // so the doctor has useful clinical context — this is deliberately
  // limited (symptoms/matched illness only), not the patient's full
  // profile (no address, CNIC, allergies, etc. — that stays admin-only).
  const patientIds = [...new Set(appointments.map((a) => a.patient?._id?.toString()).filter(Boolean))];
  const recentLogs = await SymptomLog.find({ patient: { $in: patientIds } })
    .sort({ createdAt: -1 })
    .select("patient symptoms matchedIllness urgencyLevel createdAt");
  const latestLogByPatient = {};
  for (const log of recentLogs) {
    const key = log.patient.toString();
    if (!latestLogByPatient[key]) latestLogByPatient[key] = log;
  }

  const enriched = appointments.map((appt) => {
    const pid = appt.patient?._id?.toString();
    let age = null;
    if (appt.patient?.dateOfBirth) {
      const dob = new Date(appt.patient.dateOfBirth);
      age = Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    }
    return {
      ...appt,
      patient: appt.patient
        ? { name: appt.patient.name, email: appt.patient.email, phone: appt.patient.phone, gender: appt.patient.gender, age }
        : null,
      recentSymptomCheck: pid ? latestLogByPatient[pid] || null : null,
    };
  });

  res.status(200).json({ success: true, count: enriched.length, data: enriched });
});

// @desc Update appointment status (confirm/complete/cancel) — doctor only
// @route PATCH /api/appointments/:id/status
export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { status, cancelReason } = req.body;

  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    res.statusCode = 404;
    throw new Error("Appointment not found");
  }

  const doctorProfile = await DoctorProfile.findOne({ user: req.user._id });
  if (
    req.user.role === "doctor" &&
    (!doctorProfile || !appointment.doctor.equals(doctorProfile._id))
  ) {
    res.statusCode = 403;
    throw new Error("You can only manage your own appointments");
  }

  appointment.status = status;
  if (status === "cancelled" && cancelReason) {
    appointment.cancelReason = cancelReason;
  }
  await appointment.save();

  res.status(200).json({ success: true, data: appointment });
});

// @desc Patient cancels their own appointment
// @route PATCH /api/appointments/:id/cancel
export const cancelAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    res.statusCode = 404;
    throw new Error("Appointment not found");
  }

  if (!appointment.patient.equals(req.user._id)) {
    res.statusCode = 403;
    throw new Error("You can only cancel your own appointments");
  }

  appointment.status = "cancelled";
  appointment.cancelReason = req.body.cancelReason || "Cancelled by patient";
  await appointment.save();

  res.status(200).json({ success: true, data: appointment });
});
