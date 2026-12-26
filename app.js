let lessonId = "2026-12-25-work-life-balance";
let storageKey;
let state;
let totalQuestions;
const escape = (value) => String(value).replace(/[&<>\"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[character]);

function saveProgress() { localStorage.setItem(storageKey, JSON.stringify([...state])); document.querySelector("#progress-label").textContent = `${state.size} of ${totalQuestions} correct`; document.querySelector("#progress-bar").style.width = `${(state.size / totalQuestions) * 100}%`; }
function markComplete(id) { state.add(id); saveProgress(); }

function createQuestion(question) {
  const wrapper = document.createElement("div"); let mistakes = 0;
  wrapper.className = "question-card";
  wrapper.innerHTML = `${question.kind ? `<span class="question-kind">${escape(question.kind)}</span>` : ""}<p class="question-prompt">${escape(question.prompt)}</p><div class="answers">${question.options.map((option, index) => `<button type="button" class="answer" data-index="${index}">${escape(option)}</button>`).join("")}</div><p class="feedback" hidden></p>`;
  const answers = [...wrapper.querySelectorAll(".answer")]; const feedback = wrapper.querySelector(".feedback");
  answers.forEach((button) => button.addEventListener("click", () => {
    const correct = Number(button.dataset.index) === question.answer;
    if (correct) { answers.forEach((answer) => { answer.disabled = true; }); button.classList.add("correct"); feedback.hidden = false; feedback.textContent = `Correct. ${question.feedback}`; markComplete(question.id); return; }
    mistakes += 1; button.classList.add("incorrect"); feedback.hidden = false;
    if (mistakes >= 3) { answers.forEach((answer) => { answer.disabled = true; }); answers[question.answer].classList.add("correct"); feedback.textContent = `The correct answer is: ${question.options[question.answer]}.`; }
    else feedback.textContent = `Try again. ${3 - mistakes} ${3 - mistakes === 1 ? "attempt" : "attempts"} left before the answer is shown.`;
  }));
  return wrapper;
}

function switchArea(name) { document.querySelectorAll("[data-tab]").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === name)); document.querySelectorAll("[data-area]").forEach((area) => area.classList.toggle("active", area.dataset.area === name)); }

function renderLesson(lesson) {
  const fragment = document.querySelector("#lesson-template").content.cloneNode(true);
  for (const [key, title] of [["dialogue", "Dialogue practice"], ["final", "Final test"]]) {
    const tab = document.createElement("button"); tab.type = "button"; tab.className = "tab"; tab.dataset.tab = key; tab.textContent = title; fragment.querySelector("[data-tabs]").append(tab);
    const section = document.createElement("section"); section.className = "area"; section.dataset.area = key; section.innerHTML = `<div class="area-heading"><h3>${title}</h3></div><div class="question-stack"></div>`; fragment.append(section);
  }
  fragment.querySelector("[data-date]").textContent = new Date(`${lesson.date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  fragment.querySelector("[data-level]").textContent = lesson.level; fragment.querySelector("[data-title]").textContent = lesson.title; fragment.querySelector("[data-summary]").textContent = lesson.summary;
  fragment.querySelector("[data-notes]").innerHTML = lesson.notes.map((note) => `<article class="note-card"><p class="eyebrow">${escape(note.label)}</p><p>${escape(note.text)}</p></article>`).join("");
  fragment.querySelector("[data-vocabulary]").innerHTML = lesson.vocabulary.map((word, index) => `<button class="vocab-card" type="button" aria-pressed="false" data-card="${index}"><span class="card-face card-front"><strong>${escape(word.term)}</strong><span>${escape(word.meaning)}</span><small>“${escape(word.example)}”</small><em>Click for Turkish ↻</em></span><span class="card-face card-back"><strong>${escape(word.tr)}</strong><span>${escape(word.trMeaning)}</span><small>“${escape(word.trExample)}”</small><em>Click for English ↻</em></span></button>`).join("");
  fragment.querySelector("[data-grammar-title]").textContent = lesson.grammar.title; fragment.querySelector("[data-grammar-intro]").textContent = lesson.grammar.intro;
  fragment.querySelector("[data-patterns]").innerHTML = lesson.grammar.patterns.map((pattern) => `<article class="pattern"><div class="structure">${pattern.structure.map(([text, type]) => `<span class="${type}">${escape(text)}</span>`).join("")}</div><p>${escape(pattern.use)}</p><ul>${pattern.examples.map((example) => `<li>${escape(example)}</li>`).join("")}</ul></article>`).join("");
  fragment.querySelector("[data-mistakes]").innerHTML = lesson.grammar.mistakes.map((item) => `<li>${escape(item)}</li>`).join(""); fragment.querySelector("[data-daily-english]").innerHTML = lesson.grammar.dailyEnglish.map((item) => `<li>${escape(item)}</li>`).join("");
  fragment.querySelector("[data-reading-title]").textContent = lesson.reading.title; fragment.querySelector("[data-reading-text]").innerHTML = lesson.reading.text.split("\n\n").map((paragraph) => `<p>${escape(paragraph)}</p>`).join("");
  fragment.querySelector("[data-listening-title]").textContent = lesson.listening.title; fragment.querySelector("[data-listening-description]").textContent = lesson.listening.description; fragment.querySelector("[data-listening-provider]").textContent = lesson.listening.provider; fragment.querySelector("[data-listening-level]").textContent = lesson.listening.level; fragment.querySelector("[data-listening-link]").href = lesson.listening.url;
  fragment.querySelector("[data-writing-title]").textContent = lesson.writing.title; fragment.querySelector("[data-writing-prompt]").textContent = lesson.writing.prompt; fragment.querySelector("[data-writing-checklist]").innerHTML = lesson.writing.checklist.map((item) => `<li>${escape(item)}</li>`).join("");
  lesson.practice.forEach((question) => fragment.querySelector("[data-practice]").append(createQuestion(question))); lesson.reading.questions.forEach((question) => fragment.querySelector("[data-reading-questions]").append(createQuestion(question)));
  for (const [key, selector] of [["dialogue", "[data-dialogue]"], ["final", "[data-final]"]]) {
    const area = fragment.querySelector(selector);
    if (!lesson[key]) { area.hidden = true; fragment.querySelector(`[data-tab="${key}"]`).hidden = true; }
    else lesson[key].forEach((question) => area.querySelector(".question-stack").append(createQuestion(question)));
  }
  document.querySelector("#lesson").replaceChildren(fragment);
  document.querySelectorAll("[data-tabs] .tab").forEach((tab) => tab.addEventListener("click", () => switchArea(tab.dataset.tab)));
  document.querySelectorAll(".vocab-card").forEach((card) => card.addEventListener("click", () => { card.classList.toggle("flipped"); card.setAttribute("aria-pressed", String(card.classList.contains("flipped"))); }));
}

async function start() {
  const catalog = await fetch("data/homeworks.json").then((response) => response.json());
  const select = document.querySelector("#lesson-select"); select.innerHTML = catalog.lessons.map((id) => `<option value="${escape(id)}">${escape(id)}</option>`).join("");
  async function load(id) { const lesson = await fetch(`data/homeworks/${id}.json`).then((response) => response.json()); lessonId = id; storageKey = `english-practice:${id}:complete`; state = new Set(JSON.parse(localStorage.getItem(storageKey) || "[]")); totalQuestions = lesson.practice.length + lesson.reading.questions.length + (lesson.dialogue?.length || 0) + (lesson.final?.length || 0); select.value = id; renderLesson(lesson); saveProgress(); }
  select.addEventListener("change", () => load(select.value));
  await load(lessonId);
}
start().catch(() => { document.querySelector("#lesson").innerHTML = "<p class=\"load-error\">This lesson could not be loaded. Please refresh and try again.</p>"; });
