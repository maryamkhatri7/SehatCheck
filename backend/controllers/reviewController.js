import Review from "../models/Review.js";
import Appointment from "../models/Appointment.js";
import DoctorProfile from "../models/DoctorProfile.js";
import { asyncHandler } from "../middleware/errorHandler.js";

// @desc Leave a review for a completed appointment
// @route POST /api/reviews
export const createReview = asyncHandler(async (req, res) => {
  const { appointmentId, rating, comment } = req.body;

  if (!appointmentId || !rating) {
    res.statusCode = 400;
    throw new Error("appointmentId and rating are required");
  }
  if (rating < 1 || rating > 5) {
    res.statusCode = 400;
    throw new Error("rating must be between 1 and 5");
  }

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    res.statusCode = 404;
    throw new Error("Appointment not found");
  }
  if (!appointment.patient.equals(req.user._id)) {
    res.statusCode = 403;
    throw new Error("You can only review your own appointments");
  }
  if (appointment.status !== "completed") {
    res.statusCode = 400;
    throw new Error("You can only review a completed appointment");
  }

  let review;
  try {
    review = await Review.create({
      appointment: appointmentId,
      patient: req.user._id,
      doctor: appointment.doctor,
      rating,
      comment: comment || "",
    });
  } catch (error) {
    if (error.code === 11000) {
      res.statusCode = 409;
      throw new Error("You've already reviewed this appointment");
    }
    throw error;
  }

  // Recompute the doctor's running average incrementally (avoids re-summing
  // every review on every write).
  const doctor = await DoctorProfile.findById(appointment.doctor);
  const newCount = doctor.ratingCount + 1;
  const newAverage = (doctor.ratingAverage * doctor.ratingCount + rating) / newCount;
  doctor.ratingCount = newCount;
  doctor.ratingAverage = Number(newAverage.toFixed(2));
  await doctor.save();

  res.status(201).json({ success: true, data: review });
});

// @desc List reviews for a doctor (public)
// @route GET /api/reviews/doctor/:doctorId
export const getDoctorReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ doctor: req.params.doctorId })
    .populate("patient", "name")
    .sort({ createdAt: -1 })
    .limit(20);
  res.status(200).json({ success: true, count: reviews.length, data: reviews });
});

// @desc Check whether the logged-in patient can/has reviewed a given appointment
// @route GET /api/reviews/appointment/:appointmentId
export const getReviewForAppointment = asyncHandler(async (req, res) => {
  const review = await Review.findOne({ appointment: req.params.appointmentId });
  res.status(200).json({ success: true, data: review });
});
