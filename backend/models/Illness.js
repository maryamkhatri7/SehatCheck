import mongoose from "mongoose";

const illnessSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true }, // e.g. "COVID-19"
    category: { type: String, trim: true }, // "Viral", "Bacterial", "Vector-borne", "Other"
    description: { type: String, required: true, maxlength: 1000 },
    // symptom names (must match Symptom.name entries) commonly associated with this illness
    symptomKeywords: [{ type: String, required: true }],
    // symptoms that most strongly indicate this illness get extra weight
    keySymptoms: [{ type: String }],
    // General educational facts (transmission, general course) — never
    // specific statistics like death/recovery counts, which would be
    // fabricated numbers attached to a real disease name.
    generalInfo: { type: String, maxlength: 1500 },
    // General precautions — educational, e.g. "avoid crowded indoor spaces",
    // "maintain distance from anyone actively coughing/sneezing"
    precautions: [{ type: String }],
    // General home-care/comfort measures — e.g. "steam inhalation",
    // "warm fluids", "rest" — never a substitute for medical treatment
    homeCareTips: [{ type: String }],
    whenToSeeADoctor: [{ type: String }],
    // Explicit "don'ts" — things to actively avoid doing, kept separate
    // from precautions (which are proactive habits) so the Do's and
    // Don'ts read as two distinct, scannable lists.
    avoidActions: [{ type: String }],
    // If true, illness/symptom-detail endpoints will try to explain
    // "why now" using live weather for a given city (e.g. flu, viral
    // fever, dengue, heatstroke). Leave false for non-weather-linked
    // conditions (e.g. PCOS, fractures, cancers).
    weatherSensitive: { type: Boolean, default: false },
    // General, population-level modern-lifestyle contributing factors —
    // used for the "why is this more common these days" explainer on
    // conditions like PCOS/PCOD or iron-deficiency anaemia. Never a
    // diagnosis or explanation for any individual patient.
    lifestyleFactors: [{ type: String }],
    // Which part of the disease-library tabs this illness belongs under.
    demographic: {
      type: String,
      enum: ["general", "men", "women", "kids"],
      default: "general",
    },
    // Factual, non-speculative categorization of how this illness currently
    // circulates. Deliberately does NOT include any "upcoming/predicted
    // future outbreak" category — this platform doesn't forecast future
    // pandemics, since that would be speculation presented as fact.
    spreadStatus: {
      type: String,
      enum: [
        "seasonal", // recurs predictably every year (flu, common cold, dengue in monsoon)
        "endemic", // circulates at a steady, ongoing background level (e.g. COVID-19 post-pandemic-phase)
        "outbreak-prone", // occurs in localized outbreaks tied to conditions like sanitation (cholera, typhoid, measles among unvaccinated groups)
        "not-infectious", // chronic/lifestyle/genetic conditions, not spread person-to-person
        "rare", // uncommon overall, not a recurring seasonal/outbreak pattern
      ],
      default: "not-infectious",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Illness", illnessSchema);
