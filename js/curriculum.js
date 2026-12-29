// 人教版二年级上册 语数 + 零基础启蒙英语(听音看图) + 逻辑思维题库引擎
// 采用数据与玩法彻底分离设计：下学期只需替换/扩充本文件即可无缝升级！
window.CurriculumDB = (function () {
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // ==================== 1. 零基础启蒙英语（60个生活高频词：听音 + 看图） ====================
  const ENGLISH_WORDS = [
    // 动物
    { word: 'cat', cn: '小猫', emoji: '🐱', cat: '动物' },
    { word: 'dog', cn: '小狗', emoji: '🐶', cat: '动物' },
    { word: 'rabbit', cn: '小兔', emoji: '🐰', cat: '动物' },
    { word: 'panda', cn: '熊猫', emoji: '🐼', cat: '动物' },
    { word: 'duck', cn: '鸭子', emoji: '🦆', cat: '动物' },
    { word: 'bird', cn: '小鸟', emoji: '🐦', cat: '动物' },
    { word: 'fish', cn: '小鱼', emoji: '🐟', cat: '动物' },
    { word: 'pig', cn: '小猪', emoji: '🐷', cat: '动物' },
    { word: 'bear', cn: '小熊', emoji: '🐻', cat: '动物' },
    { word: 'lion', cn: '狮子', emoji: '🦁', cat: '动物' },
    { word: 'monkey', cn: '猴子', emoji: '🐵', cat: '动物' },
    { word: 'frog', cn: '青蛙', emoji: '🐸', cat: '动物' },
    // 水果美食
    { word: 'apple', cn: '苹果', emoji: '🍎', cat: '美食' },
    { word: 'banana', cn: '香蕉', emoji: '🍌', cat: '美食' },
    { word: 'grape', cn: '葡萄', emoji: '🍇', cat: '美食' },
    { word: 'watermelon', cn: '西瓜', emoji: '🍉', cat: '美食' },
    { word: 'strawberry', cn: '草莓', emoji: '🍓', cat: '美食' },
    { word: 'peach', cn: '桃子', emoji: '🍑', cat: '美食' },
    { word: 'cake', cn: '蛋糕', emoji: '🎂', cat: '美食' },
    { word: 'milk', cn: '牛奶', emoji: '🥛', cat: '美食' },
    { word: 'egg', cn: '鸡蛋', emoji: '🥚', cat: '美食' },
    { word: 'ice cream', cn: '冰淇淋', emoji: '🍦', cat: '美食' },
    { word: 'bread', cn: '面包', emoji: '🍞', cat: '美食' },
    { word: 'candy', cn: '糖果', emoji: '🍬', cat: '美食' },
    // 颜色与数字
    { word: 'red', cn: '红色', emoji: '🔴', cat: '颜色' },
    { word: 'blue', cn: '蓝色', emoji: '🔵', cat: '颜色' },
    { word: 'yellow', cn: '黄色', emoji: '🟡', cat: '颜色' },
    { word: 'green', cn: '绿色', emoji: '🟢', cat: '颜色' },
    { word: 'purple', cn: '紫色', emoji: '🟣', cat: '颜色' },
    { word: 'orange', cn: '橙色', emoji: '🟠', cat: '颜色' },
    { word: 'one', cn: '数字1', emoji: '1️⃣', cat: '数字' },
    { word: 'two', cn: '数字2', emoji: '2️⃣', cat: '数字' },
    { word: 'three', cn: '数字3', emoji: '3️⃣', cat: '数字' },
    { word: 'five', cn: '数字5', emoji: '5️⃣', cat: '数字' },
    { word: 'seven', cn: '数字7', emoji: '7️⃣', cat: '数字' },
    { word: 'ten', cn: '数字10', emoji: '🔟', cat: '数字' },
    // 自然与太空
    { word: 'sun', cn: '太阳', emoji: '☀️', cat: '自然' },
    { word: 'moon', cn: '月亮', emoji: '🌙', cat: '自然' },
    { word: 'star', cn: '星星', emoji: '⭐', cat: '自然' },
    { word: 'cloud', cn: '白云', emoji: '☁️', cat: '自然' },
    { word: 'rain', cn: '下雨', emoji: '🌧️', cat: '自然' },
    { word: 'flower', cn: '花朵', emoji: '🌸', cat: '自然' },
    { word: 'tree', cn: '大树', emoji: '🌳', cat: '自然' },
    { word: 'rainbow', cn: '彩虹', emoji: '🌈', cat: '自然' },
    { word: 'rocket', cn: '火箭', emoji: '🚀', cat: '太空' },
    // 日常物品与身体
    { word: 'book', cn: '书本', emoji: '📖', cat: '日常' },
    { word: 'pencil', cn: '铅笔', emoji: '✏️', cat: '日常' },
    { word: 'bag', cn: '书包', emoji: '🎒', cat: '日常' },
    { word: 'ball', cn: '皮球', emoji: '⚽', cat: '日常' },
    { word: 'car', cn: '小汽车', emoji: '🚗', cat: '日常' },
    { word: 'house', cn: '房子', emoji: '🏠', cat: '日常' },
    { word: 'crown', cn: '皇冠', emoji: '👑', cat: '日常' },
    { word: 'eye', cn: '眼睛', emoji: '👀', cat: '身体' },
    { word: 'ear', cn: '耳朵', emoji: '👂', cat: '身体' },
    { word: 'nose', cn: '鼻子', emoji: '👃', cat: '身体' },
    { word: 'hand', cn: '小手', emoji: '✋', cat: '身体' },
    { word: 'happy', cn: '开心', emoji: '😄', cat: '表情' },
    { word: 'sleep', cn: '睡觉', emoji: '😴', cat: '动作' },
    { word: 'run', cn: '跑步', emoji: '🏃', cat: '动作' },
    { word: 'music', cn: '音乐', emoji: '🎵', cat: '日常' }
  ];

  // ==================== 2. 人教版二年级上册 · 语文核心题库 ====================
  const CHINESE_QUESTIONS = [
    // 《场景歌》量词搭配
    { tag: '量词搭配', q: '一(  )海鸥在海面上飞翔', options: ['只', '条', '座', '面'], ans: 0, tip: '课文《场景歌》：一只海鸥，一片沙滩。' },
    { tag: '量词搭配', q: '一(  )帆船驶向远方', options: ['条', '方', '把', '块'], ans: 0, tip: '课文《场景歌》：一条帆船，一艘军舰。' },
    { tag: '量词搭配', q: '一(  )翠竹绿油油', options: ['丛', '面', '道', '艘'], ans: 0, tip: '课文《场景歌》：一丛翠竹，一群飞鸟。' },
    { tag: '量词搭配', q: '一(  )鱼塘，一块稻田', options: ['方', '座', '把', '条'], ans: 0, tip: '课文《场景歌》：一方鱼塘，一块稻田。' },
    { tag: '量词搭配', q: '一(  )铜号吹得响亮', options: ['把', '面', '道', '行'], ans: 0, tip: '课文《场景歌》：一面队旗，一把铜号。' },
    { tag: '量词搭配', q: '一(  )垂柳在风中摇摆', options: ['行', '艘', '方', '把'], ans: 0, tip: '课文《场景歌》：一行垂柳，一座花园。' },
    { tag: '量词搭配', q: '一(  )石桥架在小溪上', options: ['座', '丛', '面', '方'], ans: 0, tip: '课文《场景歌》：一道小溪，一座石桥。' },

    // 二上高频形近字/同音字
    { tag: '形近字', q: '今天天气真(  )朗！', options: ['晴', '清', '情', '请'], ans: 0, tip: '有太阳“日”字旁的是“晴”天。' },
    { tag: '形近字', q: '小河里的水非常(  )澈。', options: ['清', '晴', '情', '蜻'], ans: 0, tip: '和水有关，用三点水“清”。' },
    { tag: '形近字', q: '公(  )里的花开了。', options: ['园', '圆', '元', '远'], ans: 0, tip: '公园、花园用“园”；圆球、圆形用“圆”。' },
    { tag: '形近字', q: '月亮像一个大(  )盘。', options: ['圆', '园', '远', '员'], ans: 0, tip: '形容形状圆圆的，用“圆”。' },
    { tag: '形近字', q: '出门要(  )好红领巾。', options: ['戴', '带', '代', '袋'], ans: 0, tip: '穿在/系在身上用“戴”（戴帽子、戴红领巾）。' },
    { tag: '形近字', q: '我每天(  )着水壶去上学。', options: ['带', '戴', '代', '待'], ans: 0, tip: '随身拿着、领着用“带”。' },
    { tag: '形近字', q: '小明走(  )了教室。', options: ['进', '近', '尽', '静'], ans: 0, tip: '表示从外往里走用“进”；距离短用“近”。' },
    { tag: '形近字', q: '我(  )经写完作业啦！', options: ['已', '以', '己', '乙'], ans: 0, tip: '“已经”的“已”开口半露头，和“可以”不同。' },
    { tag: '形近字', q: '口(  )了要多喝温水。', options: ['渴', '喝', '歇', '揭'], ans: 0, tip: '口渴需要水（三点水）；喝水要用嘴（口字旁）。' },
    { tag: '形近字', q: '放学时，我和同学说“(  )见”！', options: ['再', '在', '正', '载'], ans: 0, tip: '“再见”表示下一次，用“再”。' },
    { tag: '形近字', q: '我认真地完成(  )业。', options: ['作', '做', '坐', '座'], ans: 0, tip: '“作业、工作”用“作”；“做游戏、做事”用“做”。' },

    // 二上多音字
    { tag: '多音字', q: '“老师教(  )我们唱歌”中“教”读？', options: ['jiāo', 'jiào', 'jāo', 'jiǎo'], ans: 0, tip: '把知识传授给别人读 jiāo；教室、教师读 jiào。' },
    { tag: '多音字', q: '“洪水淹没(  )了庄稼”中“没”读？', options: ['mò', 'méi', 'mō', 'mèi'], ans: 0, tip: '“淹没、沉没”读 mò；“没有”读 méi。' },
    { tag: '多音字', q: '“孩子已经长大，就得(  )告别妈妈”中“得”读？', options: ['děi', 'de', 'dé', 'dēi'], ans: 0, tip: '课文《植物妈妈有办法》：“就得(děi)告别妈妈”，表示必须。' },
    { tag: '多音字', q: '“葡萄干(  )甜滋滋的”中“干”读？', options: ['gān', 'gàn', 'gǎn', 'gāng'], ans: 0, tip: '“干净、葡萄干”读 gān；“干活、树干”读 gàn。' },
    { tag: '多音字', q: '“热情好(  )客”中的“好”读？', options: ['hào', 'hǎo', 'hāo', 'háo'], ans: 0, tip: '《葡萄沟》：“热情好(hào)客”，表示喜爱。' },

    // 二上必背古诗 & 课文常识
    { tag: '古诗接龙', q: '“白日依山尽”的下一句是？', options: ['黄河入海流', '更上一层楼', '疑是银河落九天', '为有暗香来'], ans: 0, tip: '《登鹳雀楼》：白日依山尽，黄河入海流。' },
    { tag: '古诗接龙', q: '“飞流直下三千尺”的下一句是？', options: ['疑是银河落九天', '遥看瀑布挂前川', '手可摘星辰', '孤舟蓑笠翁'], ans: 0, tip: '李白《望庐山瀑布》：飞流直下三千尺，疑是银河落九天。' },
    { tag: '古诗接龙', q: '“墙角数枝梅，凌寒独自开”描写的是哪种花？', options: ['梅花', '桃花', '荷花', '菊花'], ans: 0, tip: '王安石《梅花》，梅花不怕寒冷在冬天盛开。' },
    { tag: '古诗接龙', q: '“危楼高百尺，手可摘星辰”出自哪首诗？', options: ['《夜宿山寺》', '《江雪》', '《敕勒歌》', '《小儿垂钓》'], ans: 0, tip: '李白《夜宿山寺》：危楼高百尺，手可摘星辰。' },
    { tag: '古诗接龙', q: '“天苍苍，野茫茫”的下一句是？', options: ['风吹草低见牛羊', '独钓寒江雪', '怕得鱼惊不应人', '黄河入海流'], ans: 0, tip: '北朝民歌《敕勒歌》：风吹草低见(xiàn)牛羊。' },
    { tag: '课文常识', q: '《植物妈妈有办法》里，蒲公英靠什么传播种子？', options: ['风吹', '太阳晒', '挂住动物皮毛', '水流'], ans: 0, tip: '蒲公英妈妈准备了降落伞，只要有风轻轻吹过，孩子们就乘着风纷纷出发。' },
    { tag: '课文常识', q: '《小蝌蚪找妈妈》里，小蝌蚪长大后变成了？', options: ['青蛙', '金鱼', '乌龟', '鸭子'], ans: 0, tip: '小蝌蚪先长出两条后腿，再长出两条前腿，尾巴变短，最后变成小青蛙！' },
    { tag: '近反义词', q: '“温暖”的反义词是？', options: ['寒冷', '暖和', '高兴', '安静'], ans: 0, tip: '温暖 ↔ 寒冷。' },
    { tag: '近反义词', q: '“仔细”的反义词是？', options: ['马虎', '认真', '聪明', '勇敢'], ans: 0, tip: '做题要仔细，不能马虎哦！' },
    { tag: '成语故事', q: '《坐井观天》这个故事告诉我们？', options: ['看问题要全面，不能目光短浅', '青蛙喜欢喝井水', '小鸟飞得特别慢', '天空只有井口那么大'], ans: 0, tip: '青蛙坐在井里以为天只有井口大，我们得多看外面的大世界！' }
  ];

  // ==================== 3. 人教版二年级上册 · 数学静态概念题 + 动态无限出题器 ====================
  const MATH_CONCEPT_QUESTIONS = [
    // 第一单元：长度单位（厘米/米）
    { tag: '长度单位', q: '1 米 等于多少厘米？', options: ['100 厘米', '10 厘米', '50 厘米', '1000 厘米'], ans: 0, tip: '记住口诀：1米 = 100厘米！' },
    { tag: '长度单位', q: '一支新铅笔的长度大约是？', options: ['18 厘米', '18 米', '2 米', '1 厘米'], ans: 0, tip: '铅笔比我们的尺子短一点，用“厘米”作单位，大约18厘米。' },
    { tag: '长度单位', q: '教室的门高大约是？', options: ['2 米', '2 厘米', '20 厘米', '20 米'], ans: 0, tip: '小朋友身高大约1米多，教室门比人高一些，大约2米。' },
    { tag: '长度单位', q: '一棵大树高大约 8 (  )？', options: ['米', '厘米', '分钟', '元'], ans: 0, tip: '很高的树要用“米”作单位哦。' },
    { tag: '长度单位', q: '数学书的宽大约是 18 (  )？', options: ['厘米', '米', '小时', '千米'], ans: 0, tip: '书本宽度比较短，大约18厘米。' },

    // 第三单元：角的初步认识
    { tag: '认识角', q: '一个角有几个顶点、几条边？', options: ['1个顶点，2条边', '2个顶点，1条边', '1个顶点，3条边', '2个顶点，2条边'], ans: 0, tip: '角由 1 个尖尖的顶点和 2 条直直的边组成！' },
    { tag: '认识角', q: '三角尺上最大的那个角是什么角？', options: ['直角', '锐角', '钝角', '圆角'], ans: 0, tip: '每个三角尺上都有 1 个直角和 2 个锐角。' },
    { tag: '认识角', q: '比直角小的角叫做什么角？', options: ['锐角', '钝角', '平角', '大角'], ans: 0, tip: '锐角尖尖的，比直角小；钝角胖胖的，比直角大。' },
    { tag: '认识角', q: '钟面上 3 时整，时针和分针组成的角是？', options: ['直角', '锐角', '钝角', '不是角'], ans: 0, tip: '3点整和9点整，时针和分针正好垂直组成直角！' },
    { tag: '认识角', q: '把一个角的两条边画长一点，角的大小会？', options: ['不变', '变大', '变小', '消失'], ans: 0, tip: '角的大小只看张口有多大，和边的长短没关系！' },

    // 第七单元：认识时间概念
    { tag: '认识时间', q: '1 小时 等于多少分钟？', options: ['60 分钟', '100 分钟', '30 分钟', '24 分钟'], ans: 0, tip: '分针转完一圈正好是 60 分钟，也就是 1 小时！' },
    { tag: '认识时间', q: '半小时等于多少分钟？', options: ['30 分钟', '15 分钟', '50 分钟', '60 分钟'], ans: 0, tip: '60 分钟的一半就是 30 分钟。' },
    { tag: '认识时间', q: '分针在钟面上走 1 大格是几分钟？', options: ['5 分钟', '1 分钟', '10 分钟', '15 分钟'], ans: 0, tip: '分针走 1 小格是 1 分钟，走 1 大格（5小格）是 5 分钟。' },

    // 第八单元：数学广角——搭配（一）
    { tag: '数学搭配', q: '用数字 1、2、3 组成没有重复数字的两位数，最多能组几个？', options: ['6 个', '3 个', '4 个', '9 个'], ans: 0, tip: '12、13、21、23、31、32，一共 6 个！' },
    { tag: '数学搭配', q: '3 个好朋友见面，每两个人握一次手，一共要握几次手？', options: ['3 次', '6 次', '2 次', '4 次'], ans: 0, tip: 'A和B、A和C、B和C，一共握 3 次手（握手不讲顺序）。' },
    { tag: '数学搭配', q: '有 2 件上衣和 2 条裙子，一共有几种不同的穿法？', options: ['4 种', '2 种', '3 种', '6 种'], ans: 0, tip: '每件上衣可以配 2 条裙子，2 × 2 = 4 种！' }
  ];

  // 动态生成高对比清晰 SVG 钟面（第七单元：认识时间）
  function buildClockSVG(hour, minute) {
    const minAngle = minute * 6;
    const hourAngle = (hour % 12) * 30 + minute * 0.5;
    let ticks = '';
    for (let i = 1; i <= 12; i++) {
      const a = (i * 30 - 90) * Math.PI / 180;
      const x = 60 + Math.cos(a) * 41;
      const y = 60 + Math.sin(a) * 41 + 4;
      ticks += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="900" fill="#2B1E38">${i}</text>`;
    }
    return `
      <svg class="inline-clock-svg" viewBox="0 0 120 120" width="96" height="96" aria-label="小闹钟" style="display:block;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.16))">
        <circle cx="60" cy="60" r="56" fill="#FFFFFF" stroke="#FF7B54" stroke-width="6"/>
        <circle cx="60" cy="60" r="50" fill="#FFFDF5" stroke="#FFD6A5" stroke-width="2"/>
        ${ticks}
        <line x1="60" y1="60" x2="60" y2="33" stroke="#1E1B4B" stroke-width="6" stroke-linecap="round" transform="rotate(${hourAngle} 60 60)"/>
        <line x1="60" y1="60" x2="60" y2="20" stroke="#EF4444" stroke-width="3.6" stroke-linecap="round" transform="rotate(${minAngle} 60 60)"/>
        <circle cx="60" cy="60" r="5" fill="#FF7B54"/>
      </svg>`;
  }

  function genDynamicMathQuestion() {
    const r = Math.random();
    // 42% 表内乘法 (二上绝对核心)
    if (r < 0.42) {
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      const ans = a * b;
      const wrongs = new Set();
      [ans + a, ans - a, ans + b, ans + 1, ans - 1, a + b, (a + 1) * b].forEach(v => {
        if (v > 0 && v !== ans) wrongs.add(v);
      });
      const dist = shuffle(Array.from(wrongs)).slice(0, 3);
      const opts = shuffle([ans, ...dist]).map(String);
      return {
        subject: 'math',
        tag: '乘法口诀',
        q: `${a} × ${b} = ?`,
        options: opts,
        ans: opts.indexOf(String(ans)),
        tip: `乘法口诀：${Math.min(a, b)}${Math.max(a, b)}得${ans}，${a} × ${b} = ${ans}。`
      };
    }
    // 12% 乘加/乘减
    if (r < 0.54) {
      const a = randInt(2, 6);
      const b = randInt(2, 6);
      const isAdd = Math.random() < 0.6;
      const c = randInt(1, 9);
      const ans = isAdd ? a * b + c : Math.max(1, a * b - c);
      const actualC = isAdd ? c : a * b - ans;
      const expr = isAdd ? `${a} × ${b} + ${actualC} = ?` : `${a} × ${b} - ${actualC} = ?`;
      const wrongs = new Set([ans + 1, ans - 1, ans + 2, a * b, Math.abs(ans - 2), ans + 3]);
      wrongs.delete(ans);
      const dist = shuffle(Array.from(wrongs).filter(v => v > 0)).slice(0, 3);
      const opts = shuffle([ans, ...dist]).map(String);
      return {
        subject: 'math',
        tag: '乘加乘减',
        q: expr,
        options: opts,
        ans: opts.indexOf(String(ans)),
        tip: `先算乘法 ${a}×${b}=${a * b}，再${isAdd ? '加' : '减'}${actualC}，等于 ${ans}！`
      };
    }
    // 22% 100以内加减法（含进位退位）
    if (r < 0.76) {
      const isAdd = Math.random() < 0.5;
      let a, b, ans, q, tip;
      if (isAdd) {
        a = randInt(16, 68);
        b = randInt(15, 99 - a);
        ans = a + b;
        q = `${a} + ${b} = ?`;
        tip: `个位相加满10要向前一位进1：${a} + ${b} = ${ans}。`;
      } else {
        a = randInt(32, 96);
        b = randInt(13, a - 8);
        ans = a - b;
        q = `${a} - ${b} = ?`;
        tip: `个位不够减时记得向十位借1当10：${a} - ${b} = ${ans}。`;
      }
      const wrongs = new Set([ans + 10, ans - 10, ans + 1, ans - 1, ans + 2, ans - 2]);
      wrongs.delete(ans);
      const dist = shuffle(Array.from(wrongs).filter(v => v > 0 && v < 100)).slice(0, 3);
      const opts = shuffle([ans, ...dist]).map(String);
      return { subject: 'math', tag: '百以内加减', q, options: opts, ans: opts.indexOf(String(ans)), tip };
    }
    // 12% 看钟面认时间（可视化SVG）
    if (r < 0.88) {
      const hour = randInt(1, 12);
      const minute = pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
      const fmt = (h, m) => `${h}时${m === 0 ? '整' : (m < 10 ? '0' + m + '分' : m + '分')}`;
      const ansStr = fmt(hour, minute);
      const wrongSet = new Set();
      while (wrongSet.size < 3) {
        const wh = pick([hour, (hour % 12) + 1, hour === 1 ? 12 : hour - 1]);
        const wm = pick([0, 15, 30, 45, (minute + 5) % 60, (minute + 10) % 60, (minute + 30) % 60]);
        const s = fmt(wh, wm);
        if (s !== ansStr) wrongSet.add(s);
      }
      const opts = shuffle([ansStr, ...Array.from(wrongSet)]);
      return {
        subject: 'math',
        tag: '认识时间',
        q: '看看这个小闹钟，现在是几时几分？',
        visualHtml: buildClockSVG(hour, minute),
        options: opts,
        ans: opts.indexOf(ansStr),
        tip: `短粗的时针刚过 ${hour}，长细的分针指向第 ${minute / 5 || 12} 大格（${minute}分），所以是 ${ansStr}！`
      };
    }
    // 12% 人教版二上概念题
    const base = pick(MATH_CONCEPT_QUESTIONS);
    const ansText = base.options[base.ans];
    const shuffled = shuffle(base.options);
    return {
      subject: 'math',
      tag: base.tag,
      q: base.q,
      options: shuffled,
      ans: shuffled.indexOf(ansText),
      tip: base.tip
    };
  }

  function genChineseQuestion() {
    const base = pick(CHINESE_QUESTIONS);
    const ansText = base.options[base.ans];
    const shuffled = shuffle(base.options);
    return {
      subject: 'chinese',
      tag: base.tag,
      q: base.q,
      options: shuffled,
      ans: shuffled.indexOf(ansText),
      tip: base.tip
    };
  }

  // 零基础英语出题：听发音 + 选对应图片（带温和汉字辅助提示开关）
  function genEnglishQuestion() {
    const target = pick(ENGLISH_WORDS);
    const sameCat = ENGLISH_WORDS.filter(w => w.word !== target.word && w.cat === target.cat);
    const others = ENGLISH_WORDS.filter(w => w.word !== target.word && w.cat !== target.cat);
    const distractors = shuffle([...shuffle(sameCat).slice(0, 2), ...shuffle(others)]).slice(0, 3);
    const choices = shuffle([target, ...distractors]);
    return {
      subject: 'english',
      tag: `英语启蒙·${target.cat}`,
      q: `听一听，选出 "${target.word}" 是哪个？`,
      speakText: target.word,
      speakLang: 'en-US',
      options: choices.map(c => `${c.emoji} ${c.cn}`),
      rawChoices: choices,
      ans: choices.findIndex(c => c.word === target.word),
      tip: `"${target.word}" 就是 ${target.emoji} ${target.cn} 哦！大声跟着读两遍吧！`
    };
  }

  // ==================== 4. 二年级逻辑与思考力题库（供通用模式 + 密室解谜） ====================
  function genLogicQuestion() {
    const type = randInt(1, 4);
    if (type === 1) {
      // 数字找规律
      const patterns = [
        () => {
          const start = randInt(2, 9);
          const step = randInt(2, 5);
          const seq = [0, 1, 2, 3].map(i => start + i * step);
          const ans = start + 4 * step;
          return { q: `找规律填数：${seq.join(' , ')} , ( ? )`, ans, tip: `每次都加 ${step}，所以 ${seq[3]} + ${step} = ${ans}！` };
        },
        () => {
          const start = randInt(28, 56);
          const step = randInt(3, 6);
          const seq = [0, 1, 2, 3].map(i => start - i * step);
          const ans = start - 4 * step;
          return { q: `找规律填数：${seq.join(' , ')} , ( ? )`, ans, tip: `每次都减 ${step}，所以 ${seq[3]} - ${step} = ${ans}！` };
        },
        () => {
          const a = randInt(1, 3);
          const seq = [a, a * 2, a * 4, a * 8];
          const ans = a * 16;
          return { q: `神奇翻倍规律：${seq.join(' , ')} , ( ? )`, ans, tip: `后一个数都是前一个数的 2 倍！${seq[3]} + ${seq[3]} = ${ans}！` };
        },
        () => {
          // 递增差 +1,+2,+3,+4
          const s = randInt(1, 6);
          const seq = [s, s + 1, s + 3, s + 6];
          const ans = s + 10;
          return { q: `进阶规律密码：${seq.join(' , ')} , ( ? )`, ans, tip: `依次加1、加2、加3，下一步要加4：${seq[3]} + 4 = ${ans}！` };
        }
      ];
      const p = pick(patterns)();
      const wrongs = new Set([p.ans + 1, p.ans - 1, p.ans + 2, p.ans + 3, p.ans - 2, p.ans + 4]);
      wrongs.delete(p.ans);
      const opts = shuffle([p.ans, ...shuffle(Array.from(wrongs).filter(v => v > 0)).slice(0, 3)]).map(String);
      return { subject: 'logic', tag: '规律密码', q: p.q, options: opts, ans: opts.indexOf(String(p.ans)), tip: p.tip };
    }
    if (type === 2) {
      // 天平代换推理
      const sets = [
        ['🍉', '🍍', '🍓'],
        ['👑', '💎', '⭐'],
        ['🦖', '🥚', '🍎'],
        ['🚀', '🪐', '🌟'],
        ['🎂', '🧁', '🍬']
      ];
      const [big, mid, small] = pick(sets);
      const k1 = randInt(2, 3);
      const k2 = randInt(2, 4);
      const ans = k1 * k2;
      const wrongs = new Set([k1 + k2, ans + 1, ans - 1, ans + 2, Math.max(2, ans - 2)]);
      wrongs.delete(ans);
      const opts = shuffle([ans, ...shuffle(Array.from(wrongs)).slice(0, 3)]).map(v => `${v} 个 ${small}`);
      const ansStr = `${ans} 个 ${small}`;
      return {
        subject: 'logic',
        tag: '神奇天平',
        q: `1个${big} = ${k1}个${mid}，1个${mid} = ${k2}个${small}。那么 1个${big} 等于几个 ${small}？`,
        options: opts,
        ans: opts.indexOf(ansStr),
        tip: `1个${big}换${k1}个${mid}，每个${mid}又能换${k2}个${small}，一共 ${k1} × ${k2} = ${ans} 个${small}！`
      };
    }
    if (type === 3) {
      // 图形周期规律
      const groups = [
        ['🐱', '🐶', '🐰'],
        ['⭐', '🌙', '🚀'],
        ['🍓', '🎂', '🍦'],
        ['👑', '🌹', '🦋']
      ];
      const [a, b, c] = pick(groups);
      const modes = [
        { seq: [a, b, c, a, b], ans: c, tip: `按“${a}${b}${c}”三个一循环，下一个是 ${c}！` },
        { seq: [a, a, b, a, a], ans: b, tip: `按“${a}${a}${b}”循环，两个${a}后面是 ${b}！` },
        { seq: [a, b, b, a, b], ans: b, tip: `按“${a}${b}${b}”循环，后面还需要一个 ${b}！` }
      ];
      const m = pick(modes);
      const pool = shuffle([a, b, c, '🎈']);
      return {
        subject: 'logic',
        tag: '图形推理',
        q: `接下来该排谁？ ${m.seq.join(' ')}  [ ? ]`,
        options: pool,
        ans: pool.indexOf(m.ans),
        tip: m.tip
      };
    }
    // 趣味文字推理小侦探
    const riddles = [
      {
        q: '小猫比小狗高，小兔比小狗矮。请问谁最高？',
        options: ['🐱 小猫', '🐶 小狗', '🐰 小兔', '一样高'],
        ans: 0,
        tip: '排队顺序是：小猫 > 小狗 > 小兔，所以小猫最高！'
      },
      {
        q: '小朋友排成一队，乐乐前面有 4 个人，后面有 3 个人，这一队一共有几个人？',
        options: ['8 个人', '7 个人', '6 个人', '9 个人'],
        ans: 0,
        tip: '别忘了算上乐乐自己！4 + 1 + 3 = 8 个人。'
      },
      {
        q: '桌上有 5 根点着的蜡烛，风吹灭了 2 根，最后桌上还剩几根蜡烛？',
        options: ['5 根（都在桌上）', '3 根', '2 根', '0 根'],
        ans: 0,
        tip: '脑筋急转弯：吹灭的蜡烛还在桌上没拿走，所以一共还有 5 根（如果问燃尽后就只剩吹灭的2根）！'
      },
      {
        q: '盒子里有红球、黄球、蓝球各1个。小红没拿红球，小蓝拿的是黄球，那么小红拿的是？',
        options: ['🔵 蓝球', '🔴 红球', '🟡 黄球', '不知道'],
        ans: 0,
        tip: '黄球被小蓝拿了，小红又没拿红球，剩下的只能是蓝球！'
      },
      {
        q: '把一根长木头锯成 4 段，每锯一次要 2 分钟，一共需要几分钟？',
        options: ['6 分钟', '8 分钟', '4 分钟', '10 分钟'],
        ans: 0,
        tip: '锯成 4 段只需要锯 3 次哦！3 × 2 = 6 分钟！'
      },
      {
        q: '妈妈买了两盘草莓，第一盘有 10 颗，第二盘有 6 颗。第一盘拿几颗给第二盘，两盘就一样多？',
        options: ['2 颗', '4 颗', '3 颗', '1 颗'],
        ans: 0,
        tip: '多出 4 颗，分一半（2 颗）过去，两盘就都是 8 颗啦！'
      }
    ];
    const base = pick(riddles);
    const ansText = base.options[base.ans];
    const shuffled = shuffle(base.options);
    return {
      subject: 'logic',
      tag: '侦探推理',
      q: base.q,
      options: shuffled,
      ans: shuffled.indexOf(ansText),
      tip: base.tip
    };
  }

  // 生成 4×4 萌宠图标数独（供《神探逻辑密室》专用）
  function genMiniSudoku() {
    const iconSets = [
      ['🐱', '🐶', '🐰', '🐼'],
      ['👑', '🌹', '🦋', '🦄'],
      ['🦖', '🥚', '🌴', '🌋'],
      ['🚀', '🪐', '⭐', '🌙'],
      ['🍓', '🎂', '🍦', '🍭']
    ];
    const icons = pick(iconSets);
    // 有效 4x4 基础解，经过行/列块置换保持合法
    let grid = [
      [0, 1, 2, 3],
      [2, 3, 0, 1],
      [1, 0, 3, 2],
      [3, 2, 1, 0]
    ];
    if (Math.random() < 0.5) [grid[0], grid[1]] = [grid[1], grid[0]];
    if (Math.random() < 0.5) [grid[2], grid[3]] = [grid[3], grid[2]];
    if (Math.random() < 0.5) {
      grid = grid.map(row => [row[1], row[0], row[3], row[2]]);
    }
    const perm = shuffle([0, 1, 2, 3]);
    const solution = grid.map(row => row.map(v => icons[perm[v]]));
    // 挖去 5 个空，确保对二年级轻松有趣
    const cells = shuffle(Array.from({ length: 16 }, (_, i) => i)).slice(0, 5);
    const blankSet = new Set(cells);
    const puzzle = solution.map((row, r) =>
      row.map((val, c) => (blankSet.has(r * 4 + c) ? null : val))
    );
    return { icons, solution, puzzle };
  }

  // 生成配对消消乐卡片组（6对 = 12张卡）
  function genMatchPairs(subject) {
    if (subject === 'english') {
      const words = shuffle(ENGLISH_WORDS).slice(0, 6);
      return words.map((w, idx) => ({
        pairId: 'en_' + idx,
        left: { label: `${w.emoji}`, sub: '🔊 点我听读音', speak: w.word, lang: 'en-US' },
        right: { label: w.word, sub: w.cn, speak: w.word, lang: 'en-US' }
      }));
    }
    if (subject === 'math') {
      const pairs = [];
      const usedAns = new Set();
      let tries = 0;
      while (pairs.length < 6 && tries < 60) {
        tries++;
        const a = randInt(2, 9);
        const b = randInt(2, 9);
        const ans = a * b;
        if (usedAns.has(ans)) continue;
        usedAns.add(ans);
        pairs.push({
          pairId: 'm_' + pairs.length,
          left: { label: `${a} × ${b}`, sub: '算一算' },
          right: { label: String(ans), sub: '得数' }
        });
      }
      return pairs;
    }
    if (subject === 'chinese') {
      const cnPairs = shuffle([
        ['一( )海鸥', '只'],
        ['一( )帆船', '条'],
        ['一( )石桥', '座'],
        ['一( )翠竹', '丛'],
        ['一( )铜号', '把'],
        ['一( )鱼塘', '方'],
        ['温暖的反义词', '寒冷'],
        ['仔细的反义词', '马虎'],
        ['晴朗的晴', '日字旁 晴'],
        ['清水的清', '三点水 清'],
        ['白日依山尽', '黄河入海流'],
        ['天苍苍野茫茫', '风吹草低见牛羊']
      ]).slice(0, 6);
      return cnPairs.map((p, idx) => ({
        pairId: 'cn_' + idx,
        left: { label: p[0], sub: '题目' },
        right: { label: p[1], sub: '配对' }
      }));
    }
    // 混合（英语2 + 数学2 + 语文2）
    return [
      ...genMatchPairs('english').slice(0, 2),
      ...genMatchPairs('math').slice(0, 2),
      ...genMatchPairs('chinese').slice(0, 2)
    ];
  }

  return {
    ENGLISH_WORDS,
    getQuestion(subject = 'mix', wrongPool = []) {
      // 18% 概率优先复习错题本里对应学科的题，帮孩子悄悄巩固
      if (wrongPool && wrongPool.length > 0 && Math.random() < 0.18) {
        const candidates = subject === 'mix'
          ? wrongPool
          : wrongPool.filter(item => item.subject === subject);
        if (candidates.length > 0) {
          const picked = pick(candidates);
          if (picked && picked.options && picked.options.length >= 2) {
            return Object.assign({}, picked, { isReview: true });
          }
        }
      }
      const chosen = subject === 'mix'
        ? pick(['math', 'english', 'chinese', 'logic'])
        : subject;
      if (chosen === 'math') return genDynamicMathQuestion();
      if (chosen === 'english') return genEnglishQuestion();
      if (chosen === 'chinese') return genChineseQuestion();
      return genLogicQuestion();
    },
    genMiniSudoku,
    genMatchPairs
  };
})();
