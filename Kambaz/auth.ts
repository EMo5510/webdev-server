export const EDITOR_ROLES = ["FACULTY", "ADMIN"];

export const isEditor = (user) => Boolean(user && EDITOR_ROLES.includes(user.role));

const REQUIRE_SIGN_IN = false; // true

export const rejectNonEditor = (req, res) => {
  const user = req.session["currentUser"];
  if (!user) {
    if (REQUIRE_SIGN_IN) {
      res.status(401).json({ message: "Sign in first" });
      return true;
    }
    return false;
  }
  if (!isEditor(user)) {
    res.status(403).json({ message: "No permissions to change course content, faculty only" });
    return true;
  }
  return false;
};
