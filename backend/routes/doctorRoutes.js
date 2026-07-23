import express from "express";
import {
  getDoctors,
  getDoctorById,
  getDoctorSlots,
  updateAvailability,
  updateMyProfile,
} from "../controllers/doctorController.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { availabilitySchema } from "../utils/schemas.js";

const router = express.Router();

router.get("/", getDoctors);
router.put(
  "/me/availability",
  protect,
  authorize("doctor"),
  validate(availabilitySchema),
  updateAvailability
);
router.patch("/me/profile", protect, authorize("doctor"), updateMyProfile);
router.get("/:id", getDoctorById);
router.get("/:id/slots", getDoctorSlots);

export default router;
