// One-off seed script: generates AI notes (text + a typed PDF) for a demo
// set of chapters and publishes them, so the Notes feature has real content
// to show while more is added via /admin/notes/new.
//
// Run with: npx tsx scripts/seed-notes.ts
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

// Must run before importing any local module that reads env vars at import
// time (src/lib/mongodb.ts throws immediately if MONGODB_URI is unset).
process.loadEnvFile?.(".env.local");

type LocalModules = {
  connectDB: typeof import("../src/lib/mongodb").connectDB;
  Note: typeof import("../src/models/Note").Note;
  generateNotesContent: typeof import("../src/lib/openai").generateNotesContent;
  uploadNotePdf: typeof import("../src/lib/cloudinary").uploadNotePdf;
};

async function loadLocalModules(): Promise<LocalModules> {
  const [{ connectDB }, { Note }, { generateNotesContent }, { uploadNotePdf }] = await Promise.all([
    import("../src/lib/mongodb"),
    import("../src/models/Note"),
    import("../src/lib/openai"),
    import("../src/lib/cloudinary"),
  ]);
  return { connectDB, Note, generateNotesContent, uploadNotePdf };
}

const SEEDED_BY = "seed-script";
const BOARD = "CBSE";

// One representative chapter per class — a starting demo set, not the full
// syllabus. More chapters/subjects can be added via the admin panel.
const MATH_CHAPTERS: Record<string, string> = {
  "1": "Numbers from One to Nine",
  "2": "Counting in Groups",
  "3": "Fun with Numbers",
  "4": "Building with Bricks",
  "5": "The Fish Tale",
  "6": "Knowing Our Numbers",
  "7": "Integers",
  "8": "Rational Numbers",
  "9": "Number Systems",
  "10": "Real Numbers",
  "11": "Sets",
  "12": "Relations and Functions",
};

// Computer Science only exists in the 9-12 subject band (see
// NOTES_SUBJECTS_BY_BAND in src/types/index.ts) — seeding it for classes
// 1-8 would create notes the UI can never surface.
const CS_CHAPTERS: Record<string, string> = {
  "9": "Introduction to Computer Systems",
  "10": "Introduction to Python",
  "11": "Computer Systems and Organisation",
  "12": "Computer Networks",
};

// pdf-lib's standard fonts only support WinAnsi encoding — strip/replace
// anything outside it (π, √, ₹, smart quotes, etc.) or embedding throws.
const SYMBOL_REPLACEMENTS: Record<string, string> = {
  "π": "pi",
  "√": "sqrt",
  "°": " deg",
  "₹": "Rs.",
  "×": "x",
  "÷": "/",
  "–": "-",
  "—": "-",
  "‘": "'",
  "’": "'",
  "“": '"',
  "”": '"',
  "→": "->",
  "←": "<-",
  "≤": "<=",
  "≥": ">=",
  "≠": "!=",
  "∞": "infinity",
  "•": "-",
};

function sanitizeForPdf(text: string): string {
  let out = text;
  for (const [symbol, replacement] of Object.entries(SYMBOL_REPLACEMENTS)) {
    out = out.split(symbol).join(replacement);
  }
  // Drop anything else outside the printable WinAnsi/Latin-1 range.
  return out.replace(/[^\x00-\xFF]/g, "?");
}

function wrapText(text: string, font: any, size: number, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(trial, size) > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = trial;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function buildPdf(title: string, markdown: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 50;
  const maxWidth = pageWidth - margin * 2;

  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const drawLine = (text: string, size: number, useBold: boolean, gap: number) => {
    if (y < margin + size) {
      page = doc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
    page.drawText(text, { x: margin, y, size, font: useBold ? boldFont : font, color: rgb(0.1, 0.1, 0.1) });
    y -= gap;
  };

  drawLine(sanitizeForPdf(title), 18, true, 30);

  const rawLines = markdown.split("\n");
  for (const raw of rawLines) {
    const trimmed = sanitizeForPdf(raw.trim().replace(/\*\*/g, ""));
    if (!trimmed) {
      y -= 6;
      continue;
    }
    const isHeading = trimmed.startsWith("#");
    const clean = trimmed.replace(/^#+\s*/, "").replace(/^[-*]\s*/, isHeading ? "" : "• ");
    const size = isHeading ? 13 : 11;
    for (const line of wrapText(clean, isHeading ? boldFont : font, size, maxWidth)) {
      drawLine(line, size, isHeading, size + 6);
    }
  }

  return doc.save();
}

async function seedChapter(mods: LocalModules, subject: string, grade: string, chapter: string) {
  const { Note, generateNotesContent, uploadNotePdf } = mods;
  console.log(`Generating: ${subject} — Class ${grade} — ${chapter}`);
  const content = await generateNotesContent(grade, subject, chapter, BOARD);
  if (!content?.trim()) {
    console.error(`  Skipped (AI generation failed): ${subject} class ${grade}`);
    return;
  }

  await Note.findOneAndUpdate(
    { grade, subject, chapter, type: "ai_text" },
    {
      grade,
      subject,
      chapter,
      title: chapter,
      type: "ai_text",
      aiContent: content,
      generatedByModel: "llama-3.1-8b-instant",
      status: "published",
      createdBy: SEEDED_BY,
    },
    { upsert: true }
  );

  const pdfBytes = await buildPdf(chapter, content);
  const publicId = `${subject}-${grade}-${chapter}`.replace(/[^a-zA-Z0-9]+/g, "-");
  const uploaded = await uploadNotePdf(Buffer.from(pdfBytes), publicId);

  await Note.findOneAndUpdate(
    { grade, subject, chapter, type: "pdf" },
    {
      grade,
      subject,
      chapter,
      title: chapter,
      type: "pdf",
      cloudinaryPublicId: uploaded.publicId,
      cloudinaryResourceType: uploaded.resourceType,
      status: "published",
      createdBy: SEEDED_BY,
    },
    { upsert: true }
  );

  console.log(`  Saved (ai_text + pdf) for ${subject} class ${grade}`);
}

async function main() {
  const mods = await loadLocalModules();
  await mods.connectDB();

  for (const [grade, chapter] of Object.entries(MATH_CHAPTERS)) {
    await seedChapter(mods, "Mathematics", grade, chapter);
  }
  for (const [grade, chapter] of Object.entries(CS_CHAPTERS)) {
    await seedChapter(mods, "Computer Science", grade, chapter);
  }

  console.log("Done.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
