import { Schema, model, models } from "mongoose";

const EmotionDistributionSchema = new Schema(
  {
    emotion: { type: String, required: true, trim: true },
    count: { type: Number, required: true, min: 0 },
    percentage: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false },
);

const WeeklyReportSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
      index: true,
    },
    weekStart: {
      type: Date,
      required: true,
      index: true,
    },
    weekEnd: {
      type: Date,
      required: true,
    },
    entryCount: {
      type: Number,
      required: true,
      min: 0,
    },
    dominantEmotion: {
      type: String,
      trim: true,
      default: null,
    },
    secondaryEmotion: {
      type: String,
      trim: true,
      default: null,
    },
    emotionDistribution: {
      type: [EmotionDistributionSchema],
      default: [],
    },
    trend: {
      type: String,
      enum: ["Improved", "Declined", "Remained Stable"],
      required: true,
    },
    moodStability: {
      type: String,
      enum: ["Stable", "Moderately Stable", "Highly Fluctuating"],
      required: true,
    },
    fluctuationLevel: {
      type: String,
      enum: ["Low", "Moderate", "High"],
      required: true,
    },
    transitionCount: {
      type: Number,
      required: true,
      min: 0,
    },
    summary: {
      type: String,
      trim: true,
      maxlength: [4000, "Summary cannot exceed 4,000 characters"],
      default: null,
    },
    recommendations: {
      type: [String],
      default: [],
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

WeeklyReportSchema.index({ userId: 1, weekStart: 1 }, { unique: true });

export const WeeklyReport =
  models.WeeklyReport ?? model("WeeklyReport", WeeklyReportSchema);
