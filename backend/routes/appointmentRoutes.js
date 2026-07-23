import express from "express";
import {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  cancelAppointment,
} from "../controllers/appointmentController.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  bookAppointmentSchema,
  updateAppointmentStatusSchema,
} from "../utils/schemas.js";

const router = express.Router();

router.post(
  "/",
  protect,
  authorize("patient"),
  validate(bookAppointmentSchema),
  bookAppointment
);
router.get("/my", protect, authorize("patient"), getMyAppointments);
router.get("/doctor", protect, authorize("doctor"), getDoctorAppointments);
router.patch(
  "/:id/status",
  protect,
  authorize("doctor"),
  validate(updateAppointmentStatusSchema),
  updateAppointmentStatus
);
router.patch("/:id/cancel", protect, authorize("patient"), cancelAppointment);

export default router;
