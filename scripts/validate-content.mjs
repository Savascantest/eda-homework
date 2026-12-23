import { readFile } from "node:fs/promises";

const files = [
  "index.html",
  "app.js",
  "styles.css",
  "README.md",
  "data/homeworks.json",
  "data/homeworks/2026-12-22-relaxation-habits.json"
];
const forbidden = [
  /AA63F989-7866-43B4-9D5D-F09EF21BEEDE/i,
  /Zoom kullanıcısı/i,
  /Savascan Turken/i,
  /meeting transcript/i,
  /82668708478/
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
