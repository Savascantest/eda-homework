import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";

test("both archived lessons render with appropriate optional sections", async () => {
  const html = await readFile("index.html", "utf8");
  const script = await readFile("app.js", "utf8");
  const catalog = JSON.parse(await readFile("data/homeworks.json", "utf8"));
  const lessons = Object.fromEntries(await Promise.all(catalog.lessons.map(async id => [id, JSON.parse(await readFile(`data/homeworks/${id}.json`, "utf8"))])));
  const dom = new JSDOM(html, {url:"https://example.test/", runScripts:"outside-only"});
  dom.window.fetch = async path => ({json:async () => path === "data/homeworks.json" ? catalog : lessons[path.match(/([^/]+)\.json$/)[1]]});
  dom.window.eval(script);
  await new Promise(resolve => setTimeout(resolve, 30));
  const doc = dom.window.document;
  assert.equal(doc.querySelector("[data-title]").textContent, lessons[catalog.lessons[0]].title);
  assert.equal(doc.querySelectorAll('[data-area="final"] .question-card').length, 20);
  assert.equal(doc.querySelectorAll('[data-area="dialogue"] .question-card').length, 3);
  const select = doc.querySelector("#lesson-select");
  select.value = "2026-12-22-relaxation-habits";
  select.dispatchEvent(new dom.window.Event("change"));
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(doc.querySelector("[data-title]").textContent, lessons[select.value].title);
  assert.equal(doc.querySelector('[data-tab="final"]'), null);
  assert.equal(doc.querySelector('[data-tab="dialogue"]'), null);
  assert.equal(doc.querySelector(".load-error"), null);
  dom.window.close();
});
