import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    _id: String,
    type: {
      type: String,
      enum: ["MULTIPLE_CHOICE", "TRUE_FALSE", "FILL_IN_BLANK"],
      default: "MULTIPLE_CHOICE",
    },
    title: String,
    points: { type: Number, default: 0 },
    question: String,
    choices: [String],
    correctAnswer: mongoose.Schema.Types.Mixed,
    possibleAnswers: [String],
  },
  { _id: false },
);

const schema = new mongoose.Schema(
  {
    _id: String,
    title: { type: String, default: "New Quiz" },
    course: String,
    description: String,
    published: { type: Boolean, default: false },
    quizType: {
      type: String,
      enum: ["GRADED_QUIZ", "PRACTICE_QUIZ", "GRADED_SURVEY", "UNGRADED_SURVEY"],
      default: "GRADED_QUIZ",
    },
    points: { type: Number, default: 0 },
    assignmentGroup: {
      type: String,
      enum: ["QUIZZES", "EXAMS", "ASSIGNMENTS", "PROJECT"],
      default: "QUIZZES",
    },
    shuffleAnswers: { type: Boolean, default: true },
    timeLimit: { type: Number, default: 20 },
    multipleAttempts: { type: Boolean, default: false },
    howManyAttempts: { type: Number, default: 1 },
    showCorrectAnswers: {
      type: String,
      enum: ["IMMEDIATELY", "AFTER_LAST_ATTEMPT", "AFTER_DUE_DATE", "NEVER"],
      default: "AFTER_DUE_DATE",
    },
    accessCode: { type: String, default: "" },
    oneQuestionAtATime: { type: Boolean, default: true },
    webcamRequired: { type: Boolean, default: false },
    lockQuestionsAfterAnswering: { type: Boolean, default: false },
    due: String,
    available: String,
    until: String,
    questions: { type: [questionSchema], default: [] },
  },
  { collection: "quizzes" },
);
export default schema;
