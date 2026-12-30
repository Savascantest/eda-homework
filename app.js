let lessonId = "2026-12-29-balance-and-plans";
let storageKey;
let state;
let totalQuestions;
const escape = (value) => String(value).replace(/[&<>\"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[character]);

function saveProgress() { localStorage.setItem(storageKey, JSON.stringify([...state])); document.querySelector("#progress-label").textContent = `${state.size} of ${totalQuestions} correct`; document.querySelector("#progress-bar").style.width = `${(state.size / totalQuestions) * 100}%`; }
function markComplete(id) { state.add(id); saveProgress(); }

function createQuestion(question, number) {
  const wrapper = document.createElement("div"); let mistakes = 0;
  wrapper.className = "question-card";
  wrapper.innerHTML = `${question.kind ? `<span class="question-kind">${escape(question.kind)}</span>` : ""}<p class="question-prompt">${number ? `<span class="question-number">${number}.</span> ` : ""}${escape(question.prompt)}</p><div class="answers">${question.options.map((option, index) => `<button type="button" class="answer" data-index="${index}">${escape(option)}</button>`).join("")}</div><p class="feedback" hidden></p>`;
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

function createFillQuestion(question, number) {
  const wrapper = document.createElement("div"); wrapper.className = "question-card"; let mistakes = 0;
  wrapper.innerHTML = `<span class="question-kind">Fill in the blank</span><p class="question-prompt"><span class="question-number">${number}.</span> ${escape(question.prompt)}</p><label class="fill-label">Your answer <input type="text" autocomplete="off" placeholder="Type a word or phrase"></label> <button type="button" class="answer">Check</button><p class="feedback" hidden></p>`;
  const input = wrapper.querySelector("input"), check = wrapper.querySelector("button"), feedback = wrapper.querySelector(".feedback");
  check.addEventListener("click", () => { const normalize = value => value.trim().toLocaleLowerCase().replace(/\s+/g," "); feedback.hidden = false; if (normalize(input.value) === normalize(question.options[question.answer])) { feedback.textContent = `Correct. ${question.feedback}`; input.disabled = true; check.disabled = true; markComplete(question.id); } else if (++mistakes >= 3) { feedback.textContent = `The correct answer is: ${question.options[question.answer]}.`; input.disabled = true; check.disabled = true; } else feedback.textContent = `Try again. ${3-mistakes} attempts left before the answer is shown.`; });
  return wrapper;
}

function createOrderQuestion(question, number) {
  const wrapper = document.createElement("div"); wrapper.className = "question-card";
  const words = question.options[question.answer].split(" ");
  const order = words.map((_, i) => i).reverse(); let chosen = []; let mistakes = 0;
  wrapper.innerHTML = `<span class="question-kind">Put the words in order</span><p class="question-prompt"><span class="question-number">${number}.</span> ${escape(question.prompt)}</p><div class="sentence-build" aria-live="polite"></div><div class="answers word-bank"></div><button type="button" class="answer order-check">Check sentence</button> <button type="button" class="answer order-reset">Clear</button><p class="feedback" hidden></p>`;
  const built = wrapper.querySelector(".sentence-build"), bank = wrapper.querySelector(".word-bank"), feedback = wrapper.querySelector(".feedback"), check = wrapper.querySelector(".order-check");
  function draw() { built.textContent = chosen.length ? chosen.map(i => words[i]).join(" ") : "Choose words to build your sentence."; bank.replaceChildren(); order.forEach(i => { const button = document.createElement("button"); button.type = "button"; button.className = "answer"; button.textContent = words[i]; button.disabled = chosen.includes(i); button.addEventListener("click", () => { chosen.push(i); draw(); }); bank.append(button); }); }
  wrapper.querySelector(".order-reset").addEventListener("click", () => { chosen = []; draw(); });
  check.addEventListener("click", () => { feedback.hidden = false; if (chosen.map(i => words[i]).join(" ") === words.join(" ")) { feedback.textContent = `Correct. ${question.feedback}`; check.disabled = true; wrapper.querySelector(".order-reset").disabled = true; bank.querySelectorAll("button").forEach(button => { button.disabled = true; }); markComplete(question.id); } else if (++mistakes >= 3) { feedback.textContent = `The correct answer is: ${words.join(" ")}`; check.disabled = true; } else feedback.textContent = `Try again. ${3 - mistakes} attempts left before the answer is shown.`; });
  draw(); return wrapper;
}

function renderConversation(section, conversations, active = 0) {
  const conversation = conversations[active];
  section.innerHTML = `<div class="area-heading"><p class="eyebrow">Choose your reply</p><h3>Dialogue practice</h3><p>Choose a reply, then send it to continue the conversation.</p></div><div class="conversation-tabs">${conversations.map((c, i) => `<button type="button" class="answer ${i === active ? "correct" : ""}" data-conversation="${i}">${i+1}. ${escape(c.scenario)}</button>`).join("")}</div><article class="chat-window"><div class="chat-title"><strong>${escape(conversation.partner)}</strong><small>${escape(conversation.scenario)}</small></div><div class="chat-messages" aria-live="polite"></div></article>`;
  section.querySelectorAll("[data-conversation]").forEach(button => button.addEventListener("click", () => renderConversation(section, conversations, Number(button.dataset.conversation))));
  const messages = section.querySelector(".chat-messages"); let step = 0; const replies = [];
  function draw() {
    messages.replaceChildren();
    replies.forEach(({turn, answer}, i) => { const exchange = document.createElement("div"); exchange.innerHTML = `<div class="bubble received"><span class="chat-number">Question ${i+1}</span>${escape(turn.prompt)}</div><div class="bubble sent">${escape(answer)}</div>`; messages.append(exchange); });
    const turn = conversation.turns[step];
    if (!turn) { const done = document.createElement("p"); done.className = "chat-done"; done.textContent = "Conversation complete."; messages.append(done); return; }
    const incoming = document.createElement("div"); incoming.className = "bubble received"; incoming.innerHTML = `<span class="chat-number">Question ${step+1}</span>${escape(turn.prompt)}`; messages.append(incoming);
    const choices = document.createElement("div"); choices.className = "reply-options"; const feedback = document.createElement("p"); feedback.className = "feedback"; feedback.hidden = true; const next = document.createElement("button"); next.type = "button"; next.className = "primary-button chat-next"; next.hidden = true; next.textContent = step === conversation.turns.length - 1 ? "Finish conversation" : "Send and continue";
    let mistakes = 0;
    turn.options.forEach((option, index) => { const button = document.createElement("button"); button.type = "button"; button.className = "answer"; button.textContent = option; button.addEventListener("click", () => { feedback.hidden = false; if (index === turn.answer) { feedback.textContent = `Correct. ${turn.feedback}`; choices.querySelectorAll("button").forEach(b => { b.disabled = true; }); button.classList.add("correct"); next.hidden = false; markComplete(turn.id); } else { button.classList.add("incorrect"); mistakes++; if (mistakes >= 3) { feedback.textContent = `The correct answer is: ${turn.options[turn.answer]}. Select it to continue.`; } else feedback.textContent = `Try again. ${3-mistakes} attempts left before the answer is shown.`; } }); choices.append(button); });
    next.addEventListener("click", () => { replies.push({turn, answer:turn.options[turn.answer]}); step++; draw(); }); messages.append(choices, feedback, next);
  }
  draw();
}

function switchArea(name) { document.querySelectorAll("[data-tab]").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === name)); document.querySelectorAll("[data-area]").forEach((area) => area.classList.toggle("active", area.dataset.area === name)); }

function renderLesson(lesson) {
  const fragment = document.querySelector("#lesson-template").content.cloneNode(true);
  for (const [key, title] of [["dialogue", "Dialogue practice"], ["final", "Final test"]]) {
    if (!Array.isArray(lesson[key]) || lesson[key].length === 0) continue;
    const tab = document.createElement("button"); tab.type = "button"; tab.className = "tab"; tab.dataset.tab = key; tab.textContent = title; fragment.querySelector("[data-tabs]").append(tab);
    const section = document.createElement("section"); section.className = "area"; section.dataset.area = key; section.innerHTML = `<div class="area-heading"><h3>${title}</h3></div><div class="question-stack"></div>`; fragment.append(section);
    if (key === "dialogue" && lesson.enhancements?.conversation) renderConversation(section, [lesson.enhancements.conversation, ...(lesson.enhancements.moreConversations || [])]);
    else lesson[key].forEach((question, index) => section.querySelector(".question-stack").append(createQuestion(question, index + 1)));
  }
  fragment.querySelector("[data-date]").textContent = new Date(`${lesson.date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  fragment.querySelector("[data-level]").textContent = lesson.level; fragment.querySelector("[data-title]").textContent = lesson.title; fragment.querySelector("[data-summary]").textContent = lesson.summary;
  fragment.querySelector("[data-notes]").innerHTML = lesson.notes.map((note) => `<article class="note-card"><p class="eyebrow">${escape(note.label)}</p><p>${escape(note.text)}</p></article>`).join("");
  fragment.querySelector("[data-vocabulary]").innerHTML = lesson.vocabulary.map((word, index) => `<button class="vocab-card" type="button" aria-pressed="false" data-card="${index}"><span class="card-face card-front"><strong>${escape(word.term)}</strong><span>${escape(word.meaning)}</span><small>“${escape(word.example)}”</small><em>Click for Turkish ↻</em></span><span class="card-face card-back"><strong>${escape(word.tr)}</strong><span>${escape(word.trMeaning)}</span><small>“${escape(word.trExample)}”</small><em>Click for English ↻</em></span></button>`).join("");
  if (lesson.enhancements?.vocabularyPractice) { const area = fragment.querySelector('[data-area="vocabulary"]'); const heading = document.createElement("h3"); heading.textContent = "Vocabulary practice"; heading.className = "practice-title"; const stack = document.createElement("div"); stack.className = "question-stack"; lesson.enhancements.vocabularyPractice.forEach((q, i) => stack.append(q.kind === "Put the words in order" ? createOrderQuestion(q, i+1) : q.kind === "Fill the blank" ? createFillQuestion(q, i+1) : createQuestion(q, i+1))); area.append(heading, stack); }
  fragment.querySelector("[data-grammar-title]").textContent = lesson.grammar.title; fragment.querySelector("[data-grammar-intro]").textContent = lesson.grammar.intro;
  fragment.querySelector("[data-patterns]").innerHTML = lesson.grammar.patterns.map((pattern) => `<article class="pattern"><div class="structure">${pattern.structure.map(([text, type]) => `<span class="${type}">${escape(text)}</span>`).join("")}</div><p>${escape(pattern.use)}</p><ul>${pattern.examples.map((example) => `<li>${escape(example)}</li>`).join("")}</ul></article>`).join("");
  fragment.querySelector("[data-mistakes]").innerHTML = lesson.grammar.mistakes.map((item) => `<li>${escape(item)}</li>`).join(""); fragment.querySelector("[data-daily-english]").innerHTML = lesson.grammar.dailyEnglish.map((item) => `<li>${escape(item)}</li>`).join("");
  fragment.querySelector("[data-reading-title]").textContent = lesson.reading.title; fragment.querySelector("[data-reading-text]").innerHTML = lesson.reading.text.split("\n\n").map((paragraph) => `<p>${escape(paragraph)}</p>`).join("");
  fragment.querySelector("[data-listening-title]").textContent = lesson.listening.title; fragment.querySelector("[data-listening-description]").textContent = lesson.listening.description; fragment.querySelector("[data-listening-provider]").textContent = lesson.listening.provider; fragment.querySelector("[data-listening-level]").textContent = lesson.listening.level; fragment.querySelector("[data-listening-link]").href = lesson.listening.url;
  fragment.querySelector("[data-writing-title]").textContent = lesson.writing.title; fragment.querySelector("[data-writing-prompt]").textContent = lesson.writing.prompt; fragment.querySelector("[data-writing-checklist]").innerHTML = lesson.writing.checklist.map((item) => `<li>${escape(item)}</li>`).join("");
  if (lesson.enhancements?.grammarSections) {
    const patterns = fragment.querySelector("[data-patterns]"); patterns.replaceChildren(); patterns.classList.add("grammar-accordions"); fragment.querySelector(".grammar-columns").hidden = true;
    lesson.enhancements.grammarSections.forEach((group) => { const pattern = lesson.grammar.patterns[group.pattern]; const details = document.createElement("details"); details.className = "grammar-detail"; details.innerHTML = `<summary>${escape(group.title)}</summary><div class="grammar-content"><div class="structure">${pattern.structure.map(([text, type]) => `<span class="${type}">${escape(text)}</span>`).join("")}</div><h4>When to use it</h4><p>${escape(pattern.use)}</p><h4>Examples</h4><ul>${pattern.examples.map(x=>`<li>${escape(x)}</li>`).join("")}</ul><h4>Common mistakes</h4><ul>${group.mistakes.map(x=>`<li>${escape(x)}</li>`).join("")}</ul><h4>Daily English</h4><ul>${group.daily.map(x=>`<li>${escape(x)}</li>`).join("")}</ul><h4>Practice</h4><div class="question-stack"></div></div>`; group.questions.forEach((q, i) => details.querySelector(".question-stack").append(createQuestion(q, i+1))); patterns.append(details); });
  } else lesson.practice.forEach((question, i) => fragment.querySelector("[data-practice]").append(createQuestion(question, i+1)));
  lesson.reading.questions.forEach((question, i) => fragment.querySelector("[data-reading-questions]").append(createQuestion(question, i+1)));
  const writing = fragment.querySelector('[data-area="writing"]'); const label = document.createElement("label"); label.className = "draft-label"; label.textContent = "Your writing"; const textarea = document.createElement("textarea"); textarea.className = "writing-draft"; textarea.rows = 10; textarea.placeholder = "Write your answer here..."; const draftKey = `english-practice:${lesson.id}:writing`; try { textarea.value = localStorage.getItem(draftKey) || ""; } catch {} textarea.addEventListener("input", () => { try { localStorage.setItem(draftKey, textarea.value); } catch { note.textContent = "Your browser could not save this draft. Copy it somewhere safe."; } }); label.append(textarea); const note = document.createElement("p"); note.className = "draft-note"; note.textContent = "Your draft is saved in this browser on this device. It is not sent automatically."; writing.append(label, note);
  document.querySelector("#lesson").replaceChildren(fragment);
  document.querySelectorAll("[data-tabs] .tab").forEach((tab) => tab.addEventListener("click", () => switchArea(tab.dataset.tab)));
  document.querySelectorAll(".vocab-card").forEach((card) => card.addEventListener("click", () => { card.classList.toggle("flipped"); card.setAttribute("aria-pressed", String(card.classList.contains("flipped"))); }));
}

async function start() {
  const catalog = await fetch("data/homeworks.json").then((response) => response.json());
  const select = document.querySelector("#lesson-select"); select.innerHTML = catalog.lessons.map((id) => `<option value="${escape(id)}">${escape(id)}</option>`).join("");
  async function load(id) { const lesson = await fetch(`data/homeworks/${id}.json`).then((response) => response.json()); if (id === "2026-12-25-work-life-balance" || id === "2026-12-29-balance-and-plans") { const response = await fetch(`data/homeworks/${id === "2026-12-25-work-life-balance" ? "2026-12-25" : "2026-12-29"}-practice.json`); if (!response.ok) throw new Error("Practice could not be loaded"); lesson.enhancements = await response.json(); } lessonId = id; storageKey = `english-practice:${id}:complete`; state = new Set(JSON.parse(localStorage.getItem(storageKey) || "[]")); totalQuestions = (lesson.enhancements?.grammarSections?.reduce((sum,g) => sum + g.questions.length, 0) ?? lesson.practice.length) + (lesson.enhancements?.vocabularyPractice?.length || 0) + lesson.reading.questions.length + (lesson.enhancements?.conversation ? lesson.enhancements.conversation.turns.length + (lesson.enhancements.moreConversations || []).reduce((sum,c) => sum + c.turns.length, 0) : (lesson.dialogue?.length || 0)) + (lesson.final?.length || 0); select.value = id; renderLesson(lesson); saveProgress(); }
  select.addEventListener("change", () => load(select.value));
  await load(lessonId);
}
start().catch(() => { document.querySelector("#lesson").innerHTML = "<p class=\"load-error\">This lesson could not be loaded. Please refresh and try again.</p>"; });
