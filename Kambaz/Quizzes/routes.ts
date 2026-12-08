import QuizzesDao from "./dao";
import QuizAttemptsDao from "../QuizAttempts/dao";

const EDITOR_ROLES = ["FACULTY", "ADMIN"];
const today = () => new Date().toISOString().slice(0, 10);

const canEdit = (user) => Boolean(user && EDITOR_ROLES.includes(user.role));

const forStudent = (quiz) => {
  const { accessCode, ...rest } = quiz.toObject ? quiz.toObject() : quiz;
  return {
    ...rest,
    requiresAccessCode: Boolean(accessCode),
    questions: (rest.questions ?? []).map(
      ({ correctAnswer, possibleAnswers, ...q }) => q,
    ),
  };
};

const attemptsAllowed = (quiz) =>
  quiz.multipleAttempts ? Math.max(quiz.howManyAttempts ?? 1, 1) : 1;

const isSurvey = (quiz) => quiz.quizType?.includes("SURVEY");

const answered = (answer) =>
  answer !== undefined && answer !== null && `${answer}`.trim() !== "";

const isCorrect = (question, answer) => {
  if (!answered(answer)) return false;
  switch (question.type) {
    case "TRUE_FALSE":
      return `${answer}` === `${question.correctAnswer}`;
    case "FILL_IN_BLANK":
      return (question.possibleAnswers ?? []).some(
        (p) => p.trim().toLowerCase() === `${answer}`.trim().toLowerCase(),
      );
    default:
      return answer === question.correctAnswer;
  }
};

// Surveys: a graded survey gives full credit for any answer, an ungraded survey gives none.
const grade = (quiz, answers = {}) => {
  const results = quiz.questions.map((question) => {
    const answer = answers[question._id];
    const points = question.points ?? 0;
    let correct;
    if (isSurvey(quiz)) {
      correct = answered(answer);
    } else {
      correct = isCorrect(question, answer);
    }
    const earned =
      quiz.quizType === "UNGRADED_SURVEY" ? 0 : correct ? points : 0;
    return { questionId: question._id, answer, correct, earned, points };
  });
  const score = results.reduce((sum, r) => sum + r.earned, 0);
  const total = results.reduce((sum, r) => sum + r.points, 0);
  return { results, score, total };
};

const canShowAnswers = (quiz, attemptsUsed) => {
  switch (quiz.showCorrectAnswers) {
    case "IMMEDIATELY":
      return true;
    case "AFTER_LAST_ATTEMPT":
      return attemptsUsed >= attemptsAllowed(quiz);
    case "AFTER_DUE_DATE":
      return Boolean(quiz.due) && today() > quiz.due;
    default:
      return false;
  }
};

const correctAnswersFor = (quiz) =>
  Object.fromEntries(
    quiz.questions.map((q) => [
      q._id,
      q.type === "FILL_IN_BLANK" ? q.possibleAnswers : q.correctAnswer,
    ]),
  );

export default function QuizRoutes(app) {
  const dao = QuizzesDao();
  const attemptsDao = QuizAttemptsDao();

  const requireUser = (req, res) => {
    const user = req.session["currentUser"];
    if (!user) {
      res.status(401).json({ message: "Sign in first" });
      return null;
    }
    return user;
  };
  const requireEditor = (req, res) => {
    const user = requireUser(req, res);
    if (!user) return null;
    if (!canEdit(user)) {
      res.status(403).json({ message: "Only faculty can change quizzes" });
      return null;
    }
    return user;
  };

  const findQuizzesForCourse = async (req, res) => {
    const user = req.session["currentUser"];
    const quizzes = await dao.findQuizzesForCourse(req.params.courseId);
    if (canEdit(user)) {
      res.json(quizzes);
      return;
    }
    res.json(quizzes.filter((q) => q.published).map(forStudent));
  };
  const findQuizById = async (req, res) => {
    const user = req.session["currentUser"];
    const quiz = await dao.findQuizById(req.params.quizId);
    if (!quiz || (!canEdit(user) && !quiz.published)) {
      res.status(404).json({ message: `Quiz ${req.params.quizId} not found` });
      return;
    }
    res.json(canEdit(user) ? quiz : forStudent(quiz));
  };
  const createQuizForCourse = async (req, res) => {
    if (!requireEditor(req, res)) return;
    const created = await dao.createQuiz({
      ...req.body,
      course: req.params.courseId,
    });
    res.json(created);
  };
  const updateQuiz = async (req, res) => {
    if (!requireEditor(req, res)) return;
    const updated = await dao.updateQuiz(req.params.quizId, req.body);
    if (!updated) {
      res.status(404).json({ message: `Quiz ${req.params.quizId} not found` });
      return;
    }
    res.json(updated);
  };
  const deleteQuiz = async (req, res) => {
    if (!requireEditor(req, res)) return;
    await attemptsDao.deleteAttemptsForQuiz(req.params.quizId);
    const status = await dao.deleteQuiz(req.params.quizId);
    res.send(status);
  };

  // Current user's attempts for one quiz, with correct answers when the quiz allows it.
  const findMyAttempts = async (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const quiz = await dao.findQuizById(req.params.quizId);
    if (!quiz) {
      res.status(404).json({ message: `Quiz ${req.params.quizId} not found` });
      return;
    }
    const attempts = await attemptsDao.findAttemptsForQuiz(quiz._id, user._id);
    const show = canShowAnswers(quiz, attempts.length);
    res.json({
      attempts,
      attemptsAllowed: attemptsAllowed(quiz),
      correctAnswers: show ? correctAnswersFor(quiz) : null,
    });
  };
  // Current user's attempts for every quiz in a course (for scores on the quiz list).
  const findMyAttemptsForCourse = async (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    res.json(await attemptsDao.findAttemptsForCourse(req.params.courseId, user._id));
  };

  const submitAttempt = async (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const quiz = await dao.findQuizById(req.params.quizId);
    if (!quiz || !quiz.published) {
      res.status(404).json({ message: `Quiz ${req.params.quizId} not found` });
      return;
    }
    const now = today();
    if ((quiz.available && now < quiz.available) || (quiz.until && now > quiz.until)) {
      res.status(403).json({ message: "This quiz is not available right now" });
      return;
    }
    if (quiz.accessCode && req.body.accessCode !== quiz.accessCode) {
      res.status(403).json({ message: "Incorrect access code" });
      return;
    }
    const used = await attemptsDao.countAttempts(quiz._id, user._id);
    if (used >= attemptsAllowed(quiz)) {
      res.status(403).json({ message: "No attempts left for this quiz" });
      return;
    }
    const graded = grade(quiz, req.body.answers);
    const attempt = await attemptsDao.createAttempt({
      ...graded,
      quiz: quiz._id,
      course: quiz.course,
      user: user._id,
      attempt: used + 1,
    });
    res.json({
      attempt,
      attemptsAllowed: attemptsAllowed(quiz),
      correctAnswers: canShowAnswers(quiz, used + 1) ? correctAnswersFor(quiz) : null,
    });
  };

  const previewQuiz = async (req, res) => {
    if (!requireEditor(req, res)) return;
    const quiz = await dao.findQuizById(req.params.quizId);
    if (!quiz) {
      res.status(404).json({ message: `Quiz ${req.params.quizId} not found` });
      return;
    }
    res.json({
      attempt: { ...grade(quiz, req.body.answers), attempt: 0, preview: true },
      attemptsAllowed: attemptsAllowed(quiz),
      correctAnswers: correctAnswersFor(quiz),
    });
  };

  app.get("/api/courses/:courseId/quizzes", findQuizzesForCourse);
  app.post("/api/courses/:courseId/quizzes", createQuizForCourse);
  app.get("/api/courses/:courseId/quiz-attempts", findMyAttemptsForCourse);
  app.get("/api/quizzes/:quizId", findQuizById);
  app.put("/api/quizzes/:quizId", updateQuiz);
  app.delete("/api/quizzes/:quizId", deleteQuiz);
  app.get("/api/quizzes/:quizId/attempts", findMyAttempts);
  app.post("/api/quizzes/:quizId/attempts", submitAttempt);
  app.post("/api/quizzes/:quizId/preview", previewQuiz);
}
