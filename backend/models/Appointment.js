import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DoctorProfile",
      required: true,
    },
    date: { type: Date, required: true }, // date portion only, normalized
    timeSlot: { type: String, required: true }, // "09:00-09:30"
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
    },
    symptoms: [{ type: String }],
    suggestedSpecialty: { type: String },
    notes: { type: String, maxlength: 1000 },
    cancelReason: { type: String },
  },
  { timestamps: true }
);

// Prevent double-booking the same doctor at the same date+slot
appointmentSchema.index(
  { doctor: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["pending", "confirmed"] } },
  }
);

export default mongoose.model("Appointment", appointmentSchema);
