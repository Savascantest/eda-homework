import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

test("three mistakes reveal only the answer; correct grammar answers explain and save", async () => {
  const source = await readFile("app.js", "utf8");
  const create = source.slice(source.indexOf("function createQuestion"), source.indexOf("function switchArea"));
  const buttons = Array.from({length:3}, (_, index) => ({dataset:{index:String(index)}, classList:{add(){}}, disabled:false, addEventListener(_type, fn){this.click=fn;}}));
  const feedback = {hidden:true,textContent:""};
  const wrapper = {set innerHTML(value){this.html=value;}, querySelectorAll(){return buttons;}, querySelector(){return feedback;}};
  const completed = [];
  const context = {document:{createElement(){return wrapper;}}, escape:String, markComplete(id){completed.push(id);}};
  vm.createContext(context); vm.runInContext(create, context);
  context.createQuestion({id:"q",prompt:"?",options:["right","wrong","other"],answer:0,feedback:"Grammar explanation"});
  buttons[1].click(); buttons[1].click(); buttons[1].click();
  assert.match(feedback.textContent,/right/); assert.doesNotMatch(feedback.textContent,/Grammar explanation/); assert.equal(completed.length,0);
  buttons.forEach(b=>b.disabled=false); context.createQuestion({id:"q",prompt:"?",options:["right","wrong","other"],answer:0,feedback:"Grammar explanation"}); buttons[0].click();
  assert.match(feedback.textContent,/Grammar explanation/); assert.deepEqual(completed,["q"]);
});

test("catalog lessons have independent progress keys and the new final has twenty questions", async () => {
  const source = await readFile("app.js", "utf8");
  assert.match(source,/english-practice:\$\{id\}:complete/);
  assert.match(source,/select\.addEventListener\("change", \(\) => load\(select\.value\)\)/);
  const lesson = JSON.parse(await readFile("data/homeworks/2026-12-25-work-life-balance.json", "utf8"));
  assert.equal(lesson.final.length,20);
  for (const q of [...lesson.practice,...lesson.dialogue,...lesson.final,...lesson.reading.questions]) assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length && q.feedback);
});

test("privacy rules reject synthetic UUID and standalone 11-digit identifiers", async () => {
  const source = await readFile("scripts/validate-content.mjs", "utf8");
  const declaration = source.slice(source.indexOf("const forbidden ="), source.indexOf("const contents ="));
  const rules = vm.runInNewContext(`${declaration}\nforbidden`);
  for (const sample of ["example 12345678-1234-1234-1234-123456789abc end", "example 12345678901 end"]) {
    assert.ok(rules.some((rule) => rule.test(sample)));
  }
});
