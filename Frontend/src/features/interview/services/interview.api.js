import axios from "axios";

const storageKey = "careerpilot.reportHistory";
let temporaryKey;

function historyKey() {
  if (temporaryKey) return temporaryKey;
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const key = Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored && /^[a-f0-9]{64}$/.test(stored)) return stored;
    localStorage.setItem(storageKey, key);
  } catch {
    // Storage may be disabled. Keep navigation working for this page lifetime.
    temporaryKey = key;
  }
  return key;
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000",
  timeout: 120000,
});

api.interceptors.request.use((config) => {
  config.headers.set("X-Report-History", historyKey());
  return config;
});

export async function generateInterviewReport({ jobDescription, selfDescription, resumeFile, signal }) {
  const form = new FormData();
  form.append("jobDescription", jobDescription);
  form.append("selfDescription", selfDescription);
  if (resumeFile) form.append("single", resumeFile);

  const { data } = await api.post("/api/interview/", form, { signal });
  if (!data?.interviewReport?._id) throw new Error("The server returned an incomplete plan.");
  return data.interviewReport;
}

export async function getInterviewReportById(id, signal) {
  const { data } = await api.get(`/api/interview/report/${encodeURIComponent(id)}`, { signal });
  if (data?._id !== id) throw new Error("Could not load this interview plan.");
  return data;
}

export async function getAllInterviewReports(signal) {
  const { data } = await api.get("/api/interview/", { signal, timeout: 15000 });
  if (!Array.isArray(data)) throw new Error("Could not load recent plans.");
  return data;
}

export async function downloadResume(id) {
  console.info("[resume] requesting PDF");
  let response;
  try {
    response = await api.post(`/api/interview/resume/pdf/${encodeURIComponent(id)}`, null, {
      responseType: "blob",
      timeout: 180000,
    });
  } catch (error) {
    const body = error.response?.data;
    const details = body instanceof Blob
      ? await body.text().then(JSON.parse).catch(() => null)
      : body;
    // Axios errors contain request headers. Log only safe diagnostics.
    console.error("[resume] request failed", {
      status: error.response?.status,
      code: error.code,
      requestId: details?.requestId,
    });
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw new Error("Resume generation timed out. Please try again.", { cause: error });
    }
    if (!error.response) throw new Error("Cannot reach the server. Check your connection and try again.", { cause: error });
    throw new Error(details?.message || `Resume request failed (HTTP ${error.response.status}). Please try again.`, { cause: error });
  }

  const { data } = response;
  if (!(data instanceof Blob) || await data.slice(0, 5).text() !== "%PDF-") {
    console.error("[resume] invalid PDF response", { status: response.status, type: data?.type });
    throw new Error("The server did not return a PDF. Please try again.");
  }
  console.info("[resume] PDF received", { bytes: data.size });
  return data;
}
