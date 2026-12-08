import mongoose from "mongoose";

const resultSchema = new mongoose.Schema(
  {
    questionId: String,
    answer: mongoose.Schema.Types.Mixed,
    correct: Boolean,
    earned: Number,
    points: Number,
  },
  { _id: false },
);

const schema = new mongoose.Schema(
  {
    _id: String,
    quiz: { type: String, ref: "QuizModel" },
    course: String,
    user: { type: String, ref: "UserModel" },
    attempt: Number,
    score: Number,
    total: Number,
    results: { type: [resultSchema], default: [] },
    submittedAt: { type: Date, default: Date.now },
  },
  { collection: "quizAttempts" },
);
export default schema;
