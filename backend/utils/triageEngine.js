import Symptom from "../models/Symptom.js";
import DoctorProfile from "../models/DoctorProfile.js";
import Illness from "../models/Illness.js";
import SymptomLog from "../models/SymptomLog.js";
import { escapeRegex } from "./escapeRegex.js";

const URGENCY_LABELS = { 1: "routine", 2: "routine", 3: "urgent", 4: "urgent", 5: "emergency" };

/**
 * Matches the reported symptoms against known illness patterns.
 * This is PURELY INFORMATIONAL — it never claims a diagnosis. Each
 * match includes a match percentage and every result carries a
 * disclaimer that only a doctor can confirm anything.
 */
const matchIllnesses = async (normalizedSymptomNames) => {
  const illnesses = await Illness.find();
  const matches = [];

  for (const illness of illnesses) {
    const keywordSet = illness.symptomKeywords.map((s) => s.toLowerCase());
    const keySet = (illness.keySymptoms || []).map((s) => s.toLowerCase());

    let score = 0;
    let matchedCount = 0;
    for (const s of normalizedSymptomNames) {
      if (keywordSet.includes(s)) {
        matchedCount += 1;
        score += keySet.includes(s) ? 2 : 1;
      }
    }
    if (matchedCount === 0) continue;

    const maxPossible = keywordSet.length * 1 + keySet.length * 1; // rough ceiling
    const matchPercent = Math.min(100, Math.round((score / Math.max(maxPossible, 3)) * 100));

    // Only surface plausible matches, not one-symptom coincidences
    if (matchedCount >= 2 || (matchedCount === 1 && keySet.length === 1)) {
      matches.push({
        name: illness.name,
        category: illness.category,
        description: illness.description,
        matchedSymptomCount: matchedCount,
        matchPercent,
      });
    }
  }

  return matches.sort((a, b) => b.matchPercent - a.matchPercent).slice(0, 3);
};

/**
 * symptomsInput: [{ name, isCustom, answers: { questionKey: answerValue } }]
 * patientInfo: { age, gender }
 * meta: { userId } — optional, used only to log which patient ran a check
 *
 * Returns a full report: matched symptom details, Q&A trail, specialty
 * scores, final urgency (base + escalations from follow-up answers),
 * possible informational condition matches, and top recommended doctors.
 */
export const runTriage = async (symptomsInput, patientInfo = {}, meta = {}) => {
  const { age, gender, city } = patientInfo;
  const specialtyScores = {};
  let maxUrgency = 1;
  const symptomsReport = [];
  const normalizedNames = [];

  for (const input of symptomsInput) {
    const name = input.name.trim();
    const answers = input.answers || {};
    normalizedNames.push(name.toLowerCase());

    const symptomDoc = await Symptom.findOne({
      name: new RegExp(`^${escapeRegex(name)}$`, "i"),
    });

    if (!symptomDoc) {
      // Unrecognized / user-typed custom symptom - default to General Physician,
      // low confidence, no follow-up escalation possible.
      specialtyScores["General Physician"] = (specialtyScores["General Physician"] || 0) + 1;
      symptomsReport.push({
        name,
        category: "Unclassified",
        isCustom: true,
        answers: Object.entries(answers).map(([key, value]) => ({ question: key, answer: value })),
      });
      continue;
    }

    for (const rel of symptomDoc.relatedSpecialties) {
      specialtyScores[rel.specialty] = (specialtyScores[rel.specialty] || 0) + rel.weight;
    }

    let symptomUrgency = symptomDoc.urgencyScore || 1;
    const answeredQuestions = [];
    let durationAnswer = null;

    for (const q of symptomDoc.followUpQuestions || []) {
      const answer = answers[q.key];
      if (answer === undefined || answer === null || answer === "") continue;

      answeredQuestions.push({ question: q.question, answer: String(answer) });
      if (q.key === "duration") durationAnswer = String(answer);

      if (q.escalateOn && String(answer).toLowerCase() === q.escalateOn.toLowerCase()) {
        symptomUrgency = Math.min(5, symptomUrgency + q.escalateBy);
      }
    }

    maxUrgency = Math.max(maxUrgency, symptomUrgency);

    symptomsReport.push({
      name: symptomDoc.name,
      category: symptomDoc.category,
      isCustom: false,
      answers: answeredQuestions,
      _durationAnswer: durationAnswer,
    });
  }

  // Pediatric routing: young children get steered to a Pediatrician for
  // general/ambiguous complaints rather than adult specialists.
  if (age !== undefined && age !== null && Number(age) < 13) {
    specialtyScores["Pediatrician"] = (specialtyScores["Pediatrician"] || 0) + 3;
  }

  const sortedSpecialties = Object.entries(specialtyScores).sort((a, b) => b[1] - a[1]);
  const suggestedSpecialty = sortedSpecialties[0]?.[0] || "General Physician";
  const urgencyLevel = URGENCY_LABELS[maxUrgency] || "routine";

  const message =
    urgencyLevel === "emergency"
      ? "Your answers suggest a potentially serious condition. Please seek emergency care immediately or visit the nearest ER."
      : urgencyLevel === "urgent"
      ? `Based on your symptoms, we recommend seeing a ${suggestedSpecialty} soon.`
      : `Based on your symptoms, we recommend booking a routine visit with a ${suggestedSpecialty}.`;

  let recommendedDoctors = [];
  if (urgencyLevel !== "emergency") {
    recommendedDoctors = await DoctorProfile.find({
      specialty: suggestedSpecialty,
      isApproved: true,
    })
      .populate("user", "name")
      .sort({ ratingAverage: -1 })
      .limit(3);

    if (recommendedDoctors.length === 0) {
      recommendedDoctors = await DoctorProfile.find({
        specialty: "General Physician",
        isApproved: true,
      })
        .populate("user", "name")
        .sort({ ratingAverage: -1 })
        .limit(3);
    }
    if (recommendedDoctors.length === 0) {
      recommendedDoctors = await DoctorProfile.find({ isApproved: true })
        .populate("user", "name")
        .sort({ ratingAverage: -1 })
        .limit(3);
    }
  }

  // Informational-only illness pattern matching (never a diagnosis)
  const possibleConditions = await matchIllnesses(normalizedNames);

  // Log this check for admin/doctor trend analytics. Never blocks the
  // response even if logging fails.
  try {
    await SymptomLog.create({
      symptoms: symptomsReport.map((s) => s.name),
      symptomsDetail: symptomsReport.map((s) => ({
        name: s.name,
        duration: s._durationAnswer || null,
      })),
      suggestedSpecialty,
      urgencyLevel,
      matchedIllness: possibleConditions[0]?.name || null,
      patient: meta.userId || null,
      age: age ?? null,
      gender: gender ?? null,
      city: city ? String(city).trim() : null,
    });
  } catch (logError) {
    console.error("SymptomLog write failed:", logError.message);
  }

  // Strip the internal helper field before returning to the client
  const cleanedSymptomsReport = symptomsReport.map(({ _durationAnswer, ...rest }) => rest);

  return {
    patientInfo: { age: age ?? null, gender: gender ?? null, city: city ?? null },
    symptomsReport: cleanedSymptomsReport,
    specialtyScores,
    suggestedSpecialty,
    urgencyLevel,
    urgencyScore: maxUrgency,
    message,
    recommendedDoctors,
    possibleConditions,
    conditionsDisclaimer:
      "These are commonly associated conditions based on reported symptoms only — not a diagnosis. Only a qualified doctor can confirm any condition.",
  };
};
