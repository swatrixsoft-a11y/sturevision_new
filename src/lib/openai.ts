import Groq from "groq-sdk";
import { redis } from "./redis";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export type Difficulty = "easy" | "medium" | "hard";

async function askGroq(prompt: string): Promise<string> {
  const completion = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.7,
    max_tokens: 4096,
  });
  return completion.choices[0]?.message?.content ?? "";
}

// --- AI MCQ Generation ---
export async function generateMCQs(
  content: string,
  subject: string,
  chapter: string,
  count: number = 10,
  difficulty: Difficulty = "medium"
): Promise<MCQQuestion[]> {
  const cacheKey = `mcq:${subject}:${chapter}:${difficulty}:${content.slice(0, 100)}`;

  const cached = await redis.get(cacheKey);
  if (cached) {
    try {
      return JSON.parse(decodeURIComponent(cached));
    } catch {
      // Cache miss — continue to generate
    }
  }

  const prompt = `You are an expert ${subject} teacher for CBSE students.

Generate exactly ${count} multiple choice questions from this content:
"""
${content.slice(0, 3000)}
"""

Chapter: ${chapter}
Difficulty: ${difficulty}

Return ONLY a valid JSON array. No markdown, no explanation, no extra text:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Brief explanation of why this is correct",
    "topic": "specific topic name",
    "difficulty": "${difficulty}"
  }
]

Rules:
- correctAnswer is the index (0-3) of the correct option
- Make options plausible and not obviously wrong
- Explanation should be 1-2 sentences
- Return ONLY the JSON array, no other text`;

  const rawContent = await askGroq(prompt);

  let questions: MCQQuestion[] = [];
  try {
    const clean = rawContent.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);
    questions = Array.isArray(parsed) ? parsed : parsed.questions || [];
  } catch {
    questions = [];
  }

  if (questions.length > 0) {
    await redis.set(cacheKey, JSON.stringify(questions), 86400);
  }

  return questions;
}

// --- Flashcard Generation ---
export async function generateFlashcards(
  content: string,
  subject: string,
  count: number = 15
): Promise<FlashcardData[]> {
  const prompt = `You are an expert ${subject} teacher creating revision flashcards for CBSE students.

Generate exactly ${count} flashcards from this content:
"""
${content.slice(0, 3000)}
"""

Return ONLY a valid JSON array. No markdown, no explanation:
[
  {
    "front": "Question or term on front of card",
    "back": "Answer or definition on back of card",
    "topic": "topic name",
    "difficulty": "easy"
  }
]

difficulty must be one of: easy, medium, hard
Return ONLY the JSON array.`;

  const rawContent = await askGroq(prompt);

  try {
    const clean = rawContent.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);
    return Array.isArray(parsed) ? parsed : parsed.flashcards || [];
  } catch {
    return [];
  }
}

// --- Summary Generation ---
export async function generateSummary(content: string, subject: string): Promise<string> {
  const prompt = `Summarize this ${subject} content for CBSE revision:
"""
${content.slice(0, 4000)}
"""

Create a concise bullet-point summary with:
- Key concepts (3-5 points)
- Important formulas or definitions
- Things to remember for exams

Keep it under 300 words. Use simple, clear language.`;

  return await askGroq(prompt);
}

// --- Notes Generation (from-scratch, no source content) ---
export async function generateNotesContent(
  grade: string,
  subject: string,
  chapter: string,
  board: string = "CBSE"
): Promise<string> {
  const cacheKey = `notes:${board}:${grade}:${subject}:${chapter}`;

  const cached = await redis.get(cacheKey);
  if (cached) {
    return decodeURIComponent(cached);
  }

  const prompt = `You are an expert ${subject} teacher writing study notes for a Class ${grade} ${board} student.

Write detailed, exam-focused study notes for the chapter "${chapter}".

Format as clean markdown with:
- A short introduction
- Headings for each key concept/topic
- Bullet points for definitions, facts, and steps
- Important formulas or dates (if applicable) called out clearly
- A short "Key Points to Remember" summary at the end

Keep the language simple and age-appropriate for Class ${grade}. Return ONLY the markdown notes, no preamble.`;

  const content = await askGroq(prompt);

  if (content?.trim()) {
    await redis.set(cacheKey, content, 60 * 60 * 24 * 365); // 1 year — chapter content doesn't change
  }

  return content;
}

export interface MCQQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  topic: string;
  difficulty: Difficulty;
}

export interface FlashcardData {
  front: string;
  back: string;
  topic: string;
  difficulty: Difficulty;
}
