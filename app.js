const lessonId = "2026-12-22-relaxation-habits";
const storageKey = `english-practice:${lessonId}:complete`;
const state = new Set(JSON.parse(localStorage.getItem(storageKey) || "[]"));

const html = (strings, ...values) => strings.reduce((out, part, index) => out + part + (values[index] ?? ""), "");
const escape = (value) => String(value).replace(/[&<>\"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[character]);

function saveProgress() {
  localStorage.setItem(storageKey, JSON.stringify([...state]));
  const total = 5;
  document.querySelector("#progress-label").textContent = `${state.size} of ${total} complete`;
  document.querySelector("#progress-bar").style.width = `${(state.size / total) * 100}%`;
}

function markComplete(id) {
  state.add(id);
  saveProgress();
}

function createQuestion(question, completionId) {
  const wrapper = document.createElement("div");
  wrapper.className = "question-card";
  wrapper.innerHTML = html`<p class="question-prompt">${escape(question.prompt || question.question)}</p><div class="answers">${question.options.map((option, index) => `<button type="button" class="answer" data-index="${index}">${escape(option)}</button>`).join("")}</div><p class="feedback" hidden></p>`;
  const feedback = wrapper.querySelector(".feedback");
  wrapper.querySelectorAll(".answer").forEach((button) => {
    button.addEventListener("click", () => {
      const correct = Number(button.dataset.index) === question.answer;
      wrapper.querySelectorAll(".answer").forEach((answer) => { answer.disabled = true; });
      button.classList.add(correct ? "correct" : "incorrect");
      if (!correct) wrapper.querySelectorAll(".answer")[question.answer].classList.add("correct");
      feedback.hidden = false;
      feedback.textContent = correct ? question.feedback : `Not quite. ${question.feedback}`;
      if (correct) markComplete(completionId);
    });
  });
  return wrapper;
}

function attachListening(button, script) {
  if (!("speechSynthesis" in window)) {
    button.hidden = true;
    return;
  }
  button.addEventListener("click", () => {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(script);
    utterance.lang = "en-GB";
    utterance.rate = 0.86;
    speechSynthesis.speak(utterance);
    button.textContent = "↻ Play again";
  });
}

function renderLesson(lesson) {
  const fragment = document.querySelector("#lesson-template").content.cloneNode(true);
  fragment.querySelector("[data-date]").textContent = new Date(`${lesson.date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  fragment.querySelector("[data-level]").textContent = lesson.level;
  fragment.querySelector("[data-title]").textContent = lesson.title;
  fragment.querySelector("[data-summary]").textContent = lesson.summary;
  fragment.querySelector("[data-targets]").innerHTML = lesson.targets.map((target) => `<span>${escape(target)}</span>`).join("");
  fragment.querySelector("[data-vocabulary]").innerHTML = lesson.vocabulary.map((word) => html`<article class="word"><h4>${escape(word.term)}</h4><p>${escape(word.meaning)}</p><small>“${escape(word.example)}”</small></article>`).join("");
  fragment.querySelector("[data-grammar-title]").textContent = lesson.grammar.title;
  fragment.querySelector("[data-grammar-intro]").textContent = lesson.grammar.intro;
  fragment.querySelector("[data-patterns]").innerHTML = lesson.grammar.patterns.map((pattern) => html`<article class="pattern"><code>${escape(pattern.form)}</code><p>${escape(pattern.use)}</p><ul>${pattern.examples.map((example) => `<li>${escape(example)}</li>`).join("")}</ul></article>`).join("");
  fragment.querySelector("[data-grammar-note]").textContent = lesson.grammar.note;
  fragment.querySelector("[data-writing-message]").textContent = lesson.writing.message;
  const listeningSlot = fragment.querySelector("[data-listening-question]");
  listeningSlot.replaceWith(createQuestion(lesson.listening, "listening-question"));
  const practiceSlot = fragment.querySelector("[data-practice]");
  lesson.practice.forEach((question) => practiceSlot.append(createQuestion(question, question.id)));
  document.querySelector("#lesson").append(fragment);
  attachListening(document.querySelector("[data-listen]"), lesson.listening.script);
}

async function start() {
  const [catalog, lesson] = await Promise.all([
    fetch("data/homeworks.json").then((response) => response.json()),
    fetch(`data/homeworks/${lessonId}.json`).then((response) => response.json())
  ]);
  document.querySelector("#lesson-list").innerHTML = catalog.lessons.map((id) => `<li class="active"><span>Current</span><strong>${id === lessonId ? "Relaxation & everyday habits" : escape(id)}</strong></li>`).join("");
  renderLesson(lesson);
  saveProgress();
}

start().catch(() => {
  document.querySelector("#lesson").innerHTML = "<p class=\"load-error\">This lesson could not be loaded. Please refresh and try again.</p>";
});
