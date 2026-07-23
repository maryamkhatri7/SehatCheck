import User from "../models/User.js";
import SymptomLog from "../models/SymptomLog.js";
import Appointment from "../models/Appointment.js";
import { asyncHandler } from "../middleware/errorHandler.js";

const EDITABLE_FIELDS = [
  "name",
  "phone",
  "dateOfBirth",
  "gender",
  "bloodGroup",
  "address",
  "city",
  "emergencyContactName",
  "emergencyContactPhone",
  "allergies",
  "chronicConditions",
];

// @desc Get the logged-in patient's own complete profile, plus their own
// history (symptom checks, appointments) — this is self-service, separate
// from the admin-only /admin/patients/:id route which additionally
// exposes internal admin notes that the patient never sees.
// @route GET /api/patients/me
export const getMyProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  const [symptomCheckCount, recentSymptomChecks, appointmentCount, recentAppointments] = await Promise.all([
    SymptomLog.countDocuments({ patient: user._id }),
    SymptomLog.find({ patient: user._id })
      .sort({ createdAt: -1 })
      .limit(15)
      .select("symptoms matchedIllness urgencyLevel city createdAt"),
    Appointment.countDocuments({ patient: user._id }),
    Appointment.find({ patient: user._id })
      .sort({ date: -1 })
      .limit(15)
      .populate({ path: "doctor", populate: { path: "user", select: "name" } })
      .select("date timeSlot status doctor"),
  ]);

  res.status(200).json({
    success: true,
    data: {
      profile: user.toSafeObject(),
      history: {
        symptomCheckCount,
        recentSymptomChecks,
        appointmentCount,
        recentAppointments,
      },
    },
  });
});

// @desc Patient updates their own profile — only the fields listed in
// EDITABLE_FIELDS can be changed this way; adminNotes is never touched here.
// @route PATCH /api/patients/me
export const updateMyProfile = asyncHandler(async (req, res) => {
  const update = {};
  for (const field of EDITABLE_FIELDS) {
    if (req.body[field] !== undefined) update[field] = req.body[field];
  }

  const user = await User.findByIdAndUpdate(req.user._id, update, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({ success: true, data: user.toSafeObject() });
});
