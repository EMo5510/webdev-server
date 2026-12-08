import { v4 as uuidv4 } from "uuid";
import model from "./model";
export default function EnrollmentsDao() {
  function findEnrollmentsForUser(userId) {
    return model.find({ user: userId });
  }
  async function findUsersForCourse(courseId) {
    const enrollments = await model.find({ course: courseId }).populate("user");
    return enrollments.map((enrollment) => enrollment.user);
  }
  async function enrollUserInCourse(userId, courseId) {
    const _id = `${userId}-${courseId}`;
    const existing = await model.findById(_id);
    if (existing) return existing;
    return model.create({ user: userId, course: courseId, _id });
  }
  function unenrollUserFromCourse(user, course) {
    return model.deleteOne({ user, course });
  }
  async function findCoursesForUser(userId) {
    const enrollments = await model.find({ user: userId }).populate("course");
    return enrollments.map((enrollment) => enrollment.course);
  }
  function unenrollAllUsersFromCourse(courseId) {
    return model.deleteMany({ course: courseId });
  }
  return {
    findCoursesForUser,
    findUsersForCourse,
    unenrollAllUsersFromCourse,
    findEnrollmentsForUser,
    enrollUserInCourse,
    unenrollUserFromCourse,
  };
}
