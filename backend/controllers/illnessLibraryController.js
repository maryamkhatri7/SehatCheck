import Illness from "../models/Illness.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { escapeRegex } from "../utils/escapeRegex.js";

// @desc List every illness in the educational disease library, grouped by
// demographic tab (general/men/women/kids). This is general health
// education content — available to every logged-in user, not just
// doctors/admins (unlike the usage-analytics endpoints).
// @route GET /api/illness-library
export const listLibrary = asyncHandler(async (req, res) => {
  const illnesses = await Illness.find()
    .select(
      "name category demographic description spreadStatus generalInfo symptomKeywords keySymptoms precautions homeCareTips whenToSeeADoctor lifestyleFactors weatherSensitive avoidActions"
    )
    .sort({ demographic: 1, name: 1 });

  const grouped = { general: [], men: [], women: [], kids: [] };
  for (const illness of illnesses) {
    const bucket = grouped[illness.demographic] ? illness.demographic : "general";
    grouped[bucket].push(illness);
  }

  res.status(200).json({ success: true, data: grouped });
});

// @desc Admin: create a new disease-library entry
// @route POST /api/admin/illnesses
export const createIllness = asyncHandler(async (req, res) => {
  const illness = await Illness.create(req.body);
  res.status(201).json({ success: true, data: illness });
});

// @desc Admin: update a disease-library entry
// @route PATCH /api/admin/illnesses/:id
export const updateIllness = asyncHandler(async (req, res) => {
  const illness = await Illness.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!illness) {
    res.statusCode = 404;
    throw new Error("Illness not found");
  }
  res.status(200).json({ success: true, data: illness });
});

// @desc Admin: delete a disease-library entry
// @route DELETE /api/admin/illnesses/:id
export const deleteIllness = asyncHandler(async (req, res) => {
  const illness = await Illness.findByIdAndDelete(req.params.id);
  if (!illness) {
    res.statusCode = 404;
    throw new Error("Illness not found");
  }
  res.status(200).json({ success: true, message: "Illness deleted" });
});
// @route GET /api/illness-library/:name
export const getLibraryDetail = asyncHandler(async (req, res) => {
  const illness = await Illness.findOne({ name: new RegExp(`^${escapeRegex(req.params.name)}$`, "i") });
  if (!illness) {
    res.statusCode = 404;
    throw new Error("Condition not found");
  }

  res.status(200).json({
    success: true,
    data: {
      name: illness.name,
      category: illness.category,
      demographic: illness.demographic,
      spreadStatus: illness.spreadStatus,
      description: illness.description,
      generalInfo: illness.generalInfo,
      keySymptoms: illness.keySymptoms,
      lifestyleFactors: illness.lifestyleFactors || [],
      precautions: illness.precautions || [],
      avoidActions: illness.avoidActions || [],
      homeCareTips: illness.homeCareTips || [],
      whenToSeeADoctor: illness.whenToSeeADoctor || [],
      disclaimer:
        "General educational information only — not a diagnosis. Please see a doctor for any concerning or persistent symptoms.",
    },
  });
});
