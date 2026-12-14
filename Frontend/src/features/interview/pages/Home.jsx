import { useState, useRef, useEffect, useCallback } from "react";
import "../style/home.scss";
import { generateInterviewReport, getAllInterviewReports } from "../services/interview.api.js";
import { useNavigate } from "react-router";
import LoadingScreen from "../components/LoadingScreen";
import { 
  FileText, 
  Search, 
  Layers, 
  TrendingUp, 
  HelpCircle, 
  Map 
} from "lucide-react";

// Workflow steps configuration
const WORKFLOW_STEPS = [
  {
    id: 1,
    label: "Reading Your Profile",
    description: "Extracting education, projects and skills",
    explanation: "Extracting your projects, education, certifications, and technical skills from your profile.",
    icon: <FileText size={16} />,
  },
  {
    id: 2,
    label: "Understanding Job Description",
    description: "Reading responsibilities and requirements",
    explanation: "Reading required technologies, responsibilities, and expectations from the target job description.",
    icon: <Search size={16} />,
  },
  {
    id: 3,
    label: "Comparing Skills",
    description: "Matching resume with job description",
    explanation: "Matching your resume against employer requirements to determine structural alignment.",
    icon: <Layers size={16} />,
  },
  {
    id: 4,
    label: "Finding Skill Gaps",
    description: "Identifying missing technologies",
    explanation: "Identifying key technologies and concepts that need improvement for this specific role.",
    icon: <TrendingUp size={16} />,
  },
  {
    id: 5,
    label: "Generating Interview Questions",
    description: "Creating personalized questions",
    explanation: "Creating customized technical and behavioral interview questions tailored to your profile.",
    icon: <HelpCircle size={16} />,
  },
  {
    id: 6,
    label: "Building Study Roadmap",
    description: "Preparing learning recommendations",
    explanation: "Preparing a structured, customized preparation roadmap based on your strengths and weaknesses.",
    icon: <Map size={16} />,
  },
];

// Rotating AI thinking messages
const THINKING_MESSAGES = [
  "🧠 Reading your profile...",
  "🔍 Extracting technical skills...",
  "📄 Understanding the job description...",
  "⚖ Comparing your profile with job requirements...",
  "🎯 Identifying skill gaps...",
  "💬 Generating personalized interview questions...",
  "📚 Building your preparation roadmap...",
  "✨ Finalizing your interview plan..."
];

// Activity log typing templates
const LOGS_TEMPLATE = [
  { step: 0, delay: 0, text: "Profile submitted" },
  { step: 0, delay: 600, text: (meta) => `Extracted ${meta?.resumeInsights?.skills ?? "..."} technical skills` },
  { step: 0, delay: 1200, text: (meta) => `Detected ${meta?.resumeInsights?.projects ?? "..."} software projects` },
  { step: 1, delay: 500, text: "Reading target job description details" },
  { step: 2, delay: 500, text: "Comparing candidate profile with job requirements" },
  { step: 3, delay: 500, text: "Finding missing technologies and concept gaps" },
  { step: 4, delay: 200, text: "Generating personalized interview questions" },
  { step: 5, delay: 200, text: "Building custom preparation study roadmap" }
];

const Home = () => {
  const [jobDescription, setJobDescription] = useState("");
  const [selfDescription, setSelfDescription] = useState("");
  const [resume, setResume] = useState(null);
  const [reports, setReports] = useState([]);
  const [historyError, setHistoryError] = useState("");
  const [generationStatus, setGenerationStatus] = useState("idle");
  const [generated, setGenerated] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [attempt, setAttempt] = useState(0);
  const abortControllerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const history = new AbortController();
    getAllInterviewReports(history.signal)
      .then(setReports)
      .catch(() => {
        if (!history.signal.aborted) setHistoryError("Could not load recent plans. Refresh to try again.");
      });
    return () => {
      history.abort();
      abortControllerRef.current?.abort();
    };
  }, []);

  const selectResume = (file) => {
    if (!file) return;
    setResume(null);
    if (!/\.pdf$/i.test(file.name) || !file.size || file.size > 3 * 1024 * 1024) {
      setErrorMsg("Choose a non-empty PDF up to 3 MB.");
      return;
    }
    setErrorMsg("");
    setResume(file);
  };

  const handleGenerateReport = async () => {
    if (generationStatus === "generating") return;
    if (!jobDescription.trim() || (!resume && !selfDescription.trim())) {
      setErrorMsg("Enter a job description and either upload your resume or describe your experience.");
      return;
    }

    setAttempt((n) => n + 1);
    setGenerationStatus("generating");
    setErrorMsg("");
    const controller = new AbortController();
    abortControllerRef.current = controller;
    try {
      const data = await generateInterviewReport({
        jobDescription: jobDescription.trim(),
        selfDescription: selfDescription.trim(),
        resumeFile: resume,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setGenerated(data);
      setGenerationStatus("completed");
    } catch (err) {
      if (controller.signal.aborted) return;
      setErrorMsg(err.response?.data?.message || err.message || "Could not generate your plan.");
      setGenerationStatus("failed");
    }
  };

  const openPlan = useCallback(() => {
    navigate(`/interview/${generated._id}`);
  }, [generated, navigate]);

  const handleClearResume = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setResume(null);
    setErrorMsg("");
  };

  if (generationStatus !== "idle") {
    return (
      <LoadingScreen
        key={attempt}
        title="Generating Your Personalized Interview Plan"
        subtitle="Our AI is analyzing your profile and the job requirements to build your preparation roadmap."
        steps={WORKFLOW_STEPS}
        thinkingMessages={THINKING_MESSAGES}
        activityLogs={LOGS_TEMPLATE}
        status={generationStatus}
        resumeInsights={generated?.metadata?.resumeInsights}
        skillComparison={generated?.metadata?.skillComparison}
        errorMsg={errorMsg}
        successTitle="Your Interview Plan is Ready!"
        successButtonText="View My Interview Plan"
        onComplete={openPlan}
        onRetry={handleGenerateReport}
        onBack={() => setGenerationStatus("idle")}
      />
    );
  }

  return (
    <div className="home-page">
      {/* Page Header */}
      <header className="page-header">
        <h1>
          Create Your Custom <span className="highlight">Interview Plan</span>
        </h1>
        <p>
          Let our AI analyze the job requirements and your unique profile to
          build a winning strategy.
        </p>
      </header>

      {/* Main Card */}
      <div className="interview-card">
        <div className="interview-card__body">
          {/* Left Panel - Job Description */}
          <div className="panel panel--left">
            <div className="panel__header">
              <span className="panel__icon">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                  <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                </svg>
              </span>
              <h2>Target Job Description</h2>
              <span className="badge badge--required">Required</span>
            </div>
            <textarea
              value={jobDescription}
              aria-label="Target job description"
              onChange={(e) => {
                setJobDescription(e.target.value);
              }}
              className="panel__textarea"
              placeholder={`Paste the full job description here...\ne.g. 'Senior Frontend Engineer at Google requires proficiency in React, TypeScript, and large-scale system design...'`}
              maxLength={5000}
            />
            <div className="char-counter">{jobDescription.length} / 5000 chars</div>
          </div>

          {/* Vertical Divider */}
          <div className="panel-divider" />

          {/* Right Panel - Profile */}
          <div className="panel panel--right">
            <div className="panel__header">
              <span className="panel__icon">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </span>
              <h2>Your Profile</h2>
            </div>

            {/* Upload Resume */}
            <div className="upload-section">
              <label className="section-label">
                Upload Resume
                <span className="badge badge--best">Best Results</span>
              </label>

              <label
                className={`dropzone ${resume ? "dropzone--uploaded" : ""}`}
                htmlFor="resume"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  selectResume(e.dataTransfer.files[0]);
                }}
              >
                <span className="dropzone__icon">
                  {resume ? (
                    // Uploaded Icon
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  ) : (
                    // Upload Icon
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="16 16 12 12 8 16" />
                      <line x1="12" y1="12" x2="12" y2="21" />
                      <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
                    </svg>
                  )}
                </span>

                <p className="dropzone__title">
                  {resume ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {resume.name}
                      <button 
                        aria-label="Remove resume"
                        onClick={handleClearResume}
                        style={{ 
                          background: 'rgba(255,255,255,0.1)', 
                          border: 'none', 
                          color: 'white', 
                          borderRadius: '4px', 
                          padding: '2px 8px',
                          cursor: 'pointer'
                        }}
                      >&times;</button>
                    </span>
                  ) : "Click to upload or drag & drop"}
                </p>

                <p className="dropzone__subtitle">
                  {resume
                    ? "Resume selected"
                    : "PDF with selectable text (max 3 MB)"}
                </p>

                <input
                  hidden
                  type="file"
                  id="resume"
                  name="resume"
                  accept=".pdf,application/pdf"
                  onChange={(e) => {
                    selectResume(e.target.files[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            {/* OR Divider */}
            <div className="or-divider">
              <span>OR</span>
            </div>

            {/* Quick Self-Description */}
            <div className="self-description">
              <label className="section-label" htmlFor="selfDescription">
                Quick Self-Description
              </label>
              <textarea
                onChange={(e) => {
                  setSelfDescription(e.target.value);
                }}
                value={selfDescription}
                maxLength={10000}
                id="selfDescription"
                name="selfDescription"
                className="panel__textarea panel__textarea--short"
                placeholder="Briefly describe your experience, key skills, and years of experience if you don't have a resume handy..."
              />
            </div>

            {/* Info Box */}
            <div className="info-box">
              <span className="info-box__icon">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line
                    x1="12"
                    y1="8"
                    x2="12"
                    y2="12"
                    stroke="#1a1f27"
                    strokeWidth="2"
                  />
                  <line
                    x1="12"
                    y1="16"
                    x2="12.01"
                    y2="16"
                    stroke="#1a1f27"
                    strokeWidth="2"
                  />
                </svg>
              </span>
              <p>
                Either a <strong>Resume</strong> or a{" "}
                <strong>Self Description</strong> is required to generate a
                personalized plan.
              </p>
            </div>
          </div>
        </div>

        {/* Card Footer */}
        <div className="interview-card__footer">
          <span className="footer-info">
            {errorMsg ? <span role="alert">{errorMsg}</span> : "AI-powered strategy generation • Approx. 30s"}
          </span>
          <button onClick={handleGenerateReport} className="generate-btn">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
            </svg>
            Generate My Interview Strategy
          </button>
        </div>
      </div>

      {historyError && <p role="alert">{historyError}</p>}
      {reports?.length > 0 && (
        <section className="recent-reports">
          <h2>My Recent Interview Plans</h2>
          <ul className="reports-list">
            {reports.map((report) => (
              <li
                key={report._id}
                className="report-item"
                onClick={() => navigate(`/interview/${report._id}`)}
              >
                <h3>{report.title || "Untitled Position"}</h3>
                <p className="report-meta">
                  Generated on {new Date(report.createdAt).toLocaleDateString()}
                </p>
                <p
                  className={`match-score ${report.matchScore >= 80 ? "score--high" : report.matchScore >= 60 ? "score--mid" : "score--low"}`}
                >
                  Match Score: {report.matchScore}%
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Page Footer */}
      <footer className="page-footer">
        Plans are available in this browser only. Clearing site data removes access to them.
      </footer>
    </div>
  );
};

export default Home;
