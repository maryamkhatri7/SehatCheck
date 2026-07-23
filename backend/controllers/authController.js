import jwt from "jsonwebtoken";
import User from "../models/User.js";
import DoctorProfile from "../models/DoctorProfile.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/generateTokens.js";

// @desc Register a new user (patient or doctor)
// @route POST /api/auth/signup
export const signup = asyncHandler(async (req, res) => {
  const {
    name, email, password, role, phone, specialty, fee, experienceYears, bio, photoUrl,
    qualifications, cnic, graduationDegree, graduationInstitution,
    specializationDegree, specializationInstitution, workHistory,
  } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    res.statusCode = 409;
    throw new Error("An account with this email already exists");
  }

  if (role === "doctor" && !specialty) {
    res.statusCode = 400;
    throw new Error("Specialty is required for doctor accounts");
  }

  const user = await User.create({ name, email, password, role, phone });

  let doctorProfile = null;
  if (role === "doctor") {
    doctorProfile = await DoctorProfile.create({
      user: user._id,
      specialty,
      fee: fee || 0,
      experienceYears: experienceYears || 0,
      bio: bio || "",
      qualifications: qualifications || [],
      photoUrl: photoUrl || "",
      // Admin-verification fields — collected here so the admin has a
      // full record to review, but the doctor is NOT auto-approved just
      // because they provided this; approval still requires admin review.
      cnic: cnic || "",
      graduationDegree: graduationDegree || "",
      graduationInstitution: graduationInstitution || "",
      specializationDegree: specializationDegree || "",
      specializationInstitution: specializationInstitution || "",
      workHistory: workHistory || [],
      isApproved: false,
      availability: [],
    });
  }

  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  res.status(201).json({
    success: true,
    data: {
      user: user.toSafeObject(),
      accessToken,
      refreshToken,
      doctorProfile,
    },
  });
});

// @desc Login user
// @route POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    res.statusCode = 401;
    throw new Error("Invalid email or password");
  }

  if (!user.isActive) {
    res.statusCode = 403;
    throw new Error("This account has been deactivated");
  }

  let doctorProfile = null;
  if (user.role === "doctor") {
    doctorProfile = await DoctorProfile.findOne({ user: user._id });
  }

  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  res.status(200).json({
    success: true,
    data: {
      user: user.toSafeObject(),
      accessToken,
      refreshToken,
      doctorProfile,
    },
  });
});

// @desc Get new access token using refresh token
// @route POST /api/auth/refresh
export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    res.statusCode = 401;
    throw new Error("Refresh token required");
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    res.statusCode = 401;
    throw new Error("Invalid or expired refresh token");
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) {
    res.statusCode = 401;
    throw new Error("User not found or inactive");
  }

  const accessToken = generateAccessToken(user._id, user.role);
  res.status(200).json({ success: true, data: { accessToken } });
});

// @desc Get logged-in user's profile
// @route GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  let profile = null;
  if (req.user.role === "doctor") {
    profile = await DoctorProfile.findOne({ user: req.user._id });
  }
  res.status(200).json({
    success: true,
    data: { user: req.user.toSafeObject(), doctorProfile: profile },
  });
});
