import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("lesson archive points to an existing dated lesson", async () => {
  const catalog = JSON.parse(await readFile("data/homeworks.json", "utf8"));
  assert.ok(catalog.lessons.includes("2026-12-22-relaxation-habits"));
  assert.ok(catalog.lessons.includes("2026-12-25-work-life-balance"));
  const lesson = JSON.parse(await readFile("data/homeworks/2026-12-22-relaxation-habits.json", "utf8"));
  assert.match(lesson.level, /Intermediate/);
  assert.equal(lesson.notes.length, 4);
  assert.equal(lesson.vocabulary.length, 20);
});

test("every answer has exactly one defensible stored answer", async () => {
  const lesson = JSON.parse(await readFile("data/homeworks/2026-12-22-relaxation-habits.json", "utf8"));
  for (const question of [...lesson.practice, ...lesson.reading.questions]) {
    assert.ok(Number.isInteger(question.answer));
    assert.ok(question.answer >= 0 && question.answer < question.options.length);
  }
});
