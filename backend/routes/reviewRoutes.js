import express from "express";
import {
  createReview,
  getDoctorReviews,
  getReviewForAppointment,
} from "../controllers/reviewController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.post("/", protect, authorize("patient"), createReview);
router.get("/doctor/:doctorId", getDoctorReviews);
router.get("/appointment/:appointmentId", protect, authorize("patient"), getReviewForAppointment);

export default router;
