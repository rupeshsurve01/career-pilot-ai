const { test } = require("node:test");
const assert = require("node:assert/strict");
const { generateResumePdf } = require("../src/services/ai.service");

const inputs = {
  jobDescription: "Junior web developer",
  selfDescription: "Experience with Java and React",
  resume: "",
};

function mockGemini(t, content) {
  const previous = process.env.GOOGLE_GENAI_API_KEY;
  process.env.GOOGLE_GENAI_API_KEY = "test-only";
  t.after(() => {
    if (previous === undefined) delete process.env.GOOGLE_GENAI_API_KEY;
    else process.env.GOOGLE_GENAI_API_KEY = previous;
  });
  t.mock.method(globalThis, "fetch", async () => Response.json({
    candidates: [{
      content: { role: "model", parts: [{ text: JSON.stringify(content) }] },
      finishReason: "STOP",
    }],
  }));
}

async function readPages(pdf) {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: pdf });
  try {
    return (await parser.getText()).pages.map(page => page.text);
  } finally {
    await parser.destroy();
  }
}

test("exports a searchable PDF without Chrome, analysis or optional sections", async (t) => {
  mockGemini(t, {
    fullName: "Sample Candidate",
    role: "Web Developer",
    email: "sample@example.com",
    summary: "Develops websites with Java and React.",
    education: null,
    projects: [{ name: "Planner (v2)", bullets: ["Built a form & a dashboard."] }],
    skillCategories: [{ category: "Tools", skills: ["Git", "SQL"] }],
  });
  const { default: browser } = await import("puppeteer");
  t.mock.method(browser, "launch", async () => { throw new Error("Could not find Chrome"); });
  const pdf = await generateResumePdf(inputs, "test-chrome-missing");
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
  const pages = await readPages(pdf);
  assert.equal(pages.length, 1);
  assert.match(pages[0], /Sample Candidate/);
  assert.match(pages[0], /sample@example.com/);
  assert.match(pages[0], /Planner \(v2\)/);
  assert.match(pages[0], /Git, SQL/);
  assert.doesNotMatch(pages[0], /undefined|null/);
});

test("a failed print closes Chrome and exports all pages without calling Gemini again", async (t) => {
  mockGemini(t, {
    fullName: "Test Student",
    summary: "First line of the profile.",
    experience: [{ role: "Developer", company: "Sample Team",
      bullets: Array.from({ length: 80 }, (_, i) => "Worked on project number " + (i + 1)),
    }],
  });
  const { default: browser } = await import("puppeteer");
  const close = t.mock.fn();
  t.mock.method(browser, "launch", async () => ({
    newPage: async () => ({
      setJavaScriptEnabled: async () => {},
      setContent: async () => {},
      pdf: async () => { throw new Error("Print failed"); },
    }),
    close,
  }));
  const pages = await readPages(await generateResumePdf(inputs, "test-print"));
  assert.equal(close.mock.callCount(), 1);
  assert.equal(globalThis.fetch.mock.callCount(), 1);
  assert.ok(pages.length > 1);
  assert.match(pages.at(-1), /project number 80/);
});

test("an empty model response does not produce a blank PDF", async (t) => {
  mockGemini(t, {});
  await assert.rejects(generateResumePdf(inputs, "test-empty"), {
    status: 502,
    message: "The AI returned an incomplete resume. Please try again.",
  });
});
