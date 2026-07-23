import User from "../models/User.js";
import DoctorProfile from "../models/DoctorProfile.js";
import Appointment from "../models/Appointment.js";
import SymptomLog from "../models/SymptomLog.js";
import { asyncHandler } from "../middleware/errorHandler.js";

// @desc Dashboard summary counts
// @route GET /api/admin/stats
export const getStats = asyncHandler(async (req, res) => {
  const [patientCount, approvedDoctorCount, pendingDoctorCount, appointmentCount] =
    await Promise.all([
      User.countDocuments({ role: "patient" }),
      DoctorProfile.countDocuments({ isApproved: true }),
      DoctorProfile.countDocuments({ status: "pending" }),
      Appointment.countDocuments(),
    ]);

  res.status(200).json({
    success: true,
    data: { patientCount, approvedDoctorCount, pendingDoctorCount, appointmentCount },
  });
});

// @desc List doctors awaiting approval
// @route GET /api/admin/doctors/pending
export const getPendingDoctors = asyncHandler(async (req, res) => {
  const doctors = await DoctorProfile.find({ status: "pending" })
    .populate("user", "name email phone createdAt")
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: doctors.length, data: doctors });
});

// @desc List every doctor with their approval status
// @route GET /api/admin/doctors
export const getAllDoctorsAdmin = asyncHandler(async (req, res) => {
  const doctors = await DoctorProfile.find()
    .populate("user", "name email phone")
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: doctors.length, data: doctors });
});

// @desc Approve a doctor - makes them visible/bookable on the public site
// @route PATCH /api/admin/doctors/:id/approve
export const approveDoctor = asyncHandler(async (req, res) => {
  const doctor = await DoctorProfile.findByIdAndUpdate(
    req.params.id,
    { isApproved: true, status: "approved", rejectionReason: "" },
    { new: true }
  ).populate("user", "name email");

  if (!doctor) {
    res.statusCode = 404;
    throw new Error("Doctor not found");
  }

  res.status(200).json({ success: true, data: doctor });
});

// @desc Reject/unapprove a doctor
// @route PATCH /api/admin/doctors/:id/reject
export const rejectDoctor = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const doctor = await DoctorProfile.findByIdAndUpdate(
    req.params.id,
    {
      isApproved: false,
      status: "rejected",
      rejectionReason: reason || "Did not meet verification requirements",
    },
    { new: true }
  ).populate("user", "name email");

  if (!doctor) {
    res.statusCode = 404;
    throw new Error("Doctor not found");
  }

  res.status(200).json({ success: true, data: doctor });
});

// @desc List every appointment in the system (admin oversight view)
// @route GET /api/admin/appointments
export const getAllAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find()
    .populate("patient", "name email")
    .populate({ path: "doctor", populate: { path: "user", select: "name" } })
    .sort({ date: -1 })
    .limit(200);
  res.status(200).json({ success: true, count: appointments.length, data: appointments });
});

// @desc List all users (patients + doctors) for admin management
// @route GET /api/admin/users
export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ role: { $ne: "admin" } })
    .select("-password")
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: users.length, data: users });
});

// @desc Admin creates a doctor account directly — skips the pending
// approval queue entirely since the admin is vouching for them.
// @route POST /api/admin/doctors
export const createDoctor = asyncHandler(async (req, res) => {
  const {
    name, email, password, phone, specialty, fee, experienceYears, bio, licenseNumber,
    qualifications, department, cnic, graduationDegree, graduationInstitution,
    specializationDegree, specializationInstitution, workHistory,
  } = req.body;

  if (!name || !email || !password || !specialty) {
    res.statusCode = 400;
    throw new Error("Name, email, password, and specialty are required");
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    res.statusCode = 409;
    throw new Error("An account with this email already exists");
  }

  const user = await User.create({ name, email, password, role: "doctor", phone });

  const doctorProfile = await DoctorProfile.create({
    user: user._id,
    specialty,
    fee: fee || 0,
    experienceYears: experienceYears || 0,
    bio: bio || "",
    qualifications: qualifications || [],
    department: department || "",
    licenseNumber: licenseNumber || "",
    cnic: cnic || "",
    graduationDegree: graduationDegree || "",
    graduationInstitution: graduationInstitution || "",
    specializationDegree: specializationDegree || "",
    specializationInstitution: specializationInstitution || "",
    workHistory: workHistory || [],
    isApproved: true,
    status: "approved",
    availability: [],
  });

  res.status(201).json({
    success: true,
    data: { user: user.toSafeObject(), doctorProfile },
  });
});

// @desc Delete a user account (and their doctor profile, if any)
// @route DELETE /api/admin/users/:id
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.statusCode = 404;
    throw new Error("User not found");
  }
  if (user.role === "admin") {
    res.statusCode = 403;
    throw new Error("Admin accounts cannot be deleted from here");
  }

  if (user.role === "doctor") {
    await DoctorProfile.findOneAndDelete({ user: user._id });
  }
  await user.deleteOne();

  res.status(200).json({ success: true, message: "User deleted" });
});

// @desc Full admin-only view of a patient — includes internal admin notes
// and platform activity that is never exposed to the patient themselves,
// other doctors, or anyone else. Admin-only route.
// @route GET /api/admin/patients/:id
export const getPatientDetail = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: "patient" }).select("+adminNotes");
  if (!user) {
    res.statusCode = 404;
    throw new Error("Patient not found");
  }

  const [symptomCheckCount, recentSymptomChecks, appointmentCount, recentAppointments] = await Promise.all([
    SymptomLog.countDocuments({ patient: user._id }),
    SymptomLog.find({ patient: user._id }).sort({ createdAt: -1 }).limit(10).select("symptoms matchedIllness urgencyLevel city createdAt"),
    Appointment.countDocuments({ patient: user._id }),
    Appointment.find({ patient: user._id })
      .sort({ date: -1 })
      .limit(10)
      .populate({ path: "doctor", populate: { path: "user", select: "name" } })
      .select("date timeSlot status doctor"),
  ]);

  res.status(200).json({
    success: true,
    data: {
      profile: user.toSafeObject(),
      adminNotes: user.adminNotes || "",
      activity: {
        symptomCheckCount,
        recentSymptomChecks,
        appointmentCount,
        recentAppointments,
      },
    },
  });
});

// @desc Update the admin-only internal note on a patient
// @route PATCH /api/admin/patients/:id/notes
export const updatePatientNotes = asyncHandler(async (req, res) => {
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: "patient" },
    { adminNotes: req.body.adminNotes || "" },
    { new: true }
  ).select("+adminNotes");
  if (!user) {
    res.statusCode = 404;
    throw new Error("Patient not found");
  }
  res.status(200).json({ success: true, data: { adminNotes: user.adminNotes } });
});

// @desc Full admin-only view of a doctor — includes license number and
// internal admin notes, never exposed to the doctor's own profile view,
// other doctors, or patients.
// @route GET /api/admin/doctors/:id/full
export const getDoctorDetailAdmin = asyncHandler(async (req, res) => {
  const doctor = await DoctorProfile.findById(req.params.id)
    .select("+licenseNumber +adminNotes +cnic +graduationDegree +graduationInstitution +specializationDegree +specializationInstitution +workHistory")
    .populate("user", "name email phone createdAt isActive");
  if (!doctor) {
    res.statusCode = 404;
    throw new Error("Doctor not found");
  }

  const [appointmentCount, reviewStats] = await Promise.all([
    Appointment.countDocuments({ doctor: doctor._id }),
    Promise.resolve({ ratingAverage: doctor.ratingAverage, ratingCount: doctor.ratingCount }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      profile: doctor,
      licenseNumber: doctor.licenseNumber || "",
      adminNotes: doctor.adminNotes || "",
      cnic: doctor.cnic || "",
      graduationDegree: doctor.graduationDegree || "",
      graduationInstitution: doctor.graduationInstitution || "",
      specializationDegree: doctor.specializationDegree || "",
      specializationInstitution: doctor.specializationInstitution || "",
      workHistory: doctor.workHistory || [],
      appointmentCount,
      reviewStats,
    },
  });
});

// @desc Update admin-only license number / internal notes for a doctor
// @route PATCH /api/admin/doctors/:id/admin-fields
export const updateDoctorAdminFields = asyncHandler(async (req, res) => {
  const {
    // Public profile fields — what patients/other doctors see
    name, phone, specialty, fee, experienceYears, bio, qualifications, department,
    // Admin-only verification/background fields
    licenseNumber, adminNotes, cnic, graduationDegree, graduationInstitution,
    specializationDegree, specializationInstitution, workHistory,
  } = req.body;

  const doctor = await DoctorProfile.findById(req.params.id);
  if (!doctor) {
    res.statusCode = 404;
    throw new Error("Doctor not found");
  }

  // Update the linked User's name/phone (login email is left alone here
  // since changing it could break the doctor's ability to log in).
  const userUpdate = {};
  if (name !== undefined) userUpdate.name = name;
  if (phone !== undefined) userUpdate.phone = phone;
  if (Object.keys(userUpdate).length) {
    await User.findByIdAndUpdate(doctor.user, userUpdate);
  }

  const profileUpdate = {};
  if (specialty !== undefined) profileUpdate.specialty = specialty;
  if (fee !== undefined) profileUpdate.fee = fee;
  if (experienceYears !== undefined) profileUpdate.experienceYears = experienceYears;
  if (bio !== undefined) profileUpdate.bio = bio;
  if (qualifications !== undefined) profileUpdate.qualifications = qualifications;
  if (department !== undefined) profileUpdate.department = department;
  if (licenseNumber !== undefined) profileUpdate.licenseNumber = licenseNumber;
  if (adminNotes !== undefined) profileUpdate.adminNotes = adminNotes;
  if (cnic !== undefined) profileUpdate.cnic = cnic;
  if (graduationDegree !== undefined) profileUpdate.graduationDegree = graduationDegree;
  if (graduationInstitution !== undefined) profileUpdate.graduationInstitution = graduationInstitution;
  if (specializationDegree !== undefined) profileUpdate.specializationDegree = specializationDegree;
  if (specializationInstitution !== undefined) profileUpdate.specializationInstitution = specializationInstitution;
  if (workHistory !== undefined) profileUpdate.workHistory = workHistory;

  const updated = await DoctorProfile.findByIdAndUpdate(req.params.id, profileUpdate, { new: true, runValidators: true })
    .select("+licenseNumber +adminNotes +cnic +graduationDegree +graduationInstitution +specializationDegree +specializationInstitution +workHistory")
    .populate("user", "name email phone createdAt isActive");

  res.status(200).json({
    success: true,
    data: {
      profile: updated,
      licenseNumber: updated.licenseNumber || "",
      adminNotes: updated.adminNotes || "",
      cnic: updated.cnic || "",
      graduationDegree: updated.graduationDegree || "",
      graduationInstitution: updated.graduationInstitution || "",
      specializationDegree: updated.specializationDegree || "",
      specializationInstitution: updated.specializationInstitution || "",
      workHistory: updated.workHistory || [],
    },
  });
});
