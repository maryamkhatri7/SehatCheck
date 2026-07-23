import express from "express";
import { getMyProfile, updateMyProfile } from "../controllers/patientController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect, authorize("patient"));

router.get("/me", getMyProfile);
router.patch("/me", updateMyProfile);

export default router;
