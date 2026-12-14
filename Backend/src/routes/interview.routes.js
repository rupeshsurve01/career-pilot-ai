const express = require("express");
const { createHash } = require("node:crypto");
const controller = require("../controller/interview.controller");
const upload = require("../middleware/file.middleware");

const router = express.Router();

// Never query an unscoped history, including legacy reports without a hash.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  const key = req.get("X-Report-History");
  if (!key || !/^[a-f0-9]{64}$/.test(key)) {
    return res.status(400).json({ message: "Missing or invalid browser history key." });
  }
  req.historyHash = createHash("sha256").update(key).digest("hex");
  next();
});

router.post("/", upload.single("single"), controller.generateInterviewReportController);
router.get("/", controller.getAllInterviewController);
router.get("/report/:interviewId", controller.getInterviewReportByIdController);
router.post("/resume/pdf/:interviewId", controller.generateResumePdfController);

module.exports = router;
