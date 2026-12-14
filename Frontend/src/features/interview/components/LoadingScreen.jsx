import { useEffect, useState } from "react";
import { ArrowRight, Check, RefreshCw } from "lucide-react";
import landscape from "../../../assets/range.svg";
import "../style/loading.scss";

function ElapsedTime() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="elapsed" role="timer">
      <span /> {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} elapsed
    </div>
  );
}

export default function LoadingScreen({ status, error, plan, onOpen, onRetry, onBack }) {
  useEffect(() => {
    if (status !== "completed") return;
    const timer = setTimeout(onOpen, 1600);
    return () => clearTimeout(timer);
  }, [status, onOpen]);

  return (
    <section className="status-screen">
      <img src={landscape} alt="" />
      <div className="status-copy">
        {status === "generating" && (
          <>
            <h2 role="status">Preparing your plan…</h2>
            <p>We’re comparing your experience with the role to tailor your interview questions and study schedule.</p>
            <ElapsedTime />
          </>
        )}
        {status === "completed" && (
          <>
            <h2 role="status">Your plan is ready</h2>
            <p><Check size={18} /> {plan.title}</p>
            <button className="primary" onClick={onOpen}>Open plan <ArrowRight size={18} /></button>
          </>
        )}
        {status === "failed" && (
          <>
            <h2>We couldn’t create your plan</h2>
            <p role="alert">{error}</p>
            <div className="retry-actions">
              <button className="secondary" onClick={onBack}>Edit details</button>
              <button className="primary" onClick={onRetry}><RefreshCw size={16} />Try again</button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
