import test from 'node:test';
import assert from 'node:assert/strict';
import { EVIDENCE, DIAGNOSTIC, PATH_STEPS } from '../src/data.js';
import { emptyMastery, updateMastery, buildPath, retrieveEvidence, composeLocalAnswer, sceneInterpretation, calculateProgress, tokenize } from '../src/engine.js';

test('BKT 答对后掌握度上升', () => {
  assert.ok(updateMastery(0.4, true) > 0.4);
});

test('BKT 答错后掌握度下降且仍在合法区间', () => {
  const value = updateMastery(0.7, false);
  assert.ok(value < 0.7);
  assert.ok(value >= 0 && value <= 1);
});

test('极端先验不会导致除零或越界', () => {
  for (const prior of [0, 1, 0.02, 0.98]) {
    for (const correct of [true, false]) {
      const value = updateMastery(prior, correct);
      assert.ok(Number.isFinite(value));
      assert.ok(value >= 0 && value <= 1);
    }
  }
});

test('路径优先推荐最薄弱知识点', () => {
  const mastery = { ...emptyMastery(), imagery: 0.9, structure: 0.15 };
  const path = buildPath(mastery, PATH_STEPS);
  assert.equal(path[0].knowledge, 'structure');
});

test('焦虑状态只缩短任务，不改变知识顺序', () => {
  const mastery = emptyMastery();
  const normal = buildPath(mastery, PATH_STEPS, 'calm');
  const anxious = buildPath(mastery, PATH_STEPS, 'anxious');
  assert.deepEqual(normal.map(x => x.id), anxious.map(x => x.id));
  assert.ok(anxious[0].minutes <= normal[0].minutes);
});

test('检索能找到重章叠句证据', () => {
  const results = retrieveEvidence('三章重复有什么作用？', EVIDENCE);
  assert.ok(results.length > 0);
  assert.ok(['E02', 'E03'].includes(results[0].id));
});

test('检索能找到伊人多义证据', () => {
  const results = retrieveEvidence('伊人为什么可以解释为理想？', EVIDENCE);
  assert.ok(results.some(item => item.id === 'E06'));
});

test('无证据时明确拒答而不是编造', () => {
  const results = retrieveEvidence('量子计算机的芯片制程', EVIDENCE);
  const answer = composeLocalAnswer('量子计算机的芯片制程', results);
  assert.equal(answer.citations.length, 0);
  assert.match(answer.text, /找不到足够依据/);
});

test('回答携带可核查引文', () => {
  const results = retrieveEvidence('白露如何变化', EVIDENCE);
  const answer = composeLocalAnswer('白露如何变化', results);
  assert.ok(answer.citations.length > 0);
  assert.ok(answer.citations[0].id.startsWith('E'));
});

test('情境参数会改变解释文本', () => {
  const a = sceneInterpretation({ distance: 10, mist: 10, repetition: 1 });
  const b = sceneInterpretation({ distance: 90, mist: 90, repetition: 3 });
  assert.notEqual(a, b);
  assert.match(b, /阻隔感增强/);
});

test('分词支持中文关键词', () => {
  assert.ok(tokenize('重章叠句的作用').includes('重章'));
});

test('诊断题答案索引有效', () => {
  DIAGNOSTIC.forEach(item => {
    assert.ok(item.options[item.answer]);
  });
});

test('平均掌握度计算正确', () => {
  assert.equal(calculateProgress(emptyMastery(0.5)), 50);
});
