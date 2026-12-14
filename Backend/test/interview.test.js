const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
process.env.FRONTEND_ORIGIN = "http://localhost:5173";
const app = require("../src/app");

// Exercise the real routes and Mongoose schema without a database or a paid AI call.
const Report = require("../src/models/interviewReport.model");
const ai = require("../src/services/ai.service");
const question = { question: "How do you test APIs?", intention: "Testing skills", answer: "Use integration tests." };
const fixture = {
  title: "Software Engineer", matchScore: 55,
  technicalQuestions: [question],
  behavioralQuestions: [{ ...question, question: "How do you handle feedback?" }],
  preparationPlan: [{ day: 1, focus: "Testing", tasks: ["Write a test"] }],
  skillGaps: [{ skill: "Docker", severity: "medium" }],
};
const docs = [];
Report.collection.insertOne = async (doc) => {
  docs.push(doc);
  return { acknowledged: true, insertedId: doc._id };
};
function select(filter, options) {
  return docs.filter((doc) => Object.entries(filter).every(([k, v]) => String(doc[k]) === String(v)))
    .map((doc) => Object.fromEntries(Object.entries(doc).filter(([k]) => k === "_id" || options.projection[k])));
}
Report.collection.findOne = async (filter, options) => select(filter, options)[0] || null;
Report.collection.find = (filter, options) => ({ toArray: async () => select(filter, options) });
ai.generateInterviewReport = async () => fixture;
ai.generateResumePdf = async () => Buffer.from("%PDF-1.4\n%%EOF");

const { IncomingMessage, ServerResponse } = require("node:http");
const { PassThrough } = require("node:stream");
const browserA = "a".repeat(64);
const browserB = "b".repeat(64);

// Dispatch through Express in memory, so tests can run with networking disabled.
async function dispatch(path, options) {
  const request = new Request("http://localhost" + path, options);
  const bytes = Buffer.from(await request.arrayBuffer());
  const socket = new PassThrough();
  socket.resume();
  const req = new IncomingMessage(socket);
  req.url = path;
  req.method = request.method;
  req.headers = Object.fromEntries(request.headers);
  req.headers["content-length"] = String(bytes.length);
  const res = new ServerResponse(req);
  res.assignSocket(socket);
  const chunks = [];
  const end = res.end;
  res.end = function (chunk, ...args) {
    if (chunk) chunks.push(Buffer.from(chunk));
    return end.call(this, chunk, ...args);
  };
  const finished = once(res, "finish", { signal: AbortSignal.timeout(10000) });
  app(req, res);
  req.push(bytes);
  req.complete = true;
  req.push(null);
  await finished;
  socket.destroy();
  return new Response(res.statusCode === 204 ? null : Buffer.concat(chunks), { status: res.statusCode, headers: res.getHeaders() });
}

function request(path, key = browserA, body) {
  const headers = { "X-Report-History": key };
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }
  return dispatch("/api/interview" + path, { method: body ? "POST" : "GET", body, headers });
}

test("no account endpoints or unscoped history", async () => {
  for (const route of ["login", "register", "logout"]) {
    assert.equal((await dispatch("/api/auth/" + route, { method: "POST" })).status, 404);
  }
  assert.equal((await dispatch("/api/interview/")).status, 400);
  assert.equal((await request("/", "bad")).status, 400);
  assert.equal((await request("/report/bad")).status, 404);
});

test("the configured frontend can send the history header without cookies", async () => {
  const origin = "http://localhost:5173";
  const response = await dispatch("/api/interview/", {
    method: "OPTIONS",
    headers: { origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "X-Report-History" },
  });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
  assert.match(response.headers.get("access-control-allow-headers"), /X-Report-History/i);
  assert.equal(response.headers.get("access-control-allow-credentials"), null);
});

test("create, list, read and download stay isolated across browsers and legacy data", async () => {
  docs.push({ _id: "1".repeat(24), user: "legacy", title: "Private" });
  const result = await request("/", browserA, { jobDescription: "Developer", selfDescription: "Java" });
  assert.equal(result.status, 201);
  const { interviewReport } = await result.json();
  const id = interviewReport._id;
  assert.ok(id);
  assert.equal(interviewReport.historyHash, undefined);
  assert.notEqual(docs.at(-1).historyHash, browserA);
  const list = await (await request("/")).json();
  assert.deepEqual(list.map((r) => r._id), [id]);
  assert.deepEqual(Object.keys(list[0]).sort(), ["_id", "createdAt", "matchScore", "title"]);
  assert.deepEqual(await (await request("/", browserB)).json(), []);
  const detail = await (await request("/report/" + id)).json();
  assert.equal(detail.technicalQuestions[0].question, question.question);
  assert.equal(detail.selfDescription, undefined);
  assert.equal(detail.historyHash, undefined);
  for (const [key, target] of [[browserB, id], [browserA, docs[0]._id]]) {
    assert.equal((await request("/report/" + target, key)).status, 404);
    assert.equal((await request("/resume/pdf/" + target, key, {})).status, 404);
  }
  const pdf = await request("/resume/pdf/" + id, browserA, {});
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get("content-type"), "application/pdf");
  assert.match(pdf.headers.get("content-disposition"), /attachment/);
  assert.match(await pdf.text(), /^%PDF/);
});

function upload(file) {
  const form = new FormData();
  form.append("jobDescription", "Web developer");
  form.append("single", new Blob([file], { type: "application/pdf" }), "resume.pdf");
  return request("/", browserA, form);
}

test("rejects empty input, unreadable PDFs and oversized uploads before generation", async () => {
  const count = docs.length;
  assert.equal((await request("/", browserA, { jobDescription: "   ", selfDescription: "Java" })).status, 400);
  assert.equal((await request("/", browserA, { jobDescription: "Developer" })).status, 400);
  assert.equal((await upload("invalid")).status, 400);
  assert.equal((await upload(Buffer.alloc(3 * 1024 * 1024 + 1))).status, 413);
  assert.equal(docs.length, count);
});

test("AI failures return a useful retry message", async (t) => {
  t.mock.method(ai, "generateInterviewReport", async () => {
    throw Object.assign(new Error("Please retry shortly."), { status: 503 });
  });
  const result = await request("/", browserB, { jobDescription: "Engineer", selfDescription: "React" });
  assert.equal(result.status, 503);
  assert.equal((await result.json()).message, "Please retry shortly.");
});

// Minimal text PDF with a valid cross-reference table for the real parser.
function samplePdf() {
  const stream = "BT /F1 12 Tf 50 700 Td (Java and React) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  let xref = "xref\n0 6\n0000000000 65535 f \n";
  objects.forEach((obj, i) => {
    xref += String(pdf.length).padStart(10, "0") + " 00000 n \n";
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  return pdf + xref + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF`;
}

test("extracts a real PDF without requiring a self-description", async () => {
  const result = await upload(samplePdf());
  assert.equal(result.status, 201);
  assert.match(docs.at(-1).resume, /Java and React/);
  assert.equal((await result.json()).interviewReport.resume, undefined);
});
