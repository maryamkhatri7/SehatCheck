import mongoose from "mongoose";

const followUpQuestionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true }, // e.g. "heartDiseaseHistory"
    question: { type: String, required: true },
    type: { type: String, enum: ["boolean", "select", "text"], default: "boolean" },
    options: [{ type: String }], // used when type === "select"
    // if the answer matches escalateOn, urgency gets bumped by escalateBy
    escalateOn: { type: String }, // e.g. "true" or a specific select option
    escalateBy: { type: Number, default: 0 },
  },
  { _id: false }
);

const symptomSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    category: { type: String, trim: true }, // e.g. "Respiratory", "Digestive"
    relatedSpecialties: [
      {
        specialty: { type: String, required: true },
        weight: { type: Number, default: 1 }, // higher weight = stronger match
      },
    ],
    urgencyScore: { type: Number, default: 1, min: 1, max: 5 }, // 5 = emergency
    followUpQuestions: [followUpQuestionSchema],
    isCustom: { type: Boolean, default: false }, // true for user-typed symptoms not in DB
    // General educational info only — never diagnostic, never specific to one patient
    commonCauses: [{ type: String }],
    precautions: [{ type: String }],
    avoidActions: [{ type: String }],
    homeCareTips: [{ type: String }],
  },
  { timestamps: true }
);

symptomSchema.index({ name: "text" });

export default mongoose.model("Symptom", symptomSchema);
