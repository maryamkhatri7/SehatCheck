import mongoose from "mongoose";

const availabilitySlotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      required: true,
    },
    startTime: { type: String, required: true }, // "09:00"
    endTime: { type: String, required: true }, // "17:00"
    slotDurationMinutes: { type: Number, default: 30 },
  },
  { _id: false }
);

const doctorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    specialty: {
      type: String,
      required: true,
      enum: [
        "General Physician",
        "Cardiologist",
        "Dermatologist",
        "Pediatrician",
        "ENT Specialist",
        "Gastroenterologist",
        "Neurologist",
        "Psychiatrist",
        "Orthopedic",
        "Pulmonologist",
        "Gynecologist",
        "Obstetrician (OB-GYN)",
        "Urologist",
        "Ophthalmologist",
        "Nephrologist",
        "Oncologist",
        "Endocrinologist",
        "Hematologist",
        "Immunologist",
        "Geriatrician",
        "Dentist",
      ],
    },
    fee: { type: Number, required: true, min: 0 },
    experienceYears: { type: Number, default: 0, min: 0 },
    bio: { type: String, maxlength: 1000 },
    // Patient-visible short tags, e.g. ["MBBS", "FCPS (Cardiology)"] — kept
    // simple for public display. Self-editable by the doctor.
    qualifications: [{ type: String }],
    // Optional department label the doctor can set themselves, e.g.
    // "Cardiology Department, City Hospital"
    department: { type: String, default: "", trim: true },
    photoUrl: { type: String, default: "" },
    isApproved: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    rejectionReason: { type: String, default: "" },
    // Admin-only fields: never returned by public/doctor-facing endpoints,
    // only by the admin-only detail routes below. This is the doctor's
    // full verification record — education, specialization, and work
    // history background that only the admin needs to see.
    licenseNumber: { type: String, default: "", select: false },
    cnic: { type: String, default: "", select: false },
    graduationDegree: { type: String, default: "", select: false }, // e.g. "MBBS", "BDS"
    graduationInstitution: { type: String, default: "", select: false },
    specializationDegree: { type: String, default: "", select: false }, // e.g. "FCPS (Cardiology)", "MD"
    specializationInstitution: { type: String, default: "", select: false },
    workHistory: { type: [String], default: [], select: false }, // e.g. ["Civil Hospital Karachi (2015-2018)"]
    adminNotes: { type: String, default: "", select: false },
    availability: [availabilitySlotSchema],
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

doctorProfileSchema.index({ specialty: 1 });

export default mongoose.model("DoctorProfile", doctorProfileSchema);
