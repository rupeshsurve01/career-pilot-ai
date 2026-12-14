const mongoose = require("mongoose");

const technicalQuestionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: [true, "Technical Question is Required"],
    },
    intention: {
      type: String,
      required: [true, "Intention is Required"],
    },
    answer: {
      type: String,
      required: [true, "Answer is Required"],
    },
  },
  {
    _id: false,
  },
);

const behavioralQuestionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: [true, "Behavioral Question is Required"],
    },
    intention: {
      type: String,
      required: [true, "Intention is Required"],
    },
    answer: {
      type: String,
      required: [true, "Answer is Required"],
    },
  },
  {
    _id: false,
  },
);

const skillGapSchema = new mongoose.Schema(
  {
    skill: {
      type: String,
      required: [true, "Skill is Required"],
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high"],
      required: [true, "Severity is Required"],
    },
  },
  {
    _id: false,
  },
);

const preparationPlanSchema = new mongoose.Schema(
  {
    day: {
      type: Number,
      required: [true, "Day is Required"],
    },
    focus: {
      type: String,
      required: [true, "Focus is Required"],
    },
    tasks: {
      type: [String],
      required: [true, "Tasks are Required"],
    },
  },
  {
    _id: false,
  },
);

const resumeInsightsSchema = new mongoose.Schema(
  {
    projects: { type: Number, default: 0 },
    skills: { type: Number, default: 0 },
    certifications: { type: Number, default: 0 },
    education: { type: String, default: "" },
    experienceLevel: { type: String, default: "" },
    yearsOfExperience: { type: Number, default: 0 },
  },
  {
    _id: false,
  },
);

const skillComparisonSchema = new mongoose.Schema(
  {
    matchedSkills: [String],
    missingSkills: [String],
    recommendedSkills: [String],
  },
  {
    _id: false,
  },
);

const generationStatsSchema = new mongoose.Schema(
  {
    generationTimeMs: { type: Number },
    modelName: { type: String },
  },
  {
    _id: false,
  },
);

const metadataSchema = new mongoose.Schema(
  {
    resumeInsights: { type: resumeInsightsSchema, default: () => ({}) },
    skillComparison: { type: skillComparisonSchema, default: () => ({}) },
    generationStats: { type: generationStatsSchema, default: () => ({}) },
  },
  {
    _id: false,
  },
);

const interviewReportSchema = new mongoose.Schema(
  {
    jobDescription: {
      type: String,
      required: [true, "Job Description is Required"],
    },

    resume: {
      type: String,
    },

    selfDescription: {
      type: String,
    },

    matchScore: {
      type: Number,
      min: 0,
      max: 100,
    },

    technicalQuestions: [technicalQuestionSchema],
    behavioralQuestions: [behavioralQuestionSchema],
    skillGaps: [skillGapSchema],
    preparationPlan: [preparationPlanSchema],
    metadata: {
      type: metadataSchema,
      default: () => ({}),
    },
    historyHash: {
      type: String,
      required: true,
      select: false,
    },
    title: {
      type: String,
      required: [true, "Job title is Required "],
    },
  },
  {
    timestamps: true,
  },
);

interviewReportSchema.index({ historyHash: 1, createdAt: -1 });

const interviewReportModel = mongoose.model(
  "InterviewReport",
  interviewReportSchema,
);

module.exports = interviewReportModel;
