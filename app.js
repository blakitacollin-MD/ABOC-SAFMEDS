(() => {
  'use strict';
  const HISTORY_KEY = 'aboSafmeds.history.v1';
  const MISSED_KEY = 'aboSafmeds.missed.v1';
  const $ = (id) => document.getElementById(id);
  const els = {
    tabs: [...document.querySelectorAll('.tab')],
    practiceScreen: $('practiceScreen'), progressScreen: $('progressScreen'), installScreen: $('installScreen'),
    domainSelect: $('domainSelect'), missedOnly: $('missedOnly'), missedCount: $('missedCount'),
    setupPanel: $('setupPanel'), sessionPanel: $('sessionPanel'), resultPanel: $('resultPanel'),
    startButton: $('startButton'), revealButton: $('revealButton'), answerBox: $('answerBox'),
    gradeButtons: $('gradeButtons'), missButton: $('missButton'), gotButton: $('gotButton'),
    endButton: $('endButton'), againButton: $('againButton'), reviewButton: $('reviewButton'),
    timer: $('timer'), timerBar: $('timerBar'), roundCorrect: $('roundCorrect'), roundErrors: $('roundErrors'),
    cardDomain: $('cardDomain'), cardPosition: $('cardPosition'), cardPrompt: $('cardPrompt'), cardAnswer: $('cardAnswer'),
    loadError: $('loadError'), installButton: $('installButton')
  };
  let cards = [];
  let deferredInstall = null;
  let timerId = null;
  let round = null;

  const readJSON = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
    catch { return fallback; }
  };
  const writeJSON = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const domainLabel = (domain) => domain.replace(' · ', ' — ');
  const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const history = () => readJSON(HISTORY_KEY, []);
  const missedIds = () => readJSON(MISSED_KEY, []);

  function showScreen(name) {
    const screens = { practice: els.practiceScreen, questions: $('questionsScreen'), progress: els.progressScreen, install: els.installScreen };
    Object.entries(screens).forEach(([key, node]) => { node.hidden = key !== name; });
    els.tabs.forEach((tab) => {
      const active = tab.dataset.screen === name;
      tab.classList.toggle('active', active);
      if (active) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
    });
  }

  function updateStats() {
    const rows = history();
    const correct = rows.reduce((sum, item) => sum + item.correct, 0);
    const errors = rows.reduce((sum, item) => sum + item.errors, 0);
    $('totalSessions').textContent = rows.length;
    $('totalCorrect').textContent = correct;
    $('totalErrors').textContent = errors;
    $('progressSessions').textContent = rows.length;
    $('progressCorrect').textContent = correct;
    $('progressMissed').textContent = errors;
    const misses = missedIds().length;
    els.missedCount.textContent = misses ? `${misses} card${misses === 1 ? '' : 's'} waiting for review` : 'No missed cards saved yet';
    els.missedOnly.disabled = misses === 0;
    const list = $('historyList');
    list.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement('p'); empty.className = 'empty-history'; empty.textContent = 'Your rounds will appear here after the first minute.'; list.append(empty);
      return;
    }
    rows.slice(0, 10).forEach((item) => {
      const row = document.createElement('div'); row.className = 'history-item';
      const info = document.createElement('div');
      const title = document.createElement('strong'); title.textContent = `${item.correct} correct · ${item.errors} missed`;
      const detail = document.createElement('small');
      const date = new Date(item.date);
      detail.textContent = `${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · ${item.cards} attempted${item.domain ? ` · ${item.domain}` : ''}`;
      const rate = document.createElement('span'); rate.className = 'rate'; rate.textContent = `${item.cpm ?? item.correct}/min`;
      info.append(title, detail); row.append(info, rate); list.append(row);
    });
  }

  function filteredCards() {
    const domain = els.domainSelect.value;
    const onlyMissed = els.missedOnly.checked;
    const misses = new Set(missedIds());
    return cards.filter((card) => (domain === 'all' || card.domain === domain) && (!onlyMissed || misses.has(card['Card ID'])));
  }

  function setCard(card) {
    if (!card) return;
    round.current = card;
    round.revealed = false;
    els.cardDomain.textContent = domainLabel(card.Domain);
    els.cardPosition.textContent = `${round.seen + 1} attempted`;
    els.cardPrompt.textContent = card['Front / Prompt'].replace(/^(RECALL|APPLY):\s*/, '');
    els.cardAnswer.textContent = card['Back / Answer'];
    els.answerBox.hidden = true;
    els.revealButton.hidden = false;
    els.gradeButtons.hidden = true;
  }

  function nextCard() {
    round.index += 1;
    if (round.index >= round.queue.length) {
      round.queue = shuffle(round.source);
      round.index = 0;
    }
    setCard(round.queue[round.index]);
  }

  function updateTimer() {
    if (!round) return;
    const left = Math.max(0, Math.ceil((round.deadline - Date.now()) / 1000));
    els.timer.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    els.timerBar.style.width = `${Math.max(0, (left / 60) * 100)}%`;
    if (left <= 0) finishRound();
  }

  function startRound() {
    const source = filteredCards();
    if (!source.length) {
      els.loadError.hidden = false;
      els.loadError.textContent = els.missedOnly.checked ? 'There are no missed cards in this study area yet. Choose a full deck round first.' : 'There are no cards in this study area.';
      return;
    }
    els.loadError.hidden = true;
    round = { source, queue: shuffle(source), index: 0, correct: 0, errors: 0, seen: 0, startedAt: Date.now(), deadline: Date.now() + 60_000, domain: els.domainSelect.value === 'all' ? '' : domainLabel(els.domainSelect.value), current: null, revealed: false };
    els.setupPanel.hidden = true; els.resultPanel.hidden = true; els.sessionPanel.hidden = false;
    els.roundCorrect.textContent = '0'; els.roundErrors.textContent = '0';
    setCard(round.queue[0]); updateTimer();
    timerId = window.setInterval(updateTimer, 150);
  }

  function gradeCard(gotIt) {
    if (!round || !round.revealed) return;
    round.seen += 1;
    const id = round.current['Card ID'];
    const misses = new Set(missedIds());
    if (gotIt) { round.correct += 1; misses.delete(id); }
    else { round.errors += 1; misses.add(id); }
    writeJSON(MISSED_KEY, [...misses]);
    els.roundCorrect.textContent = round.correct;
    els.roundErrors.textContent = round.errors;
    updateStats();
    nextCard();
  }

  function finishRound() {
    if (!round) return;
    window.clearInterval(timerId); timerId = null;
    const completed = round;
    round = null;
    const duration = Math.max(1, Math.min(60, Math.ceil((Date.now() - completed.startedAt) / 1000)));
    const correctPerMinute = Math.round(completed.correct * 60 / duration);
    const rows = history();
    rows.unshift({ date: new Date().toISOString(), correct: completed.correct, errors: completed.errors, cards: completed.seen, domain: completed.domain, duration, cpm: correctPerMinute });
    writeJSON(HISTORY_KEY, rows.slice(0, 100));
    els.sessionPanel.hidden = true; els.setupPanel.hidden = true; els.resultPanel.hidden = false;
    $('resultCorrect').textContent = correctPerMinute;
    $('resultErrors').textContent = completed.errors;
    $('resultRate').textContent = completed.seen;
    $('resultTitle').textContent = completed.correct ? 'Minute complete.' : 'You showed up.';
    $('resultMessage').textContent = completed.seen ? `You answered ${completed.seen} card${completed.seen === 1 ? '' : 's'} and got ${completed.correct} correct in ${duration} seconds. ${completed.errors ? 'The missed cards are saved for review.' : 'No cards were marked missed this round.'}` : 'Try speaking each answer aloud before you reveal it. Your next round will be ready when you are.';
    updateStats();
  }

  els.tabs.forEach((tab) => tab.addEventListener('click', () => showScreen(tab.dataset.screen)));
  els.startButton.addEventListener('click', startRound);
  els.againButton.addEventListener('click', () => { els.setupPanel.hidden = false; els.resultPanel.hidden = true; showScreen('practice'); });
  els.reviewButton.addEventListener('click', () => {
    els.missedOnly.checked = true;
    if (missedIds().length) startRound(); else { els.setupPanel.hidden = false; els.resultPanel.hidden = true; updateStats(); }
  });
  els.revealButton.addEventListener('click', () => {
    if (!round) return;
    round.revealed = true; els.answerBox.hidden = false; els.revealButton.hidden = true; els.gradeButtons.hidden = false;
  });
  els.gotButton.addEventListener('click', () => gradeCard(true));
  els.missButton.addEventListener('click', () => gradeCard(false));
  els.endButton.addEventListener('click', finishRound);
  els.domainSelect.addEventListener('change', () => {
    els.missedOnly.checked = false;
    els.missedOnly.disabled = missedIds().length === 0;
  });
  $('clearProgress').addEventListener('click', () => {
    if (!window.confirm('Clear all saved rounds and missed cards from this device?')) return;
    localStorage.removeItem(HISTORY_KEY); localStorage.removeItem(MISSED_KEY); updateStats();
  });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); deferredInstall = event; els.installButton.hidden = false;
  });
  els.installButton.addEventListener('click', async () => {
    if (!deferredInstall) { showScreen('install'); return; }
    deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; els.installButton.hidden = true;
  });
  window.addEventListener('appinstalled', () => { deferredInstall = null; els.installButton.hidden = true; });

  fetch('./cards.json').then((response) => {
    if (!response.ok) throw new Error('Unable to load the card file.');
    return response.json();
  }).then((data) => {
    cards = data;
    const domains = [...new Set(cards.map((card) => card.Domain))];
    domains.forEach((domain) => {
      const option = document.createElement('option'); option.value = domain; option.textContent = domainLabel(domain); els.domainSelect.append(option);
    });
    els.startButton.disabled = false;
    updateStats();
  }).catch(() => { els.loadError.hidden = false; els.startButton.disabled = true; });

  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  updateStats();
})();
