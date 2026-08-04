import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization?.startsWith("Bearer")) {
      token = req.headers.authorization.split(" ")[1];

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user) {
        return res.status(401).json({ message: "User not found" });
      }
      if ((decoded.tokenVersion || 0) !== (req.user.tokenVersion || 0)) {
        return res
          .status(401)
          .json({ message: "Session expired, please log in again" });
      }
      if (req.user.isBlocked) {
        return res.status(403).json({ message: "Your account has been blocked" });
      }

      next();
    } else {
      return res.status(401).json({ message: "Not authorized" });
    }
  } catch (error) {
    return res.status(401).json({ message: "Token failed" });
  }
};
