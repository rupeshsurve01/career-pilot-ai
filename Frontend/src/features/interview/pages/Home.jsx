import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowRight, BriefcaseBusiness, Check, Clipboard, Clock3, FileText, Monitor, Upload, UserRound, X } from "lucide-react";
import { generateInterviewReport } from "../services/interview.api";
import Workspace from "../components/Workspace";
import LoadingScreen from "../components/LoadingScreen";
import landscape from "../../../assets/range.svg";
import "../style/home.scss";

export default function Home() {
  const [job, setJob] = useState("");
  const [profile, setProfile] = useState("");
  const [resume, setResume] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [pasteHelp, setPasteHelp] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [plan, setPlan] = useState(null);
  const request = useRef(null);
  const jobField = useRef(null);
  const profileField = useRef(null);
  const navigate = useNavigate();

  useEffect(() => () => request.current?.abort(), []);

  const openPlan = useCallback(() => navigate(`/interview/${plan._id}`), [navigate, plan]);

  async function pasteJob() {
    try {
      const content = await navigator.clipboard.readText();
      if (!content.trim()) throw new Error();
      setJob(content.slice(0, 5000));
      setPasteHelp(content.length > 5000 ? "Only the first 5,000 characters fit." : "");
      setError("");
    } catch {
      setPasteHelp("Paste directly into the field using your keyboard or device menu.");
    }
    jobField.current?.focus();
  }

  function chooseFile(file) {
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) || !file.size || file.size > 3 * 1024 * 1024) {
      setError("Choose a non-empty PDF up to 3 MB.");
      return;
    }
    setError("");
    setResume(file);
  }

  async function generate(event) {
    event?.preventDefault();
    if (status === "generating") return;
    if (!job.trim() || (!resume && !profile.trim())) {
      setError(!job.trim() ? "Add a job description first." : "Upload a resume or describe your experience.");
      (job.trim() ? profileField : jobField).current.focus();
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setStatus("generating");
    setError("");
    try {
      const data = await generateInterviewReport({
        jobDescription: job.trim(), selfDescription: profile.trim(),
        resumeFile: resume, signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setPlan(data);
      setStatus("completed");
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err.response?.data?.message || "Check your connection and try again.");
      setStatus("failed");
    }
  }

  return (
    <Workspace>
      {status !== "idle" ? (
        <LoadingScreen status={status} error={error} plan={plan} onOpen={openPlan}
          onRetry={generate} onBack={() => setStatus("idle")} />
      ) : (
        <>
          <div className="masthead">
            <div>
              <h1>Interview planner<span>.</span></h1>
              <p>Turn a job description and your experience into a 7-day preparation plan.</p>
            </div>
            <img src={landscape} alt="" />
          </div>
          <form className="planner surface" onSubmit={generate} noValidate>
            <div className="inputs">
              <section aria-labelledby="job-label">
                <div className="field-heading">
                  <h2 id="job-label"><BriefcaseBusiness />Job description</h2>
                  {job ? (
                    <button type="button" className="utility" onClick={() => {
                      setJob(""); setPasteHelp(""); jobField.current.focus();
                    }}><X size={15} />Clear</button>
                  ) : (
                    <button type="button" className="utility" onClick={pasteJob}><Clipboard size={15} />Paste</button>
                  )}
                </div>
                <div className="writing-area">
                  <textarea aria-labelledby="job-label" ref={jobField} required value={job} maxLength={5000}
                    placeholder="Paste the job title, responsibilities and requirements here…"
                    onChange={(e) => { setJob(e.target.value); setPasteHelp(""); setError(""); }} />
                  <div className="field-info">
                    <span role="status">{pasteHelp}</span>
                    <span>{job.length.toLocaleString("en-US")} / 5,000</span>
                  </div>
                </div>
              </section>
              <section aria-labelledby="profile-label">
                <div className="field-heading">
                  <h2 id="profile-label"><UserRound />Your profile</h2>
                </div>
                <div className={`dropzone${dragging ? " dragging" : ""}${resume ? " selected" : ""}`}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); chooseFile(e.dataTransfer.files[0]); }}>
                  <label>
                    <input type="file" accept=".pdf,application/pdf" aria-label="Upload resume"
                      onChange={(e) => { chooseFile(e.target.files[0]); e.target.value = ""; }} />
                    {resume ? (
                      <>
                        <FileText className="upload-icon" size={26} />
                        <strong className="filename">{resume.name}</strong>
                        <small><Check size={14} /> Selected · Click to replace</small>
                      </>
                    ) : (
                      <>
                        <Upload className="upload-icon" size={26} />
                        <span>Drop your resume here or <strong>browse</strong></span>
                        <small>PDF with selectable text, up to 3 MB</small>
                      </>
                    )}
                  </label>
                  {resume && <button type="button" className="icon-button" aria-label="Remove resume"
                    onClick={() => { setResume(null); setError(""); }}><X size={18} /></button>}
                </div>
                <div className="alternative">or</div>
                <textarea className="profile-text" ref={profileField} value={profile} maxLength={10000}
                  aria-label="Describe your experience"
                  placeholder="Briefly describe your experience, skills and projects…"
                  onChange={(e) => { setProfile(e.target.value); setError(""); }} />
              </section>
            </div>
            <footer className="form-actions">
              {error ? <p role="alert">{error}</p> : <p><Clock3 size={16} /> Usually takes about 30 seconds</p>}
              <button className="primary" type="submit">Create interview plan <ArrowRight size={18} /></button>
            </footer>
          </form>
          <p className="browser-note"><Monitor size={15} /> Your plans are available only in this browser.</p>
        </>
      )}
    </Workspace>
  );
}
