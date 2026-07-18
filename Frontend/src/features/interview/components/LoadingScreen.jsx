import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { 
  Cpu, 
  CheckCircle2, 
  Loader2, 
  AlertCircle, 
  ShieldCheck, 
  ArrowRight, 
  FileText, 
  Search, 
  LineChart, 
  BrainCircuit, 
  RefreshCw, 
  ChevronLeft, 
  Terminal, 
  Lightbulb, 
  User, 
  Code, 
  Award, 
  Folder 
} from "lucide-react";
import { useLoadingWorkflow } from "../hooks/useLoadingWorkflow";
import "../style/loading.scss";

// ==========================================================================
// Animated Counter Subcomponent for Resume Insights
// ==========================================================================
const AnimatedCounter = ({ from = 0, to, duration = 800 }) => {
  const [count, setCount] = useState(from);
  
  useEffect(() => {
    let start = from;
    const end = parseInt(to, 10);
    if (isNaN(end)) {
      setCount(to);
      return;
    }
    if (start === end) {
      setCount(end);
      return;
    }
    
    const range = end - start;
    let current = start;
    const increment = end > start ? 1 : -1;
    // Cap step time to keep rendering smooth (min 15ms)
    const stepTime = Math.max(Math.abs(Math.floor(duration / range)), 15);
    
    const timer = setInterval(() => {
      current += increment;
      setCount(current);
      if (current === end) {
        clearInterval(timer);
      }
    }, stepTime);
    
    return () => clearInterval(timer);
  }, [from, to, duration]);
  
  return <span>{count}</span>;
};

// ==========================================================================
// 1. AI Hero subcomponent (Hologram and Floating Badges)
// ==========================================================================
const AIHero = ({ activeStepIndex, resumeInsights, status }) => {
  const shouldReduceMotion = useReducedMotion();

  // Floating animation configuration
  const floatTransition = (delay = 0) => ({
    y: shouldReduceMotion ? 0 : [0, -6, 0],
    transition: {
      duration: 3,
      repeat: Infinity,
      ease: "easeInOut",
      delay,
    }
  });

  return (
    <div className="hero-hologram-card">
      <div className="hologram-visual">
        <motion.div
          animate={shouldReduceMotion ? {} : { rotate: 360 }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
          style={{ width: "100%", height: "100%", position: "absolute" }}
        />
        <BrainCircuit size={84} className="text-cyan-500" />
      </div>

      {/* Floating Badges */}
      <motion.div 
        className="floating-badge-card floating-badge-card--resume"
        animate={shouldReduceMotion ? {} : { y: [0, -6, 0] }}
        transition={shouldReduceMotion ? {} : { duration: 3, repeat: Infinity, ease: "easeInOut" }}
      >
        <FileText size={14} className="text-indigo-400" />
        <span>Resume.pdf</span>
        <span className={`badge-icon ${activeStepIndex > 0 ? 'success' : 'running'}`}>
          {activeStepIndex > 0 ? <CheckCircle2 size={12} /> : <Loader2 size={12} className="animate-spin" />}
        </span>
      </motion.div>

      <motion.div 
        className="floating-badge-card floating-badge-card--job"
        animate={shouldReduceMotion ? {} : { y: [0, -6, 0] }}
        transition={shouldReduceMotion ? {} : { duration: 3, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
      >
        <Search size={14} className="text-purple-400" />
        <span>Job Desc</span>
        <span className={`badge-icon ${activeStepIndex > 1 ? 'success' : 'running'}`}>
          {activeStepIndex > 1 ? <CheckCircle2 size={12} /> : <Loader2 size={12} className="animate-spin" />}
        </span>
      </motion.div>

      <motion.div 
        className="floating-badge-card floating-badge-card--skills"
        animate={shouldReduceMotion ? {} : { y: [0, -6, 0] }}
        transition={shouldReduceMotion ? {} : { duration: 3, repeat: Infinity, ease: "easeInOut", delay: 1.0 }}
      >
        <Code size={14} className="text-cyan-400" />
        <span>Skills</span>
        <span className="text-xs text-cyan-400 font-bold ml-1">
          {resumeInsights?.skills ? (
            <AnimatedCounter to={resumeInsights.skills} />
          ) : (
            "..."
          )}
        </span>
      </motion.div>

      <motion.div 
        className="floating-badge-card floating-badge-card--status"
        animate={shouldReduceMotion ? {} : { y: [0, -6, 0] }}
        transition={shouldReduceMotion ? {} : { duration: 3, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
      >
        <LineChart size={14} className="text-emerald-400" />
        <span>AI Analysis</span>
        <span className="text-xs text-emerald-400 font-semibold">
          {status === "completed" ? "Ready" : "Running..."}
        </span>
      </motion.div>
    </div>
  );
};

// ==========================================================================
// 2. Workflow Timeline Subcomponent
// ==========================================================================
const WorkflowTimeline = ({ steps, activeStepIndex, status }) => {
  return (
    <div className="workflow-timeline-card glass-card">
      <div className="workflow-steps-list">
        {steps.map((step, index) => {
          let stepState = "pending"; // pending | active | completed
          if (index < activeStepIndex || (status === "completed" && index <= activeStepIndex)) {
            stepState = "completed";
          } else if (index === activeStepIndex && status !== "completed") {
            stepState = "active";
          }

          return (
            <div 
              key={step.id} 
              className={`workflow-step-item ${stepState}`}
            >
              <div className="step-icon-box">
                {stepState === "completed" ? (
                  <CheckCircle2 size={16} />
                ) : stepState === "active" ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  step.icon
                )}
              </div>
              <div className="step-info">
                <div className="step-label">{step.label}</div>
                <div className="step-desc">{step.description}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================================================
// 3. Thinking Message Subcomponent
// ==========================================================================
const ThinkingMessage = ({ activeThinkingMessage }) => {
  return (
    <div className="thinking-message-bar">
      <AnimatePresence mode="wait">
        <motion.div
          key={activeThinkingMessage}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.3 }}
          className="thinking-text"
        >
          {activeThinkingMessage}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

// ==========================================================================
// 4. Resume Insights Subcomponent
// ==========================================================================
const ResumeInsights = ({ insights }) => {
  return (
    <div className="resume-insights-card glass-card">
      <h3 className="text-sm font-semibold text-gray-400 mb-4 flex items-center gap-2">
        <User size={16} className="text-purple-400" />
        Resume Insights
      </h3>
      
      <div className="insights-grid">
        <div className="insight-item">
          <div className="insight-label">Projects</div>
          <div className="insight-value">
            {insights ? (
              <>
                <span className="tick">✔</span>
                <AnimatedCounter to={insights.projects} /> Projects
              </>
            ) : (
              <span className="skeleton-shimmer medium" />
            )}
          </div>
        </div>

        <div className="insight-item">
          <div className="insight-label">Skills Found</div>
          <div className="insight-value">
            {insights ? (
              <>
                <span className="tick">✔</span>
                <AnimatedCounter to={insights.skills} /> Skills
              </>
            ) : (
              <span className="skeleton-shimmer medium" />
            )}
          </div>
        </div>

        <div className="insight-item">
          <div className="insight-label">Certifications</div>
          <div className="insight-value">
            {insights ? (
              <>
                <span className="tick">✔</span>
                <AnimatedCounter to={insights.certifications} /> Certifications
              </>
            ) : (
              <span className="skeleton-shimmer medium" />
            )}
          </div>
        </div>

        <div className="insight-item">
          <div className="insight-label">Experience Level</div>
          <div className="insight-value">
            {insights ? (
              <>
                <span className="tick">✔</span>
                <span className="text-xs truncate max-w-[120px]" title={insights.experienceLevel}>
                  {insights.experienceLevel || "Intermediate"}
                </span>
              </>
            ) : (
              <span className="skeleton-shimmer medium" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================================================
// 5. Skill Comparison Subcomponent
// ==========================================================================
const SkillComparison = ({ comparison, activeStepIndex }) => {
  // Show only during active comparison step (Index 2) or gap finding (Index 3+) or completed
  const isVisible = activeStepIndex >= 2;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, height: 0, marginBottom: 0 }}
          animate={{ opacity: 1, height: "auto", marginBottom: 12 }}
          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
          transition={{ duration: 0.4 }}
          className="skill-matching-card glass-card"
        >
          <h3 className="card-title">
            <Code size={16} className="text-cyan-400" />
            Skill Matching Preview
          </h3>

          {!comparison ? (
            <div className="flex items-center gap-2 text-sm text-cyan-400 font-medium py-2">
              <Loader2 size={14} className="animate-spin" />
              <span>Analyzing Skill Match...</span>
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="skill-lists-wrapper"
            >
              {comparison.matchedSkills?.length > 0 && (
                <div className="skill-list-row">
                  <span className="list-label">Matched:</span>
                  <div className="tags-container">
                    {comparison.matchedSkills.slice(0, 5).map((skill, idx) => (
                      <span key={idx} className="skill-pill matched">
                        ✔ {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {comparison.missingSkills?.length > 0 && (
                <div className="skill-list-row">
                  <span className="list-label">Missing:</span>
                  <div className="tags-container">
                    {comparison.missingSkills.slice(0, 5).map((skill, idx) => (
                      <span key={idx} className="skill-pill missing">
                        ✖ {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {comparison.recommendedSkills?.length > 0 && (
                <div className="skill-list-row">
                  <span className="list-label">Recommended:</span>
                  <div className="tags-container">
                    {comparison.recommendedSkills.slice(0, 5).map((skill, idx) => (
                      <span key={idx} className="skill-pill recommended">
                        ✦ {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// ==========================================================================
// 6. Interview Tips Subcomponent (Rotating Cards)
// ==========================================================================
const InterviewTips = () => {
  const tips = [
    "Use the STAR method (Situation, Task, Action, Result) for behavioral answers.",
    "Recruiters spend an average of only 6–8 seconds reviewing initial resumes.",
    "Practice explaining your primary project architectures in under 2 minutes.",
    "Interview questions are generated dynamically from your identified skill gaps.",
    "Employers strongly value structural problem solving over trivia memorization.",
  ];

  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % tips.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [tips.length]);

  return (
    <div className="tips-card glass-card">
      <div className="tips-title flex items-center gap-1.5">
        <Lightbulb size={14} />
        <span>Interview Prep Tip</span>
      </div>
      <div className="tip-text-container">
        <AnimatePresence mode="wait">
          <motion.p
            key={tipIndex}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.35 }}
            className="text-sm text-gray-300 font-medium m-0"
          >
            {tips[tipIndex]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
};

// ==========================================================================
// 7. Live AI Activity Feed (Terminal Logs)
// ==========================================================================
const ActivityFeed = ({ logs }) => {
  const terminalEndRef = useRef(null);

  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs.length]);

  return (
    <div className="activity-feed-card glass-card">
      <h3 className="card-title">
        <Terminal size={14} className="text-cyan-400" />
        Live AI Activity Feed
      </h3>
      <div className="terminal-body">
        {logs.map((log, index) => (
          <motion.div 
            key={index}
            initial={{ opacity: 0, x: -5 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="log-line"
          >
            <span className="log-timestamp">[{log.timestamp}]</span>
            <span className="log-message">{log.text}</span>
          </motion.div>
        ))}
        <div ref={terminalEndRef} />
      </div>
    </div>
  );
};

// ==========================================================================
// 8. AI Status Subcomponent
// ==========================================================================
const AIStatus = ({ status, activeStepIndex, stepsCount }) => {
  const progressPercent = status === "completed" ? 100 : Math.min(((activeStepIndex + 1) / stepsCount) * 100, 95);

  return (
    <div className="status-card glass-card">
      <div className="status-top">
        <span className="status-text">AI Status</span>
        <span className="estimated-msg">
          {status === "completed" ? "Done" : "Most plans take under 30s"}
        </span>
      </div>

      <div className="progress-bar-container" role="progressbar" aria-valuenow={progressPercent} aria-valuemin="0" aria-valuemax="100">
        <div 
          className={`progress-fill ${status === "completed" ? "" : "indeterminate"}`} 
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="secure-badge">
        <ShieldCheck size={14} />
        <span>Secure AI Processing</span>
      </div>
    </div>
  );
};

// ==========================================================================
// 9. Full Screen Success Screen
// ==========================================================================
const SuccessScreen = ({ successTitle, successSubtitle, successButtonText, onComplete }) => {
  const buttonRef = useRef(null);

  useEffect(() => {
    if (buttonRef.current) {
      buttonRef.current.focus();
    }
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="success-screen glass-card"
    >
      <div className="success-icon-container">
        {/* Simple path drawing animation for the success SVG checkmark */}
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          fill="none" 
          viewBox="0 0 24 24" 
          stroke="currentColor" 
          strokeWidth="3"
        >
          <motion.path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            d="M5 13l4 4L19 7" 
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
          />
        </svg>
      </div>

      <h2 className="success-title">{successTitle}</h2>
      <p className="success-subtitle">{successSubtitle}</p>

    </motion.div>
  );
};

// ==========================================================================
// 10. Full Screen Error Screen
// ==========================================================================
const ErrorScreen = ({ errorMsg, onRetry, onBack }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="error-screen glass-card"
    >
      <div className="error-icon-container">
        <AlertCircle size={40} />
      </div>

      <h2 className="error-title">AI Processing Failed</h2>
      <p className="error-subtitle">
        {errorMsg || "An unexpected error occurred while generating your plan. Please check your network and try again."}
      </p>

      <div className="error-actions">
        {onRetry && (
          <button onClick={onRetry} className="retry-btn flex items-center justify-center gap-2">
            <RefreshCw size={16} />
            Retry Generation
          </button>
        )}
        {onBack && (
          <button onClick={onBack} className="secondary-btn flex items-center justify-center gap-2">
            <ChevronLeft size={16} />
            Back to Dashboard
          </button>
        )}
      </div>
    </motion.div>
  );
};

// ==========================================================================
// MAIN EXPORTED COMPONENT (Pure Presentation LoadingScreen)
// ==========================================================================
const LoadingScreen = ({
  title,
  subtitle,
  steps = [],
  thinkingMessages = [],
  activityLogs = [],
  status = "idle",
  resumeInsights = null,
  skillComparison = null,
  errorMsg = "",
  successTitle = "Your Plan is Ready!",
  successSubtitle = "Preparing your dashboard...",
  successButtonText = "View My Plan",
  onComplete,
  onRetry,
  onBack,
}) => {
  // Access workflow state machine using our isolated custom hook
  const { 
    activeStepIndex, 
    activeThinkingMessage, 
    logs, 
    isWorkflowFinished 
  } = useLoadingWorkflow({
    status,
    steps,
    thinkingMessages,
    logsTemplate: activityLogs,
    metadata: { resumeInsights, skillComparison }
  });

  // Auto transition check on completion
  useEffect(() => {
    if (status === "completed" && isWorkflowFinished && onComplete) {
      const timer = setTimeout(() => {
        onComplete();
      }, 1500); // Wait 1.5 seconds for success visual
      return () => clearTimeout(timer);
    }
  }, [status, isWorkflowFinished, onComplete]);

  // Main UI routing depending on Generation Status
  const renderView = () => {
    if (status === "failed") {
      return (
        <ErrorScreen 
          errorMsg={errorMsg}
          onRetry={onRetry}
          onBack={onBack}
        />
      );
    }

    if (status === "completed" && isWorkflowFinished) {
      return (
        <SuccessScreen
          successTitle={successTitle}
          successSubtitle={successSubtitle}
          successButtonText={successButtonText}
          onComplete={onComplete}
        />
      );
    }

    // Default loading grid
    return (
      <div className="loader-content-grid">
        {/* Left Section (70%) */}
        <div className="left-workspace">
          <div className="heading-wrapper">
            <h1 className="primary-title">{title}</h1>
            <p className="secondary-subtitle">{subtitle}</p>
          </div>

          <ThinkingMessage activeThinkingMessage={activeThinkingMessage} />
          
          <AIHero 
            activeStepIndex={activeStepIndex} 
            resumeInsights={resumeInsights} 
            status={status}
          />
          
          <WorkflowTimeline 
            steps={steps} 
            activeStepIndex={activeStepIndex} 
            status={status}
          />

          <div className="action-explanation-box">
            {steps[activeStepIndex]?.explanation || "Processing metadata..."}
          </div>
        </div>

        {/* Right Section (30%) */}
        <div className="right-sidebar">
          <ResumeInsights insights={resumeInsights} />
          <SkillComparison comparison={skillComparison} activeStepIndex={activeStepIndex} />
          <AIStatus 
            status={status} 
            activeStepIndex={activeStepIndex} 
            stepsCount={steps.length} 
          />
          <ActivityFeed logs={logs} />
          <InterviewTips />
        </div>
      </div>
    );
  };

  return (
    <div className="premium-loader-view">
      {/* Background Blobs */}
      <div className="glowing-bg-blob glowing-bg-blob--purple" />
      <div className="glowing-bg-blob glowing-bg-blob--indigo" />
      <div className="glowing-bg-blob glowing-bg-blob--cyan" />

      <div className="loader-container">
        {/* Brand Header */}
        <header className="loader-header">
          <div className="brand-logo">
            <Cpu size={20} />
          </div>
          <span className="brand-name">CareerPilot AI</span>
        </header>

        {/* Dynamic Inner Panel */}
        {renderView()}
      </div>
    </div>
  );
};

export default LoadingScreen;
