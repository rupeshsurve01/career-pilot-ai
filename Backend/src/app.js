const express = require("express");
const cors = require("cors");
const multer = require("multer");
const interviewRouter = require("./routes/interview.routes");

const app = express();
const origins = (process.env.FRONTEND_ORIGIN ||
  "http://localhost:5173,http://127.0.0.1:5173,https://carrierpilot-ai.netlify.app")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(cors({
  origin: origins,
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "X-Report-History"],
}));
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ success: true, message: "CareerPilot AI Backend Running" });
});

app.use("/api/interview", interviewRouter);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof multer.MulterError) {
    const tooLarge = error.code === "LIMIT_FILE_SIZE";
    return res.status(tooLarge ? 413 : 400).json({
      message: tooLarge ? "Resume must be 3 MB or smaller." : "Invalid upload. Use one PDF and check the text length.",
    });
  }
  if (error.status === 400 || error.status === 413) {
    return res.status(error.status).json({ message: "Invalid or oversized request." });
  }
  res.status(500).json({ message: "Could not process your request. Please try again." });
});

module.exports = app;
