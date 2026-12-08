import CoursesDao from "./dao";
import EnrollmentsDao from "../Enrollments/dao";
import { isEditor, rejectNonEditor } from "../auth";
export default function CourseRoutes(app) {
  const dao = CoursesDao();
  const enrollmentsDao = EnrollmentsDao();
  const findAllCourses = async (req, res) => {
    const courses = await dao.findAllCourses();
    res.send(courses);
  };
  const findCoursesForEnrolledUser = async (req, res) => {
    let { userId } = req.params;
    if (userId === "current") {
      const currentUser = req.session["currentUser"];
      if (!currentUser) {
        res.sendStatus(401);
        return;
      }
      userId = currentUser._id;
    }
    const courses = await enrollmentsDao.findCoursesForUser(userId);
    res.json(courses);
  };
  const findDashboardCourses = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!currentUser) {
      res.sendStatus(401);
      return;
    }
    const enrolled = await enrollmentsDao.findCoursesForUser(currentUser._id);
    if (!isEditor(currentUser)) {
      res.json(enrolled.filter(Boolean));
      return;
    }
    const authored = await dao.findCoursesByAuthor(currentUser._id);
    const byId = new Map();
    [...authored, ...enrolled]
      .filter(Boolean)
      .forEach((c) => byId.set((c as { _id: string })._id, c));
    res.json([...byId.values()]);
  };
  const createCourse = async (req, res) => {
    if (rejectNonEditor(req, res)) return;
    const currentUser = req.session["currentUser"];
    const { author, ...course } = req.body ?? {};
    const newCourse = await dao.createCourse({
      ...course,
      ...(currentUser ? { author: currentUser._id } : {}),
    });
    if (currentUser) {
      await enrollmentsDao.enrollUserInCourse(currentUser._id, newCourse._id);
    }
    res.json(newCourse);
  };
  const deleteCourse = async (req, res) => {
    if (rejectNonEditor(req, res)) return;
    const { courseId } = req.params;
    await enrollmentsDao.unenrollAllUsersFromCourse(courseId);
    const status = await dao.deleteCourse(courseId);
    res.send(status);
  };
  const updateCourse = async (req, res) => {
    if (rejectNonEditor(req, res)) return;
    const { courseId } = req.params;
    const { _id, author, ...courseUpdates } = req.body ?? {};
    const status = await dao.updateCourse(courseId, courseUpdates);
    res.send(status);
  };
  const findCourseById = async (req, res) => {
    const course = await dao.findCourseById(req.params.courseId);
    res.json(course);
  };
  const resolveEnrollee = (req, res) => {
    const currentUser = req.session["currentUser"];
    let { uid } = req.params;
    if (uid === "current") {
      if (!currentUser) {
        res.sendStatus(401);
        return null;
      }
      uid = currentUser._id;
    }
    if (currentUser && !isEditor(currentUser) && uid !== currentUser._id) {
      res.status(403).json({ message: "You can only change your own enrollments" });
      return null;
    }
    return uid;
  };
  const enrollUserInCourse = async (req, res) => {
    const uid = resolveEnrollee(req, res);
    if (!uid) return;
    const { cid } = req.params;
    const status = await enrollmentsDao.enrollUserInCourse(uid, cid);
    res.send(status);
  };
  const unenrollUserFromCourse = async (req, res) => {
    const uid = resolveEnrollee(req, res);
    if (!uid) return;
    const { cid } = req.params;
    const status = await enrollmentsDao.unenrollUserFromCourse(uid, cid);
    res.send(status);
  };
  const findUsersForCourse = async (req, res) => {
    const { cid } = req.params;
    const users = await enrollmentsDao.findUsersForCourse(cid);
    res.json(users);
  };
  app.get("/api/courses", findAllCourses);
  app.get("/api/users/current/dashboard", findDashboardCourses);
  app.get("/api/users/:userId/courses", findCoursesForEnrolledUser);
  app.post("/api/users/current/courses", createCourse);
  app.delete("/api/courses/:courseId", deleteCourse);
  app.put("/api/courses/:courseId", updateCourse);
  app.get("/api/courses/:courseId", findCourseById);
  app.post("/api/courses", createCourse);
  app.post("/api/users/:uid/courses/:cid", enrollUserInCourse);
  app.delete("/api/users/:uid/courses/:cid", unenrollUserFromCourse);
  app.get("/api/courses/:cid/users", findUsersForCourse);
}
