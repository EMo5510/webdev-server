import { v4 as uuidv4 } from "uuid";
import model from "./model";

export default function QuizAttemptsDao() {
  function findAttemptsForQuiz(quizId, userId) {
    return model.find({ quiz: quizId, user: userId }).sort({ attempt: 1 });
  }
  function findAttemptsForCourse(courseId, userId) {
    return model.find({ course: courseId, user: userId }).sort({ attempt: 1 });
  }
  function countAttempts(quizId, userId) {
    return model.countDocuments({ quiz: quizId, user: userId });
  }
  function createAttempt(attempt) {
    return model.create({ ...attempt, _id: uuidv4() });
  }
  function deleteAttemptsForQuiz(quizId) {
    return model.deleteMany({ quiz: quizId });
  }
  return {
    findAttemptsForQuiz,
    findAttemptsForCourse,
    countAttempts,
    createAttempt,
    deleteAttemptsForQuiz,
  };
}
