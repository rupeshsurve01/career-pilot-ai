import { useEffect, useState } from "react";

export function useLoadingWorkflow({ status, steps, thinkingMessages, logsTemplate, metadata }) {
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState(0);
  const [entries, setEntries] = useState([]);
  const completed = status === "completed";
  const running = status === "generating" || completed;
  const isWorkflowFinished = completed && step >= steps.length;

  // Pause at skill analysis until the server has returned a plan.
  useEffect(() => {
    if (!running || isWorkflowFinished || (!completed && step >= 3)) return;
    const delay = completed ? 400 : step === 0 ? 1500 : 2000;
    const timer = setTimeout(() => setStep(step + 1), delay);
    return () => clearTimeout(timer);
  }, [step, running, completed, isWorkflowFinished]);

  useEffect(() => {
    if (!running || !thinkingMessages.length) return;
    const timer = setInterval(() => setMessage((i) => (i + 1) % thinkingMessages.length), 2500);
    return () => clearInterval(timer);
  }, [running, thinkingMessages.length]);

  useEffect(() => {
    if (!running) return;
    const timers = logsTemplate.filter((log) => log.step === step).map((log) =>
      setTimeout(() => {
        const timestamp = new Date().toTimeString().slice(0, 8);
        setEntries((previous) => [...previous, { ...log, timestamp }]);
      }, log.delay),
    );
    return () => timers.forEach(clearTimeout);
  }, [step, running, logsTemplate]);

  const logs = entries.map(({ text, timestamp }) => ({
    text: typeof text === "function" ? text(metadata) : text,
    timestamp,
  }));
  return {
    activeStepIndex: step,
    activeThinkingMessage: thinkingMessages[message] || "",
    logs,
    isWorkflowFinished,
  };
}
