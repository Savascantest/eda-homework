import { readFile } from "node:fs/promises";

const files = [
  "index.html",
  "app.js",
  "styles.css",
  "README.md",
  "data/homeworks.json",
  "data/homeworks/2026-12-22-relaxation-habits.json",
  "data/homeworks/2026-12-25-work-life-balance.json",
  "data/homeworks/2026-12-25-practice.json",
  "data/homeworks/2026-12-29-balance-and-plans.json",
  "data/homeworks/2026-12-29-practice.json"
];
const forbidden = [
  /Zoom kullanıcısı/i,
  /Savascan Turken/i,
  /meeting transcript/i,
  /\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/i,
  /(?<!\d)\d{11}(?!\d)/
];

const contents = await Promise.all(files.map(async (file) => [file, await readFile(file, "utf8")]));
for (const [file, content] of contents) {
  for (const expression of forbidden) {
    if (expression.test(content)) throw new Error(`Privacy/content check failed in ${file}: ${expression}`);
  }
}

const lesson = JSON.parse(await readFile("data/homeworks/2026-12-22-relaxation-habits.json", "utf8"));
const questions = [...lesson.practice, ...lesson.reading.questions];
if (questions.some((question) => question.options.length < 2 || !question.feedback)) throw new Error("Every practice question needs options and feedback.");
if (lesson.vocabulary.some((word) => !word.tr || !word.trMeaning || !word.trExample)) throw new Error("Every vocabulary card needs a Turkish side.");
if (!lesson.listening.url.startsWith("https://")) throw new Error("The listening resource must use a secure external URL.");
console.log(`Validated ${files.length} public files, ${lesson.vocabulary.length} vocabulary cards and ${questions.length} questions.`);
const practice = JSON.parse(await readFile("data/homeworks/2026-12-25-practice.json", "utf8"));
const extra = [...practice.vocabularyPractice, ...practice.grammarSections.flatMap(group => group.questions), ...practice.conversation.turns, ...practice.moreConversations.flatMap(c => c.turns)];
if (practice.grammarSections.length !== 5 || practice.grammarSections.some(group => group.questions.length !== 5)) throw new Error("Each tense requires five practice questions.");
if (extra.some(q => !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length || !q.feedback)) throw new Error("Invalid practice answer or feedback.");
if (new Set(extra.map(q => q.id)).size !== extra.length) throw new Error("Practice question IDs must be unique.");
const latest = JSON.parse(await readFile("data/homeworks/2026-12-29-balance-and-plans.json", "utf8"));
const latestPractice = JSON.parse(await readFile("data/homeworks/2026-12-29-practice.json", "utf8"));
const latestQuestions = [...latest.reading.questions, ...latest.final, ...latestPractice.grammarSections.flatMap(g => g.questions), ...latestPractice.conversation.turns];
if (latest.final.length !== 25 || latestPractice.grammarSections.length !== 2 || latestPractice.grammarSections.some(g => g.questions.length !== 10)) throw new Error("29 December question counts are incorrect.");
if (latestQuestions.some(q => !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length || !q.feedback)) throw new Error("Invalid 29 December answer or feedback.");
if (new Set(latestQuestions.map(q => q.id)).size !== latestQuestions.length) throw new Error("29 December question IDs must be unique.");
