import { readFile } from "node:fs/promises";

const files = [
  "index.html",
  "app.js",
  "styles.css",
  "README.md",
  "data/homeworks.json",
  "data/homeworks/2026-12-22-relaxation-habits.json",
  "data/homeworks/2026-12-25-work-life-balance.json"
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
