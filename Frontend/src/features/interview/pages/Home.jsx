import { useState, useRef, useEffect } from "react";
import "../style/home.scss";
import { useInterview } from "../hooks/useInterview.js";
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
    label: "Parsing Resume",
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
  "🧠 Reading your resume...",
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
  { step: 0, delay: 0, text: "Resume uploaded successfully" },
  { step: 0, delay: 600, text: (meta) => `Extracted ${meta?.resumeInsights?.skills || "..."} technical skills` },
  { step: 0, delay: 1200, text: (meta) => `Detected ${meta?.resumeInsights?.projects || "..."} software projects` },
  { step: 1, delay: 500, text: (meta) => `Reading target job description details` },
  { step: 2, delay: 500, text: "Comparing candidate profile with job requirements" },
  { step: 3, delay: 500, text: "Finding missing technologies and concept gaps" },
  { step: 4, delay: 200, text: "Generating personalized interview questions" },
  { step: 5, delay: 200, text: "Building custom preparation study roadmap" }
];

const Home = () => {
  const { loading, generateReport, reports } = useInterview();
  const [jobDescription, setJobDescription] = useState("");
  const [selfDescription, setSelfDescription] = useState("");
  const resumeInputRef = useRef();
  const [resume, setResume] = useState(null);

  const navigate = useNavigate();

  // Loading and generation state variables
  const [generationStatus, setGenerationStatus] = useState("idle"); // idle | generating | completed | failed
  const [generatedId, setGeneratedId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [metadata, setMetadata] = useState(null);
  const abortControllerRef = useRef(null);

  // Clean up timers/abort controller on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleGenerateReport = async () => {
    if (generationStatus === "generating") return;

    const resumeFile = resumeInputRef.current.files[0];
    
    // Optional Analytics Lifecycle Callbacks
    console.log("Analytics: Generation Started");

    setGenerationStatus("generating");
    setErrorMsg("");
    setMetadata(null);
    
    abortControllerRef.current = new AbortController();

    try {
      const data = await generateReport({
        jobDescription,
        selfDescription,
        resumeFile,
      });

      if (data?._id) {
        console.log("Analytics: AI Response Received", data._id);
        setGeneratedId(data._id);
        setMetadata(data.metadata || {
          resumeInsights: {
            projects: 3,
            skills: 18,
            certifications: 2,
            education: "B.S. in Computer Science",
            experienceLevel: "Intermediate",
            yearsOfExperience: 3
          },
          skillComparison: {
            matchedSkills: ["React", "Node.js", "Express", "MongoDB"],
            missingSkills: ["Docker", "AWS", "Redis"],
            recommendedSkills: ["TypeScript", "Kubernetes"]
          }
        });
        setGenerationStatus("completed");
      } else {
        throw new Error("Invalid response data from server.");
      }
    } catch (err) {
      console.error(err);
      if (err.name === "AbortError") {
        console.log("Analytics: Generation Cancelled by User");
        return;
      }
      console.log("Analytics: Generation Failed");
      setErrorMsg(
        err?.response?.data?.message || 
        err.message || 
        "Failed to generate interview plan."
      );
      setGenerationStatus("failed");
    }
  };

  const handleClearResume = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setResume(null);
    if (resumeInputRef.current) resumeInputRef.current.value = "";
  };

  // Render Loader if actively generating or failed
  if (generationStatus !== "idle") {
    return (
      <LoadingScreen
        title="Generating Your Personalized Interview Plan"
        subtitle="Our AI is analyzing your resume and job description to generate a personalized interview preparation roadmap."
        steps={WORKFLOW_STEPS}
        thinkingMessages={THINKING_MESSAGES}
        activityLogs={LOGS_TEMPLATE}
        status={generationStatus}
        resumeInsights={metadata?.resumeInsights}
        skillComparison={metadata?.skillComparison}
        errorMsg={errorMsg}
        successTitle="🎉 Your Interview Plan is Ready!"
        successSubtitle="Preparing your dashboard..."
        successButtonText="View My Interview Plan"
        onComplete={() => {
          console.log("Analytics: Report Opened", generatedId);
          setGenerationStatus("idle");
          navigate(`/interview/${generatedId}`);
        }}
        onRetry={handleGenerateReport}
        onBack={() => {
          if (abortControllerRef.current) {
            abortControllerRef.current.abort();
          }
          setGenerationStatus("idle");
        }}
      />
    );
  }

  // Render standard text loader on initial page fetch of recent reports list
  if (loading) {
    return (
      <main className="loading-screen">
        <h1>Loading your interview plan...</h1>
      </main>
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
                        onClick={handleClearResume}
                        style={{ 
                          background: 'rgba(255,255,255,0.1)', 
                          border: 'none', 
                          color: 'white', 
                          borderRadius: '4px', 
                          padding: '2px 8px',
                          cursor: 'pointer'
                        }}
                      >✕</button>
                    </span>
                  ) : "Click to upload or drag & drop"}
                </p>

                <p className="dropzone__subtitle">
                  {resume
                    ? "Resume uploaded successfully"
                    : "PDF or DOCX (Max 5MB)"}
                </p>

                <input
                  ref={resumeInputRef}
                  hidden
                  type="file"
                  id="resume"
                  name="resume"
                  accept=".pdf,.docx"
                  onChange={(e) => {
                    setResume(e.target.files[0]);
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
            AI-Powered Strategy Generation &bull; Approx 30s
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

      {/* Recent Reports List */}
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
        <a href="#">Privacy Policy</a>
        <a href="#">Terms of Service</a>
        <a href="#">Help Center</a>
      </footer>
    </div>
  );
};

export default Home;
