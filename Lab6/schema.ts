import mongoose from "mongoose";
const todoSchema = new mongoose.Schema(
  {
    _id: String,
    title: { type: String, default: "New Todo" },
    description: { type: String, default: "" },
    completed: { type: Boolean, default: false },
  },
  { collection: "todos" },
);
export default todoSchema;
