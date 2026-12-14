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
  const { data } = await api.post(`/api/interview/resume/pdf/${encodeURIComponent(id)}`, null, {
    responseType: "blob",
  }).catch(async (error) => {
    const response = error.response?.data;
    if (response instanceof Blob) {
      const details = await response.text().then(JSON.parse).catch(() => null);
      throw new Error(details?.message || "Failed to download the resume.");
    }
    throw error;
  });

  if (await data.slice(0, 5).text() !== "%PDF-") throw new Error("Invalid PDF response.");
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `resume_${id}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
