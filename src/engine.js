export const ENGINE_INFO = {
  prior: 0.32,
  slip: 0.1,
  guess: 0.2,
  learn: 0.16,
  version: 'BKT-1.0'
};

export function clamp(value, min = 0.02, max = 0.98) {
  return Math.min(max, Math.max(min, value));
}

export function emptyMastery(prior = ENGINE_INFO.prior) {
  return {
    imagery: prior,
    structure: prior,
    pursuit: prior,
    diction: prior,
    interpretation: prior
  };
}

export function updateMastery(prior, correct, config = ENGINE_INFO) {
  const p = clamp(prior);
  const { slip, guess, learn } = config;
  const likelihood = correct
    ? (p * (1 - slip)) / ((p * (1 - slip)) + ((1 - p) * guess))
    : (p * slip) / ((p * slip) + ((1 - p) * (1 - guess)));
  return clamp(likelihood + (1 - likelihood) * learn);
}

export function masteryLabel(value) {
  if (value >= 0.75) return '较稳固';
  if (value >= 0.5) return '发展中';
  return '需支持';
}

export function buildPath(mastery, steps, mood = 'calm') {
  const ranked = [...steps].sort((a, b) => mastery[a.knowledge] - mastery[b.knowledge]);
  if (mood === 'anxious') {
    return ranked.map((step, index) => ({
      ...step,
      minutes: Math.max(2, Math.ceil(step.minutes * 0.65)),
      reason: index === 0
        ? `当前“${step.title}”相关掌握度为 ${Math.round(mastery[step.knowledge] * 100)}%，先从一个短任务开始。`
        : `完成前一步后再进入，减少同时处理的信息。`
    }));
  }
  return ranked.map(step => ({
    ...step,
    reason: `“${step.title}”当前掌握度 ${Math.round(mastery[step.knowledge] * 100)}%，按薄弱项优先排序。`
  }));
}

export function normalizeText(text = '') {
  return String(text).toLowerCase().replace(/[\s，。！？；：、“”‘’（）()《》〈〉\-—_.,?!;:'"]/g, '');
}

export function tokenize(text = '') {
  const normalized = normalizeText(text);
  const tokens = new Set();
  const dictionary = ['蒹葭', '白露', '伊人', '重章', '叠句', '复沓', '时间', '空间', '距离', '朦胧', '主旨', '意象', '爱情', '理想', '溯洄', '溯游', '未晞', '未已', '为霜', '宛在', '词义', '训诂', '阻隔', '追寻', '三章', '作用', '变化', '解读'];
  dictionary.forEach(word => {
    if (normalized.includes(word)) tokens.add(word);
  });
  for (let i = 0; i < normalized.length - 1; i += 1) {
    const pair = normalized.slice(i, i + 2);
    if (!/^[0-9a-z]+$/.test(pair)) tokens.add(pair);
  }
  return [...tokens];
}

export function retrieveEvidence(query, evidence, limit = 3) {
  const queryTokens = tokenize(query);
  if (!queryTokens.length) return evidence.slice(0, limit).map(item => ({ ...item, score: 0 }));
  return evidence
    .map(item => {
      const itemText = `${item.title}${item.text}${item.tags.join('')}`;
      const normalizedItem = normalizeText(itemText);
      let score = 0;
      const matched = [];
      queryTokens.forEach(token => {
        if (normalizedItem.includes(token)) {
          const weight = token.length >= 3 ? 4 : token.length === 2 ? 2 : 1;
          score += weight;
          matched.push(token);
        }
      });
      item.tags.forEach(tag => {
        if (normalizeText(query).includes(normalizeText(tag))) score += 5;
      });
      return { ...item, score, matched: [...new Set(matched)].slice(0, 8) };
    })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function composeLocalAnswer(query, results) {
  if (!results.length) {
    return {
      text: '我暂时在内置《蒹葭》材料中找不到足够依据。可以换一种问法，或点击“重章叠句”“伊人主旨”等导读问题。没有证据时，我不会补写确定结论。',
      citations: []
    };
  }
  const top = results[0];
  const q = normalizeText(query);
  let text = top.text;
  if (/为什么.*(不同|开放|多义)|主旨|主题/.test(q)) {
    text = '“伊人”所指并不被诗句限定为某一种身份。把 ta 理解为思慕之人或理想，都需要回到“追寻—阻隔—继续追寻”的结构。你可以保留自己的理解，但要说明对应诗句。';
  } else if (/重章|叠句|复沓|三章|为霜|未晞|未已/.test(q)) {
    text = '三章不是机械重复：句式复沓让追寻回环往复，“为霜—未晞—未已”等换字又推进时间。重复的是追寻，变化的是时间与空间，因此情感层层加深。';
  } else if (/宛在|朦胧|距离|可望而不可即/.test(q)) {
    text = '“宛在”是“仿佛在那里”。它让伊人在视线中似乎很近，在行动上却始终难以抵达。距离因此不是简单的远近，而是“似可接近—仍未抵达”的张力。';
  } else if (/溯洄|溯游|词义|什么意思/.test(q)) {
    text = '先抓住动作关系：“溯洄”是逆流而上，“溯游”是顺流而下。方向不同，追寻的目标相同；“道阻”又说明两条路都不轻松。';
  }
  const suffix = results.length > 1 ? ` 还可对照“${results[1].title}”。` : '';
  return {
    text: `${text}${suffix}\n\n这是基于内置材料的检索回答，不是唯一解读。`,
    citations: results.map(item => ({ id: item.id, title: item.title, lines: item.lines, text: item.text }))
  };
}

export function sceneInterpretation({ distance, mist, repetition }) {
  const distanceText = distance > 65 ? '伊人更远，视线难以确认，阻隔感增强' : distance < 35 ? '伊人似乎更近，但“宛在”仍保留未抵达的意味' : '距离若远若近，形成可望而不可即';
  const mistText = mist > 65 ? '浓雾遮住细节，画面更朦胧' : mist < 35 ? '景物更清晰，但清晰不等于能够抵达' : '薄雾让芦苇与水面的边界若隐若现';
  const repetitionText = repetition > 1 ? `保留 ${repetition} 章，重复句式让追寻延续，换字推动时间` : '只读一章，画面仍完整，但时间层递与回环节奏减弱';
  return `${distanceText}；${mistText}；${repetitionText}。`;
}

export function calculateProgress(mastery) {
  const values = Object.values(mastery);
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 100);
}
