const { randomUUID } = require("node:crypto");
const Report = require("../models/interviewReport.model");
const ai = require("../services/ai.service");

const publicFields = "_id title matchScore createdAt technicalQuestions behavioralQuestions skillGaps preparationPlan metadata";
const notFound = { message: "This interview plan wasn't found in this browser's history." };

async function readResume(buffer) {
  if (buffer.subarray(0, 5).toString() !== "%PDF-") return "";
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: buffer });
  try {
    const { pages } = await parser.getText();
    return pages.map((page) => page.text).join("\n").trim();
  } finally {
    await parser.destroy();
  }
}

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function sendFailure(res, error, fallback) {
  if (error.status === 503) {
    return res.status(503).json({ message: error.message });
  }
  if (error.name?.startsWith("Mongo") || error.name === "MongooseError") {
    return res.status(503).json({ message: "Report storage is unavailable. Please try again later." });
  }
  return res.status(500).json({ message: fallback });
}

async function generateInterviewReportController(req, res) {
  const jobDescription = text(req.body?.jobDescription);
  const selfDescription = text(req.body?.selfDescription) || text(req.body?.resumeDescription);
  if (!jobDescription || jobDescription.length > 5000) {
    return res.status(400).json({ message: "Enter a job description of up to 5,000 characters." });
  }
  if (selfDescription.length > 10000) {
    return res.status(400).json({ message: "Limit your profile to 10,000 characters." });
  }

  let resume = "";
  if (req.file) {
    try {
      resume = await readResume(req.file.buffer);
    } catch {
      // Invalid, encrypted or unreadable files must not silently produce an empty profile.
    }
    if (!resume) {
      return res.status(400).json({
        message: "Could not read the resume. Upload a PDF with selectable text or remove it and enter your profile.",
      });
    }
  }
  if (!resume && !selfDescription) {
    return res.status(400).json({ message: "Upload a PDF or enter your profile." });
  }

  try {
    const inputs = { resume, selfDescription, jobDescription };
    const generated = await ai.generateInterviewReport(inputs);
    const report = await Report.create({ ...generated, ...inputs, historyHash: req.historyHash });
    res.status(201).json({
      interviewReport: { ...generated, _id: report._id, createdAt: report.createdAt },
    });
  } catch (error) {
    sendFailure(res, error, "Failed to generate the interview plan. Please try again.");
  }
}

function findReport(req, fields) {
  const id = req.params.interviewId;
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  return Report.findOne({ _id: id, historyHash: req.historyHash }).select(fields).lean();
}

async function getInterviewReportByIdController(req, res) {
  const report = await findReport(req, publicFields);
  if (!report) return res.status(404).json(notFound);
  res.json(report);
}

async function getAllInterviewController(req, res) {
  const reports = await Report.find({ historyHash: req.historyHash })
    .sort({ createdAt: -1 })
    .select("_id title matchScore createdAt")
    .lean();
  res.json(reports);
}

async function generateResumePdfController(req, res) {
  const requestId = randomUUID();
  const start = Date.now();
  let stage = "report lookup";
  console.info("[resume] download requested", { requestId });
  try {
    const report = await findReport(req, "resume jobDescription selfDescription");
    if (!report) {
      console.warn("[resume] plan unavailable", { requestId });
      return res.status(404).json({ ...notFound, requestId });
    }
    stage = "resume generation";
    const pdf = await ai.generateResumePdf(report, requestId);
    stage = "PDF response";
    if (!Buffer.isBuffer(pdf) || pdf.subarray(0, 5).toString() !== "%PDF-") {
      throw new Error("Invalid PDF");
    }
    res.attachment(`resume_${report._id}.pdf`).send(pdf);
    console.info("[resume] PDF sent", { requestId, bytes: pdf.length, elapsedMs: Date.now() - start });
  } catch (error) {
    const source = error.cause ?? error;
    const status = stage === "report lookup" ? 503 :
      [502, 503].includes(error.status) ? error.status : 500;
    console.error("[resume] download failed", {
      requestId, stage, status, elapsedMs: Date.now() - start,
      reason: source.name, code: source.cause?.code || source.code || source.status,
    });
    const message = stage === "report lookup" ? "Report storage is unavailable. Please try again later." :
      status === 500 ? "Could not create a PDF. Please try again." : error.message;
    return res.status(status).json({ message, requestId });
  }
}

module.exports = {
  generateInterviewReportController,
  getInterviewReportByIdController,
  getAllInterviewController,
  generateResumePdfController,
};
