import AssignmentsDao from "./dao";
import { rejectNonEditor } from "../auth";

export default function AssignmentRoutes(app) {
  const dao = AssignmentsDao();
  const findAssignmentsForCourse = async (req, res) => {
    const { courseId } = req.params;
    const assignments = await dao.findAssignmentsForCourse(courseId);
    res.json(assignments);
  };
  const createAssignmentForCourse = async (req, res) => {
    if (rejectNonEditor(req, res)) return;
    const created = await dao.createAssignment({
      ...req.body,
      course: req.params.courseId,
    });
    res.json(created);
  };
  const updateAssignment = async (req, res) => {
    if (rejectNonEditor(req, res)) return;
    const status = await dao.updateAssignment(
      req.params.assignmentId,
      req.body,
    );
    res.send(status);
  };
  const deleteAssignment = async (req, res) => {
    if (rejectNonEditor(req, res)) return;
    const status = await dao.deleteAssignment(req.params.assignmentId);
    res.send(status);
  };
  app.get("/api/courses/:courseId/assignments", findAssignmentsForCourse);
  app.post("/api/courses/:courseId/assignments", createAssignmentForCourse);
  app.put("/api/assignments/:assignmentId", updateAssignment);
  app.delete("/api/assignments/:assignmentId", deleteAssignment);
}
