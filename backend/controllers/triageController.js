import Symptom from "../models/Symptom.js";
import { runTriage } from "../utils/triageEngine.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { asyncHandler } from "../middleware/errorHandler.js";

// @desc Get list of all symptoms grouped (used as fallback / browse view)
// @route GET /api/triage/symptoms
export const getAllSymptoms = asyncHandler(async (req, res) => {
  const symptoms = await Symptom.find().select("name category urgencyScore").sort("category");
  res.status(200).json({ success: true, count: symptoms.length, data: symptoms });
});

// @desc Autocomplete search as the user types
// @route GET /api/triage/symptoms/search?q=chest
export const searchSymptoms = asyncHandler(async (req, res) => {
  const q = (req.query.q || "").trim();
  if (!q) {
    return res.status(200).json({ success: true, data: [] });
  }

  const symptoms = await Symptom.find({ name: new RegExp(escapeRegex(q), "i") })
    .select("name category")
    .limit(8);

  res.status(200).json({ success: true, data: symptoms });
});

// @desc Get follow-up questions for a specific set of symptom names
// @route POST /api/triage/questions
export const getFollowUpQuestions = asyncHandler(async (req, res) => {
  const { symptomNames } = req.body;
  if (!Array.isArray(symptomNames) || symptomNames.length === 0) {
    res.statusCode = 400;
    throw new Error("symptomNames array is required");
  }

  const symptoms = await Symptom.find({
    name: { $in: symptomNames.map((n) => new RegExp(`^${escapeRegex(n)}$`, "i")) },
  }).select("name category followUpQuestions");

  res.status(200).json({ success: true, data: symptoms });
});

// @desc Run full triage on selected symptoms + follow-up answers
// @route POST /api/triage/check
export const checkSymptoms = asyncHandler(async (req, res) => {
  const { symptoms, age, gender, city } = req.body;
  const result = await runTriage(symptoms, { age, gender, city }, { userId: req.user?._id });
  res.status(200).json({ success: true, data: result });
});
