import express from "express";
import {
  getStats,
  getPendingDoctors,
  getAllDoctorsAdmin,
  approveDoctor,
  rejectDoctor,
  getAllAppointments,
  getAllUsers,
  deleteUser,
  getPatientDetail,
  updatePatientNotes,
  getDoctorDetailAdmin,
  updateDoctorAdminFields,
  createDoctor,
} from "../controllers/adminController.js";
import {
  createIllness,
  updateIllness,
  deleteIllness,
} from "../controllers/illnessLibraryController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/stats", getStats);
router.get("/doctors/pending", getPendingDoctors);
router.get("/doctors", getAllDoctorsAdmin);
router.post("/doctors", createDoctor);
router.get("/doctors/:id/full", getDoctorDetailAdmin);
router.patch("/doctors/:id/approve", approveDoctor);
router.patch("/doctors/:id/reject", rejectDoctor);
router.patch("/doctors/:id/admin-fields", updateDoctorAdminFields);
router.get("/appointments", getAllAppointments);
router.get("/users", getAllUsers);
router.get("/patients/:id", getPatientDetail);
router.patch("/patients/:id/notes", updatePatientNotes);
router.delete("/users/:id", deleteUser);

// Health Library management — admin can add/edit/delete disease entries
router.post("/illnesses", createIllness);
router.patch("/illnesses/:id", updateIllness);
router.delete("/illnesses/:id", deleteIllness);

export default router;
