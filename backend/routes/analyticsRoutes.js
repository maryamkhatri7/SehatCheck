import express from "express";
import {
  getTopSymptoms,
  getAnalyticsSummary,
  getTodayReport,
  getIllnessOverview,
  getIllnessDetail,
  getSymptomDetail,
} from "../controllers/analyticsController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect, authorize("admin", "doctor"));

router.get("/top-symptoms", getTopSymptoms);
router.get("/summary", getAnalyticsSummary);
router.get("/today-report", getTodayReport);
router.get("/illness-overview", getIllnessOverview);
router.get("/illness/:name", getIllnessDetail);
router.get("/symptom/:name", getSymptomDetail);

export default router;
