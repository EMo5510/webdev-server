import { v4 as uuidv4 } from "uuid";
import model from "./model";

export default function CoursesDao() {
  function findAllCourses() {
    return model.find({}, { name: 1, description: 1, image: 1, author: 1 });
  }
  function findCoursesByAuthor(userId) {
    return model.find({ author: userId });
  }
  function findCourseById(courseId) {
    return model.findById(courseId);
  }
  function createCourse(course) {
    const newCourse = { ...course, _id: uuidv4() };
    return model.create(newCourse);
  }
  function deleteCourse(courseId) {
    return model.deleteOne({ _id: courseId });
  }
  function updateCourse(courseId, courseUpdates) {
    return model.updateOne({ _id: courseId }, { $set: courseUpdates });
  }
  return {
    findAllCourses,
    findCourseById,
    findCoursesByAuthor,
    createCourse,
    deleteCourse,
    updateCourse,
  };
}
