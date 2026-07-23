import dotenv from "dotenv";
import connectDB from "../config/db.js";
import Symptom from "../models/Symptom.js";
import User from "../models/User.js";
import DoctorProfile from "../models/DoctorProfile.js";
import Illness from "../models/Illness.js";
import SymptomLog from "../models/SymptomLog.js";
import Appointment from "../models/Appointment.js";

dotenv.config();

// --- reusable follow-up question building blocks ---
const durationQ = {
  key: "duration",
  question: "How long have you had this symptom?",
  type: "select",
  options: ["Less than a day", "1-3 days", "4-7 days", "More than a week"],
  escalateOn: "More than a week",
  escalateBy: 1,
};

const severityQ = {
  key: "severity",
  question: "How would you rate the severity?",
  type: "select",
  options: ["Mild", "Moderate", "Severe"],
  escalateOn: "Severe",
  escalateBy: 1,
};

const medicationQ = {
  key: "onMedication",
  question: "Are you currently taking any medication for this?",
  type: "boolean",
};

const common = (...extra) => [durationQ, severityQ, medicationQ, ...extra];

const symptomsData = [
  // --- General ---
  {
    name: "fever",
    category: "General",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "General Physician", weight: 3 }],
    followUpQuestions: common({
      key: "highFever",
      question: "Is your temperature above 102°F (39°C)?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 2,
    }),
    commonCauses: ["Viral infection (flu/cold/dengue)", "Bacterial infection (typhoid, UTI)", "Heat exposure", "Recent vaccination", "Inflammatory conditions"],
    precautions: [
      "Avoid going outside unless necessary while feverish",
      "Keep distance from others to avoid spreading a possible infection",
      "Stay in a well-ventilated room, not a sealed AC room",
    ],
    homeCareTips: [
      "Rest and stay well hydrated",
      "Lukewarm sponging can help bring temperature down gently",
      "Paracetamol as directed for comfort",
      "Steam inhalation if fever comes with congestion",
    ],
  },
  {
    name: "fatigue",
    category: "General",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "General Physician", weight: 2 }],
    followUpQuestions: common(),
    commonCauses: ["Poor sleep quality", "Iron deficiency (anemia)", "Stress or overwork", "Thyroid imbalance", "Underlying viral infection"],
  },
  {
    name: "chills",
    category: "General",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "General Physician", weight: 2 }],
    followUpQuestions: common(),
    commonCauses: ["Fever response to infection", "Flu or viral illness", "Malaria (in endemic areas)", "Cold environmental exposure"],
    precautions: ["Keep warm but don't over-bundle if fever is also present", "Monitor temperature regularly"],
    homeCareTips: ["Warm fluids", "Rest under a light blanket", "Paracetamol if fever accompanies chills"],
  },
  {
    name: "unexplained weight loss",
    category: "General",
    urgencyScore: 3,
    relatedSpecialties: [{ specialty: "General Physician", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "night sweats",
    category: "General",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "General Physician", weight: 2 }],
    followUpQuestions: common(),
  },

  // --- Respiratory ---
  {
    name: "cough",
    category: "Respiratory",
    urgencyScore: 2,
    relatedSpecialties: [
      { specialty: "General Physician", weight: 2 },
      { specialty: "Pulmonologist", weight: 2 },
    ],
    followUpQuestions: common(),
    commonCauses: ["Common cold or flu", "Allergies/irritants", "Post-nasal drip", "Asthma", "COVID-19 or other respiratory infection"],
    precautions: ["Cover mouth when coughing to avoid spreading illness", "Avoid smoke/dust exposure", "Stay away from very cold/dry air if it triggers coughing"],
    homeCareTips: ["Warm water with honey and ginger", "Steam inhalation to loosen congestion", "Stay hydrated", "Warm salt-water gargles for throat irritation"],
  },
  {
    name: "shortness of breath",
    category: "Respiratory",
    urgencyScore: 4,
    relatedSpecialties: [
      { specialty: "Pulmonologist", weight: 4 },
      { specialty: "Cardiologist", weight: 3 },
    ],
    followUpQuestions: common({
      key: "asthmaHistory",
      question: "Do you have asthma or a chronic lung condition?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 2,
    }),
  },
  {
    name: "wheezing",
    category: "Respiratory",
    urgencyScore: 3,
    relatedSpecialties: [{ specialty: "Pulmonologist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "sore throat",
    category: "Respiratory",
    urgencyScore: 1,
    relatedSpecialties: [
      { specialty: "General Physician", weight: 2 },
      { specialty: "ENT Specialist", weight: 2 },
    ],
    followUpQuestions: common(),
  },
  {
    name: "nasal congestion",
    category: "Respiratory",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "ENT Specialist", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- Cardiac ---
  {
    name: "chest pain",
    category: "Cardiac",
    urgencyScore: 4,
    relatedSpecialties: [
      { specialty: "Cardiologist", weight: 5 },
      { specialty: "General Physician", weight: 1 },
    ],
    followUpQuestions: common({
      key: "heartDiseaseHistory",
      question: "Do you have a history of heart disease?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 3,
    }),
    commonCauses: ["Muscle strain", "Acid reflux", "Anxiety or panic attacks", "Heart-related causes (needs urgent evaluation)", "Costochondritis (chest wall inflammation)"],
  },
  {
    name: "palpitations",
    category: "Cardiac",
    urgencyScore: 3,
    relatedSpecialties: [{ specialty: "Cardiologist", weight: 4 }],
    followUpQuestions: common({
      key: "chestPainOrFainting",
      question: "Are you also experiencing chest pain or fainting?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 3,
    }),
  },
  {
    name: "swelling in legs",
    category: "Cardiac",
    urgencyScore: 2,
    relatedSpecialties: [
      { specialty: "Cardiologist", weight: 3 },
      { specialty: "General Physician", weight: 1 },
    ],
    followUpQuestions: common(),
  },

  // --- Neurological ---
  {
    name: "headache",
    category: "Neurological",
    urgencyScore: 2,
    relatedSpecialties: [
      { specialty: "Neurologist", weight: 3 },
      { specialty: "General Physician", weight: 2 },
    ],
    followUpQuestions: common({
      key: "suddenWorst",
      question: "Is this the worst or most sudden headache of your life?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 3,
    }),
    commonCauses: ["Stress or tension", "Dehydration", "Lack of sleep", "Eye strain", "Sinus congestion", "Migraine disorder"],
    precautions: ["Stay hydrated", "Maintain a regular sleep schedule", "Take screen breaks to reduce eye strain"],
    homeCareTips: ["Rest in a quiet, dim room", "Cold compress on the forehead/neck", "Paracetamol as directed if needed"],
  },
  {
    name: "dizziness",
    category: "Neurological",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Neurologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "numbness or tingling",
    category: "Neurological",
    urgencyScore: 3,
    relatedSpecialties: [{ specialty: "Neurologist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "seizures",
    category: "Neurological",
    urgencyScore: 5,
    relatedSpecialties: [{ specialty: "Neurologist", weight: 5 }],
    followUpQuestions: common({
      key: "firstTime",
      question: "Is this the first time you've had a seizure?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 2,
    }),
  },
  {
    name: "memory problems",
    category: "Neurological",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Neurologist", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- Digestive ---
  {
    name: "abdominal pain",
    category: "Digestive",
    urgencyScore: 3,
    relatedSpecialties: [
      { specialty: "Gastroenterologist", weight: 4 },
      { specialty: "General Physician", weight: 1 },
    ],
    followUpQuestions: common({
      key: "bloodInStoolOrVomit",
      question: "Have you noticed blood in your vomit or stool?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 3,
    }),
  },
  {
    name: "nausea",
    category: "Digestive",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 2 }],
    followUpQuestions: common(),
  },
  {
    name: "vomiting",
    category: "Digestive",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "diarrhea",
    category: "Digestive",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "heartburn",
    category: "Digestive",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- Musculoskeletal ---
  {
    name: "joint pain",
    category: "Musculoskeletal",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Orthopedic", weight: 4 }],
    followUpQuestions: common(),
    commonCauses: ["Overuse or minor injury", "Arthritis", "Viral infection (temporary)", "Autoimmune conditions", "Age-related wear and tear"],
  },
  {
    name: "back pain",
    category: "Musculoskeletal",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Orthopedic", weight: 4 }],
    followUpQuestions: common(),
    commonCauses: ["Poor posture", "Muscle strain from lifting or exercise", "Prolonged sitting", "Disc-related issues", "Stress-related muscle tension"],
  },
  {
    name: "muscle weakness",
    category: "Musculoskeletal",
    urgencyScore: 3,
    relatedSpecialties: [
      { specialty: "Orthopedic", weight: 2 },
      { specialty: "Neurologist", weight: 3 },
    ],
    followUpQuestions: common(),
  },

  // --- Dermatological ---
  {
    name: "skin rash",
    category: "Dermatological",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Dermatologist", weight: 4 }],
    followUpQuestions: common(),
    commonCauses: ["Allergic reaction", "Contact irritation (soap, fabric, etc.)", "Heat or sweat rash", "Viral infection", "Eczema or other skin conditions"],
  },
  {
    name: "itching",
    category: "Dermatological",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Dermatologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "hair loss",
    category: "Dermatological",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Dermatologist", weight: 3 }],
    followUpQuestions: common(),
    commonCauses: ["Stress or shock to the body", "Nutritional deficiency", "Hormonal changes", "Thyroid conditions", "Genetic pattern hair loss"],
  },

  // --- ENT ---
  {
    name: "ear pain",
    category: "ENT",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "ENT Specialist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "hearing loss",
    category: "ENT",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "ENT Specialist", weight: 4 }],
    followUpQuestions: common(),
  },

  // --- Mental Health ---
  {
    name: "anxiety",
    category: "Mental Health",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Psychiatrist", weight: 4 }],
    followUpQuestions: common(),
    commonCauses: ["Work or life stress", "Sleep deprivation", "Caffeine or stimulant intake", "Underlying anxiety disorder", "Major life changes"],
  },
  {
    name: "low mood or depression",
    category: "Mental Health",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Psychiatrist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "insomnia",
    category: "Mental Health",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Psychiatrist", weight: 3 }],
    followUpQuestions: common(),
    commonCauses: ["Stress or anxiety", "Caffeine or screen use before bed", "Irregular sleep schedule", "Underlying medical or mental health conditions"],
  },

  // --- Urological ---
  {
    name: "painful urination",
    category: "Urological",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Urologist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "blood in urine",
    category: "Urological",
    urgencyScore: 3,
    relatedSpecialties: [{ specialty: "Urologist", weight: 5 }],
    followUpQuestions: common(),
  },

  // --- Eye ---
  {
    name: "blurred vision",
    category: "Eye",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Ophthalmologist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "eye pain",
    category: "Eye",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Ophthalmologist", weight: 4 }],
    followUpQuestions: common(),
  },

  // --- Women's Health ---
  {
    name: "irregular periods",
    category: "Women's Health",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Gynecologist", weight: 4 }],
    followUpQuestions: common(),
    commonCauses: ["Hormonal imbalance", "Stress or major lifestyle changes", "PCOS (polycystic ovary syndrome)", "Thyroid conditions", "Perimenopause", "Certain medications (including birth control)"],
  },
  {
    name: "pelvic pain",
    category: "Women's Health",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Gynecologist", weight: 4 }],
    followUpQuestions: common(),
  },

  // --- Additional commonly searched symptoms ---
  {
    name: "body pain",
    category: "General",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "General Physician", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "muscle aches",
    category: "Musculoskeletal",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Orthopedic", weight: 3 }],
    followUpQuestions: common(),
    commonCauses: ["Flu or viral infection", "Physical overexertion", "Dehydration", "Poor sleep"],
    precautions: ["Stay hydrated", "Avoid overexertion during illness"],
    homeCareTips: ["Rest", "Gentle stretching once acute illness passes", "Warm compress on sore muscles"],
  },
  {
    name: "loss of smell or taste",
    category: "General",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "General Physician", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "sneezing",
    category: "Respiratory",
    urgencyScore: 1,
    relatedSpecialties: [
      { specialty: "ENT Specialist", weight: 2 },
      { specialty: "General Physician", weight: 2 },
    ],
    followUpQuestions: common(),
  },
  {
    name: "leg cramps",
    category: "Musculoskeletal",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Orthopedic", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "chest tightness",
    category: "Cardiac",
    urgencyScore: 3,
    relatedSpecialties: [
      { specialty: "Cardiologist", weight: 4 },
      { specialty: "Pulmonologist", weight: 3 },
    ],
    followUpQuestions: common({
      key: "heartDiseaseHistory",
      question: "Do you have a history of heart disease?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 3,
    }),
  },
  {
    name: "constipation",
    category: "Digestive",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "frequent urination",
    category: "Urological",
    urgencyScore: 1,
    relatedSpecialties: [
      { specialty: "Urologist", weight: 3 },
      { specialty: "General Physician", weight: 1 },
    ],
    followUpQuestions: common(),
  },
  {
    name: "excessive thirst",
    category: "General",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "General Physician", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "swelling in face",
    category: "General",
    urgencyScore: 3,
    relatedSpecialties: [{ specialty: "General Physician", weight: 3 }],
    followUpQuestions: common({
      key: "difficultyBreathing",
      question: "Are you also having difficulty breathing or swallowing?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 3,
    }),
  },

  // --- More General / Endocrine ---
  {
    name: "malaise",
    category: "General",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "General Physician", weight: 2 }],
    followUpQuestions: common(),
  },
  {
    name: "loss of appetite",
    category: "General",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "General Physician", weight: 2 }],
    followUpQuestions: common(),
  },
  {
    name: "unexplained weight gain",
    category: "General",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "General Physician", weight: 2 }],
    followUpQuestions: common(),
  },
  {
    name: "swollen lymph nodes",
    category: "General",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "General Physician", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "excessive sweating",
    category: "General",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "General Physician", weight: 2 }],
    followUpQuestions: common(),
  },
  {
    name: "cold intolerance",
    category: "General",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "General Physician", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "heat intolerance",
    category: "General",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "General Physician", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- More Respiratory ---
  {
    name: "chest congestion",
    category: "Respiratory",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Pulmonologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "rapid breathing",
    category: "Respiratory",
    urgencyScore: 4,
    relatedSpecialties: [
      { specialty: "Pulmonologist", weight: 4 },
      { specialty: "Cardiologist", weight: 2 },
    ],
    followUpQuestions: common(),
  },
  {
    name: "coughing up blood",
    category: "Respiratory",
    urgencyScore: 5,
    relatedSpecialties: [{ specialty: "Pulmonologist", weight: 5 }],
    followUpQuestions: common(),
  },
  {
    name: "hoarseness",
    category: "Respiratory",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "ENT Specialist", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- More Cardiac ---
  {
    name: "irregular heartbeat",
    category: "Cardiac",
    urgencyScore: 3,
    relatedSpecialties: [{ specialty: "Cardiologist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "fainting",
    category: "Cardiac",
    urgencyScore: 4,
    relatedSpecialties: [
      { specialty: "Cardiologist", weight: 4 },
      { specialty: "Neurologist", weight: 2 },
    ],
    followUpQuestions: common(),
  },
  {
    name: "leg pain when walking",
    category: "Cardiac",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Cardiologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "high blood pressure symptoms",
    category: "Cardiac",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Cardiologist", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- More Neurological ---
  {
    name: "tremors",
    category: "Neurological",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Neurologist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "loss of balance",
    category: "Neurological",
    urgencyScore: 3,
    relatedSpecialties: [{ specialty: "Neurologist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "slurred speech",
    category: "Neurological",
    urgencyScore: 5,
    relatedSpecialties: [{ specialty: "Neurologist", weight: 5 }],
    followUpQuestions: common({
      key: "suddenOnset",
      question: "Did this come on suddenly, within the last few hours?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 2,
    }),
  },
  {
    name: "vision changes",
    category: "Neurological",
    urgencyScore: 3,
    relatedSpecialties: [
      { specialty: "Neurologist", weight: 3 },
      { specialty: "Ophthalmologist", weight: 3 },
    ],
    followUpQuestions: common(),
  },
  {
    name: "confusion",
    category: "Neurological",
    urgencyScore: 4,
    relatedSpecialties: [{ specialty: "Neurologist", weight: 4 }],
    followUpQuestions: common(),
  },

  // --- More Digestive ---
  {
    name: "bloating",
    category: "Digestive",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "difficulty swallowing",
    category: "Digestive",
    urgencyScore: 3,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "rectal bleeding",
    category: "Digestive",
    urgencyScore: 4,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 5 }],
    followUpQuestions: common(),
  },
  {
    name: "jaundice",
    category: "Digestive",
    urgencyScore: 4,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 5 }],
    followUpQuestions: common(),
  },
  {
    name: "excessive gas",
    category: "Digestive",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 2 }],
    followUpQuestions: common(),
  },

  // --- More Musculoskeletal ---
  {
    name: "neck pain",
    category: "Musculoskeletal",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Orthopedic", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "shoulder pain",
    category: "Musculoskeletal",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Orthopedic", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "knee pain",
    category: "Musculoskeletal",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Orthopedic", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "morning stiffness",
    category: "Musculoskeletal",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Orthopedic", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "muscle spasms",
    category: "Musculoskeletal",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Orthopedic", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- More Dermatological ---
  {
    name: "dry skin",
    category: "Dermatological",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Dermatologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "easy bruising",
    category: "Dermatological",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Dermatologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "nail changes",
    category: "Dermatological",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Dermatologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "hives",
    category: "Dermatological",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Dermatologist", weight: 4 }],
    followUpQuestions: common({
      key: "difficultyBreathing",
      question: "Are you also having difficulty breathing or throat swelling?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 3,
    }),
  },
  {
    name: "mole changes",
    category: "Dermatological",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Dermatologist", weight: 4 }],
    followUpQuestions: common(),
  },

  // --- More ENT ---
  {
    name: "sinus pressure",
    category: "ENT",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "ENT Specialist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "ringing in ears",
    category: "ENT",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "ENT Specialist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "throat swelling",
    category: "ENT",
    urgencyScore: 4,
    relatedSpecialties: [{ specialty: "ENT Specialist", weight: 4 }],
    followUpQuestions: common({
      key: "difficultyBreathing",
      question: "Is it hard to breathe or swallow right now?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 3,
    }),
  },
  {
    name: "loss of voice",
    category: "ENT",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "ENT Specialist", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- More Mental Health ---
  {
    name: "mood swings",
    category: "Mental Health",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Psychiatrist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "difficulty concentrating",
    category: "Mental Health",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Psychiatrist", weight: 2 }],
    followUpQuestions: common(),
  },
  {
    name: "panic attacks",
    category: "Mental Health",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Psychiatrist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "excessive daytime sleepiness",
    category: "Mental Health",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Psychiatrist", weight: 2 }],
    followUpQuestions: common(),
  },

  // --- More Urological ---
  {
    name: "difficulty urinating",
    category: "Urological",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Urologist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "testicular pain",
    category: "Urological",
    urgencyScore: 4,
    relatedSpecialties: [{ specialty: "Urologist", weight: 5 }],
    followUpQuestions: common(),
  },
  {
    name: "kidney pain",
    category: "Urological",
    urgencyScore: 3,
    relatedSpecialties: [{ specialty: "Urologist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "urinary incontinence",
    category: "Urological",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Urologist", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- More Eye ---
  {
    name: "dry eyes",
    category: "Eye",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Ophthalmologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "sensitivity to light",
    category: "Eye",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Ophthalmologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "double vision",
    category: "Eye",
    urgencyScore: 3,
    relatedSpecialties: [
      { specialty: "Ophthalmologist", weight: 3 },
      { specialty: "Neurologist", weight: 3 },
    ],
    followUpQuestions: common(),
  },
  {
    name: "eye discharge",
    category: "Eye",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Ophthalmologist", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- More Women's Health ---
  {
    name: "breast pain",
    category: "Women's Health",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Gynecologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "vaginal discharge",
    category: "Women's Health",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Gynecologist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "morning sickness",
    category: "Women's Health",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Gynecologist", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- Explicitly missing, commonly searched terms ---
  {
    name: "stomach pain",
    category: "Digestive",
    urgencyScore: 3,
    relatedSpecialties: [
      { specialty: "Gastroenterologist", weight: 4 },
      { specialty: "General Physician", weight: 1 },
    ],
    followUpQuestions: common({
      key: "bloodInStoolOrVomit",
      question: "Have you noticed blood in your vomit or stool?",
      type: "boolean",
      escalateOn: "true",
      escalateBy: 3,
    }),
    commonCauses: ["Indigestion or gas", "Food intolerance", "Gastritis", "Infection (viral or bacterial)", "Stress-related digestive upset"],
  },
  {
    name: "stomach ache",
    category: "Digestive",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "indigestion",
    category: "Digestive",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "gas pain",
    category: "Digestive",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 2 }],
    followUpQuestions: common(),
  },
  {
    name: "stomach cramps",
    category: "Digestive",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Gastroenterologist", weight: 3 }],
    followUpQuestions: common(),
  },

  // --- Dental (new specialty coverage) ---
  {
    name: "toothache",
    category: "Dental",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Dentist", weight: 5 }],
    followUpQuestions: common(),
  },
  {
    name: "tooth pain",
    category: "Dental",
    urgencyScore: 2,
    relatedSpecialties: [{ specialty: "Dentist", weight: 5 }],
    followUpQuestions: common(),
  },
  {
    name: "bleeding gums",
    category: "Dental",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Dentist", weight: 4 }],
    followUpQuestions: common(),
  },
  {
    name: "mouth ulcer",
    category: "Dental",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Dentist", weight: 3 }],
    followUpQuestions: common(),
  },
  {
    name: "jaw pain",
    category: "Dental",
    urgencyScore: 2,
    relatedSpecialties: [
      { specialty: "Dentist", weight: 3 },
      { specialty: "ENT Specialist", weight: 2 },
    ],
    followUpQuestions: common(),
  },
  {
    name: "sensitive teeth",
    category: "Dental",
    urgencyScore: 1,
    relatedSpecialties: [{ specialty: "Dentist", weight: 4 }],
    followUpQuestions: common(),
  },
];

const doctorsData = [
  { name: "Dr. Ayesha Khan", specialty: "General Physician", fee: 1500, experienceYears: 8, qualifications: ["MBBS"], phone: "+92-301-1000000", department: "General Physician Department, Shifa International Hospital", cnic: "42000-1000000-1", licenseNumber: "PMC-10000", graduationDegree: "MBBS", graduationInstitution: "Dow Medical College", specializationDegree: "FCPS", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Civil Hospital Karachi (2016-2019)", "Shifa International Hospital (2019-present)"] },
  { name: "Dr. Fahad Malik", specialty: "General Physician", fee: 1200, experienceYears: 5, qualifications: ["MBBS"], phone: "+92-314-1092173", department: "General Physician Department, Lady Reading Hospital Peshawar", cnic: "42013-1055321-2", licenseNumber: "PMC-10137", graduationDegree: "MBBS", graduationInstitution: "King Edward Medical University", specializationDegree: "FCPS", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Jinnah Postgraduate Medical Centre (2019-2022)", "Lady Reading Hospital Peshawar (2022-present)"] },
  { name: "Dr. Sadia Perveen", specialty: "General Physician", fee: 1800, experienceYears: 12, qualifications: ["MBBS"], phone: "+92-327-1184346", department: "General Physician Department, Mayo Hospital Lahore", cnic: "42026-1110642-3", licenseNumber: "PMC-10274", graduationDegree: "MBBS", graduationInstitution: "Aga Khan University", specializationDegree: "FCPS", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Aga Khan University Hospital (2012-2015)", "Mayo Hospital Lahore (2015-present)"] },
  { name: "Dr. Bilal Ahmed", specialty: "Cardiologist", fee: 3000, experienceYears: 12, qualifications: ["MBBS, FCPS (Cardiology)"], phone: "+92-330-1276519", department: "Cardiologist Department, Liaquat National Hospital", cnic: "42039-1165963-4", licenseNumber: "PMC-10411", graduationDegree: "MBBS", graduationInstitution: "Sindh Medical College", specializationDegree: "MBBS, FCPS (Cardiology)", specializationInstitution: "Royal College of Physicians, UK", workHistory: ["Shaukat Khanum Memorial Hospital (2012-2015)", "Liaquat National Hospital (2015-present)"] },
  { name: "Dr. Tariq Mehmood", specialty: "Cardiologist", fee: 3500, experienceYears: 16, qualifications: ["MBBS, FCPS (Cardiology)"], phone: "+92-343-1368692", department: "Cardiologist Department, Indus Hospital Karachi", cnic: "42052-1221284-5", licenseNumber: "PMC-10548", graduationDegree: "MBBS", graduationInstitution: "Allama Iqbal Medical College", specializationDegree: "MBBS, FCPS (Cardiology)", specializationInstitution: "American Board of Internal Medicine, USA", workHistory: ["Services Hospital Lahore (2008-2011)", "Indus Hospital Karachi (2011-present)"] },
  { name: "Dr. Sara Malik", specialty: "Dermatologist", fee: 2000, experienceYears: 6, qualifications: ["MBBS, FCPS (Dermatology)"], phone: "+92-306-1460865", department: "Dermatologist Department, PIMS Islamabad", cnic: "42065-1276605-6", licenseNumber: "PMC-10685", graduationDegree: "MBBS", graduationInstitution: "Fatima Jinnah Medical University", specializationDegree: "MBBS, FCPS (Dermatology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Shifa International Hospital (2018-2021)", "PIMS Islamabad (2021-present)"] },
  { name: "Dr. Wajiha Noor", specialty: "Dermatologist", fee: 2200, experienceYears: 9, qualifications: ["MBBS, FCPS (Dermatology)"], phone: "+92-319-1553038", department: "Dermatologist Department, Ghurki Trust Hospital", cnic: "42078-1331926-7", licenseNumber: "PMC-10822", graduationDegree: "MBBS", graduationInstitution: "Nishtar Medical University", specializationDegree: "MBBS, FCPS (Dermatology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Lady Reading Hospital Peshawar (2015-2018)", "Ghurki Trust Hospital (2018-present)"] },
  { name: "Dr. Usman Farooq", specialty: "Pediatrician", fee: 1800, experienceYears: 10, qualifications: ["MBBS, FCPS (Pediatrics)"], phone: "+92-322-1645211", department: "Pediatrician Department, Civil Hospital Karachi", cnic: "42091-1387247-8", licenseNumber: "PMC-10959", graduationDegree: "MBBS", graduationInstitution: "University of Health Sciences Lahore", specializationDegree: "MBBS, FCPS (Pediatrics)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Mayo Hospital Lahore (2014-2017)", "Civil Hospital Karachi (2017-present)"] },
  { name: "Dr. Mariam Yousuf", specialty: "Pediatrician", fee: 1600, experienceYears: 7, qualifications: ["MBBS, FCPS (Pediatrics)"], phone: "+92-335-1737384", department: "Pediatrician Department, Jinnah Postgraduate Medical Centre", cnic: "42104-1442568-9", licenseNumber: "PMC-11096", graduationDegree: "MBBS", graduationInstitution: "Rawalpindi Medical University", specializationDegree: "MBBS, FCPS (Pediatrics)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Liaquat National Hospital (2017-2020)", "Jinnah Postgraduate Medical Centre (2020-present)"] },
  { name: "Dr. Hina Riaz", specialty: "Psychiatrist", fee: 2500, experienceYears: 7, qualifications: ["MBBS, FCPS (Psychiatry)"], phone: "+92-348-1829557", department: "Psychiatrist Department, Aga Khan University Hospital", cnic: "42117-1497889-1", licenseNumber: "PMC-11233", graduationDegree: "MBBS", graduationInstitution: "Khyber Medical College", specializationDegree: "MBBS, FCPS (Psychiatry)", specializationInstitution: "Royal College of Physicians, UK", workHistory: ["Indus Hospital Karachi (2017-2020)", "Aga Khan University Hospital (2020-present)"] },
  { name: "Dr. Danish Alam", specialty: "Psychiatrist", fee: 2800, experienceYears: 11, qualifications: ["MBBS, FCPS (Psychiatry)"], phone: "+92-301-1921730", department: "Psychiatrist Department, Shaukat Khanum Memorial Hospital", cnic: "42130-1553210-2", licenseNumber: "PMC-11370", graduationDegree: "MBBS", graduationInstitution: "Liaquat University of Medical Sciences", specializationDegree: "MBBS, FCPS (Psychiatry)", specializationInstitution: "American Board of Internal Medicine, USA", workHistory: ["PIMS Islamabad (2013-2016)", "Shaukat Khanum Memorial Hospital (2016-present)"] },
  { name: "Dr. Kamran Sheikh", specialty: "Pulmonologist", fee: 2200, experienceYears: 9, qualifications: ["MBBS, FCPS (Pulmonology)"], phone: "+92-314-2013903", department: "Pulmonologist Department, Services Hospital Lahore", cnic: "42143-1608531-3", licenseNumber: "PMC-11507", graduationDegree: "MBBS", graduationInstitution: "Bahauddin Zakariya University", specializationDegree: "MBBS, FCPS (Pulmonology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Ghurki Trust Hospital (2015-2018)", "Services Hospital Lahore (2018-present)"] },
  { name: "Dr. Rimsha Javed", specialty: "Pulmonologist", fee: 2400, experienceYears: 8, qualifications: ["MBBS, FCPS (Pulmonology)"], phone: "+92-327-2106076", department: "Pulmonologist Department, Shifa International Hospital", cnic: "42156-1663852-4", licenseNumber: "PMC-11644", graduationDegree: "MBBS", graduationInstitution: "Ziauddin Medical University", specializationDegree: "MBBS, FCPS (Pulmonology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Civil Hospital Karachi (2016-2019)", "Shifa International Hospital (2019-present)"] },
  { name: "Dr. Nadia Iqbal", specialty: "Gastroenterologist", fee: 2400, experienceYears: 11, qualifications: ["MBBS, FCPS (Gastroenterology)"], phone: "+92-330-2198249", department: "Gastroenterologist Department, Lady Reading Hospital Peshawar", cnic: "42169-1719173-5", licenseNumber: "PMC-11781", graduationDegree: "MBBS", graduationInstitution: "Punjab Medical College", specializationDegree: "MBBS, FCPS (Gastroenterology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Jinnah Postgraduate Medical Centre (2013-2016)", "Lady Reading Hospital Peshawar (2016-present)"] },
  { name: "Dr. Asad Qureshi", specialty: "Gastroenterologist", fee: 2600, experienceYears: 13, qualifications: ["MBBS, FCPS (Gastroenterology)"], phone: "+92-343-2290422", department: "Gastroenterologist Department, Mayo Hospital Lahore", cnic: "42182-1774494-6", licenseNumber: "PMC-11918", graduationDegree: "MBBS", graduationInstitution: "CMH Lahore Medical College", specializationDegree: "MBBS, FCPS (Gastroenterology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Aga Khan University Hospital (2011-2014)", "Mayo Hospital Lahore (2014-present)"] },
  { name: "Dr. Faisal Rauf", specialty: "Neurologist", fee: 3200, experienceYears: 14, qualifications: ["MBBS, FCPS (Neurology)"], phone: "+92-306-2382595", department: "Neurologist Department, Liaquat National Hospital", cnic: "42195-1829815-7", licenseNumber: "PMC-12055", graduationDegree: "MBBS", graduationInstitution: "Services Institute of Medical Sciences", specializationDegree: "MBBS, FCPS (Neurology)", specializationInstitution: "Royal College of Physicians, UK", workHistory: ["Shaukat Khanum Memorial Hospital (2010-2013)", "Liaquat National Hospital (2013-present)"] },
  { name: "Dr. Komal Zafar", specialty: "Neurologist", fee: 3000, experienceYears: 10, qualifications: ["MBBS, FCPS (Neurology)"], phone: "+92-319-2474768", department: "Neurologist Department, Indus Hospital Karachi", cnic: "42208-1885136-8", licenseNumber: "PMC-12192", graduationDegree: "MBBS", graduationInstitution: "Dow Medical College", specializationDegree: "MBBS, FCPS (Neurology)", specializationInstitution: "American Board of Internal Medicine, USA", workHistory: ["Services Hospital Lahore (2014-2017)", "Indus Hospital Karachi (2017-present)"] },
  { name: "Dr. Zainab Aslam", specialty: "Orthopedic", fee: 2000, experienceYears: 8, qualifications: ["MBBS, FCPS (Orthopedic Surgery)"], phone: "+92-322-2566941", department: "Orthopedic Department, PIMS Islamabad", cnic: "42221-1940457-9", licenseNumber: "PMC-12329", graduationDegree: "MBBS", graduationInstitution: "King Edward Medical University", specializationDegree: "MBBS, FCPS (Orthopedic Surgery)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Shifa International Hospital (2016-2019)", "PIMS Islamabad (2019-present)"] },
  { name: "Dr. Hamza Tariq", specialty: "Orthopedic", fee: 2200, experienceYears: 10, qualifications: ["MBBS, FCPS (Orthopedic Surgery)"], phone: "+92-335-2659114", department: "Orthopedic Department, Ghurki Trust Hospital", cnic: "42234-1995778-1", licenseNumber: "PMC-12466", graduationDegree: "MBBS", graduationInstitution: "Aga Khan University", specializationDegree: "MBBS, FCPS (Orthopedic Surgery)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Lady Reading Hospital Peshawar (2014-2017)", "Ghurki Trust Hospital (2017-present)"] },
  { name: "Dr. Omar Siddiqui", specialty: "ENT Specialist", fee: 1900, experienceYears: 7, qualifications: ["MBBS, FCPS (ENT)"], phone: "+92-348-2751287", department: "ENT Specialist Department, Civil Hospital Karachi", cnic: "42247-2051099-2", licenseNumber: "PMC-12603", graduationDegree: "MBBS", graduationInstitution: "Sindh Medical College", specializationDegree: "MBBS, FCPS (ENT)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Mayo Hospital Lahore (2017-2020)", "Civil Hospital Karachi (2020-present)"] },
  { name: "Dr. Iqra Shahid", specialty: "ENT Specialist", fee: 1800, experienceYears: 6, qualifications: ["MBBS, FCPS (ENT)"], phone: "+92-301-2843460", department: "ENT Specialist Department, Jinnah Postgraduate Medical Centre", cnic: "42260-2106420-3", licenseNumber: "PMC-12740", graduationDegree: "MBBS", graduationInstitution: "Allama Iqbal Medical College", specializationDegree: "MBBS, FCPS (ENT)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Liaquat National Hospital (2018-2021)", "Jinnah Postgraduate Medical Centre (2021-present)"] },
  { name: "Dr. Mahnoor Tariq", specialty: "Gynecologist", fee: 2300, experienceYears: 10, qualifications: ["MBBS, FCPS (Gynecology & Obstetrics)"], phone: "+92-314-2935633", department: "Gynecologist Department, Aga Khan University Hospital", cnic: "42273-2161741-4", licenseNumber: "PMC-12877", graduationDegree: "MBBS", graduationInstitution: "Fatima Jinnah Medical University", specializationDegree: "MBBS, FCPS (Gynecology & Obstetrics)", specializationInstitution: "Royal College of Physicians, UK", workHistory: ["Indus Hospital Karachi (2014-2017)", "Aga Khan University Hospital (2017-present)"] },
  { name: "Dr. Sidra Waheed", specialty: "Gynecologist", fee: 2500, experienceYears: 13, qualifications: ["MBBS, FCPS (Gynecology & Obstetrics)"], phone: "+92-327-3027806", department: "Gynecologist Department, Shaukat Khanum Memorial Hospital", cnic: "42286-2217062-5", licenseNumber: "PMC-13014", graduationDegree: "MBBS", graduationInstitution: "Nishtar Medical University", specializationDegree: "MBBS, FCPS (Gynecology & Obstetrics)", specializationInstitution: "American Board of Internal Medicine, USA", workHistory: ["PIMS Islamabad (2011-2014)", "Shaukat Khanum Memorial Hospital (2014-present)"] },
  { name: "Dr. Adeel Nasir", specialty: "Urologist", fee: 2600, experienceYears: 9, qualifications: ["MBBS, FCPS (Urology)"], phone: "+92-330-3119979", department: "Urologist Department, Services Hospital Lahore", cnic: "42299-2272383-6", licenseNumber: "PMC-13151", graduationDegree: "MBBS", graduationInstitution: "University of Health Sciences Lahore", specializationDegree: "MBBS, FCPS (Urology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Ghurki Trust Hospital (2015-2018)", "Services Hospital Lahore (2018-present)"] },
  { name: "Dr. Junaid Aziz", specialty: "Urologist", fee: 2400, experienceYears: 8, qualifications: ["MBBS, FCPS (Urology)"], phone: "+92-343-3212152", department: "Urologist Department, Shifa International Hospital", cnic: "42312-2327704-7", licenseNumber: "PMC-13288", graduationDegree: "MBBS", graduationInstitution: "Rawalpindi Medical University", specializationDegree: "MBBS, FCPS (Urology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Civil Hospital Karachi (2016-2019)", "Shifa International Hospital (2019-present)"] },
  { name: "Dr. Rabia Chaudhry", specialty: "Ophthalmologist", fee: 2000, experienceYears: 6, qualifications: ["MBBS, FCPS (Ophthalmology)"], phone: "+92-306-3304325", department: "Ophthalmologist Department, Lady Reading Hospital Peshawar", cnic: "42325-2383025-8", licenseNumber: "PMC-13425", graduationDegree: "MBBS", graduationInstitution: "Khyber Medical College", specializationDegree: "MBBS, FCPS (Ophthalmology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Jinnah Postgraduate Medical Centre (2018-2021)", "Lady Reading Hospital Peshawar (2021-present)"] },
  { name: "Dr. Salman Idrees", specialty: "Ophthalmologist", fee: 2100, experienceYears: 9, qualifications: ["MBBS, FCPS (Ophthalmology)"], phone: "+92-319-3396498", department: "Ophthalmologist Department, Mayo Hospital Lahore", cnic: "42338-2438346-9", licenseNumber: "PMC-13562", graduationDegree: "MBBS", graduationInstitution: "Liaquat University of Medical Sciences", specializationDegree: "MBBS, FCPS (Ophthalmology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Aga Khan University Hospital (2015-2018)", "Mayo Hospital Lahore (2018-present)"] },
  { name: "Dr. Noreen Batool", specialty: "Dentist", fee: 1700, experienceYears: 8, qualifications: ["BDS"], phone: "+92-322-3488671", department: "Dentist Department, Liaquat National Hospital", cnic: "42351-2493667-1", licenseNumber: "PMC-13699", graduationDegree: "MBBS", graduationInstitution: "Bahauddin Zakariya University", specializationDegree: "BDS", specializationInstitution: "Royal College of Physicians, UK", workHistory: ["Shaukat Khanum Memorial Hospital (2016-2019)", "Liaquat National Hospital (2019-present)"] },
  { name: "Dr. Haris Sultan", specialty: "Dentist", fee: 1900, experienceYears: 11, qualifications: ["BDS"], phone: "+92-335-3580844", department: "Dentist Department, Indus Hospital Karachi", cnic: "42364-2548988-2", licenseNumber: "PMC-13836", graduationDegree: "MBBS", graduationInstitution: "Ziauddin Medical University", specializationDegree: "BDS", specializationInstitution: "American Board of Internal Medicine, USA", workHistory: ["Services Hospital Lahore (2013-2016)", "Indus Hospital Karachi (2016-present)"] },
  { name: "Dr. Zoya Naeem", specialty: "Dentist", fee: 1600, experienceYears: 5, qualifications: ["BDS"], phone: "+92-348-3673017", department: "Dentist Department, PIMS Islamabad", cnic: "42377-2604309-3", licenseNumber: "PMC-13973", graduationDegree: "MBBS", graduationInstitution: "Punjab Medical College", specializationDegree: "BDS", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Shifa International Hospital (2019-2022)", "PIMS Islamabad (2022-present)"] },
  { name: "Dr. Farah Siddiqa", specialty: "Obstetrician (OB-GYN)", fee: 2600, experienceYears: 11, qualifications: ["MBBS", "FCPS (Obstetrics & Gynecology)"], phone: "+92-301-3765190", department: "Obstetrician (OB-GYN) Department, Ghurki Trust Hospital", cnic: "42390-2659630-4", licenseNumber: "PMC-14110", graduationDegree: "MBBS", graduationInstitution: "CMH Lahore Medical College", specializationDegree: "FCPS (Obstetrics & Gynecology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Lady Reading Hospital Peshawar (2013-2016)", "Ghurki Trust Hospital (2016-present)"] },
  { name: "Dr. Naveed Chaudhry", specialty: "Obstetrician (OB-GYN)", fee: 2400, experienceYears: 9, qualifications: ["MBBS", "FCPS (Obstetrics & Gynecology)"], phone: "+92-314-3857363", department: "Obstetrician (OB-GYN) Department, Civil Hospital Karachi", cnic: "42403-2714951-5", licenseNumber: "PMC-14247", graduationDegree: "MBBS", graduationInstitution: "Services Institute of Medical Sciences", specializationDegree: "FCPS (Obstetrics & Gynecology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Mayo Hospital Lahore (2015-2018)", "Civil Hospital Karachi (2018-present)"] },
  { name: "Dr. Waqas Anjum", specialty: "Nephrologist", fee: 2800, experienceYears: 13, qualifications: ["MBBS", "FCPS (Nephrology)"], phone: "+92-327-3949536", department: "Nephrologist Department, Jinnah Postgraduate Medical Centre", cnic: "42416-2770272-6", licenseNumber: "PMC-14384", graduationDegree: "MBBS", graduationInstitution: "Dow Medical College", specializationDegree: "FCPS (Nephrology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Liaquat National Hospital (2011-2014)", "Jinnah Postgraduate Medical Centre (2014-present)"] },
  { name: "Dr. Sana Basit", specialty: "Nephrologist", fee: 2700, experienceYears: 10, qualifications: ["MBBS", "FCPS (Nephrology)"], phone: "+92-330-4041709", department: "Nephrologist Department, Aga Khan University Hospital", cnic: "42429-2825593-7", licenseNumber: "PMC-14521", graduationDegree: "MBBS", graduationInstitution: "King Edward Medical University", specializationDegree: "FCPS (Nephrology)", specializationInstitution: "Royal College of Physicians, UK", workHistory: ["Indus Hospital Karachi (2014-2017)", "Aga Khan University Hospital (2017-present)"] },
  { name: "Dr. Imran Haider", specialty: "Oncologist", fee: 3800, experienceYears: 15, qualifications: ["MBBS", "FCPS (Oncology)"], phone: "+92-343-4133882", department: "Oncologist Department, Shaukat Khanum Memorial Hospital", cnic: "42442-2880914-8", licenseNumber: "PMC-14658", graduationDegree: "MBBS", graduationInstitution: "Aga Khan University", specializationDegree: "FCPS (Oncology)", specializationInstitution: "American Board of Internal Medicine, USA", workHistory: ["PIMS Islamabad (2009-2012)", "Shaukat Khanum Memorial Hospital (2012-present)"] },
  { name: "Dr. Rabia Hameed", specialty: "Oncologist", fee: 3600, experienceYears: 12, qualifications: ["MBBS", "FCPS (Oncology)"], phone: "+92-306-4226055", department: "Oncologist Department, Services Hospital Lahore", cnic: "42455-2936235-9", licenseNumber: "PMC-14795", graduationDegree: "MBBS", graduationInstitution: "Sindh Medical College", specializationDegree: "FCPS (Oncology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Ghurki Trust Hospital (2012-2015)", "Services Hospital Lahore (2015-present)"] },
  { name: "Dr. Bushra Aftab", specialty: "Endocrinologist", fee: 2500, experienceYears: 9, qualifications: ["MBBS", "FCPS (Endocrinology)"], phone: "+92-319-4318228", department: "Endocrinologist Department, Shifa International Hospital", cnic: "42468-2991556-1", licenseNumber: "PMC-14932", graduationDegree: "MBBS", graduationInstitution: "Allama Iqbal Medical College", specializationDegree: "FCPS (Endocrinology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Civil Hospital Karachi (2015-2018)", "Shifa International Hospital (2018-present)"] },
  { name: "Dr. Zeeshan Baig", specialty: "Endocrinologist", fee: 2600, experienceYears: 11, qualifications: ["MBBS", "FCPS (Endocrinology)"], phone: "+92-322-4410401", department: "Endocrinologist Department, Lady Reading Hospital Peshawar", cnic: "42481-3046877-2", licenseNumber: "PMC-15069", graduationDegree: "MBBS", graduationInstitution: "Fatima Jinnah Medical University", specializationDegree: "FCPS (Endocrinology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Jinnah Postgraduate Medical Centre (2013-2016)", "Lady Reading Hospital Peshawar (2016-present)"] },
  { name: "Dr. Amina Yaqoob", specialty: "Hematologist", fee: 2900, experienceYears: 10, qualifications: ["MBBS", "FCPS (Hematology)"], phone: "+92-335-4502574", department: "Hematologist Department, Mayo Hospital Lahore", cnic: "42494-3102198-3", licenseNumber: "PMC-15206", graduationDegree: "MBBS", graduationInstitution: "Nishtar Medical University", specializationDegree: "FCPS (Hematology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Aga Khan University Hospital (2014-2017)", "Mayo Hospital Lahore (2017-present)"] },
  { name: "Dr. Tahir Mahmood", specialty: "Hematologist", fee: 2800, experienceYears: 8, qualifications: ["MBBS", "FCPS (Hematology)"], phone: "+92-348-4594747", department: "Hematologist Department, Liaquat National Hospital", cnic: "42507-3157519-4", licenseNumber: "PMC-15343", graduationDegree: "MBBS", graduationInstitution: "University of Health Sciences Lahore", specializationDegree: "FCPS (Hematology)", specializationInstitution: "Royal College of Physicians, UK", workHistory: ["Shaukat Khanum Memorial Hospital (2016-2019)", "Liaquat National Hospital (2019-present)"] },
  { name: "Dr. Sobia Anwar", specialty: "Immunologist", fee: 2700, experienceYears: 9, qualifications: ["MBBS", "FCPS (Immunology)"], phone: "+92-301-4686920", department: "Immunologist Department, Indus Hospital Karachi", cnic: "42520-3212840-5", licenseNumber: "PMC-15480", graduationDegree: "MBBS", graduationInstitution: "Rawalpindi Medical University", specializationDegree: "FCPS (Immunology)", specializationInstitution: "American Board of Internal Medicine, USA", workHistory: ["Services Hospital Lahore (2015-2018)", "Indus Hospital Karachi (2018-present)"] },
  { name: "Dr. Kashif Latif", specialty: "Immunologist", fee: 2600, experienceYears: 7, qualifications: ["MBBS", "FCPS (Immunology)"], phone: "+92-314-4779093", department: "Immunologist Department, PIMS Islamabad", cnic: "42533-3268161-6", licenseNumber: "PMC-15617", graduationDegree: "MBBS", graduationInstitution: "Khyber Medical College", specializationDegree: "FCPS (Immunology)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Shifa International Hospital (2017-2020)", "PIMS Islamabad (2020-present)"] },
  { name: "Dr. Nargis Fatima", specialty: "Geriatrician", fee: 2200, experienceYears: 12, qualifications: ["MBBS", "FCPS (Geriatric Medicine)"], phone: "+92-327-4871266", department: "Geriatrician Department, Ghurki Trust Hospital", cnic: "42546-3323482-7", licenseNumber: "PMC-15754", graduationDegree: "MBBS", graduationInstitution: "Liaquat University of Medical Sciences", specializationDegree: "FCPS (Geriatric Medicine)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Lady Reading Hospital Peshawar (2012-2015)", "Ghurki Trust Hospital (2015-present)"] },
  { name: "Dr. Aslam Pervez", specialty: "Geriatrician", fee: 2100, experienceYears: 14, qualifications: ["MBBS", "FCPS (Geriatric Medicine)"], phone: "+92-330-4963439", department: "Geriatrician Department, Civil Hospital Karachi", cnic: "42559-3378803-8", licenseNumber: "PMC-15891", graduationDegree: "MBBS", graduationInstitution: "Bahauddin Zakariya University", specializationDegree: "FCPS (Geriatric Medicine)", specializationInstitution: "College of Physicians and Surgeons Pakistan (CPSP)", workHistory: ["Mayo Hospital Lahore (2010-2013)", "Civil Hospital Karachi (2013-present)"] },
];

const defaultAvailability = [
  { day: "Mon", startTime: "09:00", endTime: "13:00", slotDurationMinutes: 30 },
  { day: "Wed", startTime: "14:00", endTime: "18:00", slotDurationMinutes: 30 },
  { day: "Fri", startTime: "09:00", endTime: "13:00", slotDurationMinutes: 30 },
];

const illnessesData = [
  {
    name: "COVID-19",
    category: "Viral",
    spreadStatus: "endemic",
    demographic: "general",
    weatherSensitive: true,
    description:
      "A contagious respiratory viral infection. Commonly causes fever, cough, fatigue, and a distinctive loss of smell or taste. Most cases are mild, but breathing difficulty warrants prompt medical attention. Informational only — testing is the only way to confirm.",
    symptomKeywords: ["fever", "cough", "shortness of breath", "loss of smell or taste", "sore throat", "fatigue", "body pain", "headache"],
    keySymptoms: ["loss of smell or taste", "shortness of breath"],
    generalInfo:
      "Spreads mainly through respiratory droplets in close contact with an infected person. Most people recover at home within 1-2 weeks with rest, fluids, and fever/pain relief as needed. Older adults and people with existing health conditions are at higher risk of complications and should consult a doctor early. Vaccines and antiviral treatments are available in most areas — ask a doctor about eligibility.",
    precautions: [
      "Avoid going outside unless necessary while symptomatic",
      "Keep at least one arm's length (around 1 metre) distance from others",
      "Wear a well-fitted mask around other people, especially indoors",
      "Wash hands frequently with soap for at least 20 seconds",
      "Isolate in a separate room from other household members if possible",
      "Avoid crowded, poorly ventilated indoor spaces",
    ],
    avoidActions: [
      "Don't go to work, school, or crowded gatherings while symptomatic",
      "Don't share utensils, towels, or bedding with others in the household",
      "Don't stop isolating just because fever breaks — follow the full recommended isolation period",
    ],
    homeCareTips: [
      "Rest and stay well hydrated",
      "Steam inhalation 2-3 times a day can ease nasal/chest congestion",
      "Warm salt-water gargles for a sore throat",
      "Paracetamol for fever/body aches as directed on the label",
      "Monitor oxygen levels with a pulse oximeter if available",
    ],
    whenToSeeADoctor: [
      "Difficulty breathing or shortness of breath at rest",
      "Oxygen saturation below 94%",
      "Chest pain or pressure",
      "Symptoms lasting more than 10 days without improvement",
      "Confusion or bluish lips/face",
    ],
  },
  {
    name: "Common Cold",
    category: "Viral",
    spreadStatus: "seasonal",
    demographic: "general",
    weatherSensitive: true,
    description:
      "A mild, self-limiting viral infection of the nose and throat. Usually resolves on its own within a week with rest and fluids. Informational only.",
    symptomKeywords: ["sneezing", "nasal congestion", "sore throat", "cough", "fever", "headache"],
    keySymptoms: ["sneezing", "nasal congestion"],
    generalInfo:
      "Spreads through respiratory droplets and contaminated surfaces. There's no cure — treatment focuses on rest, fluids, and symptom relief. Symptoms typically peak within 2-3 days and clear up within a week to ten days on their own.",
    precautions: [
      "Avoid close contact with people who are sneezing/coughing",
      "Wash hands often, especially before touching your face",
      "Avoid sudden hot-to-cold or AC-to-outdoor transitions",
      "Cover your mouth/nose when coughing or sneezing",
    ],
    homeCareTips: [
      "Steam inhalation to relieve a blocked nose",
      "Warm fluids like soup or tea with honey and ginger",
      "Rest and adequate sleep",
      "Saline nasal rinses for congestion",
    ],
    whenToSeeADoctor: [
      "Symptoms lasting beyond 10 days",
      "High fever above 102°F (39°C)",
      "Ear pain or sinus pain that doesn't improve",
    ],
  },
  {
    name: "Influenza (Flu)",
    category: "Viral",
    spreadStatus: "seasonal",
    demographic: "general",
    weatherSensitive: true,
    description:
      "A viral infection that tends to hit harder and faster than a common cold, often with body aches and chills alongside fever. Rest and fluids help; see a doctor if symptoms worsen. Informational only.",
    symptomKeywords: ["fever", "chills", "body pain", "muscle aches", "fatigue", "cough", "headache", "sore throat"],
    keySymptoms: ["chills", "muscle aches"],
    generalInfo:
      "Spreads through respiratory droplets, similar to a cold but usually more sudden and severe. Antiviral medication can shorten the illness if started early — see a doctor within the first 48 hours if symptoms are severe. Annual flu vaccination reduces risk. Cases typically rise in the cooler, drier months, when viruses survive longer in the air and people spend more time indoors together.",
    precautions: [
      "Get the annual flu vaccine if advised by your doctor",
      "Avoid going outside during peak illness unless necessary",
      "Keep at least one arm's length distance from unwell people",
      "Ventilate indoor rooms rather than staying sealed up with the AC/heater",
      "Avoid sharing cups, utensils, or towels with a sick person",
    ],
    avoidActions: [
      "Don't go to work/school while feverish — you're most contagious in the first few days",
      "Don't give aspirin to children or teenagers with flu-like illness",
      "Don't wait to seek care if a high-risk person (elderly, pregnant, chronic illness) has flu symptoms",
    ],
    homeCareTips: [
      "Rest — the body needs energy to fight the virus",
      "Steam inhalation for congestion and body-ache relief",
      "Warm fluids and electrolyte drinks",
      "Paracetamol for fever and aches as directed",
    ],
    whenToSeeADoctor: [
      "Difficulty breathing or chest pain",
      "Symptoms improve then suddenly worsen",
      "High-risk individuals (elderly, pregnant, chronic illness) with any flu symptoms",
    ],
  },
  {
    name: "Dengue Fever",
    category: "Vector-borne",
    spreadStatus: "seasonal",
    demographic: "general",
    weatherSensitive: true,
    description:
      "A mosquito-borne viral infection common in Pakistan during monsoon season. Watch closely for warning signs like easy bruising or persistent vomiting — these need urgent medical attention. Informational only; a blood test is needed to confirm.",
    symptomKeywords: ["fever", "joint pain", "muscle aches", "skin rash", "headache", "nausea", "vomiting", "easy bruising"],
    keySymptoms: ["joint pain", "easy bruising"],
    generalInfo:
      "Spread by the bite of an infected Aedes mosquito, most active during and after monsoon season and in warm, humid weather when standing water lets mosquitoes breed. There is no specific antiviral treatment — care focuses on fluids, rest, and monitoring for warning signs. Most people recover within 1-2 weeks; hospitalization is sometimes needed to monitor platelet levels, which a doctor will check via blood tests.",
    precautions: [
      "Use mosquito repellent, especially at dawn and dusk",
      "Sleep under a mosquito net or in a screened room",
      "Remove standing water around the house (flower pots, coolers, tyres)",
      "Wear long sleeves/trousers in mosquito-prone areas",
      "Avoid aspirin/ibuprofen for fever — they can increase bleeding risk; use paracetamol instead unless a doctor says otherwise",
    ],
    avoidActions: [
      "Don't take aspirin or ibuprofen for the fever — they raise bleeding risk",
      "Don't ignore warning signs like severe stomach pain or persistent vomiting",
      "Don't wait to seek care if bleeding or restlessness develops",
    ],
    homeCareTips: [
      "Drink plenty of fluids — coconut water and ORS help maintain hydration",
      "Rest as much as possible",
      "Monitor for warning signs daily (bleeding gums, severe stomach pain, persistent vomiting)",
    ],
    whenToSeeADoctor: [
      "Severe abdominal pain or persistent vomiting",
      "Bleeding from gums or nose, or blood in vomit/stool",
      "Sudden drop in temperature after several days of fever with weakness",
      "Restlessness or difficulty breathing",
    ],
  },
  {
    name: "Typhoid Fever",
    category: "Bacterial",
    spreadStatus: "outbreak-prone",
    demographic: "general",
    description:
      "A bacterial infection usually spread through contaminated food or water, common in areas with unsafe drinking water. Requires antibiotic treatment confirmed by a blood test — please see a doctor rather than self-treating. Informational only.",
    symptomKeywords: ["fever", "stomach pain", "loss of appetite", "headache", "malaise", "constipation", "diarrhea"],
    keySymptoms: ["stomach pain", "loss of appetite"],
    generalInfo:
      "Spreads through food or water contaminated by an infected person, often linked to poor sanitation. Treated with a course of antibiotics prescribed by a doctor after a blood test confirms it — untreated typhoid can worsen over several weeks, so timely treatment matters.",
    precautions: [
      "Drink only boiled or properly filtered/bottled water",
      "Avoid raw or street food from questionable hygiene sources",
      "Wash hands with soap before eating and after using the toilet",
      "Get vaccinated if travelling to or living in high-risk areas",
    ],
    homeCareTips: [
      "Eat light, easily digestible food (khichdi, boiled vegetables)",
      "Stay hydrated with ORS or boiled water",
      "Complete the full antibiotic course exactly as prescribed",
    ],
    whenToSeeADoctor: [
      "Fever persisting more than 3 days",
      "Severe abdominal pain or rigidity",
      "Any confusion, severe weakness, or reduced consciousness",
    ],
  },
  {
    name: "Food Poisoning",
    category: "Bacterial",
    spreadStatus: "rare",
    demographic: "general",
    description:
      "Usually caused by contaminated food, leading to sudden digestive upset that typically resolves within 24-48 hours with fluids and rest. Seek care if you can't keep fluids down or see blood. Informational only.",
    symptomKeywords: ["nausea", "vomiting", "diarrhea", "stomach cramps", "stomach pain", "fever"],
    keySymptoms: ["vomiting", "diarrhea"],
    generalInfo:
      "Caused by eating food contaminated with bacteria, viruses, or toxins. Most cases resolve on their own within a day or two with fluids and rest. Seek care if you can't keep fluids down, have a high fever, or see blood — this can point to something more serious needing treatment.",
    precautions: [
      "Check food is properly cooked and stored at the right temperature",
      "Avoid food that has been left out for long periods, especially in hot weather",
      "Wash fruits and vegetables thoroughly before eating",
    ],
    homeCareTips: [
      "Sip small amounts of ORS or clear fluids frequently",
      "Rest the stomach — avoid heavy/oily food until symptoms settle",
      "Reintroduce bland food (rice, toast, bananas) gradually",
    ],
    whenToSeeADoctor: [
      "Unable to keep any fluids down for more than a few hours",
      "Blood in vomit or stool",
      "Signs of dehydration (very dark urine, dizziness, dry mouth)",
    ],
  },
  {
    name: "Malaria",
    category: "Vector-borne",
    spreadStatus: "seasonal",
    demographic: "general",
    weatherSensitive: true,
    description:
      "A mosquito-borne parasitic infection causing cyclical fever with chills and sweating. Common in humid regions of Pakistan. Requires a blood test to confirm and prompt antimalarial treatment. Informational only.",
    symptomKeywords: ["fever", "chills", "headache", "muscle aches", "nausea", "excessive sweating"],
    keySymptoms: ["chills", "excessive sweating"],
    generalInfo:
      "Spread by the bite of an infected Anopheles mosquito, most common in humid, low-lying areas and warmer months when mosquito breeding increases. Diagnosed via a blood test and treated with prescription antimalarial medication — early treatment is important, so don't delay seeing a doctor if you've been in a malaria-prone area with these symptoms.",
    precautions: [
      "Use mosquito nets and repellents, particularly after dusk",
      "Eliminate stagnant water near the home",
      "Take preventive antimalarial medication if advised before travelling to a high-risk area",
    ],
    homeCareTips: [
      "Rest and stay hydrated between fever episodes",
      "Take prescribed antimalarial medication exactly as directed, completing the full course",
    ],
    whenToSeeADoctor: [
      "Any cyclical fever with chills after visiting a malaria-prone area",
      "Confusion, seizures, or difficulty breathing (can signal severe malaria)",
    ],
  },
  {
    name: "Gastroenteritis",
    category: "Viral",
    spreadStatus: "rare",
    demographic: "general",
    description:
      "Inflammation of the stomach and intestines, often called 'stomach flu,' usually viral and resolves within a few days with hydration. Informational only.",
    symptomKeywords: ["diarrhea", "vomiting", "stomach cramps", "nausea", "fever", "bloating"],
    keySymptoms: ["diarrhea", "stomach cramps"],
    generalInfo:
      "Usually spreads through contaminated food/water or close contact with an infected person. Most cases are viral and resolve within 2-3 days with hydration; bacterial cases may need antibiotics prescribed by a doctor. Watch for signs of dehydration, especially in children.",
    precautions: [
      "Wash hands thoroughly, especially around infected household members",
      "Avoid preparing food for others while symptomatic",
      "Disinfect shared bathroom surfaces regularly during an outbreak at home",
    ],
    homeCareTips: [
      "ORS or clear fluids in small, frequent sips",
      "Bland diet once vomiting settles (rice, banana, toast)",
      "Rest until symptoms fully resolve",
    ],
    whenToSeeADoctor: [
      "Signs of dehydration, especially in young children or the elderly",
      "High fever or blood in stool",
      "Symptoms lasting more than a week",
    ],
  },
  {
    name: "Migraine",
    category: "Neurological",
    demographic: "general",
    lifestyleFactors: [
      "Chronic stress and irregular sleep schedules are common modern-day triggers",
      "Long hours of screen time and poor posture can contribute to tension-linked headaches",
      "Skipping meals or dehydration can also trigger episodes",
    ],
    description:
      "A neurological condition causing intense, often one-sided headaches, sometimes with light sensitivity or nausea. Not contagious. A doctor can help identify triggers and treatment. Informational only.",
    symptomKeywords: ["headache", "nausea", "sensitivity to light", "vomiting", "dizziness"],
    keySymptoms: ["headache", "sensitivity to light"],
    generalInfo:
      "Not contagious — often linked to individual triggers like stress, certain foods, sleep changes, or hormonal shifts. A doctor can help identify your specific triggers and recommend preventive or acute treatment options.",
    precautions: [
      "Maintain a regular sleep schedule",
      "Stay hydrated and avoid skipping meals",
      "Identify and avoid personal triggers (certain foods, bright light, strong smells)",
    ],
    avoidActions: [
      "Don't overuse painkillers — frequent use can lead to rebound headaches",
      "Don't ignore a sudden, unusually severe headache unlike your usual pattern — get it checked",
      "Don't skip meals or sleep if you know these are personal triggers",
    ],
    homeCareTips: [
      "Rest in a dark, quiet room during an episode",
      "Cold compress on the forehead",
      "Over-the-counter pain relief as directed if the doctor has approved it for you",
    ],
    whenToSeeADoctor: [
      "Sudden, 'worst headache of your life'",
      "Headache with fever, stiff neck, confusion, or vision loss",
      "Frequent migraines interfering with daily life",
    ],
  },
  {
    name: "Allergic Reaction",
    category: "Other",
    demographic: "general",
    description:
      "An immune response to a trigger (food, medication, insect bite, etc.) ranging from mild skin irritation to a medical emergency. Any throat swelling or breathing difficulty needs immediate care. Informational only.",
    symptomKeywords: ["hives", "itching", "skin rash", "swelling in face", "throat swelling", "sneezing"],
    keySymptoms: ["hives", "swelling in face"],
    generalInfo:
      "Occurs when the immune system overreacts to a trigger such as food, medication, or an insect sting. Mild reactions often settle with antihistamines; any swelling of the face/throat or difficulty breathing is a medical emergency requiring immediate care.",
    precautions: [
      "Know and avoid your specific allergy triggers",
      "Check food labels carefully if you have a known food allergy",
      "Carry prescribed emergency medication (e.g. an epinephrine auto-injector) if a doctor has advised it",
    ],
    homeCareTips: [
      "Antihistamines for mild itching/hives if previously advised by a doctor",
      "Cool compress on itchy skin",
    ],
    whenToSeeADoctor: [
      "Any swelling of the face, lips, tongue, or throat",
      "Difficulty breathing or wheezing",
      "Dizziness or fainting after exposure to a known trigger — this is an emergency",
    ],
  },

  // ---- Disease library: Women ----
  {
    name: "PCOS (Polycystic Ovary Syndrome)",
    category: "Hormonal",
    demographic: "women",
    symptomKeywords: ["irregular periods", "acne", "weight gain", "excess hair growth", "hair thinning"],
    keySymptoms: ["irregular periods"],
    description:
      "A common hormonal condition affecting how the ovaries work, often causing irregular periods, acne, and weight changes. Manageable with lifestyle changes and medical treatment. Informational only — a doctor can confirm via examination and tests.",
    generalInfo:
      "PCOS involves a hormonal imbalance that can affect ovulation. It's one of the most common reproductive health conditions and is increasingly diagnosed in recent years.",
    lifestyleFactors: [
      "Sedentary lifestyles with little physical movement are strongly linked to insulin resistance, a key driver of PCOS",
      "Diets high in processed/junk food and refined sugar can worsen insulin resistance and symptoms",
      "Chronic stress affects hormone regulation and can worsen cycle irregularity",
      "Poor sleep patterns are also associated with worsened hormonal balance",
    ],
    precautions: [
      "Aim for regular physical activity — even a daily walk helps insulin sensitivity",
      "Favour whole foods over processed/sugary foods",
      "Maintain a consistent sleep schedule",
      "Manage stress through activities you enjoy",
    ],
    avoidActions: [
      "Don't rely on extreme or crash diets — they tend to worsen hormonal balance long-term",
      "Don't ignore persistent irregular cycles for months hoping it resolves on its own",
      "Don't self-medicate with hormonal treatments without a doctor's guidance",
    ],
    homeCareTips: [
      "Track your cycle to share accurate patterns with your doctor",
      "Gradual, sustainable dietary changes rather than extreme diets",
    ],
    whenToSeeADoctor: [
      "Periods that are missed for several months or very irregular",
      "Difficulty conceiving",
      "Sudden or excessive hair growth/hair loss along with irregular cycles",
    ],
  },
  {
    name: "PCOD (Polycystic Ovarian Disease)",
    category: "Hormonal",
    demographic: "women",
    symptomKeywords: ["irregular periods", "pelvic pain", "weight gain", "acne"],
    keySymptoms: ["irregular periods"],
    description:
      "A condition where the ovaries produce multiple immature or partially mature eggs, often linked with lifestyle and hormonal factors. Generally milder than PCOS and often improves with lifestyle changes. Informational only.",
    generalInfo:
      "PCOD is often used interchangeably with PCOS in everyday conversation, though clinically PCOD is usually considered more manageable through diet and lifestyle changes alone.",
    lifestyleFactors: [
      "Lack of physical activity and prolonged sitting are commonly cited contributing factors",
      "High intake of processed and sugary foods",
      "Irregular sleep and high stress levels",
    ],
    precautions: [
      "Regular exercise — 30 minutes most days is a good general target",
      "Balanced diet with fibre, protein, and reduced refined sugar",
      "Maintain a healthy body weight where possible",
    ],
    homeCareTips: ["Cycle tracking", "Consistent daily routine to support hormonal balance"],
    whenToSeeADoctor: ["Persistent irregular cycles", "Difficulty conceiving", "Significant weight changes with symptoms"],
  },
  {
    name: "Uterine Fibroids",
    category: "Gynecological",
    demographic: "women",
    symptomKeywords: ["heavy periods", "pelvic pain", "pelvic pressure", "frequent urination"],
    keySymptoms: ["heavy periods"],
    description:
      "Non-cancerous growths in or around the uterus, common during reproductive years. Many cause no symptoms; others cause heavy periods or pelvic pressure. Informational only — diagnosis needs an ultrasound.",
    generalInfo:
      "The exact cause isn't fully understood, but hormones (oestrogen/progesterone) are thought to influence fibroid growth. They often shrink after menopause.",
    precautions: ["Routine gynecological check-ups can catch fibroids early", "Track and report unusually heavy or prolonged periods to a doctor"],
    homeCareTips: ["Iron-rich diet if periods are heavy, to help offset blood loss", "Warm compress for pelvic discomfort"],
    whenToSeeADoctor: [
      "Periods heavy enough to soak through pads/tampons hourly",
      "Pelvic pain or pressure affecting daily life",
      "Symptoms of anaemia (fatigue, paleness) alongside heavy periods",
    ],
  },
  {
    name: "Breast Cancer",
    category: "Oncology",
    demographic: "women",
    symptomKeywords: ["breast lump", "breast pain", "nipple discharge", "skin changes on breast"],
    keySymptoms: ["breast lump"],
    description:
      "A cancer that forms in breast tissue. Early detection through self-exams and screening significantly improves outcomes. Informational only — any lump needs prompt medical evaluation, not self-diagnosis.",
    generalInfo:
      "Risk factors include age, family history, and certain genetic and hormonal factors. Regular self-exams and, from the recommended age, mammograms help catch changes early — early-stage detection is strongly associated with better treatment outcomes.",
    precautions: [
      "Perform monthly breast self-exams to notice changes early",
      "Follow recommended mammogram screening schedules with your doctor from the appropriate age",
      "Know your family history and discuss it with a doctor",
    ],
    homeCareTips: [],
    whenToSeeADoctor: [
      "Any new lump or thickening in the breast or underarm",
      "Changes in breast size, shape, or skin texture",
      "Unusual nipple discharge or inversion",
    ],
  },

  // ---- Disease library: Men ----
  {
    name: "Benign Prostatic Hyperplasia (BPH)",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["frequent urination", "weak urine stream", "difficulty urinating", "nighttime urination"],
    keySymptoms: ["difficulty urinating"],
    description:
      "A non-cancerous enlargement of the prostate common in older men, causing urinary symptoms. Manageable with medication or procedures. Informational only.",
    generalInfo:
      "BPH becomes more common with age. It is not cancer, but symptoms can significantly affect quality of life and are worth discussing with a doctor rather than ignoring.",
    precautions: ["Limit fluids in the evening if nighttime urination is disruptive", "Regular check-ups after age 50, or earlier with a family history"],
    avoidActions: [
      "Don't ignore worsening urinary symptoms hoping they'll resolve on their own",
      "Don't take over-the-counter decongestants regularly if they worsen urinary retention",
      "Don't reduce fluids drastically without medical advice — dehydration has its own risks",
    ],
    homeCareTips: ["Reduce caffeine and alcohol, which can worsen urinary symptoms"],
    whenToSeeADoctor: [
      "Difficulty starting urination or a weak stream",
      "Waking multiple times a night to urinate",
      "Blood in urine — needs prompt evaluation",
    ],
  },
  {
    name: "Testicular Cancer",
    category: "Oncology",
    demographic: "men",
    symptomKeywords: ["testicular lump", "testicular pain", "testicular swelling"],
    keySymptoms: ["testicular lump"],
    description:
      "A cancer that develops in the testicles, most common in younger and middle-aged men. Highly treatable when caught early. Informational only — any lump needs prompt medical evaluation.",
    generalInfo:
      "Regular self-exams help men notice changes early. It's one of the more treatable cancers when detected in its early stages.",
    precautions: ["Perform periodic testicular self-exams", "Don't delay evaluation of any new lump or swelling out of embarrassment"],
    homeCareTips: [],
    whenToSeeADoctor: ["Any new lump, swelling, or heaviness in the testicle", "Persistent dull ache in the groin/lower abdomen"],
  },

  // ---- Disease library: General (all genders) ----
  {
    name: "Iron-Deficiency Anaemia",
    category: "Nutritional",
    demographic: "general",
    symptomKeywords: ["fatigue", "paleness", "dizziness", "shortness of breath", "brittle nails"],
    keySymptoms: ["fatigue", "paleness"],
    description:
      "A condition where the blood lacks enough healthy red blood cells due to insufficient iron. Very common, especially in women, and easily managed once identified. Informational only — a blood test confirms it.",
    generalInfo:
      "Iron deficiency is one of the most common nutritional deficiencies. It's more common in women due to menstrual blood loss, and rates have been linked to modern dietary and lifestyle patterns.",
    lifestyleFactors: [
      "Diets lower in iron-rich foods (red meat, leafy greens, legumes) and higher in processed food are a common modern contributor",
      "Heavy menstrual periods increase iron loss and requirements in women",
      "Busy schedules can lead to irregular, less nutritionally balanced meals",
    ],
    precautions: [
      "Include iron-rich foods regularly: red meat, spinach, lentils, dates",
      "Pair iron-rich food with vitamin C (like citrus) to improve absorption",
      "Limit tea/coffee right after meals, as they can reduce iron absorption",
    ],
    avoidActions: [
      "Don't take iron supplements without a doctor-confirmed diagnosis — excess iron can be harmful",
      "Don't have tea/coffee immediately with iron-rich meals — it reduces absorption",
      "Don't ignore ongoing fatigue and paleness as \"just being tired\"",
    ],
    homeCareTips: ["Iron supplements only if prescribed by a doctor after a blood test confirms deficiency"],
    whenToSeeADoctor: ["Persistent fatigue and paleness", "Heavy periods along with tiredness", "Shortness of breath with mild activity"],
  },
  {
    name: "Cancer (General Warning Signs)",
    category: "Oncology",
    demographic: "general",
    symptomKeywords: ["unexplained weight loss", "persistent fatigue", "unusual lump", "persistent pain"],
    keySymptoms: ["unexplained weight loss"],
    description:
      "An umbrella term for diseases involving abnormal cell growth that can spread to other parts of the body. Type, treatment, and outlook vary enormously by cancer type and stage. Informational only — this platform cannot diagnose any cancer.",
    generalInfo:
      "Early detection through regular check-ups and prompt attention to persistent, unexplained symptoms is one of the most important factors in successful treatment across nearly all cancer types.",
    precautions: [
      "Attend age-appropriate cancer screenings recommended by your doctor",
      "Avoid tobacco and limit alcohol",
      "Maintain a balanced diet and regular physical activity",
    ],
    homeCareTips: [],
    whenToSeeADoctor: [
      "Unexplained weight loss",
      "A new lump anywhere on the body",
      "Persistent pain, cough, or bleeding without an obvious cause",
    ],
  },
  {
    name: "Brain Tumor",
    category: "Neurological",
    demographic: "general",
    symptomKeywords: ["persistent headache", "vision changes", "seizures", "balance problems", "vomiting"],
    keySymptoms: ["persistent headache"],
    description:
      "An abnormal growth of cells in or near the brain, which can be non-cancerous (benign) or cancerous (malignant). Symptoms depend heavily on size and location. Informational only — needs imaging (MRI/CT) for diagnosis.",
    generalInfo:
      "Not all brain tumors are cancerous, and many are treatable, especially when found early through imaging after persistent symptoms.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: [
      "New, worsening headaches, especially with vomiting or occurring on waking",
      "New seizures",
      "Sudden vision, speech, balance, or personality changes",
    ],
  },
  {
    name: "Stroke / Paralysis",
    category: "Neurological",
    demographic: "general",
    symptomKeywords: ["facial drooping", "arm weakness", "slurred speech", "sudden numbness", "confusion"],
    keySymptoms: ["facial drooping", "slurred speech"],
    description:
      "Occurs when blood flow to part of the brain is interrupted, damaging brain tissue and potentially causing paralysis or loss of function. A medical emergency where every minute matters. Informational only.",
    generalInfo:
      "Remember the acronym F.A.S.T. — Face drooping, Arm weakness, Speech difficulty, Time to call emergency services. Rapid treatment substantially improves the chance of recovery.",
    precautions: [
      "Manage blood pressure, diabetes, and cholesterol with your doctor",
      "Avoid smoking",
      "Stay physically active and maintain a healthy weight",
    ],
    homeCareTips: [],
    whenToSeeADoctor: [
      "Sudden facial drooping, arm weakness, or slurred speech — call emergency services immediately, do not wait or drive yourself",
      "Sudden numbness, confusion, or severe headache with no known cause",
    ],
  },
  {
    name: "Bone Fracture",
    category: "Orthopedic",
    demographic: "general",
    symptomKeywords: ["severe pain after injury", "swelling", "visible deformity", "inability to move limb"],
    keySymptoms: ["visible deformity"],
    description:
      "A break in a bone, usually from injury, falls, or accidents. Ranges from small hairline cracks to complete breaks. Requires an X-ray to confirm and guide treatment. Informational only.",
    generalInfo:
      "Fractures heal with proper immobilization (casts/splints) and time; some require surgical fixation depending on severity and location.",
    precautions: ["Use proper safety gear during sports/physical activity", "Ensure adequate calcium/vitamin D intake for bone health", "Fall-proof homes for elderly family members"],
    homeCareTips: [
      "Immobilize the area and avoid moving it until seen by a doctor",
      "Apply a cold pack wrapped in cloth to reduce swelling while arranging care",
    ],
    whenToSeeADoctor: [
      "Any suspected fracture — visible deformity, inability to bear weight/move the limb",
      "Severe swelling or the skin appears broken near the injury",
    ],
  },
  {
    name: "HIV",
    category: "Infectious",
    spreadStatus: "endemic",
    demographic: "general",
    symptomKeywords: ["persistent fatigue", "recurrent infections", "unexplained weight loss", "swollen lymph nodes"],
    keySymptoms: ["recurrent infections"],
    description:
      "A virus that attacks the immune system. With modern antiretroviral treatment, people with HIV can live long, healthy lives. Informational only — a blood test is the only way to confirm status.",
    generalInfo:
      "HIV spreads through specific body fluids, not casual contact. Early diagnosis and consistent treatment allow the virus to be well controlled long-term.",
    precautions: [
      "Practice safe sex and use protection",
      "Never share needles or unsterilized injection equipment",
      "Get tested if you may have been exposed — testing is confidential",
    ],
    homeCareTips: [],
    whenToSeeADoctor: ["Anyone with a possible exposure should get tested promptly", "Recurrent unexplained infections or prolonged unexplained fatigue"],
  },
  {
    name: "AIDS",
    category: "Infectious",
    spreadStatus: "endemic",
    demographic: "general",
    symptomKeywords: ["severe weight loss", "recurrent severe infections", "persistent fever", "chronic diarrhea"],
    keySymptoms: ["recurrent severe infections"],
    description:
      "The advanced stage of untreated HIV infection, where the immune system is severely weakened. With early and consistent treatment for HIV, progression to this stage is largely preventable today. Informational only.",
    generalInfo:
      "Modern antiretroviral therapy, when started early and taken consistently, prevents most people with HIV from ever progressing to this stage.",
    precautions: ["Consistent antiretroviral treatment for HIV, as prescribed", "Regular medical follow-up"],
    homeCareTips: [],
    whenToSeeADoctor: ["Anyone diagnosed with HIV should be under regular specialist care to prevent progression"],
  },

  // ---- Disease library: Kids / Infants ----
  {
    name: "Neonatal Jaundice",
    category: "Pediatric",
    demographic: "kids",
    symptomKeywords: ["yellowing of skin", "yellowing of eyes", "poor feeding", "lethargy in infant"],
    keySymptoms: ["yellowing of skin"],
    description:
      "A common condition in newborns where the skin and eyes appear yellow due to high bilirubin levels. Usually mild and resolves on its own or with light therapy. Informational only.",
    generalInfo:
      "Very common in the first week of life, especially in premature babies. Doctors monitor bilirubin levels and use phototherapy (light therapy) for higher levels — most cases resolve fully with no lasting effects.",
    precautions: ["Ensure regular newborn feeding to support bilirubin clearance", "Attend all scheduled newborn check-ups in the first week"],
    homeCareTips: ["Frequent breastfeeding/feeding as advised by the pediatrician", "Safe sunlight exposure only as specifically advised by a doctor"],
    whenToSeeADoctor: [
      "Yellowing that appears within the first 24 hours of life",
      "Yellowing spreading to the arms/legs or worsening",
      "Poor feeding, excessive sleepiness, or high-pitched crying in the infant",
    ],
  },
  {
    name: "Childhood Vaccination Schedule (General Guidance)",
    category: "Preventive",
    demographic: "kids",
    symptomKeywords: [],
    keySymptoms: [],
    description:
      "Vaccines protect children from serious preventable diseases like measles, polio, hepatitis, and whooping cough. Schedules can vary slightly by country/clinic — always confirm the exact schedule with your pediatrician. Informational only.",
    generalInfo:
      "A commonly followed general schedule includes: at birth (BCG, Hepatitis B, OPV); 6/10/14 weeks (Pentavalent, OPV, Rotavirus, PCV); 9 months (Measles); 15-18 months (MMR, boosters); 4-6 years (boosters). Exact timing and available vaccines vary by country and should always be confirmed with a pediatrician.",
    precautions: ["Keep a vaccination record/card up to date", "Don't delay scheduled doses without medical advice", "Inform the doctor of any allergies before vaccination"],
    homeCareTips: ["Mild fever or soreness after a vaccine is common and usually resolves within a day or two"],
    whenToSeeADoctor: ["High fever after vaccination", "Unusual swelling or allergic reaction at the injection site", "Missed doses — reschedule promptly with the pediatrician"],
  },
  {
    name: "Measles",
    category: "Viral",
    spreadStatus: "outbreak-prone",
    demographic: "kids",
    weatherSensitive: false,
    symptomKeywords: ["fever", "skin rash", "cough", "red eyes", "runny nose"],
    keySymptoms: ["skin rash", "fever"],
    description:
      "A highly contagious viral illness common in unvaccinated children, causing fever and a characteristic rash. Largely preventable through vaccination. Informational only.",
    generalInfo:
      "Spreads very easily through the air. The MMR vaccine is highly effective at preventing it — cases cluster in communities with lower vaccination rates.",
    precautions: ["Ensure the MMR vaccine is given on schedule", "Keep an infected child isolated from other children and unvaccinated adults"],
    homeCareTips: ["Rest, fluids, and fever management as advised by the pediatrician", "Dim lighting if eyes are sensitive to light"],
    whenToSeeADoctor: ["High fever with rash in an unvaccinated child", "Difficulty breathing or persistent high fever", "Signs of dehydration"],
  },

  // ---- Disease library: General — chronic & common conditions ----
  {
    name: "Hypertension (High Blood Pressure)",
    category: "Cardiovascular",
    demographic: "general",
    symptomKeywords: ["headache", "dizziness", "blurred vision", "often no symptoms"],
    keySymptoms: ["often no symptoms"],
    description:
      "Consistently elevated blood pressure that often has no noticeable symptoms but raises long-term risk of heart disease and stroke. Diagnosed through routine blood pressure checks. Informational only.",
    generalInfo: "Often called a 'silent' condition since most people feel nothing — regular checks are the only reliable way to catch it early.",
    precautions: ["Reduce salt intake", "Regular physical activity", "Limit alcohol, avoid smoking", "Manage stress"],
    avoidActions: [
      "Don't stop blood pressure medication on your own, even if you feel fine",
      "Don't rely on how you feel to judge your blood pressure — it often has no symptoms",
      "Don't add excess salt to meals as a habit",
    ],
    homeCareTips: ["Home blood pressure monitoring if advised by a doctor", "Consistent medication adherence if prescribed"],
    whenToSeeADoctor: ["Blood pressure readings consistently above normal range", "Severe headache with very high reading — seek urgent care"],
  },
  {
    name: "Type 2 Diabetes",
    category: "Endocrine",
    demographic: "general",
    symptomKeywords: ["excessive thirst", "frequent urination", "fatigue", "blurred vision", "slow healing wounds"],
    keySymptoms: ["excessive thirst", "frequent urination"],
    description:
      "A chronic condition where the body doesn't use insulin properly, leading to high blood sugar. Increasingly common with sedentary lifestyles and diets high in processed sugar. Manageable with lifestyle changes and medication. Informational only.",
    lifestyleFactors: [
      "Sedentary lifestyle and low physical activity are major modern contributors",
      "Diets high in refined carbohydrates and sugary drinks increase risk",
      "Rising obesity rates are strongly linked to increasing case numbers",
    ],
    precautions: ["Regular physical activity", "Balanced diet, limiting refined sugar", "Routine blood sugar screening, especially with family history"],
    avoidActions: [
      "Don't skip meals and then eat large portions later — it destabilizes blood sugar",
      "Don't stop prescribed medication without medical advice, even if you feel fine",
      "Don't ignore persistent excessive thirst/urination hoping it will pass",
    ],
    homeCareTips: ["Home blood glucose monitoring if advised", "Consistent meal timing"],
    whenToSeeADoctor: ["Persistent excessive thirst/urination", "Unexplained weight loss", "Wounds that heal slowly"],
  },
  {
    name: "Type 1 Diabetes",
    category: "Endocrine",
    demographic: "general",
    symptomKeywords: ["excessive thirst", "frequent urination", "rapid weight loss", "fatigue"],
    keySymptoms: ["rapid weight loss"],
    description:
      "An autoimmune condition, usually diagnosed in childhood or young adulthood, where the body stops producing insulin. Requires lifelong insulin therapy. Informational only.",
    generalInfo: "Unlike Type 2, this isn't linked to lifestyle — it's an autoimmune process. Early diagnosis and consistent insulin management allow a full, active life.",
    precautions: [],
    homeCareTips: ["Consistent insulin dosing and blood sugar monitoring as directed by a doctor"],
    whenToSeeADoctor: ["Rapid unexplained weight loss with excessive thirst/urination in a child or young adult — needs prompt evaluation"],
  },
  {
    name: "Asthma",
    category: "Respiratory",
    demographic: "general",
    weatherSensitive: true,
    symptomKeywords: ["wheezing", "shortness of breath", "chest tightness", "cough"],
    keySymptoms: ["wheezing"],
    description:
      "A chronic condition causing airway inflammation and narrowing, leading to breathing difficulty. Often triggered by allergens, cold air, or pollution. Manageable with inhalers and trigger avoidance. Informational only.",
    generalInfo: "Symptoms often flare with weather changes, dust, smoke, or respiratory infections — identifying personal triggers helps reduce attacks.",
    precautions: ["Avoid known triggers (dust, smoke, strong odours)", "Keep rescue inhaler accessible", "Get flu vaccination annually if advised"],
    homeCareTips: ["Use prescribed inhalers as directed", "Practice breathing exercises"],
    whenToSeeADoctor: ["Severe shortness of breath not relieved by rescue inhaler", "Lips/fingertips turning blue — emergency"],
  },
  {
    name: "Alzheimer's Disease",
    category: "Neurological",
    demographic: "general",
    symptomKeywords: ["memory loss", "confusion", "difficulty with familiar tasks", "personality changes"],
    keySymptoms: ["memory loss"],
    description:
      "A progressive brain disorder that gradually affects memory and thinking, most common in older adults. There's no cure, but early diagnosis helps with planning and available treatments. Informational only.",
    generalInfo: "Memory lapses happen to everyone occasionally — this differs in that it's persistent and worsens over time, affecting daily functioning.",
    precautions: ["Regular mental and physical activity may support brain health", "Social engagement is generally encouraged"],
    homeCareTips: [],
    whenToSeeADoctor: ["Memory loss that disrupts daily life", "Getting lost in familiar places", "Noticeable personality or mood changes"],
  },
  {
    name: "Parkinson's Disease",
    category: "Neurological",
    demographic: "general",
    symptomKeywords: ["tremor", "stiffness", "slow movement", "balance problems"],
    keySymptoms: ["tremor"],
    description:
      "A progressive nervous system disorder affecting movement, often starting with a slight tremor in one hand. Treatable with medication to manage symptoms. Informational only.",
    generalInfo: "Symptoms develop gradually and vary widely between individuals — a neurologist can confirm diagnosis and guide long-term management.",
    precautions: [],
    homeCareTips: ["Regular physical therapy/exercise as recommended", "Home safety modifications to reduce fall risk"],
    whenToSeeADoctor: ["New unexplained tremor, stiffness, or slowed movement, especially with balance issues"],
  },
  {
    name: "Multiple Sclerosis (MS)",
    category: "Neurological",
    demographic: "general",
    symptomKeywords: ["numbness", "vision problems", "fatigue", "muscle weakness", "balance problems"],
    keySymptoms: ["numbness", "vision problems"],
    description:
      "An autoimmune condition where the immune system attacks the protective covering of nerves, disrupting communication between the brain and body. Symptoms vary widely. Informational only.",
    generalInfo: "Course and severity vary a great deal between individuals — many people manage it well long-term with modern treatments.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Unexplained numbness, vision changes, or weakness lasting more than a day or two"],
  },
  {
    name: "Rheumatoid Arthritis",
    category: "Autoimmune",
    demographic: "general",
    symptomKeywords: ["joint pain", "joint swelling", "morning stiffness", "fatigue"],
    keySymptoms: ["joint swelling", "morning stiffness"],
    description:
      "An autoimmune condition where the immune system attacks the joints, causing pain, swelling, and stiffness, often symmetrically on both sides of the body. Informational only.",
    generalInfo: "Unlike everyday wear-and-tear joint pain, this often causes prolonged morning stiffness lasting over 30 minutes — a useful clue a doctor will ask about.",
    precautions: [],
    homeCareTips: ["Gentle joint-friendly exercise", "Warm compress for stiff joints in the morning"],
    whenToSeeADoctor: ["Persistent joint swelling/pain lasting more than a few weeks", "Morning stiffness lasting over 30 minutes"],
  },
  {
    name: "Osteoarthritis",
    category: "Musculoskeletal",
    demographic: "general",
    symptomKeywords: ["joint pain", "joint stiffness", "reduced range of motion"],
    keySymptoms: ["joint pain"],
    description:
      "The most common form of arthritis, caused by wear-and-tear breakdown of joint cartilage over time, common with aging. Informational only.",
    generalInfo: "Pain typically worsens with activity and improves with rest, unlike inflammatory arthritis where mornings are often worse.",
    precautions: ["Maintain a healthy weight to reduce joint load", "Low-impact exercise like swimming or walking"],
    homeCareTips: ["Warm/cold compress for pain relief", "Joint-friendly exercise"],
    whenToSeeADoctor: ["Joint pain significantly limiting daily activity", "Sudden joint swelling or redness"],
  },
  {
    name: "Chronic Obstructive Pulmonary Disease (COPD)",
    category: "Respiratory",
    demographic: "general",
    symptomKeywords: ["chronic cough", "shortness of breath", "wheezing", "chest tightness"],
    keySymptoms: ["chronic cough", "shortness of breath"],
    description:
      "A group of progressive lung diseases, most commonly linked to long-term smoking or exposure to lung irritants, causing airflow blockage. Informational only.",
    generalInfo: "Symptoms tend to develop gradually and worsen over years — quitting smoking at any stage helps slow progression.",
    precautions: ["Avoid smoking and secondhand smoke", "Avoid dust/chemical fume exposure where possible"],
    homeCareTips: ["Breathing exercises as advised by a doctor", "Stay up to date on flu/pneumonia vaccines"],
    whenToSeeADoctor: ["Worsening shortness of breath", "Increased mucus production or color change", "Blue lips/fingertips — emergency"],
  },
  {
    name: "Chronic Kidney Disease",
    category: "Renal",
    demographic: "general",
    symptomKeywords: ["fatigue", "swelling in legs", "changes in urination", "often no early symptoms"],
    keySymptoms: ["swelling in legs"],
    description:
      "A gradual loss of kidney function over time, often linked to diabetes and high blood pressure. Frequently has no symptoms until advanced stages — routine screening matters. Informational only.",
    generalInfo: "Managing diabetes and blood pressure well is one of the most effective ways to protect kidney function long-term.",
    precautions: ["Manage blood pressure and blood sugar", "Stay hydrated, avoid overuse of painkillers", "Routine screening if diabetic/hypertensive"],
    homeCareTips: [],
    whenToSeeADoctor: ["Persistent swelling in legs/ankles", "Noticeable changes in urination", "Persistent fatigue with known risk factors"],
  },
  {
    name: "Coronary Artery Disease",
    category: "Cardiovascular",
    demographic: "general",
    symptomKeywords: ["chest pain", "shortness of breath", "fatigue", "arm or jaw pain"],
    keySymptoms: ["chest pain"],
    description:
      "Narrowing of the arteries supplying the heart, usually due to plaque buildup, raising the risk of heart attack. Manageable with lifestyle changes and medical treatment. Informational only.",
    generalInfo: "One of the leading causes of heart attacks globally — risk factors like smoking, high cholesterol, and inactivity are all modifiable.",
    precautions: ["Avoid smoking", "Regular exercise", "Manage cholesterol and blood pressure", "Balanced, low-saturated-fat diet"],
    homeCareTips: [],
    whenToSeeADoctor: ["Chest pain or pressure, especially with exertion — seek emergency care if severe or with arm/jaw pain and sweating"],
  },
  {
    name: "Hypothyroidism",
    category: "Endocrine",
    demographic: "general",
    symptomKeywords: ["fatigue", "weight gain", "cold intolerance", "dry skin", "hair thinning"],
    keySymptoms: ["fatigue", "weight gain"],
    description:
      "An underactive thyroid gland that slows the body's metabolism, causing fatigue and weight gain. Diagnosed with a simple blood test and managed with daily medication. Informational only.",
    generalInfo: "Very treatable once diagnosed — most people feel back to normal once thyroid hormone levels are corrected with medication.",
    precautions: [],
    homeCareTips: ["Consistent medication timing if prescribed"],
    whenToSeeADoctor: ["Persistent unexplained fatigue, weight gain, or cold intolerance"],
  },
  {
    name: "Hyperthyroidism",
    category: "Endocrine",
    demographic: "general",
    symptomKeywords: ["weight loss", "rapid heartbeat", "anxiety", "heat intolerance", "tremor"],
    keySymptoms: ["rapid heartbeat", "weight loss"],
    description:
      "An overactive thyroid gland that speeds up the body's metabolism, causing weight loss and a racing heartbeat. Diagnosed with blood tests and manageable with treatment. Informational only.",
    generalInfo: "Symptoms can mimic anxiety, which sometimes delays diagnosis — a simple blood test can confirm thyroid hormone levels.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Unexplained weight loss with rapid heartbeat or tremor", "Heart racing/palpitations that don't settle"],
  },
  {
    name: "Irritable Bowel Syndrome (IBS)",
    category: "Digestive",
    demographic: "general",
    lifestyleFactors: ["Chronic stress is a well-known symptom trigger", "Certain foods (dairy, high-fat, caffeine) commonly worsen symptoms in modern diets"],
    symptomKeywords: ["stomach cramps", "bloating", "diarrhea", "constipation"],
    keySymptoms: ["stomach cramps", "bloating"],
    description:
      "A common digestive disorder causing recurring abdominal pain, bloating, and altered bowel habits, without visible damage to the gut. Often manageable through diet and stress management. Informational only.",
    generalInfo: "Symptoms often flare with stress or certain foods — keeping a food/symptom diary can help identify personal triggers.",
    precautions: ["Identify and limit trigger foods", "Manage stress", "Stay hydrated and eat fibre-appropriate meals"],
    homeCareTips: ["Smaller, regular meals rather than large ones", "Gentle heat on the abdomen for cramping"],
    whenToSeeADoctor: ["Blood in stool", "Unexplained weight loss alongside symptoms", "Symptoms that are new after age 50"],
  },
  {
    name: "Crohn's Disease",
    category: "Autoimmune",
    demographic: "general",
    symptomKeywords: ["stomach pain", "diarrhea", "weight loss", "fatigue"],
    keySymptoms: ["stomach pain", "diarrhea"],
    description:
      "A type of inflammatory bowel disease causing chronic inflammation anywhere along the digestive tract. Managed with medication and sometimes surgery. Informational only.",
    generalInfo: "Symptoms often come in flares and remissions — a gastroenterologist can confirm diagnosis via endoscopy/imaging.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Persistent abdominal pain with diarrhea and weight loss", "Blood in stool"],
  },
  {
    name: "Ulcerative Colitis",
    category: "Autoimmune",
    demographic: "general",
    symptomKeywords: ["bloody diarrhea", "stomach pain", "urgency to have a bowel movement", "fatigue"],
    keySymptoms: ["bloody diarrhea"],
    description:
      "A type of inflammatory bowel disease causing inflammation and ulcers limited to the colon and rectum lining. Managed with medication, sometimes surgery. Informational only.",
    generalInfo: "Diagnosis is confirmed with colonoscopy — early treatment helps control flares and reduce complications.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Bloody diarrhea", "Persistent urgency with abdominal pain"],
  },
  {
    name: "Celiac Disease",
    category: "Autoimmune",
    demographic: "general",
    symptomKeywords: ["bloating", "diarrhea", "fatigue", "weight loss"],
    keySymptoms: ["bloating", "diarrhea"],
    description:
      "An autoimmune reaction to gluten that damages the small intestine lining, affecting nutrient absorption. Managed entirely through a strict gluten-free diet. Informational only.",
    generalInfo: "Diagnosis requires specific blood tests and often an intestinal biopsy — don't start a gluten-free diet before testing, as it can affect results.",
    precautions: ["Strict gluten avoidance once diagnosed by a doctor"],
    homeCareTips: [],
    whenToSeeADoctor: ["Chronic bloating/diarrhea with fatigue, especially with a family history"],
  },
  {
    name: "Gastroesophageal Reflux Disease (GERD)",
    category: "Digestive",
    demographic: "general",
    lifestyleFactors: ["Late-night heavy meals and irregular eating schedules are common modern triggers", "High caffeine, spicy, or fried food intake can worsen symptoms"],
    symptomKeywords: ["heartburn", "acid reflux", "chest discomfort", "regurgitation"],
    keySymptoms: ["heartburn"],
    description:
      "Chronic acid reflux where stomach acid regularly flows back into the food pipe, causing heartburn. Manageable with diet changes and medication. Informational only.",
    precautions: ["Avoid large meals close to bedtime", "Limit caffeine, spicy, and fried foods", "Avoid lying down right after eating"],
    avoidActions: [
      "Don't lie down immediately after eating",
      "Don't eat large, heavy meals late at night",
      "Don't ignore heartburn that happens more than twice a week — it's worth discussing with a doctor",
    ],
    homeCareTips: ["Elevate the head of the bed slightly", "Smaller, more frequent meals"],
    whenToSeeADoctor: ["Heartburn more than twice a week", "Difficulty swallowing", "Chest pain — rule out cardiac causes urgently if severe"],
  },
  {
    name: "Major Depressive Disorder",
    category: "Mental Health",
    demographic: "general",
    symptomKeywords: ["persistent sadness", "loss of interest", "fatigue", "sleep changes", "appetite changes"],
    keySymptoms: ["persistent sadness", "loss of interest"],
    description:
      "A mood disorder causing persistent sadness and loss of interest in daily activities, lasting weeks or longer. Highly treatable with therapy and/or medication. Informational only — this platform cannot diagnose mental health conditions.",
    generalInfo: "Reaching out to a mental health professional is a strong, proactive step — this condition is common and very treatable.",
    precautions: [],
    avoidActions: [
      "Don't dismiss persistent low mood as something to just push through alone",
      "Don't stop prescribed treatment abruptly without consulting a doctor",
      "Don't isolate completely — staying connected to trusted people helps recovery",
    ],
    homeCareTips: ["Maintaining routine, sleep, and social connection can help alongside professional treatment"],
    whenToSeeADoctor: ["Persistent low mood or loss of interest for more than two weeks", "Any thoughts of self-harm — seek immediate professional support"],
  },
  {
    name: "Generalized Anxiety Disorder (GAD)",
    category: "Mental Health",
    demographic: "general",
    symptomKeywords: ["excessive worry", "restlessness", "fatigue", "difficulty concentrating", "muscle tension"],
    keySymptoms: ["excessive worry"],
    description:
      "Persistent, excessive worry about everyday things that's hard to control and interferes with daily life. Treatable with therapy and/or medication. Informational only.",
    generalInfo: "A mental health professional can help distinguish this from everyday stress and recommend effective, evidence-based treatment.",
    precautions: [],
    homeCareTips: ["Relaxation techniques and regular exercise can help alongside professional care"],
    whenToSeeADoctor: ["Worry that feels uncontrollable and disrupts daily functioning most days for 6+ months"],
  },
  {
    name: "Bipolar Disorder",
    category: "Mental Health",
    demographic: "general",
    symptomKeywords: ["mood swings", "elevated energy periods", "depressive episodes", "impulsivity"],
    keySymptoms: ["mood swings"],
    description:
      "A mental health condition involving alternating episodes of depression and mania/hypomania (elevated mood and energy). Managed effectively with long-term psychiatric treatment. Informational only.",
    generalInfo: "A psychiatrist's evaluation is needed to distinguish this from other mood conditions — long-term management often allows full, stable functioning.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Extreme mood swings between very high and very low energy/mood states", "Any thoughts of self-harm — seek immediate professional support"],
  },
  {
    name: "Schizophrenia",
    category: "Mental Health",
    demographic: "general",
    symptomKeywords: ["hallucinations", "delusions", "disorganized thinking", "social withdrawal"],
    keySymptoms: ["hallucinations"],
    description:
      "A serious mental health condition affecting how a person thinks, feels, and perceives reality. Requires specialist psychiatric care; with treatment many people manage symptoms well. Informational only.",
    generalInfo: "Early treatment is strongly associated with better long-term outcomes — a psychiatrist can provide proper evaluation and care.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Any experience of hallucinations, delusions, or significant changes in thinking/perception should be evaluated by a psychiatrist promptly"],
  },
  {
    name: "Epilepsy",
    category: "Neurological",
    demographic: "general",
    symptomKeywords: ["seizures", "temporary confusion", "staring spells", "loss of consciousness"],
    keySymptoms: ["seizures"],
    description:
      "A neurological condition causing recurrent seizures due to abnormal brain electrical activity. Often well-controlled with medication. Informational only.",
    generalInfo: "A single seizure doesn't always mean epilepsy — a neurologist evaluates recurrence risk and appropriate testing.",
    precautions: ["Take prescribed anti-seizure medication consistently", "Avoid known personal seizure triggers (sleep deprivation, flashing lights, etc.)"],
    homeCareTips: ["During a seizure: clear the area of hazards, don't restrain the person, time the seizure, and seek emergency help if it lasts over 5 minutes"],
    whenToSeeADoctor: ["Any first-time seizure needs prompt medical evaluation", "A seizure lasting more than 5 minutes is an emergency"],
  },
  {
    name: "Tuberculosis (TB)",
    category: "Bacterial",
    spreadStatus: "endemic",
    demographic: "general",
    symptomKeywords: ["persistent cough", "coughing up blood", "night sweats", "weight loss", "fever"],
    keySymptoms: ["persistent cough", "coughing up blood"],
    description:
      "A bacterial infection primarily affecting the lungs, spread through the air. Requires a lengthy course of antibiotics under medical supervision. Informational only.",
    generalInfo: "A cough lasting more than 2-3 weeks, especially with night sweats and weight loss, warrants TB testing — it's fully curable with a complete treatment course.",
    precautions: ["Cover mouth when coughing", "Ventilate living spaces", "Complete the full prescribed antibiotic course if diagnosed — stopping early risks drug resistance"],
    homeCareTips: [],
    whenToSeeADoctor: ["Cough lasting more than 3 weeks", "Coughing up blood", "Unexplained weight loss with night sweats"],
  },
  {
    name: "Hepatitis (A, B, C)",
    category: "Viral",
    spreadStatus: "endemic",
    demographic: "general",
    symptomKeywords: ["jaundice", "fatigue", "nausea", "abdominal pain", "dark urine"],
    keySymptoms: ["jaundice"],
    description:
      "Viral infections causing liver inflammation. Hepatitis A spreads via contaminated food/water; B and C spread via blood/body fluids. Vaccines exist for A and B. Informational only.",
    generalInfo: "Hepatitis B and C can become chronic and need long-term monitoring; Hepatitis A is usually short-term and resolves on its own.",
    precautions: ["Get vaccinated for Hepatitis A/B if advised", "Avoid sharing needles/razors", "Practice safe food/water hygiene for Hepatitis A prevention"],
    homeCareTips: ["Rest and avoid alcohol during active infection"],
    whenToSeeADoctor: ["Yellowing of skin/eyes", "Dark urine with fatigue and nausea"],
  },
  {
    name: "Cholera",
    category: "Bacterial",
    spreadStatus: "outbreak-prone",
    demographic: "general",
    weatherSensitive: true,
    symptomKeywords: ["severe watery diarrhea", "vomiting", "dehydration", "muscle cramps"],
    keySymptoms: ["severe watery diarrhea"],
    description:
      "A severe bacterial infection causing profuse watery diarrhea, spread through contaminated water, common after flooding or in areas with poor sanitation. Requires urgent rehydration. Informational only.",
    generalInfo: "Cases often rise after flooding/monsoon when water sources get contaminated — rapid rehydration is the most critical treatment.",
    precautions: ["Drink only clean/boiled water", "Practice good food hygiene, especially after flooding"],
    homeCareTips: ["ORS immediately and frequently — dehydration can be rapid and severe"],
    whenToSeeADoctor: ["Severe watery diarrhea with signs of dehydration — seek urgent medical care, this can be life-threatening without prompt rehydration"],
  },
  {
    name: "Pneumonia",
    category: "Respiratory",
    spreadStatus: "seasonal",
    demographic: "general",
    weatherSensitive: true,
    symptomKeywords: ["cough with phlegm", "fever", "chest pain", "shortness of breath"],
    keySymptoms: ["chest pain", "shortness of breath"],
    description:
      "An infection that inflames the air sacs in one or both lungs, which may fill with fluid. Can be bacterial or viral. Requires prompt medical evaluation, especially in children and the elderly. Informational only.",
    generalInfo: "More common in colder months and can follow a cold/flu that worsens rather than improves — this pattern is worth mentioning to a doctor.",
    precautions: ["Get pneumonia/flu vaccines if advised, especially for elderly or at-risk individuals", "Avoid smoking"],
    homeCareTips: ["Rest, fluids, and fever management for mild cases as advised by a doctor"],
    whenToSeeADoctor: ["Difficulty breathing", "High fever with chest pain", "Symptoms worsening after initially improving from a cold/flu"],
  },
  {
    name: "Meningitis",
    category: "Infectious",
    spreadStatus: "rare",
    demographic: "general",
    symptomKeywords: ["severe headache", "stiff neck", "fever", "sensitivity to light", "confusion"],
    keySymptoms: ["stiff neck", "severe headache"],
    description:
      "Inflammation of the membranes surrounding the brain and spinal cord, usually from a bacterial or viral infection. Bacterial meningitis is a medical emergency. Informational only.",
    generalInfo: "Symptoms can progress rapidly — this is one condition where urgent same-day evaluation matters far more than home monitoring.",
    precautions: ["Vaccines are available for some causes — ask a doctor about recommended vaccinations"],
    homeCareTips: [],
    whenToSeeADoctor: ["Severe headache with stiff neck, fever, and light sensitivity — seek emergency care immediately"],
  },
  {
    name: "Lyme Disease",
    category: "Vector-borne",
    spreadStatus: "rare",
    demographic: "general",
    symptomKeywords: ["bullseye rash", "fever", "fatigue", "joint pain"],
    keySymptoms: ["bullseye rash"],
    description:
      "A bacterial infection spread by infected tick bites, causing a characteristic circular rash in many cases. Treatable with antibiotics if caught early. Informational only.",
    generalInfo: "Named for the town in the US where it was first identified — most common in areas with high tick exposure (wooded/grassy areas).",
    precautions: ["Check for ticks after outdoor activity in grassy/wooded areas", "Wear long sleeves/trousers in tick-prone areas"],
    homeCareTips: [],
    whenToSeeADoctor: ["A circular/bullseye-shaped rash after a tick bite", "Fever and joint pain following a known tick bite"],
  },
  {
    name: "Lupus (Systemic Lupus Erythematosus)",
    category: "Autoimmune",
    demographic: "general",
    symptomKeywords: ["joint pain", "skin rash", "fatigue", "sensitivity to sunlight"],
    keySymptoms: ["skin rash", "joint pain"],
    description:
      "A chronic autoimmune disease where the immune system attacks healthy tissue, potentially affecting joints, skin, kidneys, and other organs. Managed long-term with a rheumatologist. Informational only.",
    generalInfo: "Symptoms vary widely between people and often flare and improve in cycles — a rheumatologist confirms diagnosis through blood tests.",
    precautions: ["Sun protection, as sunlight can trigger flares in many people"],
    homeCareTips: [],
    whenToSeeADoctor: ["Persistent joint pain with unexplained rash and fatigue"],
  },
  {
    name: "Gout",
    category: "Musculoskeletal",
    demographic: "general",
    lifestyleFactors: ["Diets high in red meat, alcohol, and sugary drinks are well-known modern triggers", "Sedentary lifestyle and obesity increase risk"],
    symptomKeywords: ["sudden joint pain", "joint swelling", "redness", "warmth in joint"],
    keySymptoms: ["sudden joint pain"],
    description:
      "A form of arthritis caused by a buildup of uric acid crystals in a joint, often the big toe, causing sudden, intense pain. Manageable with diet and medication. Informational only.",
    precautions: ["Limit red meat, alcohol, and sugary drinks", "Stay well hydrated", "Maintain a healthy weight"],
    avoidActions: [
      "Don't consume excess alcohol or sugary drinks during a flare",
      "Don't massage or apply heavy pressure to a swollen joint during an acute attack",
      "Don't ignore repeated attacks — untreated gout can damage joints over time",
    ],
    homeCareTips: ["Rest and elevate the affected joint", "Cold compress during a flare"],
    whenToSeeADoctor: ["Sudden, severe joint pain with swelling and redness, especially in the big toe"],
  },
  {
    name: "Psoriasis",
    category: "Dermatological",
    demographic: "general",
    symptomKeywords: ["scaly skin patches", "itching", "red skin", "joint pain"],
    keySymptoms: ["scaly skin patches"],
    description:
      "A chronic autoimmune skin condition causing rapid skin cell buildup, resulting in thick, scaly patches. Manageable with topical treatment and, in some cases, systemic medication. Informational only.",
    precautions: ["Moisturize regularly", "Identify and manage personal flare triggers (stress, certain infections, weather)"],
    homeCareTips: ["Gentle, fragrance-free moisturizers", "Avoid scratching/picking at patches"],
    whenToSeeADoctor: ["Widespread or worsening patches", "Joint pain alongside skin symptoms (may indicate psoriatic arthritis)"],
  },
  {
    name: "Melanoma (Skin Cancer)",
    category: "Oncology",
    demographic: "general",
    symptomKeywords: ["new or changing mole", "irregular mole border", "mole color changes"],
    keySymptoms: ["changing mole"],
    description:
      "The most serious type of skin cancer, developing in the pigment-producing cells of the skin. Highly treatable when caught early. Informational only — any concerning mole needs prompt evaluation.",
    generalInfo: "The ABCDE rule helps spot warning signs: Asymmetry, Border irregularity, Color variation, Diameter over 6mm, and Evolving over time.",
    precautions: ["Use sunscreen and limit prolonged sun exposure", "Perform regular skin self-checks", "Avoid tanning beds"],
    homeCareTips: [],
    whenToSeeADoctor: ["Any new or changing mole, especially with irregular borders, color changes, or growth"],
  },
  {
    name: "Lung Cancer",
    category: "Oncology",
    demographic: "general",
    symptomKeywords: ["persistent cough", "coughing up blood", "chest pain", "unexplained weight loss"],
    keySymptoms: ["persistent cough", "coughing up blood"],
    description:
      "A cancer that begins in the lungs, strongly linked to smoking though it can occur in non-smokers too. Early detection significantly improves treatment outcomes. Informational only.",
    precautions: ["Avoid smoking and secondhand smoke exposure", "Discuss screening with a doctor if you have a significant smoking history"],
    homeCareTips: [],
    whenToSeeADoctor: ["Persistent cough lasting more than 3 weeks", "Coughing up blood", "Unexplained weight loss with chest symptoms"],
  },
  {
    name: "Colorectal Cancer",
    category: "Oncology",
    demographic: "general",
    symptomKeywords: ["blood in stool", "change in bowel habits", "abdominal pain", "unexplained weight loss"],
    keySymptoms: ["blood in stool"],
    description:
      "Cancer that begins in the colon or rectum. Screening (like colonoscopy) from the recommended age can catch precancerous growths before they become cancerous. Informational only.",
    precautions: ["Follow age-appropriate colorectal cancer screening guidelines with your doctor", "Diet rich in fibre, limiting processed/red meat"],
    homeCareTips: [],
    whenToSeeADoctor: ["Blood in stool", "Persistent change in bowel habits lasting more than a few weeks", "Unexplained weight loss"],
  },
  {
    name: "Pancreatic Cancer",
    category: "Oncology",
    demographic: "general",
    symptomKeywords: ["abdominal pain", "jaundice", "unexplained weight loss", "loss of appetite"],
    keySymptoms: ["jaundice", "unexplained weight loss"],
    description:
      "A cancer that begins in the pancreas, often diagnosed at a later stage since early symptoms can be vague. Informational only — imaging and specialist evaluation are needed for diagnosis.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Yellowing of skin/eyes with abdominal pain and unexplained weight loss should be evaluated promptly"],
  },
  {
    name: "Leukemia",
    category: "Oncology",
    demographic: "general",
    symptomKeywords: ["persistent fatigue", "easy bruising", "frequent infections", "unexplained weight loss"],
    keySymptoms: ["easy bruising", "frequent infections"],
    description:
      "A cancer of blood-forming tissues that affects the production of normal blood cells. Type and treatment vary widely; many forms are highly treatable, especially in children. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Persistent unexplained fatigue with easy bruising, frequent infections, or unexplained weight loss"],
  },
  {
    name: "Lymphoma",
    category: "Oncology",
    demographic: "general",
    symptomKeywords: ["swollen lymph nodes", "persistent fatigue", "night sweats", "unexplained weight loss"],
    keySymptoms: ["swollen lymph nodes"],
    description:
      "A cancer of the lymphatic system, part of the body's immune system. Many types are highly treatable, especially with early diagnosis. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Persistent, painless swollen lymph nodes with night sweats and unexplained weight loss"],
  },
  {
    name: "Sleep Apnea",
    category: "Respiratory",
    demographic: "general",
    lifestyleFactors: ["Rising obesity rates and sedentary lifestyles are strongly linked to increasing case numbers", "Alcohol use and irregular sleep schedules can worsen symptoms"],
    symptomKeywords: ["loud snoring", "gasping during sleep", "daytime fatigue", "morning headache"],
    keySymptoms: ["gasping during sleep", "loud snoring"],
    description:
      "A condition where breathing repeatedly stops and starts during sleep, often linked to excess weight and airway anatomy. Manageable with lifestyle changes and CPAP therapy. Informational only.",
    precautions: ["Maintain a healthy weight", "Limit alcohol before bedtime", "Sleep on your side rather than your back if advised"],
    homeCareTips: [],
    whenToSeeADoctor: ["Loud snoring with witnessed pauses in breathing during sleep and persistent daytime fatigue"],
  },
  {
    name: "Gallstones",
    category: "Digestive",
    demographic: "general",
    symptomKeywords: ["sudden abdominal pain", "pain after fatty meals", "nausea", "jaundice"],
    keySymptoms: ["pain after fatty meals"],
    description:
      "Hardened deposits that form in the gallbladder, sometimes causing sudden pain especially after fatty meals. Some require surgical removal of the gallbladder. Informational only.",
    precautions: ["Maintain a healthy weight with gradual (not rapid) weight loss", "Balanced diet with moderate healthy fats"],
    homeCareTips: [],
    whenToSeeADoctor: ["Sudden severe abdominal pain, especially after eating fatty food", "Pain with fever or jaundice — seek prompt care"],
  },
  {
    name: "Kidney Stones",
    category: "Renal",
    demographic: "general",
    symptomKeywords: ["severe flank pain", "blood in urine", "painful urination", "nausea"],
    keySymptoms: ["severe flank pain"],
    description:
      "Hard mineral deposits that form in the kidneys, causing severe pain when passing through the urinary tract. Often manageable with fluids and pain relief; some need medical procedures. Informational only.",
    precautions: ["Stay well hydrated", "Limit excess salt and animal protein if prone to stones", "Follow up on dietary advice specific to your stone type"],
    homeCareTips: ["Increase fluid intake", "Pain relief as directed by a doctor"],
    whenToSeeADoctor: ["Severe flank/back pain", "Blood in urine", "Fever with flank pain — may indicate infection, needs urgent care"],
  },
  {
    name: "Appendicitis",
    category: "Digestive",
    demographic: "general",
    symptomKeywords: ["abdominal pain around navel moving to lower right", "nausea", "fever", "loss of appetite"],
    keySymptoms: ["abdominal pain around navel moving to lower right"],
    description:
      "Inflammation of the appendix, typically causing pain that starts near the navel and shifts to the lower right abdomen. A surgical emergency if the appendix ruptures. Informational only.",
    generalInfo: "Pain that worsens with movement, coughing, or pressing and releasing the lower right abdomen is a classic warning sign doctors look for.",
    precautions: [],
    avoidActions: [
      "Don't take laxatives or pain medication that could mask worsening symptoms",
      "Don't eat or drink once severe abdominal pain starts, in case surgery is needed",
      "Don't wait out worsening lower-right abdominal pain — untreated appendicitis can rupture",
    ],
    homeCareTips: [],
    whenToSeeADoctor: ["Worsening lower right abdominal pain with fever/nausea — seek emergency care promptly, don't wait or self-medicate"],
  },
  {
    name: "Cataracts",
    category: "Ophthalmological",
    demographic: "general",
    symptomKeywords: ["blurred vision", "faded colors", "glare sensitivity", "difficulty seeing at night"],
    keySymptoms: ["blurred vision"],
    description:
      "Clouding of the eye's natural lens, common with aging, causing gradually blurred vision. Highly treatable with a routine surgical procedure. Informational only.",
    precautions: ["Wear sunglasses to reduce UV exposure", "Regular eye exams, especially after age 60"],
    homeCareTips: [],
    whenToSeeADoctor: ["Gradually worsening blurred vision or glare sensitivity affecting daily activities like driving"],
  },
  {
    name: "Glaucoma",
    category: "Ophthalmological",
    demographic: "general",
    symptomKeywords: ["gradual vision loss", "eye pain", "halos around lights", "often no early symptoms"],
    keySymptoms: ["gradual vision loss"],
    description:
      "A group of eye conditions that damage the optic nerve, often linked to high pressure inside the eye. Often has no early symptoms, so regular screening is key to preventing vision loss. Informational only.",
    precautions: ["Routine eye pressure screening, especially with family history or after age 40"],
    homeCareTips: [],
    whenToSeeADoctor: ["Sudden eye pain with blurred vision and halos around lights — this can be an emergency", "Gradual peripheral vision loss"],
  },
  {
    name: "Macular Degeneration",
    category: "Ophthalmological",
    demographic: "general",
    symptomKeywords: ["blurred central vision", "difficulty recognizing faces", "distorted straight lines"],
    keySymptoms: ["blurred central vision"],
    description:
      "An age-related condition that damages the central part of the retina, affecting detailed/central vision while usually sparing peripheral vision. Informational only.",
    precautions: ["Avoid smoking, which significantly raises risk", "Routine eye exams after age 50"],
    homeCareTips: [],
    whenToSeeADoctor: ["Straight lines appearing wavy/distorted", "New difficulty recognizing faces or reading"],
  },

  // ---- Disease library: Women — additional entries ----
  {
    name: "Endometriosis",
    category: "Gynecological",
    demographic: "women",
    symptomKeywords: ["severe menstrual pain", "pain during intercourse", "heavy periods", "infertility"],
    keySymptoms: ["severe menstrual pain"],
    description:
      "A condition where tissue similar to the uterine lining grows outside the uterus, often causing significant pain, especially during periods. Manageable with medication or surgery. Informational only.",
    generalInfo: "Often under-diagnosed for years because period pain is normalized — pain that's severe enough to disrupt daily life is not something to just 'push through'.",
    precautions: [],
    homeCareTips: ["Heat therapy for pain", "Tracking cycle and pain patterns to discuss with a doctor"],
    whenToSeeADoctor: ["Period pain severe enough to affect daily activities", "Pain during intercourse", "Difficulty conceiving"],
  },
  {
    name: "Cervical Cancer",
    category: "Oncology",
    demographic: "women",
    symptomKeywords: ["abnormal vaginal bleeding", "pelvic pain", "unusual discharge"],
    keySymptoms: ["abnormal vaginal bleeding"],
    description:
      "A cancer of the cervix, strongly linked to persistent HPV infection. Largely preventable through vaccination and regular Pap smear screening. Informational only.",
    precautions: ["HPV vaccination as recommended by a doctor", "Regular Pap smear screening from the recommended age"],
    homeCareTips: [],
    whenToSeeADoctor: ["Bleeding between periods or after menopause", "Bleeding after intercourse"],
  },
  {
    name: "Ovarian Cancer",
    category: "Oncology",
    demographic: "women",
    symptomKeywords: ["bloating", "pelvic pain", "difficulty eating", "frequent urination"],
    keySymptoms: ["persistent bloating"],
    description:
      "A cancer that begins in the ovaries, sometimes called a 'silent' cancer because early symptoms are vague and easy to overlook. Informational only.",
    precautions: ["Discuss family history of ovarian/breast cancer with your doctor"],
    homeCareTips: [],
    whenToSeeADoctor: ["Persistent bloating, pelvic pain, or feeling full quickly lasting more than a couple of weeks"],
  },
  {
    name: "Uterine / Endometrial Cancer",
    category: "Oncology",
    demographic: "women",
    symptomKeywords: ["abnormal vaginal bleeding", "pelvic pain", "postmenopausal bleeding"],
    keySymptoms: ["postmenopausal bleeding"],
    description:
      "A cancer that begins in the lining of the uterus. Abnormal bleeding, especially after menopause, is usually the first noticeable sign, which helps with early detection. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Any bleeding after menopause should be evaluated promptly", "Unusually heavy or irregular bleeding"],
  },
  {
    name: "Vaginal Cancer",
    category: "Oncology",
    demographic: "women",
    symptomKeywords: ["abnormal vaginal bleeding", "unusual discharge", "pelvic pain"],
    keySymptoms: ["abnormal vaginal bleeding"],
    description:
      "A rare cancer that forms in the vaginal tissue. Regular gynecological exams help with early detection. Informational only.",
    precautions: ["Routine gynecological screening"],
    homeCareTips: [],
    whenToSeeADoctor: ["Unusual bleeding or discharge that doesn't resolve"],
  },
  {
    name: "Vulvar Cancer",
    category: "Oncology",
    demographic: "women",
    symptomKeywords: ["vulvar itching", "vulvar lump", "skin color changes"],
    keySymptoms: ["vulvar lump"],
    description:
      "A rare cancer affecting the external genital area. Persistent itching, lumps, or skin changes in this area should not be ignored. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Persistent vulvar itching, lump, or skin changes lasting more than a few weeks"],
  },
  {
    name: "Pelvic Inflammatory Disease (PID)",
    category: "Gynecological",
    demographic: "women",
    symptomKeywords: ["pelvic pain", "fever", "unusual discharge", "pain during intercourse"],
    keySymptoms: ["pelvic pain", "fever"],
    description:
      "An infection of the reproductive organs, often resulting from untreated sexually transmitted infections. Requires prompt antibiotic treatment to prevent complications. Informational only.",
    precautions: ["Practice safe sex", "Get tested/treated promptly for STIs"],
    homeCareTips: [],
    whenToSeeADoctor: ["Pelvic pain with fever and unusual discharge needs prompt treatment to avoid long-term complications"],
  },
  {
    name: "Adenomyosis",
    category: "Gynecological",
    demographic: "women",
    symptomKeywords: ["heavy periods", "severe menstrual cramps", "pelvic pressure"],
    keySymptoms: ["heavy periods"],
    description:
      "A condition where the uterine lining tissue grows into the uterine muscle wall, causing heavy, painful periods. Manageable with medication or, in severe cases, surgery. Informational only.",
    precautions: [],
    homeCareTips: ["Heat therapy for cramping"],
    whenToSeeADoctor: ["Heavy periods with severe cramping that disrupts daily life"],
  },
  {
    name: "Bacterial Vaginosis",
    category: "Gynecological",
    demographic: "women",
    symptomKeywords: ["unusual vaginal discharge", "fishy odor", "itching"],
    keySymptoms: ["fishy odor"],
    description:
      "An imbalance of the natural bacteria in the vagina, causing discharge with a distinct odor. Easily treated with prescribed antibiotics. Informational only.",
    precautions: ["Avoid douching, which can disrupt natural vaginal bacterial balance"],
    homeCareTips: [],
    whenToSeeADoctor: ["Unusual discharge with odor or itching that persists"],
  },
  {
    name: "Trichomoniasis",
    category: "Infectious",
    demographic: "women",
    symptomKeywords: ["unusual vaginal discharge", "itching", "discomfort during urination"],
    keySymptoms: ["itching"],
    description:
      "A common sexually transmitted infection caused by a parasite, easily cured with antibiotics once diagnosed. Informational only.",
    precautions: ["Practice safe sex", "Both partners should be treated to avoid reinfection"],
    homeCareTips: [],
    whenToSeeADoctor: ["Unusual discharge, itching, or discomfort during urination"],
  },
  {
    name: "Vaginal Yeast Infection (Candidiasis)",
    category: "Infectious",
    demographic: "women",
    symptomKeywords: ["vaginal itching", "thick white discharge", "burning sensation"],
    keySymptoms: ["vaginal itching", "thick white discharge"],
    description:
      "A common fungal overgrowth causing itching and thick discharge, often triggered by antibiotics, hormonal changes, or high blood sugar. Easily treated with antifungal medication. Informational only.",
    precautions: ["Wear breathable cotton underwear", "Avoid unnecessary antibiotic use"],
    homeCareTips: ["Over-the-counter antifungal treatment if previously diagnosed by a doctor"],
    whenToSeeADoctor: ["First-time symptoms should be confirmed by a doctor", "Recurring infections (4+ times a year)"],
  },
  {
    name: "Amenorrhea (Absent Periods)",
    category: "Gynecological",
    demographic: "women",
    symptomKeywords: ["absent periods", "hormonal symptoms"],
    keySymptoms: ["absent periods"],
    description:
      "The absence of menstrual periods, which can result from pregnancy, hormonal imbalance, extreme weight changes, or stress. Informational only.",
    lifestyleFactors: ["Excessive exercise or very low body weight can suppress periods", "High stress levels can also delay or stop cycles"],
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["No period for 3+ months when not pregnant/breastfeeding"],
  },
  {
    name: "Dysmenorrhea (Severe Painful Periods)",
    category: "Gynecological",
    demographic: "women",
    symptomKeywords: ["severe menstrual cramps", "lower back pain", "nausea during periods"],
    keySymptoms: ["severe menstrual cramps"],
    description:
      "Painful periods severe enough to interfere with daily activities, sometimes linked to an underlying condition like endometriosis or fibroids. Informational only.",
    precautions: [],
    homeCareTips: ["Heat therapy on the lower abdomen", "Gentle exercise can help for some people"],
    whenToSeeADoctor: ["Period pain severe enough to miss work/school regularly"],
  },
  {
    name: "Menorrhagia (Heavy Menstrual Bleeding)",
    category: "Gynecological",
    demographic: "women",
    symptomKeywords: ["heavy periods", "prolonged periods", "fatigue"],
    keySymptoms: ["heavy periods"],
    description:
      "Abnormally heavy or prolonged menstrual bleeding that can lead to anaemia if untreated. Can have several underlying causes worth investigating. Informational only.",
    precautions: ["Iron-rich diet to help offset blood loss"],
    homeCareTips: [],
    whenToSeeADoctor: ["Soaking through a pad/tampon every hour", "Periods lasting more than 7 days", "Fatigue or paleness alongside heavy bleeding"],
  },
  {
    name: "Premenstrual Dysphoric Disorder (PMDD)",
    category: "Gynecological",
    demographic: "women",
    symptomKeywords: ["severe mood swings before periods", "irritability", "depression before periods"],
    keySymptoms: ["severe mood swings before periods"],
    description:
      "A severe form of PMS causing significant mood disturbance in the days before a period, impacting daily functioning. Treatable with lifestyle changes and, sometimes, medication. Informational only.",
    precautions: [],
    homeCareTips: ["Tracking mood alongside your cycle can help identify the pattern to discuss with a doctor"],
    whenToSeeADoctor: ["Mood symptoms severe enough to disrupt relationships or daily life in the week before your period"],
  },
  {
    name: "Postpartum Depression",
    category: "Mental Health",
    demographic: "women",
    symptomKeywords: ["persistent sadness after childbirth", "difficulty bonding with baby", "fatigue", "anxiety"],
    keySymptoms: ["persistent sadness after childbirth"],
    description:
      "A significant mood disorder that can develop after childbirth, going beyond normal 'baby blues'. Highly treatable — reaching out for support is important for both mother and baby. Informational only.",
    precautions: [],
    homeCareTips: ["Accepting help from family/friends", "Prioritizing rest where possible"],
    whenToSeeADoctor: ["Persistent sadness, anxiety, or difficulty bonding lasting more than two weeks after delivery", "Any thoughts of self-harm — seek immediate help"],
  },
  {
    name: "Gestational Diabetes",
    category: "Endocrine",
    demographic: "women",
    symptomKeywords: ["excessive thirst", "frequent urination", "fatigue during pregnancy"],
    keySymptoms: ["excessive thirst during pregnancy"],
    description:
      "High blood sugar that develops during pregnancy, usually resolving after delivery. Managed with diet, monitoring, and sometimes medication to protect mother and baby. Informational only.",
    precautions: ["Attend routine prenatal glucose screening", "Follow dietary guidance from your prenatal care provider"],
    homeCareTips: ["Regular light physical activity as approved by your doctor"],
    whenToSeeADoctor: ["This is typically caught via routine prenatal screening — follow up on all recommended tests"],
  },
  {
    name: "Preeclampsia & Eclampsia",
    category: "Obstetric",
    demographic: "women",
    symptomKeywords: ["high blood pressure during pregnancy", "swelling", "severe headache", "vision changes"],
    keySymptoms: ["severe headache during pregnancy"],
    description:
      "A pregnancy complication involving high blood pressure and organ effects, which can become a life-threatening emergency (eclampsia) if it involves seizures. Requires close prenatal monitoring. Informational only.",
    precautions: ["Attend all prenatal check-ups for blood pressure monitoring"],
    homeCareTips: [],
    whenToSeeADoctor: ["Severe headache, vision changes, or sudden swelling during pregnancy — seek immediate care, this can escalate quickly"],
  },
  {
    name: "Placenta Previa",
    category: "Obstetric",
    demographic: "women",
    symptomKeywords: ["painless vaginal bleeding during pregnancy"],
    keySymptoms: ["painless vaginal bleeding during pregnancy"],
    description:
      "A condition where the placenta covers part or all of the cervix during pregnancy, usually detected via routine ultrasound. Managed with careful monitoring and often a planned C-section. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Any vaginal bleeding during pregnancy should be evaluated promptly"],
  },
  {
    name: "Placental Abruption",
    category: "Obstetric",
    demographic: "women",
    symptomKeywords: ["vaginal bleeding during pregnancy", "abdominal pain", "back pain"],
    keySymptoms: ["vaginal bleeding with abdominal pain during pregnancy"],
    description:
      "A serious condition where the placenta separates from the uterine wall before delivery. A medical emergency requiring immediate care. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Vaginal bleeding with abdominal/back pain during pregnancy — seek emergency care immediately"],
  },
  {
    name: "Molar Pregnancy",
    category: "Obstetric",
    demographic: "women",
    symptomKeywords: ["severe nausea", "vaginal bleeding", "unusually large uterus for gestational age"],
    keySymptoms: ["severe nausea in early pregnancy"],
    description:
      "A rare complication where abnormal tissue grows in the uterus instead of a normal pregnancy. Requires prompt medical management. Informational only — diagnosed via ultrasound.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Unusually severe nausea or bleeding early in pregnancy should be evaluated promptly"],
  },
  {
    name: "Turner Syndrome",
    category: "Genetic",
    demographic: "women",
    symptomKeywords: ["short stature", "delayed puberty", "infertility"],
    keySymptoms: ["short stature"],
    description:
      "A genetic condition where a female is born with only one complete X chromosome, affecting growth and ovarian development. Managed with hormone therapy and specialist care. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Concerns about growth or delayed puberty should be discussed with a pediatrician/endocrinologist"],
  },
  {
    name: "Primary Ovarian Insufficiency (Premature Menopause)",
    category: "Gynecological",
    demographic: "women",
    symptomKeywords: ["irregular periods before age 40", "hot flashes", "infertility"],
    keySymptoms: ["irregular periods before age 40"],
    description:
      "When the ovaries stop functioning normally before age 40, causing symptoms similar to menopause much earlier than usual. Manageable with hormone therapy. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Irregular periods or menopause-like symptoms before age 40"],
  },
  {
    name: "Pelvic Organ Prolapse",
    category: "Gynecological",
    demographic: "women",
    symptomKeywords: ["pelvic pressure", "feeling of bulge in vagina", "urinary leakage"],
    keySymptoms: ["feeling of bulge in vagina"],
    description:
      "A condition where pelvic organs shift downward due to weakened supporting muscles, often after childbirth or with aging. Manageable with pelvic floor therapy or, if needed, surgery. Informational only.",
    precautions: ["Pelvic floor (Kegel) exercises can help strengthen supporting muscles"],
    homeCareTips: [],
    whenToSeeADoctor: ["A noticeable bulge or pressure sensation in the vaginal area"],
  },
  {
    name: "Interstitial Cystitis (Painful Bladder Syndrome)",
    category: "Urological",
    demographic: "women",
    symptomKeywords: ["chronic pelvic pain", "frequent urination", "bladder pressure"],
    keySymptoms: ["chronic pelvic pain"],
    description:
      "A chronic condition causing bladder pressure and pelvic pain, more common in women. Managed through diet changes, medication, and bladder training. Informational only.",
    precautions: ["Some people find certain foods/drinks (caffeine, acidic foods) worsen symptoms and choose to limit them"],
    homeCareTips: [],
    whenToSeeADoctor: ["Chronic pelvic pain with frequent urination lasting more than a few weeks"],
  },
  {
    name: "Osteoporosis",
    category: "Musculoskeletal",
    demographic: "women",
    symptomKeywords: ["often no early symptoms", "fractures from minor falls", "loss of height"],
    keySymptoms: ["fractures from minor falls"],
    description:
      "A condition causing bones to become weak and brittle, much more common in women, especially after menopause. Often silent until a fracture occurs. Informational only.",
    precautions: ["Adequate calcium and vitamin D intake", "Weight-bearing exercise", "Bone density screening after menopause or age 65"],
    homeCareTips: [],
    whenToSeeADoctor: ["A fracture from a minor fall or bump", "Noticeable loss of height over time"],
  },

  // ---- Disease library: Men — additional entries ----
  {
    name: "Prostate Cancer",
    category: "Oncology",
    demographic: "men",
    symptomKeywords: ["frequent urination", "weak urine stream", "blood in urine", "often no early symptoms"],
    keySymptoms: ["often no early symptoms"],
    description:
      "One of the most common cancers in men, often slow-growing and highly treatable when caught early through screening. Informational only.",
    precautions: ["Discuss PSA screening timing with your doctor, especially after age 50 or with family history"],
    homeCareTips: [],
    whenToSeeADoctor: ["Difficulty urinating, blood in urine, or new urinary symptoms warrant evaluation, especially in men over 50"],
  },
  {
    name: "Penile Cancer",
    category: "Oncology",
    demographic: "men",
    symptomKeywords: ["skin changes on penis", "lump or sore", "unusual discharge"],
    keySymptoms: ["lump or sore"],
    description:
      "A rare cancer affecting the skin or tissue of the penis. Early evaluation of any unusual changes improves treatment outcomes. Informational only.",
    precautions: ["Practice good hygiene", "Don't delay evaluation of unusual skin changes out of embarrassment"],
    homeCareTips: [],
    whenToSeeADoctor: ["Any new sore, lump, or persistent skin change"],
  },
  {
    name: "Prostatitis",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["pelvic pain", "painful urination", "difficulty urinating", "fever"],
    keySymptoms: ["pelvic pain"],
    description:
      "Inflammation of the prostate gland, which can be caused by bacterial infection or occur without a clear infectious cause. Treatable with medication depending on the type. Informational only.",
    precautions: [],
    homeCareTips: ["Warm baths may ease discomfort"],
    whenToSeeADoctor: ["Pelvic pain with fever and urinary difficulty needs prompt evaluation"],
  },
  {
    name: "Erectile Dysfunction (ED)",
    category: "Urological",
    demographic: "men",
    lifestyleFactors: ["Stress, poor sleep, and sedentary lifestyle are common modern contributors", "Underlying conditions like diabetes and hypertension often play a role"],
    symptomKeywords: ["difficulty achieving erection", "difficulty maintaining erection"],
    description:
      "Difficulty achieving or maintaining an erection sufficient for intercourse, which can stem from physical, psychological, or lifestyle causes. Very treatable once the underlying cause is identified. Informational only.",
    precautions: ["Manage underlying conditions (diabetes, high blood pressure)", "Limit alcohol and smoking", "Manage stress"],
    homeCareTips: [],
    whenToSeeADoctor: ["Persistent difficulty that's new or worsening — can also be an early sign of cardiovascular issues worth checking"],
  },
  {
    name: "Varicocele",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["scrotal swelling", "dull ache in scrotum", "visible enlarged veins"],
    keySymptoms: ["scrotal swelling"],
    description:
      "Enlarged veins within the scrotum, similar to varicose veins, sometimes affecting fertility. Often requires no treatment unless symptomatic. Informational only.",
    precautions: [],
    homeCareTips: ["Supportive underwear may ease mild discomfort"],
    whenToSeeADoctor: ["Noticeable scrotal swelling or discomfort, or fertility concerns"],
  },
  {
    name: "Hydrocele",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["painless scrotal swelling"],
    keySymptoms: ["painless scrotal swelling"],
    description:
      "A fluid-filled sac around the testicle causing painless swelling, common in infants and sometimes adults. Often resolves on its own or is treated with a minor procedure. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Any scrotal swelling should be evaluated to rule out other causes"],
  },
  {
    name: "Spermatocele",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["small painless lump near testicle"],
    keySymptoms: ["small painless lump near testicle"],
    description:
      "A benign fluid-filled cyst that develops near the epididymis. Usually harmless and doesn't require treatment unless it grows or causes discomfort. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Any new testicular lump should still be checked to rule out more serious causes"],
  },
  {
    name: "Epididymitis",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["testicular pain", "scrotal swelling", "fever"],
    keySymptoms: ["testicular pain"],
    description:
      "Inflammation of the epididymis, usually caused by infection, causing pain and swelling. Treatable with antibiotics when bacterial. Informational only.",
    precautions: ["Practice safe sex to reduce STI-related risk"],
    homeCareTips: ["Rest and scrotal support can ease discomfort"],
    whenToSeeADoctor: ["Testicular pain and swelling, especially with fever, needs prompt evaluation"],
  },
  {
    name: "Orchitis",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["testicular pain", "testicular swelling", "fever"],
    keySymptoms: ["testicular swelling"],
    description:
      "Inflammation of one or both testicles, often from a bacterial or viral infection (including mumps). Treated based on the underlying cause. Informational only.",
    precautions: ["Mumps vaccination reduces risk of mumps-related orchitis"],
    homeCareTips: ["Rest and scrotal support", "Cold compress for swelling"],
    whenToSeeADoctor: ["Testicular pain and swelling with fever"],
  },
  {
    name: "Testicular Torsion",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["sudden severe testicular pain", "swelling", "nausea"],
    keySymptoms: ["sudden severe testicular pain"],
    description:
      "A medical emergency where the testicle twists, cutting off its blood supply. Requires surgery within hours to save the testicle. Informational only.",
    generalInfo: "This is one of the true urological emergencies — every hour of delay reduces the chance of saving the testicle, so this always needs an ER visit, not a wait-and-see approach.",
    precautions: [],
    avoidActions: [
      "Don't wait to see if the pain goes away on its own",
      "Don't take painkillers and try to sleep it off — every hour matters for saving the testicle",
      "Don't drive yourself if the pain is severe — call for emergency help",
    ],
    homeCareTips: [],
    whenToSeeADoctor: ["Sudden, severe testicular pain — go to an emergency room immediately, do not wait to see if it improves"],
  },
  {
    name: "Male Hypogonadism (Low Testosterone)",
    category: "Endocrine",
    demographic: "men",
    symptomKeywords: ["low energy", "reduced libido", "muscle loss", "mood changes"],
    keySymptoms: ["reduced libido"],
    description:
      "A condition where the body doesn't produce enough testosterone, which can affect energy, mood, and muscle mass. Diagnosed via blood test and manageable with treatment. Informational only.",
    precautions: [],
    homeCareTips: ["Regular exercise and adequate sleep support healthy hormone levels generally"],
    whenToSeeADoctor: ["Persistent low energy, reduced libido, and mood changes together warrant blood testing"],
  },
  {
    name: "Phimosis",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["tight foreskin", "difficulty retracting foreskin", "pain during erection"],
    keySymptoms: ["tight foreskin"],
    description:
      "A condition where the foreskin is too tight to retract over the head of the penis, common and normal in young children but sometimes persisting or developing in adults. Informational only.",
    precautions: [],
    homeCareTips: ["Gentle hygiene without forcing retraction, especially in children — this often resolves naturally"],
    whenToSeeADoctor: ["Difficulty urinating, pain, or swelling associated with a tight foreskin"],
  },
  {
    name: "Paraphimosis",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["foreskin stuck behind glans", "swelling", "severe pain"],
    keySymptoms: ["foreskin stuck behind glans"],
    description:
      "A medical emergency where a retracted foreskin cannot return to its normal position, potentially cutting off blood flow. Requires prompt medical treatment. Informational only.",
    generalInfo: "This needs same-day medical attention — untreated, it can cause serious tissue damage, so this is not something to wait out at home.",
    precautions: [],
    avoidActions: [
      "Don't try to force the foreskin back into place yourself",
      "Don't delay care hoping the swelling will go down on its own",
      "Don't apply ice or home remedies instead of seeking care",
    ],
    homeCareTips: [],
    whenToSeeADoctor: ["Foreskin stuck behind the glans with swelling and pain — seek emergency care immediately"],
  },
  {
    name: "Balanitis",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["redness of glans", "itching", "discharge", "swelling"],
    keySymptoms: ["redness of glans"],
    description:
      "Inflammation of the head of the penis, often caused by poor hygiene, infection, or irritation. Usually treatable with proper hygiene and, if needed, medication. Informational only.",
    precautions: ["Regular gentle hygiene", "Keep the area dry"],
    homeCareTips: ["Gentle washing with water, avoiding harsh soaps"],
    whenToSeeADoctor: ["Persistent redness, discharge, or swelling not improving with basic hygiene"],
  },
  {
    name: "Peyronie's Disease",
    category: "Urological",
    demographic: "men",
    symptomKeywords: ["curved erection", "penile pain during erection", "penile lump"],
    keySymptoms: ["curved erection"],
    description:
      "A condition causing fibrous scar tissue to form inside the penis, leading to curved, sometimes painful erections. Manageable with medication or, in some cases, surgery. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["New or worsening penile curvature or pain during erections"],
  },
  {
    name: "Premature Ejaculation",
    category: "Urological",
    demographic: "men",
    lifestyleFactors: ["Performance anxiety and stress are commonly linked contributing factors"],
    symptomKeywords: ["ejaculation occurring sooner than desired"],
    description:
      "A common condition where ejaculation happens sooner than a person or their partner would like. Very treatable through behavioural techniques, therapy, or medication. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["If it's causing distress or relationship concerns — effective treatments are available, worth discussing with a doctor"],
  },
  {
    name: "Male Pattern Baldness (Androgenetic Alopecia)",
    category: "Dermatological",
    demographic: "men",
    symptomKeywords: ["receding hairline", "thinning hair on crown"],
    keySymptoms: ["receding hairline"],
    description:
      "The most common cause of hair loss in men, largely genetic and hormone-related. Not harmful physically, though treatments exist for those who want to slow or address it. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Sudden or patchy hair loss (different from gradual pattern baldness) is worth checking, as it can have other causes"],
  },
  {
    name: "Alport Syndrome",
    category: "Genetic",
    demographic: "men",
    symptomKeywords: ["blood in urine", "hearing loss", "vision problems"],
    keySymptoms: ["blood in urine"],
    description:
      "A genetic condition affecting the kidneys, and often hearing and vision too, generally more severe in men. Managed with regular monitoring and treatment of kidney function. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Persistent blood in urine, especially with a family history of kidney disease or hearing loss"],
  },
  {
    name: "Klinefelter Syndrome",
    category: "Genetic",
    demographic: "men",
    symptomKeywords: ["delayed puberty", "reduced muscle mass", "infertility", "taller than average height"],
    keySymptoms: ["infertility"],
    description:
      "A genetic condition where a male is born with an extra X chromosome, which can affect development, fertility, and hormone levels. Manageable with hormone therapy and specialist support. Informational only.",
    precautions: [],
    homeCareTips: [],
    whenToSeeADoctor: ["Concerns about delayed puberty or fertility should be discussed with a doctor for appropriate testing"],
  },
];

const seed = async () => {
  await connectDB();

  await Symptom.deleteMany();
  await Symptom.insertMany(symptomsData);
  console.log(`Seeded ${symptomsData.length} symptoms`);

  await DoctorProfile.deleteMany();
  await User.deleteMany({ role: "doctor" });

  for (const [idx, doc] of doctorsData.entries()) {
    const email = doc.name.toLowerCase().replace(/[^a-z]/g, "") + "@doctor.com";
    const user = await User.create({
      name: doc.name,
      email,
      password: "password123",
      role: "doctor",
      phone: doc.phone,
    });
    // Predictable filename so you can just drop a matching image into
    // frontend/public/images/doctors/ — e.g. "Dr. Ayesha Khan" -> dr-ayesha-khan.jpg
    const slug = doc.name.toLowerCase().replace(/\./g, "").trim().replace(/\s+/g, "-");
    await DoctorProfile.create({
      user: user._id,
      specialty: doc.specialty,
      fee: doc.fee,
      experienceYears: doc.experienceYears,
      bio: `${doc.name} is an experienced ${doc.specialty} with ${doc.experienceYears} years of practice.`,
      qualifications: doc.qualifications || [],
      department: doc.department || "",
      photoUrl: `/images/doctors/${slug}.jpg`,
      isApproved: true,
      status: "approved",
      ratingAverage: Number((3.8 + ((idx * 37) % 12) / 10).toFixed(1)),
      ratingCount: 5 + ((idx * 13) % 40),
      availability: defaultAvailability,
      licenseNumber: doc.licenseNumber,
      cnic: doc.cnic,
      graduationDegree: doc.graduationDegree,
      graduationInstitution: doc.graduationInstitution,
      specializationDegree: doc.specializationDegree,
      specializationInstitution: doc.specializationInstitution,
      workHistory: doc.workHistory || [],
    });
    console.log(`Seeded doctor: ${doc.name} (${email} / password123) - approved - expects image: public/images/doctors/${slug}.jpg`);
  }

  // One extra doctor left PENDING so you can test the admin approval flow immediately
  const pendingEmail = "drpendingtest@example.com";
  const pendingUser = await User.create({
    name: "Dr. Pending Test",
    email: pendingEmail,
    password: "password123",
    role: "doctor",
  });
  await DoctorProfile.create({
    user: pendingUser._id,
    specialty: "General Physician",
    fee: 1500,
    experienceYears: 3,
    bio: "Newly registered doctor awaiting admin approval.",
    photoUrl: "",
    isApproved: false,
    availability: defaultAvailability,
  });
  console.log(`Seeded PENDING doctor: Dr. Pending Test (${pendingEmail} / password123)`);

  // Admin account
  await User.deleteMany({ role: "admin" });
  const adminEmail = "admin@sehatcheck.com";
  await User.create({
    name: "Admin",
    email: adminEmail,
    password: "admin123",
    role: "admin",
  });
  console.log(`Seeded admin: ${adminEmail} / admin123`);

  // Patient accounts — realistic complete profiles so admin's patient
  // views and each patient's own profile/history aren't empty on first run.
  await User.deleteMany({ role: "patient" });
  const patientsData = [
    { name: "Ayesha Siddiqui", city: "Karachi", gender: "female", bloodGroup: "O+", dob: "1996-03-14", allergies: ["Penicillin"], chronic: ["Hypothyroidism"] },
    { name: "Bilal Hussain", city: "Lahore", gender: "male", bloodGroup: "A+", dob: "1990-07-22", allergies: ["Aspirin"], chronic: ["Hypertension"] },
    { name: "Sana Malik", city: "Islamabad", gender: "female", bloodGroup: "B+", dob: "1998-11-02", allergies: ["Dust"], chronic: ["Asthma"] },
    { name: "Hamza Sheikh", city: "Karachi", gender: "male", bloodGroup: "AB+", dob: "1985-01-30", allergies: ["Shellfish"], chronic: ["Type 2 Diabetes"] },
    { name: "Zara Fatima", city: "Rawalpindi", gender: "female", bloodGroup: "O-", dob: "2001-05-18", allergies: ["Pollen"], chronic: ["Anemia"] },
    { name: "Usman Tariq", city: "Faisalabad", gender: "male", bloodGroup: "A-", dob: "1993-09-09", allergies: ["Peanuts"], chronic: ["GERD"] },
    { name: "Mahnoor Iqbal", city: "Lahore", gender: "female", bloodGroup: "B-", dob: "1999-12-25", allergies: ["Latex"], chronic: ["PCOS"] },
    { name: "Ali Raza", city: "Multan", gender: "male", bloodGroup: "O+", dob: "1988-04-11", allergies: ["Sulfa drugs"], chronic: ["Hypertension"] },
    { name: "Fatima Noor", city: "Karachi", gender: "female", bloodGroup: "AB-", dob: "1995-08-07", allergies: ["Sulfa drugs"], chronic: ["Migraine"] },
    { name: "Kamran Yousuf", city: "Peshawar", gender: "male", bloodGroup: "A+", dob: "1980-02-14", allergies: ["Aspirin"], chronic: ["Coronary Artery Disease"] },
    { name: "Hira Aslam", city: "Islamabad", gender: "female", bloodGroup: "O+", dob: "2000-06-30", allergies: ["Dust"], chronic: ["Eczema"] },
    { name: "Danish Khalid", city: "Lahore", gender: "male", bloodGroup: "B+", dob: "1992-10-21", allergies: ["Peanuts"], chronic: ["Hypertension"] },
    { name: "Iqra Sultana", city: "Karachi", gender: "female", bloodGroup: "A+", dob: "1997-03-03", allergies: ["Pollen"], chronic: ["Migraine"] },
    { name: "Fahad Nawaz", city: "Rawalpindi", gender: "male", bloodGroup: "O-", dob: "1989-07-19", allergies: ["Penicillin"], chronic: ["GERD"] },
    { name: "Sadia Ahmed", city: "Multan", gender: "female", bloodGroup: "B+", dob: "1994-11-27", allergies: ["Latex"], chronic: ["Anemia"] },
    { name: "Junaid Iqbal", city: "Karachi", gender: "male", bloodGroup: "A+", dob: "1991-05-05", allergies: ["Shellfish"], chronic: ["Type 2 Diabetes"] },
    { name: "Nimra Baig", city: "Lahore", gender: "female", bloodGroup: "AB+", dob: "2002-01-12", allergies: ["Dust"], chronic: ["Asthma"] },
    { name: "Waleed Anjum", city: "Islamabad", gender: "male", bloodGroup: "O+", dob: "1986-09-16", allergies: ["Aspirin"], chronic: ["Hypertension"] },
  ];
  const patientUsers = [];
  for (const p of patientsData) {
    const email = p.name.toLowerCase().replace(/[^a-z]/g, "") + "@gmail.com";
    const user = await User.create({
      name: p.name,
      email,
      password: "password123",
      role: "patient",
      phone: `030${Math.floor(10000000 + Math.random() * 89999999)}`,
      city: p.city,
      gender: p.gender,
      bloodGroup: p.bloodGroup,
      dateOfBirth: new Date(p.dob),
      allergies: p.allergies,
      chronicConditions: p.chronic,
    });
    patientUsers.push(user);
  }
  console.log(`Seeded ${patientUsers.length} patient accounts (password123)`);

  // Illness reference data (informational, not diagnostic)
  await Illness.deleteMany();
  await Illness.insertMany(illnessesData);
  console.log(`Seeded ${illnessesData.length} illness reference entries`);

  // Synthetic historical symptom logs so analytics charts reflect a
  // realistic usage pattern (common conditions far more frequent than
  // rare ones, with seasonal bias for weather-linked illnesses) rather
  // than a flat random spread across every possible condition.
  await SymptomLog.deleteMany();

  // Common, everyday conditions are weighted much higher than rare ones —
  // this is what makes "trending" charts look like real usage instead of
  // noise spread evenly across 130+ possible illnesses.
  const HIGH_FREQUENCY = ["Common Cold", "Influenza (Flu)", "Migraine", "Gastroenteritis", "Food Poisoning", "Hypertension (High Blood Pressure)", "Type 2 Diabetes", "Gastroesophageal Reflux Disease (GERD)", "Irritable Bowel Syndrome (IBS)"];
  const MEDIUM_FREQUENCY = ["COVID-19", "Dengue Fever", "Typhoid Fever", "PCOS (Polycystic Ovary Syndrome)", "Iron-Deficiency Anaemia", "Asthma", "Allergic Reaction", "Osteoarthritis", "Major Depressive Disorder", "Generalized Anxiety Disorder (GAD)"];

  const illnessPatternPool = illnessesData.map((i) => {
    let weight = 1;
    if (HIGH_FREQUENCY.includes(i.name)) weight = 10;
    else if (MEDIUM_FREQUENCY.includes(i.name)) weight = 4;
    return {
      illness: i.name,
      symptoms: i.symptomKeywords.slice(0, 4),
      weight,
      weatherSensitive: !!i.weatherSensitive,
    };
  });
  const weightedPool = illnessPatternPool.flatMap((p) => Array(p.weight).fill(p));

  const CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar"];
  const specialtyPool = [
    "General Physician", "Cardiologist", "Dermatologist", "Pediatrician",
    "Gastroenterologist", "ENT Specialist", "Orthopedic", "Dentist",
  ];
  const syntheticLogs = [];
  const durationOptions = ["Less than a day", "1-3 days", "4-7 days", "More than a week"];
  const now = new Date();

  for (let i = 0; i < 950; i++) {
    // Weighted towards recent days so "trending this week/month" has a real signal
    const daysAgo = Math.floor(Math.pow(Math.random(), 1.6) * 365);
    const createdAt = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    const month = createdAt.getMonth(); // 0=Jan

    let pattern = weightedPool[Math.floor(Math.random() * weightedPool.length)];

    // Seasonal bias: bump dengue/malaria-style entries in monsoon (Jul-Sep),
    // and flu/cold-style entries in winter (Nov-Feb), by occasionally
    // re-rolling towards a weather-sensitive illness in the fitting season.
    const isMonsoon = month >= 6 && month <= 8;
    const isWinter = month === 10 || month === 11 || month <= 1;
    if ((isMonsoon || isWinter) && Math.random() < 0.35) {
      const seasonal = illnessPatternPool.filter((p) => p.weatherSensitive);
      if (seasonal.length) pattern = seasonal[Math.floor(Math.random() * seasonal.length)];
    }

    const useIllnessPattern = Math.random() > 0.2; // bias towards illness-matching symptoms
    const symptomNames = useIllnessPattern
      ? pattern.symptoms
      : [symptomsData[Math.floor(Math.random() * symptomsData.length)].name];

    // ~55% of logs belong to a real seeded patient; rest are anonymous
    // (not logged in), which reflects realistic mixed usage.
    const linkedPatient = Math.random() < 0.55 && patientUsers.length
      ? patientUsers[Math.floor(Math.random() * patientUsers.length)]
      : null;

    syntheticLogs.push({
      symptoms: symptomNames,
      symptomsDetail: symptomNames.map((name) => ({
        name,
        duration: durationOptions[Math.floor(Math.random() * durationOptions.length)],
      })),
      suggestedSpecialty: specialtyPool[Math.floor(Math.random() * specialtyPool.length)],
      urgencyLevel: ["routine", "routine", "routine", "urgent", "emergency"][Math.floor(Math.random() * 5)],
      matchedIllness: useIllnessPattern ? pattern.illness : null,
      patient: linkedPatient ? linkedPatient._id : null,
      age: linkedPatient ? undefined : 10 + Math.floor(Math.random() * 60),
      gender: linkedPatient ? linkedPatient.gender : ["male", "female"][Math.floor(Math.random() * 2)],
      city: linkedPatient ? linkedPatient.city : CITIES[Math.floor(Math.random() * CITIES.length)],
      createdAt,
    });
  }
  await SymptomLog.insertMany(syntheticLogs);
  console.log(`Seeded ${syntheticLogs.length} synthetic symptom logs for demo analytics`);

  // Appointments — a realistic mix of past (completed/cancelled) and
  // upcoming (pending/confirmed) bookings between seeded patients and
  // doctors, so patient history, doctor dashboards, and the admin
  // appointments tab all have real-looking data on first run.
  await Appointment.deleteMany();
  const approvedDoctors = await DoctorProfile.find({ isApproved: true });
  const appointmentSlots = ["09:00-09:30", "09:30-10:00", "10:00-10:30", "14:00-14:30", "14:30-15:00", "15:00-15:30"];
  const apptDocs = [];
  for (let i = 0; i < 140; i++) {
    const patient = patientUsers[Math.floor(Math.random() * patientUsers.length)];
    const doctor = approvedDoctors[Math.floor(Math.random() * approvedDoctors.length)];
    const daysOffset = Math.floor(Math.random() * 90) - 45; // -45 (past) to +45 (future)
    const date = new Date(now.getTime() + daysOffset * 24 * 60 * 60 * 1000);
    date.setHours(0, 0, 0, 0);
    const status = daysOffset < 0
      ? ["completed", "completed", "completed", "cancelled"][Math.floor(Math.random() * 4)]
      : ["pending", "confirmed"][Math.floor(Math.random() * 2)];

    apptDocs.push({
      patient: patient._id,
      doctor: doctor._id,
      date,
      timeSlot: appointmentSlots[Math.floor(Math.random() * appointmentSlots.length)],
      status,
      suggestedSpecialty: doctor.specialty,
    });
  }
  // Ignore rare unique-index collisions (same doctor/date/slot) — fine for demo seed data
  try {
    await Appointment.insertMany(apptDocs, { ordered: false });
  } catch {
    // some duplicates skipped, that's expected with random generation
  }
  console.log(`Seeded appointments for demo data`);

  console.log("Seeding complete!");
  process.exit(0);
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
