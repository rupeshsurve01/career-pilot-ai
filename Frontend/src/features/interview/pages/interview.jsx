import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Check, ChevronDown, Download, LoaderCircle } from "lucide-react";
import { downloadResume, getInterviewReportById } from "../services/interview.api";
import Workspace from "../components/Workspace";
import "../style/interview.scss";

function Questions({ items }) {
  if (!items.length) return <p className="no-items">No questions in this section.</p>;
  return items.map((question, index) => (
    <details className="question" key={index}>
      <summary>
        <span>{String(index + 1).padStart(2, "0")}</span>
        {question.question}
        <ChevronDown size={19} />
      </summary>
      <div className="answer">
        <h3>What the interviewer wants to know</h3>
        <p>{question.intention}</p>
        <h3>Sample answer</h3>
        <p>{question.answer}</p>
      </div>
    </details>
  ));
}

function Schedule({ days }) {
  if (!days.length) return <p className="no-items">No study schedule for this plan.</p>;
  return days.map((day) => (
    <section className="day" key={day.day}>
      <h3><span>Day {day.day}</span>{day.focus}</h3>
      <ul>{day.tasks.map((task, i) => <li key={i}>{task}</li>)}</ul>
    </section>
  ));
}

function Practice({ plan }) {
  const [section, setSection] = useState("technical");
  const sections = {
    technical: "Technical",
    behavioral: "Behavioral",
    roadmap: "Study plan",
  };
  return (
    <section className="surface practice" aria-label="Interview preparation">
      <div className="section-switch" role="group" aria-label="Preparation section">
        {Object.entries(sections).map(([id, label]) => (
          <button key={id} aria-pressed={section === id} onClick={() => setSection(id)}>{label}</button>
        ))}
      </div>
      {section === "roadmap"
        ? <Schedule days={plan.preparationPlan} />
        : <Questions key={section} items={plan[section + "Questions"]} />}
    </section>
  );
}

function Match({ plan }) {
  const skills = plan.metadata?.skillComparison?.matchedSkills;
  return (
    <aside className="surface match">
      <div className="score">
        <h2>Role match</h2>
        <strong>{plan.matchScore}<span>%</span></strong>
      </div>
      <div className="score-track"><div style={{ width: plan.matchScore + "%" }} /></div>
      <h3>Skill gaps</h3>
      {plan.skillGaps.length ? (
        <ul>{plan.skillGaps.map((gap, i) => (
          <li key={i}>{gap.skill}<span className={gap.severity}>{gap.severity} priority</span></li>
        ))}</ul>
      ) : <p>No gaps identified.</p>}
      {skills?.length > 0 && (
        <>
          <h3>Matching skills</h3>
          <ul className="matched">{skills.map((skill, i) => (
            <li key={i}><Check size={15} />{skill}</li>
          ))}</ul>
        </>
      )}
    </aside>
  );
}

function Plan({ plan }) {
  const [downloading, setDownloading] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const saveLink = useRef(null);
  const [pdfUrl, setPdfUrl] = useState("");
  const filename = `resume_${plan._id}.pdf`;

  useEffect(() => {
    if (!pdfUrl) return;
    try {
      saveLink.current.click();
      console.info("[resume] download handed to browser");
    } catch (error) {
      console.warn("[resume] use the manual save link", { reason: error.name });
    }
    return () => URL.revokeObjectURL(pdfUrl);
  }, [pdfUrl]);

  async function handleDownload() {
    setDownloading(true);
    setPdfError("");
    try {
      const pdf = await downloadResume(plan._id);
      setPdfUrl(URL.createObjectURL(pdf));
    } catch (error) {
      console.error("[resume] download failed", { reason: error.name });
      setPdfError(error.message || "Unable to download your resume.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <header className="report-heading">
        <div>
          <Link to="/"><ArrowLeft size={16} /> Back to planner</Link>
          <h1>{plan.title}</h1>
          <p>Interview plan · {new Date(plan.createdAt).toLocaleDateString("en-GB", { dateStyle: "long" })}</p>
        </div>
        <div className="pdf">
          {pdfUrl ? (
            <>
              <a ref={saveLink} className="primary" href={pdfUrl} download={filename}>
                <Download size={18} />Save PDF again
              </a>
              <p role="status">PDF ready. Use the link if the download didn’t start.</p>
            </>
          ) : (
            <button type="button" className="primary" disabled={downloading} onClick={handleDownload}>
              {downloading ? <><LoaderCircle size={18} />Preparing PDF…</> : <><Download size={18} />Download resume</>}
            </button>
          )}
          {pdfError && <p role="alert">{pdfError}</p>}
        </div>
      </header>
      <div className="report-grid">
        <Practice plan={plan} />
        <Match plan={plan} />
      </div>
    </>
  );
}

export default function Interview() {
  const { interviewId } = useParams();
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    getInterviewReportById(interviewId, controller.signal)
      .then((plan) => setResult({ id: interviewId, plan }))
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ id: interviewId, error: error.response?.data?.message || "Could not load your plan. Please try again." });
        }
      });
    return () => controller.abort();
  }, [interviewId]);

  return (
    <Workspace report>
      {result?.id !== interviewId ? (
        <p className="empty" role="status">Loading your interview plan…</p>
      ) : result.error ? (
        <div className="empty">
          <p role="alert">{result.error}</p>
          <Link className="secondary" to="/">Back to planner</Link>
        </div>
      ) : <Plan key={interviewId} plan={result.plan} />}
    </Workspace>
  );
}
