export const KNOWLEDGE = {
  imagery: { name: '意象辨识', short: '意象', color: '#2f6f5e', description: '辨认景物特征及其营造的审美氛围' },
  structure: { name: '重章叠句', short: '章法', color: '#b4533c', description: '发现重章复沓中的时间推进与情感层递' },
  pursuit: { name: '追寻与阻隔', short: '情境', color: '#446a8a', description: '理解空间距离、追寻动作与可望而不可即' },
  diction: { name: '词义训诂', short: '词义', color: '#8a6d3b', description: '结合语境理解溯洄、溯游、湄、涘等词语' },
  interpretation: { name: '多义主旨', short: '阐释', color: '#785b83', description: '在文本证据下保持主旨解读的开放性' }
};

export const POEM = {
  id: 'jianjia',
  title: '蒹葭',
  source: '《诗经·秦风》',
  copyright: '公版古诗文',
  intro: '一首适合反复走近的诗。先读字句，再看章法，最后保留自己的理解。',
  stanzas: [
    {
      lines: ['蒹葭苍苍，白露为霜。', '所谓伊人，在水一方。', '溯洄从之，道阻且长。', '溯游从之，宛在水中央。'],
      note: '第一章：清秋远景，追寻伊始。'
    },
    {
      lines: ['蒹葭萋萋，白露未晞。', '所谓伊人，在水之湄。', '溯洄从之，道阻且跻。', '溯游从之，宛在水中坻。'],
      note: '第二章：白露渐干，追寻仍在继续。'
    },
    {
      lines: ['蒹葭采采，白露未已。', '所谓伊人，在水之涘。', '溯洄从之，道阻且右。', '溯游从之，宛在水中沚。'],
      note: '第三章：反复求索，距离似有似无。'
    }
  ]
};

export const EVIDENCE = [
  {
    id: 'E01', title: '清秋意象群', knowledge: 'imagery', lines: '第一章第1句',
    text: '“蒹葭”点出水边芦苇，“苍苍”呈现茂盛而青苍的颜色，“白露为霜”交代清冷秋晨。芦苇、白露、秋水共同构成朦胧、清远的画面。',
    tags: ['蒹葭', '苍苍', '白露', '意象', '氛围', '清冷', '秋天']
  },
  {
    id: 'E02', title: '白露变化与时间', knowledge: 'structure', lines: '三章第1句',
    text: '“为霜—未晞—未已”并非简单重复。白露由凝结成霜到逐渐消融，暗示时间缓缓推移；追寻却没有停止，形成情感上的层递。',
    tags: ['白露', '为霜', '未晞', '未已', '时间', '变化', '三章']
  },
  {
    id: 'E03', title: '重章叠句的表达作用', knowledge: 'structure', lines: '全诗三章',
    text: '三章句式基本一致，只替换少数词语。反复营造回环往复的韵律，词语变化又推进时间与空间，使“反复追寻”在形式和内容上相互呼应。',
    tags: ['重章', '叠句', '复沓', '反复', '结构', '韵律', '作用']
  },
  {
    id: 'E04', title: '两种追寻动作', knowledge: 'diction', lines: '第一章第3—4句',
    text: '“溯洄”指逆流而上，“溯游”指顺流而下。无论逆游还是顺游，道路都受到阻隔，“伊人”始终若即若离。词义要放在动作关系中理解。',
    tags: ['溯洄', '溯游', '逆流', '顺流', '词义', '道阻']
  },
  {
    id: 'E05', title: '空间中的可望而不可即', knowledge: 'pursuit', lines: '三章第2—4句',
    text: '“一方—湄—涘”和“中央—坻—沚”不断改写伊人的位置。“宛在”意为仿佛在那里，既似可见又难真正抵达，空间距离承载了追寻的艰难与执着。',
    tags: ['伊人', '一方', '湄', '涘', '中央', '坻', '沚', '距离', '阻隔', '宛在']
  },
  {
    id: 'E06', title: '“伊人”的开放阐释', knowledge: 'interpretation', lines: '全诗三章',
    text: '“伊人”可读作思慕之人，也可被理解为理想或美好事物。不同读法都应回到“追寻—阻隔—仍不放弃”的文本结构，不宜把某一种解释当成唯一标准答案。',
    tags: ['伊人', '主旨', '爱情', '理想', '多义', '主题', '开放', '解读']
  },
  {
    id: 'E07', title: '关键词训诂卡', knowledge: 'diction', lines: '第二、三章',
    text: '“晞”是晒干，“湄”是水边，“跻”指升高、攀登，“涘”指水边，“右”在这里形容道路迂回曲折。掌握这些词，才能读准追寻路线的变化。',
    tags: ['晞', '湄', '跻', '涘', '右', '训诂', '词义']
  },
  {
    id: 'E08', title: '“宛”字的距离感', knowledge: 'imagery', lines: '三章末句',
    text: '“宛在水中央”中的“宛”是仿佛、好像。它让所见之景带上不确定性：视线似乎抵达，实际追寻却未抵达，朦胧感正由这种距离产生。',
    tags: ['宛', '朦胧', '仿佛', '距离', '意境', '中央']
  }
];

export const DIAGNOSTIC = [
  {
    id: 'D1', knowledge: 'imagery', question: '“蒹葭苍苍，白露为霜”最直接营造了怎样的画面？',
    options: ['热闹明媚的春日', '清远朦胧的秋晨', '庄严肃穆的宫廷', '紧张激烈的战场'], answer: 1,
    feedback: '蒹葭、白露与秋水构成清秋意象群，“苍苍”也让画面带上青苍、朦胧的底色。'
  },
  {
    id: 'D2', knowledge: 'structure', question: '三章中“为霜—未晞—未已”的变化主要说明什么？',
    options: ['地点突然转换', '人物身份改变', '时间推移而追寻未止', '天气由晴转雨'], answer: 2,
    feedback: '白露状态的变化写出了时间推移；相似句式则保留了反复追寻的节奏。'
  },
  {
    id: 'D3', knowledge: 'diction', question: '对“溯洄从之，溯游从之”理解较准确的是哪一项？',
    options: ['先逆流而上，再顺流而下', '先登山，再下山', '先筑堤，再渡河', '先等待，再离开'], answer: 0,
    feedback: '“溯洄”是逆流而上，“溯游”是顺流而下，两种动作都指向对伊人的追寻。'
  },
  {
    id: 'D4', knowledge: 'interpretation', question: '关于“伊人”的含义，哪种读法更尊重文本？',
    options: ['只能指一位历史人物', '只能指爱情对象', '与全诗无关', '可有多义理解，但须符合追寻与阻隔的结构'], answer: 3,
    feedback: '“伊人”的具体所指可以保持开放，但任何阐释都需要文本证据支撑。'
  }
];

export const REVIEW = [
  {
    id: 'R1', knowledge: 'pursuit', question: '“宛在水中央”的“宛”字，怎样改变了追寻者与伊人的距离？',
    options: ['确认伊人已经可以触及', '让伊人仿佛可见却仍难抵达', '说明追寻者已经放弃', '表示场景转到陆上'], answer: 1,
    feedback: '“宛”是仿佛。视线上的接近与实际行动的阻隔同时存在，形成可望而不可即。'
  },
  {
    id: 'R2', knowledge: 'structure', question: '如果删去后两章，只保留第一章，会失去哪层表达？',
    options: ['重章中的时间与情感层递', '所有景物描写', '伊人的出现', '水边空间'], answer: 0,
    feedback: '后两章用少量换字推进时间、变化位置，反复追寻的意味正是在重章中加深。'
  },
  {
    id: 'R3', knowledge: 'imagery', question: '把“白露为霜”改为“百花盛开”，诗歌意境会发生什么变化？',
    options: ['保持完全不变', '由清远朦胧转向明丽繁盛', '更符合全诗阻隔感', '只改变字数'], answer: 1,
    feedback: '意象并非装饰。白露、蒹葭与秋水共同支撑清远朦胧的意境，替换后会改变整体审美感受。'
  },
  {
    id: 'R4', knowledge: 'interpretation', question: '把“伊人”理解为理想时，哪项证据最有支撑力？',
    options: ['诗中出现了历史人物姓名', '全诗反复呈现追寻、阻隔与继续追寻', '诗歌共有十二句', '题目只有两个字'], answer: 1,
    feedback: '开放阐释仍需证据。“追寻—阻隔—继续追寻”的结构可以支持理想追寻的读法。'
  }
];

export const PATH_STEPS = [
  { id: 'imagery', title: '看见诗中的画面', type: 'reader', minutes: 4, action: '圈出蒹葭、白露、秋水，说说它们共同的色调。', knowledge: 'imagery' },
  { id: 'diction', title: '读懂追寻的路线', type: 'reader', minutes: 3, action: '结合词义卡，分清溯洄、溯游与湄、涘。', knowledge: 'diction' },
  { id: 'structure', title: '听见重章的节奏', type: 'reader', minutes: 5, action: '对照三章换字，发现“重复中的变化”。', knowledge: 'structure' },
  { id: 'pursuit', title: '走进可望而不可即', type: 'lab', minutes: 4, action: '调节距离与雾气，验证“宛在”的距离感。', knowledge: 'pursuit' },
  { id: 'interpretation', title: '形成有证据的解释', type: 'review', minutes: 5, action: '选择一种“伊人”读法，并说出对应文本依据。', knowledge: 'interpretation' }
];

export const GUIDE_QUESTIONS = [
  '三章重复中发生了哪些变化？',
  '“伊人”为什么可以有不同理解？',
  '“宛在”怎样营造朦胧感？'
];
