import express from "express";
import {
  getAllSymptoms,
  searchSymptoms,
  getFollowUpQuestions,
  checkSymptoms,
} from "../controllers/triageController.js";
import { validate } from "../middleware/validate.js";
import { triageSchema } from "../utils/schemas.js";
import { optionalAuth } from "../middleware/auth.js";

const router = express.Router();

router.get("/symptoms", getAllSymptoms);
router.get("/symptoms/search", searchSymptoms);
router.post("/questions", getFollowUpQuestions);
router.post("/check", optionalAuth, validate(triageSchema), checkSymptoms);

export default router;
