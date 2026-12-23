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
if (lesson.writing.status !== "pending") throw new Error("Writing prompt must remain pending until its exact wording is available.");
if (lesson.practice.some((question) => question.options.length < 2 || !question.feedback)) throw new Error("Every practice question needs options and feedback.");
console.log(`Validated ${files.length} public files and ${lesson.practice.length} practice questions.`);
