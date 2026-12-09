(() => {
  'use strict';
  const HISTORY_KEY = 'aboSafmeds.quizHistory.v1';
  const MISSED_KEY = 'aboSafmeds.quizMissed.v1';
  const $ = (id) => document.getElementById(id);
  const els = {
    domain: $('questionDomain'), topic: $('questionTopic'), count: $('questionCount'),
    missedOnly: $('missedQuestionsOnly'), missedCount: $('questionMissedCount'),
    availability: $('questionAvailability'), start: $('startQuizButton'), setup: $('questionSetup'),
    panel: $('quizPanel'), result: $('quizResult'), error: $('questionLoadError'),
    position: $('quizPosition'), domainBadge: $('quizDomain'), progress: $('quizProgressBar'),
    topicLabel: $('quizTopic'), prompt: $('quizPrompt'), choices: $('answerChoices'),
    feedback: $('quizFeedback'), feedbackTitle: $('quizFeedbackTitle'), feedbackAnswer: $('quizFeedbackAnswer'), explanation: $('quizExplanation'),
    end: $('endQuizButton'), next: $('nextQuestionButton'),
    resultTitle: $('quizResultTitle'), resultMessage: $('quizResultMessage'),
    resultCorrect: $('quizResultCorrect'), resultMissed: $('quizResultMissed'), resultScore: $('quizResultScore'),
    reviewHeading: $('missedReviewHeading'), reviewList: $('missedReviewList'),
    another: $('anotherQuizButton'), reviewMissed: $('reviewQuestionsButton')
  };
  let questions = [];
  let quiz = null;

  const readJSON = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
    catch { return fallback; }
  };
  const writeJSON = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const domainLabel = (value) => value.replace(' · ', ' — ');
  const missedIds = () => readJSON(MISSED_KEY, []);
  const history = () => readJSON(HISTORY_KEY, []);
  const shuffle = (items) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  function filteredQuestions() {
    const domain = els.domain.value;
    const topic = els.topic.value;
    const missed = new Set(missedIds());
    return questions.filter((q) =>
      (domain === 'all' || q.domain === domain) &&
      (topic === 'all' || q.topic === topic) &&
      (!els.missedOnly.checked || missed.has(q.id))
    );
  }

  function updateSetup() {
    const available = filteredQuestions().length;
    const requested = els.count.value === 'all' ? available : Math.min(Number(els.count.value), available);
    const missedCount = missedIds().length;
    els.missedCount.textContent = missedCount ? `${missedCount} question${missedCount === 1 ? '' : 's'} saved for review` : 'No missed questions saved yet';
    els.missedOnly.disabled = missedCount === 0;
    if (!missedCount) els.missedOnly.checked = false;
    els.availability.textContent = questions.length ? `${available} question${available === 1 ? '' : 's'} available with these filters.` : 'Loading the question bank…';
    els.start.disabled = requested === 0;
    els.start.firstChild.textContent = requested ? `Start ${requested} question${requested === 1 ? '' : 's'} ` : 'No questions available ';
    els.reviewMissed.disabled = missedCount === 0;
  }

  function refreshTopics() {
    const selected = els.topic.value;
    const domain = els.domain.value;
    const topics = [...new Set(questions
      .filter((q) => domain === 'all' || q.domain === domain)
      .map((q) => q.topic))].sort((a, b) => a.localeCompare(b));
    els.topic.replaceChildren(new Option('All topics', 'all'));
    topics.forEach((topic) => els.topic.add(new Option(topic, topic)));
    els.topic.value = topics.includes(selected) ? selected : 'all';
    updateSetup();
  }

  function startQuiz() {
    const source = filteredQuestions();
    if (!source.length) {
      els.error.hidden = false;
      els.error.textContent = 'There are no questions for these filters yet. Choose another study area or clear the missed-only option.';
      return;
    }
    els.error.hidden = true;
    const requested = els.count.value === 'all' ? source.length : Math.min(Number(els.count.value), source.length);
    const domain = els.domain.value === 'all' ? '' : domainLabel(els.domain.value);
    const topic = els.topic.value === 'all' ? '' : els.topic.value;
    quiz = { queue: shuffle(source).slice(0, requested), index: 0, correct: 0, answered: 0, missed: [], domain, topic };
    els.setup.hidden = true;
    els.result.hidden = true;
    els.panel.hidden = false;
    renderQuestion();
  }

  function renderQuestion() {
    if (!quiz) return;
    const question = quiz.queue[quiz.index];
    els.position.textContent = `Question ${quiz.index + 1} of ${quiz.queue.length}`;
    els.domainBadge.textContent = domainLabel(question.domain);
    els.topicLabel.textContent = question.kind === 'Application' ? 'APPLICATION PRACTICE' : 'CORE DOMAIN REVIEW';
    els.prompt.textContent = question.prompt;
    els.progress.style.width = `${(quiz.index / quiz.queue.length) * 100}%`;
    els.feedback.hidden = true;
    els.feedback.classList.remove('incorrect');
    els.next.hidden = true;
    els.choices.replaceChildren();
    question.choices.forEach((choice, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'answer-choice';
      button.dataset.choice = choice;
      const letter = document.createElement('span');
      letter.className = 'choice-letter';
      letter.textContent = String.fromCharCode(65 + index);
      const text = document.createElement('span');
      text.textContent = choice;
      button.append(letter, text);
      els.choices.append(button);
    });
  }

  function selectAnswer(event) {
    const button = event.target.closest('button.answer-choice');
    if (!button || !quiz || !els.feedback.hidden) return;
    const question = quiz.queue[quiz.index];
    const selected = button.dataset.choice;
    const isCorrect = selected === question.answer;
    quiz.answered += 1;
    if (isCorrect) quiz.correct += 1;
    else quiz.missed.push(question);
    els.choices.querySelectorAll('.answer-choice').forEach((choiceButton) => {
      choiceButton.disabled = true;
      if (choiceButton.dataset.choice === question.answer) choiceButton.classList.add('correct');
      else if (choiceButton === button) choiceButton.classList.add('incorrect');
    });
    const misses = new Set(missedIds());
    if (isCorrect) misses.delete(question.id); else misses.add(question.id);
    writeJSON(MISSED_KEY, [...misses]);
    els.feedback.classList.toggle('incorrect', !isCorrect);
    els.feedbackTitle.textContent = isCorrect ? 'Correct' : 'Not quite';
    els.feedbackAnswer.textContent = isCorrect ? '' : `Correct answer: ${question.answer}`;
    els.feedbackExplanation.textContent = question.explanation;
    els.feedback.hidden = false;
    els.next.hidden = false;
    els.next.firstChild.textContent = quiz.index + 1 >= quiz.queue.length ? 'See results ' : 'Next question ';
    updateSetup();
    updateProgress();
  }

  function showReview(missed) {
    els.reviewList.replaceChildren();
    els.reviewHeading.hidden = missed.length === 0;
    missed.forEach((question) => {
      const item = document.createElement('article');
      item.className = 'missed-review-item';
      const title = document.createElement('strong');
      title.textContent = `${domainLabel(question.domain)} · ${question.topic}`;
      const prompt = document.createElement('p');
      prompt.textContent = question.prompt;
      const answer = document.createElement('p');
      answer.textContent = `Answer: ${question.answer}`;
      item.append(title, prompt, answer);
      els.reviewList.append(item);
    });
  }

  function finishQuiz() {
    if (!quiz) return;
    if (!quiz.answered) {
      quiz = null;
      els.panel.hidden = true;
      els.setup.hidden = false;
      return;
    }
    const completed = quiz;
    quiz = null;
    const percent = Math.round(completed.correct / completed.answered * 100);
    const rows = history();
    rows.unshift({
      date: new Date().toISOString(), correct: completed.correct, attempted: completed.answered,
      planned: completed.queue.length, domain: completed.domain, topic: completed.topic, percent
    });
    writeJSON(HISTORY_KEY, rows.slice(0, 100));
    els.panel.hidden = true;
    els.setup.hidden = true;
    els.result.hidden = false;
    els.resultTitle.textContent = percent >= 80 ? 'Strong work.' : 'Keep building.';
    els.resultMessage.textContent = completed.answered < completed.queue.length
      ? `You answered ${completed.answered} of ${completed.queue.length} questions before finishing early. Review each missed answer, then try another short round.`
      : `You answered ${completed.answered} question${completed.answered === 1 ? '' : 's'}. Review each missed answer, then try another short round.`;
    els.resultCorrect.textContent = completed.correct;
    els.resultMissed.textContent = completed.answered - completed.correct;
    els.resultScore.textContent = `${percent}%`;
    showReview(completed.missed);
    updateProgress();
    updateSetup();
  }

  function updateProgress() {
    const rows = history();
    const correct = rows.reduce((sum, row) => sum + row.correct, 0);
    $('quizSessionsTotal').textContent = rows.length;
    $('quizCorrectTotal').textContent = correct;
    $('quizMissedTotal').textContent = missedIds().length;
    const list = $('quizHistoryList');
    list.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-history';
      empty.textContent = 'Your question rounds will appear here after your first quiz.';
      list.append(empty);
      return;
    }
    rows.slice(0, 5).forEach((item) => {
      const row = document.createElement('div'); row.className = 'history-item';
      const info = document.createElement('div');
      const title = document.createElement('strong'); title.textContent = `${item.correct}/${item.attempted} correct · ${item.percent}%`;
      const detail = document.createElement('small');
      const date = new Date(item.date);
      detail.textContent = `${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}${item.domain ? ` · ${item.domain}` : ''}${item.topic ? ` · ${item.topic}` : ''}`;
      info.append(title, detail); row.append(info); list.append(row);
    });
  }

  els.domain.addEventListener('change', refreshTopics);
  els.topic.addEventListener('change', updateSetup);
  els.count.addEventListener('change', updateSetup);
  els.missedOnly.addEventListener('change', updateSetup);
  els.start.addEventListener('click', startQuiz);
  els.choices.addEventListener('click', selectAnswer);
  els.next.addEventListener('click', () => {
    if (!quiz) return;
    if (quiz.index + 1 >= quiz.queue.length) finishQuiz();
    else { quiz.index += 1; renderQuestion(); }
  });
  els.end.addEventListener('click', finishQuiz);
  els.another.addEventListener('click', () => {
    els.result.hidden = true;
    els.setup.hidden = false;
    updateSetup();
  });
  els.reviewMissed.addEventListener('click', () => {
    if (!missedIds().length) return;
    els.missedOnly.checked = true;
    els.count.value = 'all';
    updateSetup();
    startQuiz();
  });

  fetch('./questions.json').then((response) => {
    if (!response.ok) throw new Error('Unable to load the question bank.');
    return response.json();
  }).then((data) => {
    questions = data;
    [...new Set(questions.map((question) => question.domain))].forEach((domain) => {
      els.domain.add(new Option(domainLabel(domain), domain));
    });
    refreshTopics();
    updateProgress();
  }).catch(() => {
    els.error.hidden = false;
    els.start.disabled = true;
    els.availability.textContent = 'Questions did not load. Refresh the page when connected.';
  });

  $('clearProgress').addEventListener('click', () => window.setTimeout(() => {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(MISSED_KEY);
    updateProgress();
    updateSetup();
  }, 0));
  updateProgress();
})();
