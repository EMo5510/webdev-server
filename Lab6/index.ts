import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";
import model from "./model";

const STATES = ["disconnected", "connected", "connecting", "disconnecting"];

export default function Lab6(app) {
  // Reports whether Mongoose is connected and whether the connection string is configured.
  app.get("/lab6/status", (req, res) => {
    const configured = Boolean(process.env.DATABASE_CONNECTION_STRING);
    const readyState = mongoose.connection.readyState;
    res.json({
      mongo: readyState === 1,
      state: STATES[readyState] ?? "unknown",
      readyState,
      database: mongoose.connection.name,
      connectionString: configured ? "set" : "not set",
      note: configured
        ? "DATABASE_CONNECTION_STRING is configured"
        : "DATABASE_CONNECTION_STRING not set, using local MongoDB",
    });
  });

  // Todos CRUD backed by the "todos" collection. ?completed=true|false filters.
  app.get("/lab6/todos", async (req, res) => {
    const { completed } = req.query;
    const filter =
      completed === undefined ? {} : { completed: completed === "true" };
    res.json(await model.find(filter));
  });
  app.get("/lab6/todos/:id", async (req, res) => {
    const todo = await model.findById(req.params.id);
    if (!todo) {
      res.status(404).json({ message: `Todo ${req.params.id} not found` });
      return;
    }
    res.json(todo);
  });
  app.post("/lab6/todos", async (req, res) => {
    const todo = await model.create({ ...req.body, _id: uuidv4() });
    res.json(todo);
  });
  app.put("/lab6/todos/:id", async (req, res) => {
    const { _id, ...updates } = req.body ?? {};
    const todo = await model.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { returnDocument: "after" },
    );
    if (!todo) {
      res.status(404).json({ message: `Todo ${req.params.id} not found` });
      return;
    }
    res.json(todo);
  });
  app.delete("/lab6/todos/:id", async (req, res) => {
    const status = await model.deleteOne({ _id: req.params.id });
    if (status.deletedCount === 0) {
      res.status(404).json({ message: `Todo ${req.params.id} not found` });
      return;
    }
    res.json(status);
  });
}
