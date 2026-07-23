import User from "../models/User.js";
import DoctorProfile from "../models/DoctorProfile.js";
import Appointment from "../models/Appointment.js";
import { asyncHandler } from "../middleware/errorHandler.js";

// @desc Public, safe-to-show counts for the landing page
// @route GET /api/stats/public
export const getPublicStats = asyncHandler(async (req, res) => {
  const [doctorCount, patientCount, appointmentCount] = await Promise.all([
    DoctorProfile.countDocuments({ isApproved: true }),
    User.countDocuments({ role: "patient" }),
    Appointment.countDocuments(),
  ]);

  res.status(200).json({
    success: true,
    data: { doctorCount, patientCount, appointmentCount },
  });
});
