import { KNOWLEDGE, POEM, EVIDENCE, DIAGNOSTIC, REVIEW, PATH_STEPS, GUIDE_QUESTIONS } from './data.js';
import { emptyMastery, updateMastery, buildPath, retrieveEvidence, composeLocalAnswer, sceneInterpretation, calculateProgress, masteryLabel, ENGINE_INFO } from './engine.js';

const STORAGE_KEY = 'wenshu-learning-v1';
const SETTINGS_KEY = 'wenshu-accessibility-v1';
const viewTitles = { home: '学习首页', path: '我的路径', reader: '循证伴读', lab: '意境实验室', review: '再测与报告' };

const defaultState = () => ({
  version: 1,
  mastery: emptyMastery(),
  mood: 'calm',
  diagnosticCompleted: false,
  pathVisited: false,
  labCompleted: false,
  reviewCompleted: false,
  events: []
});

let state = loadState();
let currentView = 'home';
let diagnosticIndex = 0;
let diagnosticSelection = null;
let diagnosticLocked = false;
let reviewIndex = 0;
let reviewSelection = null;
let reviewLocked = false;
let reviewBefore = null;
let serverAiAvailable = false;
let toastTimer;

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const percent = value => `${Math.round(value * 100)}%`;

function escapeHTML(value = '') {
  return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || saved.version !== 1) return defaultState();
    return { ...defaultState(), ...saved, mastery: { ...emptyMastery(), ...saved.mastery } };
  } catch {
    return defaultState();
  }
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { showToast('浏览器未允许本地存储，本次记录仅在当前页面保留。'); }
}

function recordEvent(text, detail = {}) {
  state.events.unshift({ time: new Date().toISOString(), text, detail });
  state.events = state.events.slice(0, 40);
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function setView(view) {
  if (!viewTitles[view]) return;
  currentView = view;
  $$('.view').forEach(section => section.classList.toggle('active', section.id === `view-${view}`));
  $$('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.viewTarget === view));
  $('#view-title').textContent = viewTitles[view];
  if (view === 'path' && !state.pathVisited) {
    state.pathVisited = true;
    recordEvent('查看了个性化路径及推荐理由');
    saveState();
  }
  renderDashboard();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  $('#main').focus({ preventScroll: true });
}

function currentPath() {
  return buildPath(state.mastery, PATH_STEPS, state.mood);
}

function renderDashboard() {
  const path = currentPath();
  $('#overall-mastery').textContent = `${calculateProgress(state.mastery)}%`;
  $('#mastery-note').textContent = state.diagnosticCompleted ? '由本轮答题表现动态估计' : '完成诊断后开始更新';
  const completed = [state.diagnosticCompleted, state.pathVisited, state.labCompleted, state.reviewCompleted].filter(Boolean).length;
  $('#loop-progress').textContent = `${completed} / 4`;
  $('#home-path').innerHTML = path.slice(0, 3).map((step, index) => `
    <div class="home-path-item">
      <span class="path-number">0${index + 1}</span>
      <div><strong>${escapeHTML(step.title)}</strong><small>${escapeHTML(KNOWLEDGE[step.knowledge].name)} · 约 ${step.minutes} 分钟</small></div>
      <button class="text-button" data-view-target="${step.type}">开始 →</button>
    </div>`).join('');
  renderPath();
  renderEvents();
}

function renderPath() {
  const path = currentPath();
  $('#path-duration').textContent = `约 ${path.reduce((sum, step) => sum + step.minutes, 0)} 分钟`;
  $('#knowledge-grid').innerHTML = Object.entries(KNOWLEDGE).map(([key, item]) => `
    <div class="knowledge-card">
      <header><strong>${item.name}</strong><span>${percent(state.mastery[key])}</span></header>
      <div class="meter" aria-label="${item.name}掌握度 ${percent(state.mastery[key])}"><span style="width:${percent(state.mastery[key])};background:${item.color}"></span></div>
      <small>${masteryLabel(state.mastery[key])} · ${item.description}</small>
    </div>`).join('');
  $('#full-path').innerHTML = path.map((step, index) => `
    <div class="timeline-item">
      <div class="timeline-marker"><span>${index + 1}</span></div>
      <div class="timeline-content"><strong>${step.title} · ${step.minutes} 分钟</strong><p>${step.action}</p><small>${step.reason}</small></div>
      <button class="timeline-action" data-view-target="${step.type}">进入任务</button>
    </div>`).join('');
}

function renderEvents() {
  const list = $('#event-list');
  if (!state.events.length) {
    list.innerHTML = '<li>尚未产生学习事件</li>';
    return;
  }
  list.innerHTML = state.events.slice(0, 12).map(event => {
    const time = new Date(event.time).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    return `<li><span>${time}</span> ${escapeHTML(event.text)}</li>`;
  }).join('');
}

function renderPoem() {
  $('#poem-content').innerHTML = POEM.stanzas.map((stanza, index) => `
    <section class="stanza"><p>${stanza.lines.join('<br>')}</p><small>第${['一', '二', '三'][index]}章 · ${stanza.note}</small></section>`).join('');
  $('#guide-questions').innerHTML = GUIDE_QUESTIONS.map(question => `<button type="button" data-question="${escapeHTML(question)}">${escapeHTML(question)}</button>`).join('');
  $('#knowledge-map').innerHTML = Object.entries(KNOWLEDGE).map(([key, item]) => `
    <button class="map-node" style="--node-color:${item.color}" data-knowledge-question="${key}">
      <span>${percent(state.mastery[key])} 掌握度</span><strong>${item.name}</strong><small>${item.description}</small>
    </button>`).join('');
}

function startDiagnostic(reset = false) {
  if (reset) {
    state.mastery = emptyMastery();
    state.diagnosticCompleted = false;
    state.reviewCompleted = false;
  }
  diagnosticIndex = 0;
  diagnosticSelection = null;
  diagnosticLocked = false;
  renderDiagnostic();
  $('#diagnostic-dialog').showModal();
}

function renderDiagnostic() {
  if (diagnosticIndex >= DIAGNOSTIC.length) {
    state.diagnosticCompleted = true;
    recordEvent(`完成 ${DIAGNOSTIC.length} 题诊断，综合掌握度估计为 ${calculateProgress(state.mastery)}%`);
    saveState();
    renderDashboard();
    $('#diagnostic-content').innerHTML = `
      <p class="eyebrow">诊断完成</p><h2>你的起点已经清楚了。</h2>
      <p>当前综合掌握度估计为 <strong>${calculateProgress(state.mastery)}%</strong>。系统已按薄弱项优先排序；“有点吃力”状态只会缩短任务，不改变答题判定。</p>
      <div class="result-bars">${Object.entries(KNOWLEDGE).map(([key, item]) => `<div class="result-row"><span>${item.name}</span><div class="meter"><span style="width:${percent(state.mastery[key])}"></span></div><span class="result-delta">${percent(state.mastery[key])}</span></div>`).join('')}</div>
      <button class="primary-button" id="diagnostic-to-path">生成我的路径 →</button>`;
    $('#diagnostic-to-path').addEventListener('click', () => { $('#diagnostic-dialog').close(); setView('path'); });
    return;
  }
  const item = DIAGNOSTIC[diagnosticIndex];
  $('#diagnostic-content').innerHTML = `
    <div class="quiz-progress"><span>起点诊断 · ${KNOWLEDGE[item.knowledge].name}</span><span>${diagnosticIndex + 1} / ${DIAGNOSTIC.length}</span></div>
    <h2 class="quiz-question">${item.question}</h2>
    <div class="quiz-options">${item.options.map((option, index) => `<button class="quiz-option" data-diagnostic-option="${index}">${String.fromCharCode(65 + index)}. ${option}</button>`).join('')}</div>
    <div id="diagnostic-feedback"></div>
    <div class="quiz-actions"><button id="diagnostic-submit" class="primary-button" disabled>提交答案</button></div>`;
}

function handleDiagnosticOption(index) {
  if (diagnosticLocked) return;
  diagnosticSelection = index;
  $$('[data-diagnostic-option]').forEach(button => button.classList.toggle('selected', Number(button.dataset.diagnosticOption) === index));
  $('#diagnostic-submit').disabled = false;
}

function submitDiagnostic() {
  const item = DIAGNOSTIC[diagnosticIndex];
  if (diagnosticSelection === null) return;
  if (diagnosticLocked) {
    diagnosticIndex += 1;
    diagnosticSelection = null;
    diagnosticLocked = false;
    renderDiagnostic();
    return;
  }
  const correct = diagnosticSelection === item.answer;
  const before = state.mastery[item.knowledge];
  state.mastery[item.knowledge] = updateMastery(before, correct);
  diagnosticLocked = true;
  $$('[data-diagnostic-option]').forEach(button => {
    const index = Number(button.dataset.diagnosticOption);
    button.classList.add('locked');
    if (index === item.answer) button.classList.add('correct');
    if (index === diagnosticSelection && !correct) button.classList.add('wrong');
  });
  $('#diagnostic-feedback').innerHTML = `<div class="quiz-feedback ${correct ? '' : 'wrong'}"><strong>${correct ? '回答正确' : '这题需要再读一读'}</strong><br>${item.feedback}<br><small>${KNOWLEDGE[item.knowledge].name}掌握度：${percent(before)} → ${percent(state.mastery[item.knowledge])}</small></div>`;
  $('#diagnostic-submit').textContent = diagnosticIndex === DIAGNOSTIC.length - 1 ? '查看诊断结果' : '下一题';
  saveState();
}

async function checkAiMode() {
  try {
    const response = await fetch('./api/health', { signal: AbortSignal.timeout(1600) });
    const data = await response.json();
    serverAiAvailable = Boolean(data.aiConfigured);
    if (serverAiAvailable) $('#ai-mode-label').textContent = '大模型增强 · 证据约束回答';
  } catch {
    serverAiAvailable = false;
    $('#ai-mode-label').textContent = '本地可解释检索';
  }
}

function appendUserMessage(query) {
  $('#chat-log').insertAdjacentHTML('beforeend', `<div class="message user"><span class="message-label">我</span><p>${escapeHTML(query)}</p></div>`);
}

function appendAssistantMessage(answer, mode) {
  const citations = answer.citations || [];
  $('#chat-log').insertAdjacentHTML('beforeend', `
    <div class="message assistant"><span class="message-label">文枢 · ${escapeHTML(mode)}</span><p>${escapeHTML(answer.text)}</p>
      <div class="citations">${citations.map(item => `<details class="citation"><summary>[${escapeHTML(item.id)}] ${escapeHTML(item.title)} · ${escapeHTML(item.lines)}</summary><p>${escapeHTML(item.text)}</p></details>`).join('')}</div>
    </div>`);
  $('#chat-log').scrollTop = $('#chat-log').scrollHeight;
}

async function askQuestion(query) {
  const clean = query.trim();
  if (!clean) return;
  setView('reader');
  appendUserMessage(clean);
  const results = retrieveEvidence(clean, EVIDENCE);
  $('#chat-input').value = '';
  $('#chat-input').disabled = true;
  try {
    if (serverAiAvailable && results.length) {
      const response = await fetch('./api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: clean, evidence: results, poem: POEM.title })
      });
      if (!response.ok) throw new Error('AI 接口暂不可用');
      const data = await response.json();
      appendAssistantMessage({ text: data.answer, citations: results }, '大模型增强');
    } else {
      appendAssistantMessage(composeLocalAnswer(clean, results), '本地检索');
    }
    recordEvent(`向循证伴读提问：${clean.slice(0, 30)}`);
    saveState();
    renderEvents();
  } catch {
    appendAssistantMessage(composeLocalAnswer(clean, results), '本地检索（接口降级）');
    showToast('外部模型暂不可用，已使用本地证据检索回答。');
  } finally {
    $('#chat-input').disabled = false;
    $('#chat-input').focus();
  }
}

function updateScene() {
  const distance = Number($('#distance').value);
  const mist = Number($('#mist').value);
  const repetition = Number($('#repetition').value);
  $('#distance-value').value = distance;
  $('#mist-value').value = mist;
  $('#repetition-value').value = repetition;
  const scene = $('#scene');
  scene.style.setProperty('--person-left', `${78 - distance * 0.45}%`);
  scene.style.setProperty('--person-top', `${34 + distance * 0.13}%`);
  scene.style.setProperty('--person-opacity', `${1 - mist / 150}`);
  scene.style.setProperty('--mist-opacity', `${mist / 120}`);
  $('#scene-line').textContent = ['溯洄从之，道阻且长。', '所谓伊人，宛在水中央。', '为霜、未晞、未已：追寻仍在继续。'][repetition - 1];
  $('#scene-interpretation').textContent = sceneInterpretation({ distance, mist, repetition });
}

function answerLab(answer) {
  const correct = answer === 'correct';
  const before = state.mastery.pursuit;
  state.mastery.pursuit = updateMastery(before, correct);
  const feedback = $('#lab-feedback');
  feedback.className = `feedback ${correct ? 'correct' : 'wrong'}`;
  feedback.innerHTML = correct
    ? `判断有依据。“宛在”保留了仿佛可见却未抵达的距离。“追寻与阻隔”掌握度：${percent(before)} → ${percent(state.mastery.pursuit)}。`
    : `再想一想：清晰与接近只改变视觉条件，诗中的“道阻”和“宛在”仍在。掌握度：${percent(before)} → ${percent(state.mastery.pursuit)}。`;
  if (correct) state.labCompleted = true;
  recordEvent(`完成意境参数探究，判断${correct ? '正确' : '需继续验证'}`, { distance: $('#distance').value, mist: $('#mist').value, repetition: $('#repetition').value });
  saveState();
  renderDashboard();
}

function startReview() {
  reviewIndex = 0;
  reviewSelection = null;
  reviewLocked = false;
  reviewBefore = { ...state.mastery };
  $('#review-welcome').hidden = true;
  $('#review-results').hidden = true;
  $('#review-quiz').hidden = false;
  renderReview();
}

function renderReview() {
  if (reviewIndex >= REVIEW.length) {
    finishReview();
    return;
  }
  const item = REVIEW[reviewIndex];
  $('#review-quiz').innerHTML = `
    <div class="quiz-progress"><span>迁移再测 · ${KNOWLEDGE[item.knowledge].name}</span><span>${reviewIndex + 1} / ${REVIEW.length}</span></div>
    <h2 class="quiz-question">${item.question}</h2>
    <div class="quiz-options">${item.options.map((option, index) => `<button class="quiz-option" data-review-option="${index}">${String.fromCharCode(65 + index)}. ${option}</button>`).join('')}</div>
    <div id="review-feedback"></div>
    <div class="quiz-actions"><button id="review-submit" class="primary-button" disabled>提交答案</button></div>`;
}

function handleReviewOption(index) {
  if (reviewLocked) return;
  reviewSelection = index;
  $$('[data-review-option]').forEach(button => button.classList.toggle('selected', Number(button.dataset.reviewOption) === index));
  $('#review-submit').disabled = false;
}

function submitReview() {
  const item = REVIEW[reviewIndex];
  if (reviewSelection === null) return;
  if (reviewLocked) {
    reviewIndex += 1;
    reviewSelection = null;
    reviewLocked = false;
    renderReview();
    return;
  }
  const correct = reviewSelection === item.answer;
  state.mastery[item.knowledge] = updateMastery(state.mastery[item.knowledge], correct);
  reviewLocked = true;
  $$('[data-review-option]').forEach(button => {
    const index = Number(button.dataset.reviewOption);
    button.classList.add('locked');
    if (index === item.answer) button.classList.add('correct');
    if (index === reviewSelection && !correct) button.classList.add('wrong');
  });
  $('#review-feedback').innerHTML = `<div class="quiz-feedback ${correct ? '' : 'wrong'}"><strong>${correct ? '理解到位' : '再看一条证据'}</strong><br>${item.feedback}</div>`;
  $('#review-submit').textContent = reviewIndex === REVIEW.length - 1 ? '查看前后变化' : '下一题';
  saveState();
}

function finishReview() {
  state.reviewCompleted = true;
  recordEvent(`完成迁移再测，综合掌握度更新为 ${calculateProgress(state.mastery)}%`);
  saveState();
  renderDashboard();
  $('#review-quiz').hidden = true;
  $('#review-results').hidden = false;
  const changedKeys = [...new Set(REVIEW.map(item => item.knowledge))];
  $('#review-results').innerHTML = `
    <p class="eyebrow">再测完成</p><h2>掌握度已更新，推荐路径也随之改变。</h2><p>以下是算法依据本轮答案得到的估计变化，不等同于真实教学实验中的效果证明。</p>
    <div class="result-bars">${changedKeys.map(key => {
      const before = reviewBefore[key];
      const after = state.mastery[key];
      const delta = Math.round((after - before) * 100);
      return `<div class="result-row"><span>${KNOWLEDGE[key].name}</span><div class="meter"><span style="width:${percent(after)};background:${KNOWLEDGE[key].color}"></span></div><span class="result-delta">${percent(before)} → ${percent(after)} (${delta >= 0 ? '+' : ''}${delta})</span></div>`;
    }).join('')}</div>
    <div class="result-actions"><button class="primary-button" data-view-target="path">查看更新后的路径</button><button class="secondary-button" id="review-export-now">导出本轮证据</button></div>`;
  $('#review-export-now').addEventListener('click', exportReport);
}

function exportReport() {
  const report = {
    product: '文枢 · AI 古诗词深读学伴',
    content: '《诗经·秦风·蒹葭》',
    exportedAt: new Date().toISOString(),
    privacy: '不含姓名、学校、联系方式；数据来自本机浏览器',
    engine: ENGINE_INFO,
    mood: state.mood,
    mastery: state.mastery,
    recommendedPath: currentPath().map(({ title, knowledge, minutes, reason }) => ({ title, knowledge, minutes, reason })),
    completed: { diagnostic: state.diagnosticCompleted, path: state.pathVisited, lab: state.labCompleted, review: state.reviewCompleted },
    events: state.events
  };
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `文枢_学习证据_${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
  showToast('学习证据已导出，文件不含个人身份信息。');
}

function speakPoem() {
  if (!('speechSynthesis' in window)) { showToast('当前浏览器不支持语音朗读，可使用系统读屏功能。'); return; }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(`${POEM.title}，${POEM.source}。${POEM.stanzas.map(s => s.lines.join('')).join('')}`);
  utterance.lang = 'zh-CN';
  utterance.rate = 0.82;
  window.speechSynthesis.speak(utterance);
  showToast('开始朗读；再次点击可重新播放。');
}

function resetDemo() {
  if (!window.confirm('将清除本机上的诊断、答题和探究记录，恢复初始演示状态。是否继续？')) return;
  state = defaultState();
  saveState();
  $('#chat-log').innerHTML = '<div class="message assistant"><span class="message-label">文枢</span><p>你好。我会先找原诗依据，再组织回答。你可以问：“三章为什么重复？”</p></div>';
  $('#review-quiz').hidden = true;
  $('#review-results').hidden = true;
  $('#review-welcome').hidden = false;
  renderDashboard();
  showToast('演示数据已重置。');
}

function applyAccessibility() {
  let settings = {};
  try { settings = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch { settings = {}; }
  document.body.classList.toggle('large-font', Boolean(settings.largeFont));
  document.body.classList.toggle('high-contrast', Boolean(settings.highContrast));
  $('#font-toggle').setAttribute('aria-pressed', String(Boolean(settings.largeFont)));
  $('#contrast-toggle').setAttribute('aria-pressed', String(Boolean(settings.highContrast)));
}

function toggleAccessibility(key, className, buttonSelector) {
  const enabled = !document.body.classList.contains(className);
  document.body.classList.toggle(className, enabled);
  $(buttonSelector).setAttribute('aria-pressed', String(enabled));
  let settings = {};
  try { settings = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch { settings = {}; }
  settings[key] = enabled;
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* 无存储时不影响当前显示 */ }
}

function bindEvents() {
  document.addEventListener('click', event => {
    const viewButton = event.target.closest('[data-view-target]');
    if (viewButton) setView(viewButton.dataset.viewTarget);
    const questionButton = event.target.closest('[data-question]');
    if (questionButton) askQuestion(questionButton.dataset.question);
    const diagnosticOption = event.target.closest('[data-diagnostic-option]');
    if (diagnosticOption) handleDiagnosticOption(Number(diagnosticOption.dataset.diagnosticOption));
    const reviewOption = event.target.closest('[data-review-option]');
    if (reviewOption) handleReviewOption(Number(reviewOption.dataset.reviewOption));
    if (event.target.closest('#diagnostic-submit')) submitDiagnostic();
    if (event.target.closest('#review-submit')) submitReview();
    const labAnswer = event.target.closest('[data-lab-answer]');
    if (labAnswer) answerLab(labAnswer.dataset.labAnswer);
  });
  $('#start-diagnostic').addEventListener('click', () => startDiagnostic(false));
  $('#path-rediagnose').addEventListener('click', () => startDiagnostic(true));
  $('[data-close-dialog]').addEventListener('click', () => $('#diagnostic-dialog').close());
  $$('.about-open').forEach(button => button.addEventListener('click', () => $('#about-dialog').showModal()));
  $('[data-close-about]').addEventListener('click', () => $('#about-dialog').close());
  $('#chat-form').addEventListener('submit', event => { event.preventDefault(); askQuestion($('#chat-input').value); });
  $('#clear-chat').addEventListener('click', () => { $('#chat-log').innerHTML = '<div class="message assistant"><span class="message-label">文枢</span><p>对话已清空。原诗和证据库没有改变，可以继续提问。</p></div>'; });
  ['distance', 'mist', 'repetition'].forEach(id => $(`#${id}`).addEventListener('input', updateScene));
  $('#start-review').addEventListener('click', startReview);
  $('#start-review-secondary').addEventListener('click', startReview);
  ['#export-report', '#export-report-path'].forEach(selector => $(selector).addEventListener('click', exportReport));
  $('#clear-data').addEventListener('click', resetDemo);
  $('#reset-demo').addEventListener('click', resetDemo);
  $('#speak-poem').addEventListener('click', speakPoem);
  $('#read-page').addEventListener('click', speakPoem);
  $('#font-toggle').addEventListener('click', () => toggleAccessibility('largeFont', 'large-font', '#font-toggle'));
  $('#contrast-toggle').addEventListener('click', () => toggleAccessibility('highContrast', 'high-contrast', '#contrast-toggle'));
  $$('.mood-option').forEach(button => button.addEventListener('click', () => {
    state.mood = button.dataset.mood;
    $$('.mood-option').forEach(option => {
      const selected = option === button;
      option.classList.toggle('selected', selected);
      option.setAttribute('aria-checked', String(selected));
    });
    $('#mood-message').textContent = state.mood === 'anxious' ? '任务已拆短。先读一小段、回答一个问题，可以随停随续。' : '先完成一个小任务，比一次记住所有赏析更有用。';
    recordEvent(state.mood === 'anxious' ? '选择短任务节奏' : '选择常规学习节奏');
    saveState();
    renderDashboard();
  }));
  const knowledgeQueries = { imagery: '蒹葭、白露这些意象有什么作用？', structure: '三章重复中发生了哪些变化？', pursuit: '宛在怎样营造可望而不可即？', diction: '溯洄和溯游是什么意思？', interpretation: '伊人为什么可以有不同理解？' };
  $('#knowledge-map').addEventListener('click', event => {
    const node = event.target.closest('[data-knowledge-question]');
    if (node) askQuestion(knowledgeQueries[node.dataset.knowledgeQuestion]);
  });
  window.addEventListener('beforeunload', () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); });
}

function init() {
  applyAccessibility();
  renderPoem();
  renderDashboard();
  updateScene();
  bindEvents();
  $$('.mood-option').forEach(option => {
    const selected = option.dataset.mood === state.mood;
    option.classList.toggle('selected', selected);
    option.setAttribute('aria-checked', String(selected));
  });
  $('#mood-message').textContent = state.mood === 'anxious' ? '任务已拆短。先读一小段、回答一个问题，可以随停随续。' : '先完成一个小任务，比一次记住所有赏析更有用。';
  checkAiMode();
}

init();
