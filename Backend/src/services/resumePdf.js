// Text-only A4 export for hosts that cannot launch Chrome. Standard PDF fonts
// keep the document searchable without installing OS fonts or a browser.
const WIDTH = 595;
const HEIGHT = 842;
const MARGIN = 43;
const INK = "0.10 0.14 0.20";
const ACCENT = "0.13 0.29 0.47";

function clean(text) {
  return String(text ?? "").normalize("NFKC")
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2022/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u20b9/g, "INR ")
    .replace(/\u20ac/g, "EUR ")
    .replace(/\s+/g, " ").trim();
}

// Helvetica uses proportional widths. Leave a little room for bold text.
function wrap(text, size) {
  const lines = [];
  let line = "";
  let width = 0;
  let lastSpace = -1;
  let widthAtSpace = 0;
  for (const char of text) {
    const em = /[.,:;!'ijl| ]/.test(char) ? 0.32 : /[a-z0-9-]/.test(char) && !/[mw]/.test(char) ? 0.59 : 1;
    if (width + em * size > WIDTH - 2 * MARGIN) {
      const split = lastSpace >= 0 ? lastSpace + 1 : line.length;
      lines.push(line.slice(0, split).trimEnd());
      line = line.slice(split);
      width = lastSpace >= 0 ? width - widthAtSpace : 0;
      lastSpace = -1;
    }
    if (char === " ") {
      lastSpace = line.length;
      widthAtSpace = width + em * size;
    }
    line += char;
    width += em * size;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function createDocument(pages) {
  // All streams and object bodies are ASCII. User strings are hex encoded
  // so punctuation in a resume cannot become a PDF instruction.
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  ];
  const kids = [];
  for (const stream of pages) {
    const page = objects.length + 1;
    kids.push(page + " 0 R");
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH} ${HEIGHT}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${page + 1} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
    );
  }
  objects[1] = `<< /Type /Pages /Count ${pages.length} /Kids [${kids.join(" ")}] >>`;
  let pdf = "%PDF-1.4\n";
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  objects.forEach((body, index) => {
    xref += String(pdf.length).padStart(10, "0") + " 00000 n \n";
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  return Buffer.from(pdf + xref + `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`);
}

function renderPortableResume(data) {
  const pages = [""];
  let y = HEIGHT - MARGIN;
  const joined = (...fields) => fields.filter(Boolean).join("  |  ");
  function write(value, size = 10, bold = false, gap = 3, color = INK) {
    const text = clean(value);
    if (!text) return;
    y -= gap;
    for (const line of wrap(text, size)) {
      if (y - size - (bold ? 16 : 0) < MARGIN) {
        pages.push("");
        y = HEIGHT - MARGIN;
      }
      y -= size;
      const bytes = Buffer.from(line.replace(/[^\x20-\x7e\xa0-\xff]/gu, "?"), "latin1").toString("hex");
      pages[pages.length - 1] += `BT ${color} rg /F${bold ? 2 : 1} ${size} Tf ${MARGIN} ${y} Td <${bytes}> Tj ET\n`;
      y -= 3;
    }
  }
  function section(title) { write(title.toUpperCase(), 11, true, 11, ACCENT); }

  write(data.fullName, 21, true, 0);
  write(data.role, 13, true, 2, ACCENT);
  write(joined(data.email, data.phone, data.location), 9);
  write(joined(data.linkedin, data.github, data.portfolio), 9);
  if (data.summary) {
    section("Professional summary");
    write(data.summary);
  }
  if (data.skillCategories.length) section("Skills");
  for (const item of data.skillCategories) write([item.category, item.skills.join(", ")].filter(Boolean).join(": "));
  for (const [title, entries] of [["Experience", data.experience], ["Projects", data.projects]]) {
    if (entries.length) section(title);
    for (const item of entries) {
      write(joined(item.role, item.company, item.duration, item.name, item.stack), 10, true, 5);
      for (const bullet of item.bullets) write("- " + bullet);
    }
  }
  if (data.education.length) section("Education");
  for (const item of data.education) {
    write(joined(item.degree, item.institution, item.duration), 10, true);
    write(item.details);
  }
  for (const [title, items] of [
    ["Certifications", data.certifications],
    ["Achievements", data.achievements],
    ["Tools and platforms", data.toolsAndPlatforms],
  ]) {
    if (items.length) section(title);
    for (const item of items) write("- " + item);
  }
  if (!pages[0]) throw new Error("Empty resume");
  return createDocument(pages);
}

module.exports = { renderPortableResume };
