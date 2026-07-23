import mongoose from "mongoose";

const symptomLogSchema = new mongoose.Schema(
  {
    symptoms: [{ type: String, required: true }],
    // per-symptom duration answer (if the patient answered it), used for
    // honest "how long has this been going around" breakdowns
    symptomsDetail: [
      {
        name: { type: String },
        duration: { type: String, default: null },
        _id: false,
      },
    ],
    suggestedSpecialty: { type: String },
    urgencyLevel: { type: String, enum: ["routine", "urgent", "emergency"] },
    matchedIllness: { type: String, default: null }, // top matched illness name, if any
    patient: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }, // null if not logged in
    age: { type: Number, default: null },
    gender: { type: String, default: null },
    city: { type: String, default: null, trim: true },
  },
  { timestamps: true }
);

symptomLogSchema.index({ createdAt: -1 });
symptomLogSchema.index({ matchedIllness: 1 });

export default mongoose.model("SymptomLog", symptomLogSchema);
