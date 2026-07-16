const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};
export default requireAdmin;

export const isTrusted = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!req.user.isTrusted) {
      return res.status(403).json({ message: "User is not trusted" });
    }

    next();
  } catch (error) {
    return res.status(500).json({ message: "Server error istrustred" });
  }
};
