import { useState, useEffect, useRef } from "react";

/**
 * Custom hook to manage the visual states, timings, and transitions
 * for the reusable AI loading experience.
 *
 * @param {object} params
 * @param {string} params.status - 'idle' | 'generating' | 'completed' | 'failed'
 * @param {Array} params.steps - Configured workflow steps
 * @param {Array} params.thinkingMessages - Configured thinking messages
 * @param {Array} params.logsTemplate - Configured activity logs template
 * @param {object} params.metadata - Metadata (insights/skillComparison) when completed
 */
export const useLoadingWorkflow = ({
  status,
  steps = [],
  thinkingMessages = [],
  logsTemplate = [],
  metadata = null,
}) => {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [activeThinkingIndex, setActiveThinkingIndex] = useState(0);
  const [revealedLogs, setRevealedLogs] = useState([]);
  const [isWorkflowFinished, setIsWorkflowFinished] = useState(false);

  const baseTimeRef = useRef(new Date());
  const timersRef = useRef([]);

  // Clear all registered timeouts
  const clearAllTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  // Add a timer and keep track of it for unmounting
  const addTimer = (callback, delay) => {
    const timer = setTimeout(() => {
      callback();
      timersRef.current = timersRef.current.filter((t) => t !== timer);
    }, delay);
    timersRef.current.push(timer);
    return timer;
  };

  // 1. Reset state on idle or starting generation
  useEffect(() => {
    if (status === "idle") {
      setActiveStepIndex(0);
      setActiveThinkingIndex(0);
      setRevealedLogs([]);
      setIsWorkflowFinished(false);
      baseTimeRef.current = new Date();
      clearAllTimers();
    } else if (status === "generating") {
      baseTimeRef.current = new Date();
    }
  }, [status]);

  // 2. Rotate thinking messages every 2.5s (only during generation)
  useEffect(() => {
    if (status !== "generating" && status !== "completed") return;
    if (isWorkflowFinished) return;

    const interval = setInterval(() => {
      setActiveThinkingIndex((prev) => (prev + 1) % thinkingMessages.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [status, thinkingMessages.length, isWorkflowFinished]);

  // 3. Manage workflow step progress (Intelligent step durations + fast-forwarding)
  useEffect(() => {
    if (status !== "generating" && status !== "completed") {
      clearAllTimers();
      return;
    }
    if (isWorkflowFinished) return;

    // Durations for normal mode (steps 0, 1, 2)
    const normalDurations = [1500, 2000, 2000]; // in ms
    const fastForwardDuration = 600; // in ms for steps 3, 4, 5 once completed

    const advanceStep = () => {
      setActiveStepIndex((currIndex) => {
        const nextIndex = currIndex + 1;

        if (nextIndex >= steps.length) {
          // Finished the last step
          setIsWorkflowFinished(true);
          return currIndex;
        }

        // Determine next transition delay
        if (status === "completed") {
          // If backend completed, we are in fast-forward mode
          addTimer(advanceStep, fastForwardDuration);
        } else {
          // Normal sequential progress
          if (nextIndex < 3) {
            addTimer(advanceStep, normalDurations[nextIndex]);
          } else {
            // Step 3 (Finding Skill Gaps) - hold indefinitely until status is completed
            // Do not schedule next step automatically
          }
        }
        return nextIndex;
      });
    };

    // If starting off
    if (activeStepIndex === 0 && timersRef.current.length === 0) {
      addTimer(advanceStep, normalDurations[0]);
    }

    // Reacting to status change to completed
    if (status === "completed") {
      // If we are currently holding at step 3 (Finding Skill Gaps), resume step progression immediately
      // If we are at step 0, 1, or 2, we let the normal progression finish, or we can fast-forward remaining steps.
      // Let's implement fast forwarding for all steps if backend completes.
      clearAllTimers();
      
      // Schedule the next step transition with fast-forward delay
      addTimer(advanceStep, fastForwardDuration);
    }

    return () => clearAllTimers();
  }, [status, activeStepIndex, steps.length, isWorkflowFinished]);

  // 4. Reveal Activity Logs progressively as steps activate
  useEffect(() => {
    if (status !== "generating" && status !== "completed") return;

    // Check which logs should be queued for the current activeStepIndex
    const logsForCurrentStep = logsTemplate.filter(
      (log) => log.step === activeStepIndex
    );

    logsForCurrentStep.forEach((logItem) => {
      // Check if this log is already revealed
      const isAlreadyRevealed = revealedLogs.some(
        (rl) => rl.templateIndex === logsTemplate.indexOf(logItem)
      );

      if (!isAlreadyRevealed) {
        addTimer(() => {
          setRevealedLogs((prev) => {
            // Re-check to avoid race condition double logs
            const alreadyIn = prev.some(
              (rl) => rl.templateIndex === logsTemplate.indexOf(logItem)
            );
            if (alreadyIn) return prev;

            // Generate clean log entry
            const logTime = new Date(baseTimeRef.current.getTime() + logItem.step * 2000 + logItem.delay);
            const timeString = logTime.toTimeString().split(" ")[0];

            return [
              ...prev,
              {
                text: typeof logItem.text === "function" ? logItem.text(metadata) : logItem.text,
                timestamp: timeString,
                templateIndex: logsTemplate.indexOf(logItem),
              },
            ];
          });
        }, logItem.delay);
      }
    });
  }, [activeStepIndex, logsTemplate, status, metadata]);

  // Clean up all timers on unmount
  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  return {
    activeStepIndex,
    activeThinkingMessage: thinkingMessages[activeThinkingIndex] || "",
    logs: revealedLogs,
    isWorkflowFinished,
  };
};
