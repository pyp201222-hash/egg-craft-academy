// 二年级全能成长题库引擎 v11（校内人教版二上 + 零基础英语词汇与口语短句 + 逻辑思维 + 课外三大拓展百科 + 24张奇趣博物图鉴卡）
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

  // ==================== 0.《奇趣博物图鉴》24 张可收集精美科普闪卡 ====================
  const ENCYCLOPEDIA_CARDS = [
    { id: 'card_trex', cat: '恐龙与自然', emoji: '🦖', title: '霸王龙的小短手', fact: '霸王龙咬合力能咬碎小汽车，但它的两只前爪比大人的手臂还短，连自己的嘴巴都够不着哦！' },
    { id: 'card_tricera', cat: '恐龙与自然', emoji: '🦕', title: '三角龙的盾牌头', fact: '三角龙脸上长着 3 只大角和一面像大盾牌一样的头盾，连霸王龙也不敢随便惹它！' },
    { id: 'card_octopus', cat: '恐龙与自然', emoji: '🐙', title: '三颗心脏的章鱼', fact: '聪明的章鱼居然有 3 颗心脏、9 个大脑，而且它的血液是淡蓝色的！' },
    { id: 'card_whale', cat: '恐龙与自然', emoji: '🐋', title: '蓝鲸不是鱼', fact: '地球上最大的动物蓝鲸其实不是鱼，它和人类一样用肺呼吸、喂宝宝喝奶，心脏有一辆小汽车那么大！' },
    { id: 'card_flamingo', cat: '恐龙与自然', emoji: '🦩', title: '吃出来的粉红色', fact: '火烈鸟刚出生时羽毛是灰白色的，因为天天吃富含虾青素的小虾和水藻，才慢慢变成了漂亮的粉红色！' },
    { id: 'card_cat_whisker', cat: '恐龙与自然', emoji: '🐱', title: '猫咪的胡子尺', fact: '小猫的胡子跟身体一样宽，钻洞前先用胡子量一量会不卡住，千万不能剪掉猫咪的胡子哦！' },
    { id: 'card_bee', cat: '恐龙与自然', emoji: '🐝', title: '小蜜蜂的8字舞', fact: '蜜蜂发现大片花丛后，会飞回蜂巢跳“8字摇摆舞”，告诉同伴花朵在哪个方向、有多远！' },
    { id: 'card_rainbow', cat: '恐龙与自然', emoji: '🌈', title: '雨后彩虹的秘密', fact: '阳光看起来是白色的，其实藏着红、橙、黄、绿、青、蓝、紫 7 种颜色，穿过雨滴折射就变出了彩虹！' },

    { id: 'card_tiangong', cat: '宇宙与世界', emoji: '🚀', title: '中国天宫空间站', fact: '中国自己的太空家园叫“天宫空间站”，每 90 分钟就能绕地球飞一圈，宇航员一天能看 16 次日出！' },
    { id: 'card_saturn', cat: '宇宙与世界', emoji: '🪐', title: '戴呼啦圈的土星', fact: '土星美丽的金色光环不是实心圆盘，而是由亿万块冰块和岩石碎片围着它高速旋转组成的！' },
    { id: 'card_jupiter', cat: '宇宙与世界', emoji: '🟠', title: '太阳系老大哥木星', fact: '木星是太阳系最大的行星，肚子里能装下 1300 多个地球，身上的“大红斑”是一场刮了几百年的超级风暴！' },
    { id: 'card_moon', cat: '宇宙与世界', emoji: '🌕', title: '不会发光的月亮', fact: '月亮自己其实不会发光，就像一面大镜子把太阳光反射到地球上；月球没有空气，所以脚印能保留上亿年！' },
    { id: 'card_pole', cat: '宇宙与世界', emoji: '🐧', title: '企鹅见不到北极熊', fact: '野生的企鹅住在冰天雪地的南极，而北极熊住在地球另一头的北极，隔着整个地球所以见不到面哦！' },
    { id: 'card_panda', cat: '宇宙与世界', emoji: '🐼', title: '大熊猫的第六根手指', fact: '国宝大熊猫的老家在四川，它的手掌多长出一个像大拇指一样的“伪拇指”，专门用来牢牢抓竹子！' },
    { id: 'card_everest', cat: '宇宙与世界', emoji: '🏔️', title: '世界屋脊珠穆朗玛峰', fact: '世界最高峰珠穆朗玛峰海拔 8848.86 米，山顶常年冰雪覆盖，而且现在每年还在悄悄长高一点点！' },
    { id: 'card_kanga', cat: '宇宙与世界', emoji: '🦘', title: '不会倒退走的袋鼠', fact: '澳大利亚的袋鼠跳远能跳 8 米多，但因为粗壮的大尾巴顶在后面，袋鼠只会往前跳，没办法倒着走！' },

    { id: 'card_four_inv', cat: '文化与智慧', emoji: '🧭', title: '中国古代四大发明', fact: '造纸术、印刷术、火药和指南针是中国古代伟大的四大发明，最早的指南针叫“司南”，长得像一把小勺子！' },
    { id: 'card_dragon_boat', cat: '文化与智慧', emoji: '🐉', title: '端午赛龙舟与粽子', fact: '农历五月初五端午节，大家吃香喷喷的粽子、赛龙舟、挂艾草，是为了纪念爱国大诗人屈原。' },
    { id: 'card_solar_terms', cat: '文化与智慧', emoji: '🌾', title: '神奇的二十四节气', fact: '古人观察太阳和季节变化总结出“春雨惊春清谷天…”二十四节气，立春是第一个节气，大寒是最后一个！' },
    { id: 'card_fire_oil', cat: '文化与智慧', emoji: '🚒', title: '油锅起火千万别泼水', fact: '厨房油锅着火如果泼水，热油会炸开飞溅更危险！正确做法是关火并顺手盖上锅盖隔绝空气（大人操作，小孩快喊大人）！' },
    { id: 'card_thunder', cat: '文化与智慧', emoji: '⛈️', title: '雷雨天避险口诀', fact: '打雷闪电时千万不能躲在孤立的大树下，因为高耸的大树最容易引雷；应该尽快躲进有避雷针的房屋或车内。' },
    { id: 'card_scald', cat: '文化与智慧', emoji: '💧', title: '烫伤急救第一步', fact: '如果不小心被热水烫红了皮肤，别抹牙膏或酱油！第一时间用干净的流动凉水冲 15~20 分钟降温最科学！' },
    { id: 'card_emergency', cat: '文化与智慧', emoji: '☎️', title: '三大生命救援电话', fact: '牢记三个关键号码：报警找警察叔叔打 110，着火找消防员打 119，有人生急病叫救护车打 120（不能随便拨打闹着玩哦）！' },
    { id: 'card_earthquake', cat: '文化与智慧', emoji: '🛡️', title: '地震避险小常识', fact: '发生地震摇晃时，千万不能坐电梯！在室内要先用书包或枕头护住头颈，躲在结实的桌子下或承重墙角，不晃了再走楼梯撤离。' }
  ];

  // ==================== 1. 零基础启蒙英语（84 个高频生活词 + 地道日常口语短句！） ====================
  const ENGLISH_WORDS = [
    // 动物与恐龙
    { word: 'cat', cn: '小猫', emoji: '🐱', cat: '动物' },
    { word: 'dog', cn: '小狗', emoji: '🐶', cat: '动物' },
    { word: 'rabbit', cn: '小兔', emoji: '🐰', cat: '动物' },
    { word: 'panda', cn: '大熊猫', emoji: '🐼', cat: '动物' },
    { word: 'duck', cn: '鸭子', emoji: '🦆', cat: '动物' },
    { word: 'bird', cn: '小鸟', emoji: '🐦', cat: '动物' },
    { word: 'fish', cn: '小鱼', emoji: '🐟', cat: '动物' },
    { word: 'pig', cn: '小猪', emoji: '🐷', cat: '动物' },
    { word: 'bear', cn: '小熊', emoji: '🐻', cat: '动物' },
    { word: 'lion', cn: '狮子', emoji: '🦁', cat: '动物' },
    { word: 'monkey', cn: '猴子', emoji: '🐵', cat: '动物' },
    { word: 'frog', cn: '青蛙', emoji: '🐸', cat: '动物' },
    { word: 'dinosaur', cn: '恐龙', emoji: '🦖', cat: '动物' },
    { word: 'tiger', cn: '老虎', emoji: '🐯', cat: '动物' },
    { word: 'elephant', cn: '大象', emoji: '🐘', cat: '动物' },
    { word: 'butterfly', cn: '蝴蝶', emoji: '🦋', cat: '动物' },
    // 水果与甜品美食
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
    { word: 'cookie', cn: '曲奇饼干', emoji: '🍪', cat: '美食' },
    { word: 'juice', cn: '果汁', emoji: '🧃', cat: '美食' },
    // 颜色与数字
    { word: 'red', cn: '红色', emoji: '🔴', cat: '颜色' },
    { word: 'blue', cn: '蓝色', emoji: '🔵', cat: '颜色' },
    { word: 'yellow', cn: '黄色', emoji: '🟡', cat: '颜色' },
    { word: 'green', cn: '绿色', emoji: '🟢', cat: '颜色' },
    { word: 'purple', cn: '紫色', emoji: '🟣', cat: '颜色' },
    { word: 'orange', cn: '橙色', emoji: '🟠', cat: '颜色' },
    { word: 'pink', cn: '粉红色', emoji: '🩷', cat: '颜色' },
    { word: 'one', cn: '数字1', emoji: '1️⃣', cat: '数字' },
    { word: 'two', cn: '数字2', emoji: '2️⃣', cat: '数字' },
    { word: 'three', cn: '数字3', emoji: '3️⃣', cat: '数字' },
    { word: 'five', cn: '数字5', emoji: '5️⃣', cat: '数字' },
    { word: 'seven', cn: '数字7', emoji: '7️⃣', cat: '数字' },
    { word: 'ten', cn: '数字10', emoji: '🔟', cat: '数字' },
    // 自然与宇宙太空
    { word: 'sun', cn: '太阳', emoji: '☀️', cat: '自然太空' },
    { word: 'moon', cn: '月亮', emoji: '🌙', cat: '自然太空' },
    { word: 'star', cn: '星星', emoji: '⭐', cat: '自然太空' },
    { word: 'earth', cn: '地球', emoji: '🌍', cat: '自然太空' },
    { word: 'planet', cn: '行星', emoji: '🪐', cat: '自然太空' },
    { word: 'rocket', cn: '火箭', emoji: '🚀', cat: '自然太空' },
    { word: 'cloud', cn: '白云', emoji: '☁️', cat: '自然太空' },
    { word: 'rain', cn: '下雨', emoji: '🌧️', cat: '自然太空' },
    { word: 'flower', cn: '花朵', emoji: '🌸', cat: '自然太空' },
    { word: 'tree', cn: '大树', emoji: '🌳', cat: '自然太空' },
    { word: 'rainbow', cn: '彩虹', emoji: '🌈', cat: '自然太空' },
    { word: 'ocean', cn: '大海', emoji: '🌊', cat: '自然太空' },
    // 童话与日常物品
    { word: 'princess', cn: '公主', emoji: '👸', cat: '童话日常' },
    { word: 'castle', cn: '城堡', emoji: '🏰', cat: '童话日常' },
    { word: 'crown', cn: '皇冠', emoji: '👑', cat: '童话日常' },
    { word: 'magic', cn: '魔法', emoji: '🪄', cat: '童话日常' },
    { word: 'unicorn', cn: '独角兽', emoji: '🦄', cat: '童话日常' },
    { word: 'book', cn: '书本', emoji: '📖', cat: '童话日常' },
    { word: 'pencil', cn: '铅笔', emoji: '✏️', cat: '童话日常' },
    { word: 'bag', cn: '书包', emoji: '🎒', cat: '童话日常' },
    { word: 'ball', cn: '皮球', emoji: '⚽', cat: '童话日常' },
    { word: 'car', cn: '小汽车', emoji: '🚗', cat: '童话日常' },
    { word: 'train', cn: '火车', emoji: '🚄', cat: '童话日常' },
    { word: 'house', cn: '房子', emoji: '🏠', cat: '童话日常' },
    { word: 'music', cn: '音乐', emoji: '🎵', cat: '童话日常' },
    // 身体与动作
    { word: 'eye', cn: '眼睛', emoji: '👀', cat: '身体动作' },
    { word: 'ear', cn: '耳朵', emoji: '👂', cat: '身体动作' },
    { word: 'nose', cn: '鼻子', emoji: '👃', cat: '身体动作' },
    { word: 'hand', cn: '小手', emoji: '✋', cat: '身体动作' },
    { word: 'happy', cn: '开心', emoji: '😄', cat: '身体动作' },
    { word: 'sleep', cn: '睡觉', emoji: '😴', cat: '身体动作' },
    { word: 'run', cn: '跑步', emoji: '🏃', cat: '身体动作' },
    { word: 'jump', cn: '跳跃', emoji: '🦘', cat: '身体动作' },
    // 地道日常口语短句（零基础开口说！）
    { word: 'good morning', cn: '早上好！', emoji: '🌅', cat: '地道口语' },
    { word: 'good night', cn: '晚安！', emoji: '🌜', cat: '地道口语' },
    { word: 'thank you', cn: '谢谢你！', emoji: '🙏', cat: '地道口语' },
    { word: 'excuse me', cn: '打扰一下', emoji: '🙋‍♀️', cat: '地道口语' },
    { word: 'well done', cn: '做得真棒！', emoji: '👍', cat: '地道口语' },
    { word: 'see you', cn: '回见/再见！', emoji: '👋', cat: '地道口语' },
    { word: 'have fun', cn: '玩得开心！', emoji: '🎉', cat: '地道口语' },
    { word: 'i love you', cn: '我爱你！', emoji: '❤️', cat: '地道口语' }
  ];

  // ==================== 2. 课外拓展一：🦖 恐龙、动物与自然科学奇观 ====================
  const SCIENCE_QUESTIONS = [
    { tag: '恐龙百科', cardId: 'card_trex', q: '霸王龙虽然嘴巴咬合力超强，但它的两只前爪有什么特点？', options: ['特别短小，够不到自己嘴巴', '比后腿还要粗长', '长着巨大的翅膀能飞', '有十根长手指'], ans: 0, tip: '霸王龙的两只小短手只有约80厘米长，连自己的嘴巴都够不着哦！' },
    { tag: '恐龙百科', cardId: 'card_tricera', q: '著名的草食恐龙“三角龙”，它的头上长着几只角？', options: ['3 只角', '1 只独角', '5 只角', '没有角'], ans: 0, tip: '三角龙鼻子上1只角、眼睛上方各1只长角，加起来正好 3 只角！' },
    { tag: '恐龙百科', q: '天上飞的“翼龙”和海里游的“沧龙”，它们属于恐龙吗？', options: ['不属于，它们是恐龙的远房亲戚', '都是会飞的霸王龙', '属于鸟类', '属于鱼类'], ans: 0, tip: '冷知识：真正的恐龙是生活在陆地上的直立行走爬行动物，翼龙是飞行爬行动物哦！' },
    { tag: '海洋奇观', cardId: 'card_octopus', q: '聪明的大章鱼身体里一共有几颗心脏？', options: ['3 颗心脏', '1 颗心脏', '8 颗心脏', '没有心脏'], ans: 0, tip: '章鱼有 3 颗心脏和蓝色的血液，腕足上还有许多敏感的吸盘！' },
    { tag: '海洋奇观', cardId: 'card_whale', q: '地球上体型最大的动物“蓝鲸”，它是鱼类吗？', options: ['不是鱼，是用肺呼吸的哺乳动物', '是世界上最大的鲨鱼', '是用鳃呼吸的金鱼亲戚', '是两栖动物'], ans: 0, tip: '鲸鱼和海豚都要浮出水面换气，还会给小宝宝喂奶，属于哺乳动物！' },
    { tag: '动物奥秘', cardId: 'card_flamingo', q: '漂亮的火烈鸟羽毛是粉红色的，主要是什么原因？', options: ['天天吃小虾和水藻里的色素', '被太阳晒红的', '自己涂了花瓣汁', '天生骨头是粉色的'], ans: 0, tip: '火烈鸟刚出生是灰白色的，吃多了富含虾青素的小虾藻类才变成粉红色！' },
    { tag: '动物奥秘', cardId: 'card_cat_whisker', q: '小猫咪嘴边的长胡须有什么重要本领？', options: ['像尺子一样测量洞口宽不宽', '用来扫地清洁', '用来吸引蝴蝶', '只是好看没有用'], ans: 0, tip: '猫咪胡须根部有灵敏神经，钻洞前先量一量会不会卡住，千万不能剪！' },
    { tag: '动物奥秘', cardId: 'card_bee', q: '小蜜蜂发现大片花蜜后，回蜂巢怎么告诉同伴路线？', options: ['跳“8字摇摆舞”指路', '大声喊同伴名字', '在树叶上画地图', '吐出彩色泡泡'], ans: 0, tip: '蜜蜂跳8字舞的角度和快慢，就能精确告诉同伴花丛的方向和距离！' },
    { tag: '动物奥秘', q: '北极熊长着雪白透亮的毛，那它毛下面的皮肤是什么颜色？', options: ['黑色的', '粉红色的', '雪白色的', '天蓝色的'], ans: 0, tip: '大反转！北极熊的皮肤其实是黑色的，这样能更好地吸收太阳的热量保暖！' },
    { tag: '动物奥秘', q: '陆地上跑得最快的动物“猎豹”，和跑不动慢吞吞的动物分别是谁？', options: ['猎豹最快，树懒超慢', '大象最快，兔子最慢', '河马最快，猫咪最慢', '企鹅最快，小狗最慢'], ans: 0, tip: '猎豹冲刺像高速公路上的汽车一样快，而树懒一天在树上挪不了几米！' },
    { tag: '动物奥秘', q: '变色龙会随环境改变身体颜色，主要是为了？', options: ['伪装保护自己并表达情绪', '练习画画', '让自己飞起来', '把树叶染成彩色'], ans: 0, tip: '变色龙不仅靠变色隐藏自己，生气或开心时身上颜色也会变哦！' },
    { tag: '科学现象', cardId: 'card_rainbow', q: '雨后天晴出现的美丽彩虹，一共有几种主要颜色？', options: ['7 种（红橙黄绿青蓝紫）', '3 种', '5 种', '12 种'], ans: 0, tip: '阳光穿过空气中的小水滴发生折射，分成了红橙黄绿青蓝紫 7 种颜色！' },
    { tag: '科学现象', q: '把一瓶装满的水放进冰箱冻成冰块，它的体积会怎么变？', options: ['变大一点（把瓶子撑鼓）', '缩成很小一团', '完全消失', '变成滚烫的热水'], ans: 0, tip: '水结冰后体积大约会膨胀十分之一，所以玻璃瓶装满水不能放冷冻室哦！' },
    { tag: '科学现象', q: '两块磁铁靠近时，如果都是“N极（北极）”对着“N极”，会发生什么？', options: ['互相推开（同极相斥）', '紧紧吸在一起', '瞬间融化', '发出音乐声'], ans: 0, tip: '磁铁口诀：同极相斥（互相推开），异极相吸（N极和S极吸在一起）！' },
    { tag: '科学现象', q: '绿色植物在阳光下进行“光合作用”，会吸收二氧化碳，吐出什么气体供我们呼吸？', options: ['氧气', '水蒸气', '烟雾', '氦气'], ans: 0, tip: '森林和绿植就像地球的绿色肺叶，源源不断为我们制造新鲜氧气！' },
    { tag: '人体奥秘', q: '我们跑步运动完出很多汗，身体出汗主要是为了？', options: ['带走热量，帮身体降温', '把骨头变软', '让身高瞬间长高', '把头发染黑'], ans: 0, tip: '汗水蒸发时会带走皮肤表面的热量，就像身体自带的小空调，记得运动后喝温水补充水分！' }
  ];

  // ==================== 3. 课外拓展二：🪐 宇宙太空与世界奇观 ====================
  const WORLD_QUESTIONS = [
    { tag: '宇宙探索', cardId: 'card_tiangong', q: '中国自主建造、宇航员在太空生活和做实验的空间站叫什么名字？', options: ['天宫空间站', '广寒宫号', '太阳神号', '银河城堡'], ans: 0, tip: '“天宫”空间站每90分钟绕地球一圈，搭乘“神舟”飞船就能去出差啦！' },
    { tag: '宇宙探索', cardId: 'card_saturn', q: '太阳系里哪颗行星戴着一圈最醒目、最漂亮的大光环？', options: ['🪐 土星', '🔴 火星', '🌍 地球', '☿ 水星'], ans: 0, tip: '土星的光环由无数闪闪发光的冰晶和碎石组成，就像戴着金色呼啦圈！' },
    { tag: '宇宙探索', cardId: 'card_jupiter', q: '太阳系八大行星里，个头最大、能装下 1300 多个地球的“巨无霸”是谁？', options: ['木星', '火星', '金星', '水星'], ans: 0, tip: '木星是八大行星里的老大哥，身上的大红斑是一场超级风暴！' },
    { tag: '宇宙探索', cardId: 'card_moon', q: '夜晚亮晶晶的月亮，它的光是从哪里来的？', options: ['反射太阳的光', '月亮自己烧火发光', '地球手电筒照亮的', '星星借给它的'], ans: 0, tip: '月球本身不发光，它把太阳光反射到地球，我们才看到了月光！' },
    { tag: '宇宙探索', q: '表面布满氧化铁（铁锈）、看起来红彤彤的行星是谁？中国“祝融号”还去上面探险过！', options: ['火星', '海王星', '金星', '水星'], ans: 0, tip: '火星被称为“红色星球”，中国的祝融号火星车已经在火星上留下了脚印！' },
    { tag: '宇宙探索', q: '两个宇航员在没有空气的月球表面面对面说话，如果不戴无线电耳机会怎样？', options: ['完全听不见声音', '声音变得像打雷一样响', '变成小鸟叫声', '延迟一小时才听到'], ans: 0, tip: '声音传播需要空气（介质），太空中是真空，面对面喊破嗓子也听不见哦！' },
    { tag: '地球奇观', cardId: 'card_pole', q: '为什么野生的北极熊从来不吃企鹅？', options: ['一个住北极，一个住南极，见不到面', '北极熊和企鹅是好朋友', '企鹅飞得太高抓不到', '北极熊只吃草'], ans: 0, tip: '北极熊在北极，野生企鹅在地球另一端的南极，隔着十万八千里呢！' },
    { tag: '中国地理', cardId: 'card_panda', q: '圆滚滚爱吃竹子的国宝大熊猫，最主要生活在我国哪个省份的山林里？', options: ['四川省', '海南省', '内蒙古', '黑龙江'], ans: 0, tip: '四川气候温润、竹林茂密，是大熊猫最温暖的故乡！' },
    { tag: '世界之最', cardId: 'card_everest', q: '全世界海拔最高的山峰（海拔 8848.86 米）叫什么峰？', options: ['珠穆朗玛峰', '泰山', '黄山', '富士山'], ans: 0, tip: '喜马拉雅山脉的珠穆朗玛峰是“世界最高峰”，位于中国与尼泊尔边境！' },
    { tag: '中国地理', q: '我国第一长河（也是世界第三长河），奔流向东汇入大海的是哪条江？', options: ['长江', '珠江', '松花江', '漓江'], ans: 0, tip: '长江全长约 6300 多公里，和黄河一起被称为中华儿女的母亲河！' },
    { tag: '世界风情', cardId: 'card_kanga', q: '长着育儿袋的袋鼠，还有天天抱树睡觉的考拉（树袋熊），它们的故乡在哪里？', options: ['澳大利亚', '埃及', '法国', '冰岛'], ans: 0, tip: '澳大利亚被称为“骑在羊背上、坐在矿车上”的神奇大陆，有许多袋鼠和考拉！' },
    { tag: '世界奇观', q: '沙漠里高大神秘的金字塔和狮身人面像，位于哪个古老国家？', options: ['埃及', '日本', '英国', '加拿大'], ans: 0, tip: '古埃及金字塔用巨石砌成，已经屹立在沙漠里四千多年啦！' }
  ];

  // ==================== 4. 课外拓展三：🏮 传统文化 · 安全小卫士 · 脑洞急转弯 ====================
  const CULTURE_QUESTIONS = [
    { tag: '传统文化', cardId: 'card_four_inv', q: '造纸术、印刷术、火药和什么，合称为中国古代“四大发明”？', options: ['指南针', '望远镜', '小汽车', '电灯泡'], ans: 0, tip: '最早的指南针叫“司南”，帮航海家在大海里辨别南北方向！' },
    { tag: '传统节日', cardId: 'card_dragon_boat', q: '农历五月初五吃粽子、赛龙舟、挂艾草，这是我国哪个传统节日？', options: ['端午节', '中秋节', '重阳节', '元宵节'], ans: 0, tip: '端午节吃粽子赛龙舟，纪念古代爱国诗人屈原！' },
    { tag: '传统节日', q: '全家人团圆赏圆月、吃月饼的传统节日“中秋节”，在农历哪一天？', options: ['农历八月十五', '农历正月初一', '农历五月初五', '农历九月初九'], ans: 0, tip: '农历八月十五月亮最圆最亮，象征阖家团圆！' },
    { tag: '传统文化', q: '古人写毛笔字和画国画离不开“文房四宝”，指的是哪四样宝贝？', options: ['笔、墨、纸、砚', '琴、棋、书、画', '梅、兰、竹、菊', '刀、枪、剑、戟'], ans: 0, tip: '毛笔、墨锭、宣纸、砚台，合称“文房四宝”！' },
    { tag: '传统文化', cardId: 'card_solar_terms', q: '我国非遗“二十四节气”里，排在第一个、代表春天开始的节气是？', options: ['立春', '清明', '夏至', '冬至'], ans: 0, tip: '“春雨惊春清谷天”，立春是一年二十四节气的排头兵！' },
    { tag: '安全小卫士', cardId: 'card_fire_oil', q: '如果大人做饭时油锅突然起火了，下面哪种做法最安全？（小朋友要先喊大人）', options: ['关火并从侧面盖上锅盖', '端一盆凉水泼进油锅', '用嘴使劲吹灭', '把窗户全打开扇风'], ans: 0, tip: '千万不能往热油锅泼水（会炸油飞溅）！盖上锅盖隔绝氧气，火一下子就闷灭了！' },
    { tag: '安全小卫士', cardId: 'card_thunder', q: '夏天在户外突然遇到打雷闪电下大雨，千万不能躲在哪里？', options: ['孤立的大树底下', '有避雷针的大楼里', '关好车窗的汽车里', '商场室内'], ans: 0, tip: '大树又高又潮湿很容易引雷，雷雨天一定要远离孤立大树和金属杆！' },
    { tag: '安全小卫士', cardId: 'card_scald', q: '如果不小心手背被热水烫红了，第一时间最科学的急救方法是？', options: ['用干净流动的凉水冲 15 分钟', '赶紧涂满牙膏或酱油', '用冰块死死按住一小时', '使劲搓掉表皮'], ans: 0, tip: '记住“冲、脱、泡、盖、送”：先冲流动凉水降温，涂牙膏酱油反而容易感染哦！' },
    { tag: '安全小卫士', cardId: 'card_emergency', q: '发现远处发生火灾，大人们应该立刻拨打哪个消防救援电话？', options: ['119', '122', '114', '12345'], ans: 0, tip: '火警 119，报警 110，医疗急救 120！' },
    { tag: '安全小卫士', cardId: 'card_earthquake', q: '如果在高楼里遇到地震摇晃，下面哪个做法是【错误危险】的？', options: ['赶紧抢着坐电梯下楼', '护住头躲在结实餐桌下', '远离玻璃窗和吊灯', '不晃后走安全楼梯撤离'], ans: 0, tip: '地震和火灾时都绝对不能坐电梯（断电会困在里面），要护头避险后走楼梯！' },
    { tag: '安全小卫士', q: '刚洗完手湿漉漉的，能不能直接去拔插头或摸电源插座？', options: ['绝对不能，水会导电很危险', '可以，顺便给插座洗洗澡', '动作够快就没关系', '闭上眼睛就可以'], ans: 0, tip: '自来水会导电！一定要把手擦干，最好请爸爸妈妈帮忙插拔电器哦。' },
    { tag: '脑洞急转弯', q: '趣味脑筋急转弯：什么东西越洗越脏，不洗反而干干净净？', options: ['💧 清水', '👕 白衬衣', '🍎 红苹果', '🚗 小汽车'], ans: 0, tip: '用清水洗别的东西，别的干净了，水自己却越洗越脏啦！' },
    { tag: '脑洞急转弯', q: '趣味脑筋急转弯：什么“门”永远也关不上？', options: ['⚽ 足球场的球门', '🚪 教室门', '冰箱门', '汽车门'], ans: 0, tip: '足球场上的球门没有门板，永远关不上！' },
    { tag: '脑洞急转弯', q: '趣味脑筋急转弯：什么车寸步难行，从来不在马路上开？', options: ['🌬️ 大风车', '🚌 公交车', '🚒 消防车', '🚲 自行车'], ans: 0, tip: '风力发电的大风车站在原地迎风转，不会在路上跑哦！' }
  ];

  // ==================== 5. 人教版二年级上册 · 语文核心题库 ====================
  const CHINESE_QUESTIONS = [
    { tag: '量词搭配', q: '一(  )海鸥在海面上飞翔', options: ['只', '条', '座', '面'], ans: 0, tip: '课文《场景歌》：一只海鸥，一片沙滩。' },
    { tag: '量词搭配', q: '一(  )帆船驶向远方', options: ['条', '方', '把', '块'], ans: 0, tip: '课文《场景歌》：一条帆船，一艘军舰。' },
    { tag: '量词搭配', q: '一(  )翠竹绿油油', options: ['丛', '面', '道', '艘'], ans: 0, tip: '课文《场景歌》：一丛翠竹，一群飞鸟。' },
    { tag: '量词搭配', q: '一(  )鱼塘，一块稻田', options: ['方', '座', '把', '条'], ans: 0, tip: '课文《场景歌》：一方鱼塘，一块稻田。' },
    { tag: '量词搭配', q: '一(  )铜号吹得响亮', options: ['把', '面', '道', '行'], ans: 0, tip: '课文《场景歌》：一面队旗，一把铜号。' },
    { tag: '量词搭配', q: '一(  )垂柳在风中摇摆', options: ['行', '艘', '方', '把'], ans: 0, tip: '课文《场景歌》：一行垂柳，一座花园。' },
    { tag: '量词搭配', q: '一(  )石桥架在小溪上', options: ['座', '丛', '面', '方'], ans: 0, tip: '课文《场景歌》：一道小溪，一座石桥。' },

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

    { tag: '多音字', q: '“老师教(  )我们唱歌”中“教”读？', options: ['jiāo', 'jiào', 'jāo', 'jiǎo'], ans: 0, tip: '把知识传授给别人读 jiāo；教室、教师读 jiào。' },
    { tag: '多音字', q: '“洪水淹没(  )了庄稼”中“没”读？', options: ['mò', 'méi', 'mō', 'mèi'], ans: 0, tip: '“淹没、沉没”读 mò；“没有”读 méi。' },
    { tag: '多音字', q: '“孩子已经长大，就得(  )告别妈妈”中“得”读？', options: ['děi', 'de', 'dé', 'dēi'], ans: 0, tip: '课文《植物妈妈有办法》：“就得(děi)告别妈妈”，表示必须。' },
    { tag: '多音字', q: '“葡萄干(  )甜滋滋的”中“干”读？', options: ['gān', 'gàn', 'gǎn', 'gāng'], ans: 0, tip: '“干净、葡萄干”读 gān；“干活、树干”读 gàn。' },
    { tag: '多音字', q: '“热情好(  )客”中的“好”读？', options: ['hào', 'hǎo', 'hāo', 'háo'], ans: 0, tip: '《葡萄沟》：“热情好(hào)客”，表示喜爱。' },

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

  // ==================== 6. 人教版二年级上册 · 数学静态概念题 + 动态无限出题器 ====================
  const MATH_CONCEPT_QUESTIONS = [
    { tag: '长度单位', q: '1 米 等于多少厘米？', options: ['100 厘米', '10 厘米', '50 厘米', '1000 厘米'], ans: 0, tip: '记住口诀：1米 = 100厘米！' },
    { tag: '长度单位', q: '一支新铅笔的长度大约是？', options: ['18 厘米', '18 米', '2 米', '1 厘米'], ans: 0, tip: '铅笔比我们的尺子短一点，用“厘米”作单位，大约18厘米。' },
    { tag: '长度单位', q: '教室的门高大约是？', options: ['2 米', '2 厘米', '20 厘米', '20 米'], ans: 0, tip: '小朋友身高大约1米多，教室门比人高一些，大约2米。' },
    { tag: '长度单位', q: '一棵大树高大约 8 (  )？', options: ['米', '厘米', '分钟', '元'], ans: 0, tip: '很高的树要用“米”作单位哦。' },
    { tag: '认识角', q: '一个角有几个顶点、几条边？', options: ['1个顶点，2条边', '2个顶点，1条边', '1个顶点，3条边', '2个顶点，2条边'], ans: 0, tip: '角由 1 个尖尖的顶点和 2 条直直的边组成！' },
    { tag: '认识角', q: '三角尺上最大的那个角是什么角？', options: ['直角', '锐角', '钝角', '圆角'], ans: 0, tip: '每个三角尺上都有 1 个直角和 2 个锐角。' },
    { tag: '认识角', q: '钟面上 3 时整，时针和分针组成的角是？', options: ['直角', '锐角', '钝角', '不是角'], ans: 0, tip: '3点整和9点整，时针和分针正好垂直组成直角！' },
    { tag: '认识角', q: '把一个角的两条边画长一点，角的大小会？', options: ['不变', '变大', '变小', '消失'], ans: 0, tip: '角的大小只看张口有多大，和边的长短没关系！' },
    { tag: '认识时间', q: '1 小时 等于多少分钟？', options: ['60 分钟', '100 分钟', '30 分钟', '24 分钟'], ans: 0, tip: '分针转完一圈正好是 60 分钟，也就是 1 小时！' },
    { tag: '认识时间', q: '分针在钟面上走 1 大格是几分钟？', options: ['5 分钟', '1 分钟', '10 分钟', '15 分钟'], ans: 0, tip: '分针走 1 小格是 1 分钟，走 1 大格（5小格）是 5 分钟。' },
    { tag: '数学搭配', q: '用数字 1、2、3 组成没有重复数字的两位数，最多能组几个？', options: ['6 个', '3 个', '4 个', '9 个'], ans: 0, tip: '12、13、21、23、31、32，一共 6 个！' },
    { tag: '数学搭配', q: '3 个好朋友见面，每两个人握一次手，一共要握几次手？', options: ['3 次', '6 次', '2 次', '4 次'], ans: 0, tip: 'A和B、A和C、B和C，一共握 3 次手（握手不讲顺序）。' }
  ];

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
      return { subject: 'math', tag: '乘法口诀', q: `${a} × ${b} = ?`, options: opts, ans: opts.indexOf(String(ans)), tip: `乘法口诀：${Math.min(a, b)}${Math.max(a, b)}得${ans}。` };
    }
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
      return { subject: 'math', tag: '乘加乘减', q: expr, options: opts, ans: opts.indexOf(String(ans)), tip: `先算乘法 ${a}×${b}=${a * b}，再${isAdd ? '加' : '减'}${actualC}，等于 ${ans}！` };
    }
    if (r < 0.76) {
      const isAdd = Math.random() < 0.5;
      let a, b, ans, q, tip;
      if (isAdd) {
        a = randInt(16, 68); b = randInt(15, 99 - a); ans = a + b;
        q = `${a} + ${b} = ?`; tip = `个位满10向十位进1：${a} + ${b} = ${ans}。`;
      } else {
        a = randInt(32, 96); b = randInt(13, a - 8); ans = a - b;
        q = `${a} - ${b} = ?`; tip = `个位不够减向十位借1当10：${a} - ${b} = ${ans}。`;
      }
      const wrongs = new Set([ans + 10, ans - 10, ans + 1, ans - 1, ans + 2, ans - 2]);
      wrongs.delete(ans);
      const dist = shuffle(Array.from(wrongs).filter(v => v > 0 && v < 100)).slice(0, 3);
      const opts = shuffle([ans, ...dist]).map(String);
      return { subject: 'math', tag: '百以内加减', q, options: opts, ans: opts.indexOf(String(ans)), tip };
    }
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
        subject: 'math', tag: '认识时间', q: '看看这个小闹钟，现在是几时几分？',
        visualHtml: buildClockSVG(hour, minute), options: opts, ans: opts.indexOf(ansStr),
        tip: `短粗时针刚过 ${hour}，长细分针指向 ${minute} 分，所以是 ${ansStr}！`
      };
    }
    return fromStaticBank(MATH_CONCEPT_QUESTIONS, 'math');
  }

  function fromStaticBank(bank, subjectKey) {
    const base = pick(bank);
    const ansText = base.options[base.ans];
    const shuffled = shuffle(base.options);
    return {
      subject: subjectKey,
      tag: base.tag,
      cardId: base.cardId || null,
      q: base.q,
      options: shuffled,
      ans: shuffled.indexOf(ansText),
      tip: base.tip
    };
  }

  function genChineseQuestion() {
    return fromStaticBank(CHINESE_QUESTIONS, 'chinese');
  }

  function genEnglishQuestion() {
    const target = pick(ENGLISH_WORDS);
    const sameCat = ENGLISH_WORDS.filter(w => w.word !== target.word && w.cat === target.cat);
    const others = ENGLISH_WORDS.filter(w => w.word !== target.word && w.cat !== target.cat);
    const distractors = shuffle([...shuffle(sameCat).slice(0, 2), ...shuffle(others)]).slice(0, 3);
    const choices = shuffle([target, ...distractors]);
    return {
      subject: 'english',
      tag: `英语·${target.cat}`,
      q: `听一听，"${target.word}" 是什么意思？`,
      speakText: target.word,
      speakLang: 'en-US',
      options: choices.map(c => `${c.emoji} ${c.cn}`),
      rawChoices: choices,
      ans: choices.findIndex(c => c.word === target.word),
      tip: `"${target.word}" 就是 ${target.emoji} ${target.cn} 哦！跟着大声念一遍吧！`
    };
  }

  function genLogicQuestion() {
    const type = randInt(1, 4);
    if (type === 1) {
      const patterns = [
        () => {
          const start = randInt(2, 9), step = randInt(2, 5);
          const seq = [0, 1, 2, 3].map(i => start + i * step);
          const ans = start + 4 * step;
          return { q: `找规律填数：${seq.join(' , ')} , ( ? )`, ans, tip: `每次都加 ${step}，所以 ${seq[3]} + ${step} = ${ans}！` };
        },
        () => {
          const start = randInt(28, 56), step = randInt(3, 6);
          const seq = [0, 1, 2, 3].map(i => start - i * step);
          const ans = start - 4 * step;
          return { q: `找规律填数：${seq.join(' , ')} , ( ? )`, ans, tip: `每次都减 ${step}，所以 ${seq[3]} - ${step} = ${ans}！` };
        },
        () => {
          const a = randInt(1, 3);
          const seq = [a, a * 2, a * 4, a * 8], ans = a * 16;
          return { q: `神奇翻倍规律：${seq.join(' , ')} , ( ? )`, ans, tip: `每次翻2倍：${seq[3]} + ${seq[3]} = ${ans}！` };
        },
        () => {
          const s = randInt(1, 6);
          const seq = [s, s + 1, s + 3, s + 6], ans = s + 10;
          return { q: `进阶规律密码：${seq.join(' , ')} , ( ? )`, ans, tip: `依次+1、+2、+3，下一步+4：${seq[3]} + 4 = ${ans}！` };
        }
      ];
      const p = pick(patterns)();
      const wrongs = new Set([p.ans + 1, p.ans - 1, p.ans + 2, p.ans + 3, p.ans - 2, p.ans + 4]);
      wrongs.delete(p.ans);
      const opts = shuffle([p.ans, ...shuffle(Array.from(wrongs).filter(v => v > 0)).slice(0, 3)]).map(String);
      return { subject: 'logic', tag: '规律密码', q: p.q, options: opts, ans: opts.indexOf(String(p.ans)), tip: p.tip };
    }
    if (type === 2) {
      const sets = [['🍉', '🍍', '🍓'], ['👑', '💎', '⭐'], ['🦖', '🥚', '🍎'], ['🚀', '🪐', '🌟'], ['🎂', '🧁', '🍬']];
      const [big, mid, small] = pick(sets);
      const k1 = randInt(2, 3), k2 = randInt(2, 4), ans = k1 * k2;
      const wrongs = new Set([k1 + k2, ans + 1, ans - 1, ans + 2, Math.max(2, ans - 2)]);
      wrongs.delete(ans);
      const opts = shuffle([ans, ...shuffle(Array.from(wrongs)).slice(0, 3)]).map(v => `${v} 个 ${small}`);
      const ansStr = `${ans} 个 ${small}`;
      return {
        subject: 'logic', tag: '神奇天平',
        q: `1个${big} = ${k1}个${mid}，1个${mid} = ${k2}个${small}。那么 1个${big} 等于几个 ${small}？`,
        options: opts, ans: opts.indexOf(ansStr),
        tip: `${k1} × ${k2} = ${ans} 个${small}！`
      };
    }
    if (type === 3) {
      const groups = [['🐱', '🐶', '🐰'], ['⭐', '🌙', '🚀'], ['🍓', '🎂', '🍦'], ['👑', '🌹', '🦋']];
      const [a, b, c] = pick(groups);
      const modes = [
        { seq: [a, b, c, a, b], ans: c, tip: `按“${a}${b}${c}”循环，下一个是 ${c}！` },
        { seq: [a, a, b, a, a], ans: b, tip: `按“${a}${a}${b}”循环，下一个是 ${b}！` },
        { seq: [a, b, b, a, b], ans: b, tip: `按“${a}${b}${b}”循环，下一个是 ${b}！` }
      ];
      const m = pick(modes);
      const pool = shuffle([a, b, c, '🎈']);
      return { subject: 'logic', tag: '图形推理', q: `接下来该排谁？ ${m.seq.join(' ')}  [ ? ]`, options: pool, ans: pool.indexOf(m.ans), tip: m.tip };
    }
    const riddles = [
      { q: '小猫比小狗高，小兔比小狗矮。请问谁最高？', options: ['🐱 小猫', '🐶 小狗', '🐰 小兔', '一样高'], ans: 0, tip: '小猫 > 小狗 > 小兔，所以小猫最高！' },
      { q: '小朋友排成一队，乐乐前面有 4 个人，后面有 3 个人，这一队一共有几个人？', options: ['8 个人', '7 个人', '6 个人', '9 个人'], ans: 0, tip: '别忘了算上乐乐自己！4 + 1 + 3 = 8 个人。' },
      { q: '盒子里有红球、黄球、蓝球各1个。小红没拿红球，小蓝拿的是黄球，小红拿的是？', options: ['🔵 蓝球', '🔴 红球', '🟡 黄球', '不知道'], ans: 0, tip: '黄球被拿走了，小红又没拿红球，只能是蓝球！' },
      { q: '把一根长木头锯成 4 段，每锯一次要 2 分钟，一共需要几分钟？', options: ['6 分钟', '8 分钟', '4 分钟', '10 分钟'], ans: 0, tip: '锯成 4 段只需要锯 3 次！3 × 2 = 6 分钟！' },
      { q: '第一盘有 10 颗草莓，第二盘有 6 颗。第一盘拿几颗给第二盘，两盘就一样多？', options: ['2 颗', '4 颗', '3 颗', '1 颗'], ans: 0, tip: '多出 4 颗，分一半（2 颗）过去，两盘都是 8 颗！' }
    ];
    return fromStaticBank(riddles, 'logic');
  }

  function genMiniSudoku() {
    const iconSets = [['🐱', '🐶', '🐰', '🐼'], ['👑', '🌹', '🦋', '🦄'], ['🦖', '🥚', '🌴', '🌋'], ['🚀', '🪐', '⭐', '🌙'], ['🍓', '🎂', '🍦', '🍭']];
    const icons = pick(iconSets);
    let grid = [[0, 1, 2, 3], [2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]];
    if (Math.random() < 0.5) [grid[0], grid[1]] = [grid[1], grid[0]];
    if (Math.random() < 0.5) [grid[2], grid[3]] = [grid[3], grid[2]];
    if (Math.random() < 0.5) grid = grid.map(row => [row[1], row[0], row[3], row[2]]);
    const perm = shuffle([0, 1, 2, 3]);
    const solution = grid.map(row => row.map(v => icons[perm[v]]));
    const blankSet = new Set(shuffle(Array.from({ length: 16 }, (_, i) => i)).slice(0, 5));
    const puzzle = solution.map((row, r) => row.map((val, c) => (blankSet.has(r * 4 + c) ? null : val)));
    return { icons, solution, puzzle };
  }

  return {
    ENGLISH_WORDS,
    ENCYCLOPEDIA_CARDS,
    getQuestion(subject = 'mix', wrongPool = []) {
      if (wrongPool && wrongPool.length > 0 && Math.random() < 0.16) {
        const candidates = subject === 'mix'
          ? wrongPool
          : (subject === 'encyclopedia'
              ? wrongPool.filter(item => ['science', 'world', 'culture'].includes(item.subject))
              : wrongPool.filter(item => item.subject === subject));
        if (candidates.length > 0) {
          const picked = pick(candidates);
          if (picked && picked.options && picked.options.length >= 2) {
            return Object.assign({}, picked, { isReview: true });
          }
        }
      }
      let chosen = subject;
      if (subject === 'mix') {
        // 全能混搭：约 55% 校内核心 + 45% 课外大百科与逻辑拓展！
        chosen = pick(['math', 'english', 'chinese', 'logic', 'science', 'world', 'culture']);
      } else if (subject === 'encyclopedia') {
        chosen = pick(['science', 'world', 'culture']);
      }
      if (chosen === 'math') return genDynamicMathQuestion();
      if (chosen === 'english') return genEnglishQuestion();
      if (chosen === 'chinese') return genChineseQuestion();
      if (chosen === 'science') return fromStaticBank(SCIENCE_QUESTIONS, 'science');
      if (chosen === 'world') return fromStaticBank(WORLD_QUESTIONS, 'world');
      if (chosen === 'culture') return fromStaticBank(CULTURE_QUESTIONS, 'culture');
      return genLogicQuestion();
    },
    genMiniSudoku
  };
})();
