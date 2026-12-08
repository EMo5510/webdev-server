import { v4 as uuidv4 } from "uuid";
import model from "./model";

export default function QuizzesDao() {
  function findQuizzesForCourse(courseId) {
    return model.find({ course: courseId });
  }
  function findQuizById(quizId) {
    return model.findById(quizId);
  }
  function createQuiz(quiz) {
    const { _id, ...rest } = quiz;
    return model.create({ ...rest, _id: uuidv4() });
  }
  function deleteQuiz(quizId) {
    return model.deleteOne({ _id: quizId });
  }
  function updateQuiz(quizId, updates) {
    const { _id, ...rest } = updates;
    return model.findByIdAndUpdate(
      quizId,
      { $set: rest },
      { returnDocument: "after" },
    );
  }
  return {
    findQuizzesForCourse,
    findQuizById,
    createQuiz,
    deleteQuiz,
    updateQuiz,
  };
}
