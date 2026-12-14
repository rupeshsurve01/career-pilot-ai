import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowUpRight, CircleHelp, History, Plus, X } from "lucide-react";
import { getAllInterviewReports } from "../services/interview.api";
import landscape from "../../../assets/range.svg";

function Plans({ onClose }) {
  const [plans, setPlans] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getAllInterviewReports(controller.signal)
      .then(setPlans)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <>
      <h2 id="panel-title">My plans</h2>
      <p>Only plans created in this browser appear here. Clearing site data removes access to them.</p>
      {failed ? (
        <div className="empty">
          <p role="alert">We couldn’t load your plans.</p>
          <button className="secondary" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>
            Try again
          </button>
        </div>
      ) : !plans ? (
        <p role="status">Loading plans…</p>
      ) : !plans.length ? (
        <div className="empty">
          <img src={landscape} alt="" />
          <h3>No plans yet</h3>
          <p>Create your first plan to revisit it here.</p>
          <Link className="secondary" to="/" onClick={onClose}>Go to planner</Link>
        </div>
      ) : (
        <ul className="saved-plans">
          {plans.map((plan) => (
            <li key={plan._id}>
              <Link to={`/interview/${plan._id}`} onClick={onClose}>
                <span>
                  <strong>{plan.title}</strong>
                  <small>{new Date(plan.createdAt).toLocaleDateString("en-GB", { dateStyle: "medium" })} · {plan.matchScore}% match</small>
                </span>
                <ArrowUpRight size={19} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Guide() {
  return (
    <>
      <h2 id="panel-title">How it works</h2>
      <ol className="guide">
        <li><strong>Describe the role</strong>Paste the job posting, including responsibilities and required skills.</li>
        <li><strong>Add your background</strong>Upload a text-based PDF, write a short profile, or use both. Include recent projects and skills.</li>
        <li><strong>Practice with your plan</strong>Check your skill gaps, practice the questions and follow your study schedule. You can also download a tailored resume.</li>
      </ol>
      <p className="fine-print">Gemini processes your inputs. CareerPilot saves your plan and source text on the server. Anyone using this browser profile can open your plans.</p>
    </>
  );
}

export default function Workspace({ children, report = false }) {
  const dialog = useRef(null);
  const [panel, setPanel] = useState(null);

  useEffect(() => {
    if (panel) dialog.current.showModal();
  }, [panel]);

  function close() {
    dialog.current.close();
  }

  return (
    <>
      <header className="site-header">
        <div className="wrap topbar">
          <Link className="brand" to="/" aria-label="CareerPilot home">
            <img src="/favicon.svg" width="35" height="35" alt="" />CareerPilot
          </Link>
          <nav aria-label="Workspace">
            {report && <Link to="/" aria-label="New plan"><Plus size={18} /><span>New plan</span></Link>}
            <button onClick={() => setPanel("plans")} aria-haspopup="dialog">
              <History size={18} />My plans
            </button>
            <button onClick={() => setPanel("guide")} aria-label="How it works" aria-haspopup="dialog">
              <CircleHelp size={18} /><span>How it works</span>
            </button>
          </nav>
        </div>
      </header>
      <main className="wrap">{children}</main>
      <dialog ref={dialog} aria-labelledby="panel-title" className={panel === "plans" ? "drawer" : "guide-dialog"}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        onClose={() => setPanel(null)}>
        <div className="dialog-body">
          <button className="icon-button close" onClick={close} aria-label="Close"><X size={21} /></button>
          {panel === "plans" && <Plans onClose={close} />}
          {panel === "guide" && <Guide />}
        </div>
      </dialog>
    </>
  );
}
