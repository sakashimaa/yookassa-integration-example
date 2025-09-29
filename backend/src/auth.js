const jwt = require("jsonwebtoken");
const { Request, Response, NextFunction } = require("express");

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

const generateToken = (userId) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "30d" });
};

const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Токен не предоставлен" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Неверный токен" });
  }
};

module.exports = {
  generateToken,
  verifyToken
};
