// 五大主题目录（萌宠 / 公主 / 恐龙 / 太空 / 糖果）
// 涵盖蛋仔皮肤、盲盒饰品、像素方块家具与世界背景，同时用于记录孩子最喜欢的主题类型
window.ThemesDB = (function () {
  const THEMES = {
    pets: {
      id: 'pets',
      name: '萌宠乐园',
      emoji: '🐱',
      color: '#FF9F43',
      bgGradient: 'linear-gradient(180deg, #B8F2E6 0%, #FFF7D6 68%, #A3DE83 68%, #7BC950 100%)',
      desc: '软萌小猫小狗和小兔的治愈花园'
    },
    princess: {
      id: 'princess',
      name: '公主城堡',
      emoji: '👑',
      color: '#EC6EAD',
      bgGradient: 'linear-gradient(180deg, #FFD6EC 0%, #F3E5FF 68%, #E4C1F9 68%, #C792EA 100%)',
      desc: '水晶皇冠、玫瑰拱门与星光城堡'
    },
    dino: {
      id: 'dino',
      name: '恐龙探险',
      emoji: '🦖',
      color: '#4CAF50',
      bgGradient: 'linear-gradient(180deg, #FFE0B2 0%, #C8E6C9 68%, #81C784 68%, #558B2F 100%)',
      desc: '神秘恐龙蛋、热带椰林与火山营地'
    },
    space: {
      id: 'space',
      name: '奇幻太空',
      emoji: '🚀',
      color: '#5C6BC0',
      bgGradient: 'linear-gradient(180deg, #161B40 0%, #2D2A6E 68%, #47418B 68%, #2C275C 100%)',
      desc: '闪亮银河、火箭发射台与小星球'
    },
    candy: {
      id: 'candy',
      name: '糖果甜品',
      emoji: '🧁',
      color: '#FF6B81',
      bgGradient: 'linear-gradient(180deg, #FFF0F5 0%, #FFE4B5 68%, #FFB7C5 68%, #FF8DA1 100%)',
      desc: '草莓蛋糕屋、冰淇淋树与彩虹糖路'
    }
  };

  // 蛋仔盲盒装扮库（starter: true 表示初始自带）
  const WARDROBE = [
    // 蛋壳肤色 (body)
    { id: 'body_cream', slot: 'body', name: '奶黄小蛋仔', theme: 'pets', color: '#FFE599', belly: '#FFF8DC', starter: true, rarity: 'N' },
    { id: 'body_pink', slot: 'body', name: '蜜桃公主蛋', theme: 'princess', color: '#FFB8D9', belly: '#FFE8F3', starter: false, rarity: 'R' },
    { id: 'body_mint', slot: 'body', name: '青提恐龙蛋', theme: 'dino', color: '#9BE58B', belly: '#E2FAD9', starter: false, rarity: 'R' },
    { id: 'body_galaxy', slot: 'body', name: '星空银河蛋', theme: 'space', color: '#8FA4FF', belly: '#DCE4FF', starter: false, rarity: 'SR' },
    { id: 'body_strawberry', slot: 'body', name: '草莓奶油蛋', theme: 'candy', color: '#FF9AA2', belly: '#FFF0F2', starter: false, rarity: 'R' },
    { id: 'body_corgi', slot: 'body', name: '柯基焦糖蛋', theme: 'pets', color: '#FFBE76', belly: '#FFF6E5', starter: false, rarity: 'SR' },

    // 头饰帽子 (hat)
    { id: 'hat_none', slot: 'hat', name: '清爽光头蛋', theme: 'pets', icon: '✨', starter: true, rarity: 'N' },
    { id: 'hat_cat', slot: 'hat', name: '软萌猫耳发箍', theme: 'pets', icon: '🐱', starter: true, rarity: 'N' },
    { id: 'hat_bunny', slot: 'hat', name: '长耳兔兔帽', theme: 'pets', icon: '🐰', starter: false, rarity: 'R' },
    { id: 'hat_crown', slot: 'hat', name: '闪耀公主皇冠', theme: 'princess', icon: '👑', starter: false, rarity: 'SR' },
    { id: 'hat_bow', slot: 'hat', name: '梦幻蝴蝶结', theme: 'princess', icon: '🎀', starter: false, rarity: 'R' },
    { id: 'hat_dino', slot: 'hat', name: '霸王龙小头套', theme: 'dino', icon: '🦖', starter: false, rarity: 'SR' },
    { id: 'hat_astro', slot: 'hat', name: '宇航员透明盔', theme: 'space', icon: '👩‍🚀', starter: false, rarity: 'SR' },
    { id: 'hat_star', slot: 'hat', name: '小星星天线', theme: 'space', icon: '🌟', starter: false, rarity: 'R' },
    { id: 'hat_cake', slot: 'hat', name: '草莓蛋糕帽', theme: 'candy', icon: '🧁', starter: false, rarity: 'SR' },
    { id: 'hat_donut', slot: 'hat', name: '糖霜甜甜圈', theme: 'candy', icon: '🍩', starter: false, rarity: 'R' },

    // 背部/手持道具 (back)
    { id: 'back_none', slot: 'back', name: '轻装上阵', theme: 'pets', icon: '🍃', starter: true, rarity: 'N' },
    { id: 'back_wings', slot: 'back', name: '仙女水晶翅膀', theme: 'princess', icon: '🦋', starter: false, rarity: 'SR' },
    { id: 'back_wand', slot: 'back', name: '星光魔法棒', theme: 'princess', icon: '🪄', starter: false, rarity: 'R' },
    { id: 'back_jetpack', slot: 'back', name: '太空喷气背包', theme: 'space', icon: '🚀', starter: false, rarity: 'SR' },
    { id: 'back_lollipop', slot: 'back', name: '巨型棒棒糖', theme: 'candy', icon: '🍭', starter: false, rarity: 'R' },
    { id: 'back_tail', slot: 'back', name: '小恐龙背刺', theme: 'dino', icon: '🦕', starter: false, rarity: 'R' },
    { id: 'back_paw', slot: 'back', name: '暖手猫爪包', theme: 'pets', icon: '🐾', starter: false, rarity: 'R' },

    // 随身跟班小宠物 (pet)
    { id: 'pet_none', slot: 'pet', name: '暂无跟班', theme: 'pets', icon: '—', starter: true, rarity: 'N' },
    { id: 'pet_kitty', slot: 'pet', name: '布丁小奶猫', theme: 'pets', icon: '🐱', starter: true, rarity: 'N' },
    { id: 'pet_puppy', slot: 'pet', name: '摇尾小柴犬', theme: 'pets', icon: '🐶', starter: false, rarity: 'R' },
    { id: 'pet_unicorn', slot: 'pet', name: '彩虹独角兽', theme: 'princess', icon: '🦄', starter: false, rarity: 'SSR' },
    { id: 'pet_trex', slot: 'pet', name: '迷你小恐龙', theme: 'dino', icon: '🦖', starter: false, rarity: 'SR' },
    { id: 'pet_alien', slot: 'pet', name: '大眼外星宝', theme: 'space', icon: '👾', starter: false, rarity: 'SR' },
    { id: 'pet_bear', slot: 'pet', name: '软糖小熊', theme: 'candy', icon: '🧸', starter: false, rarity: 'SR' }
  ];

  // 我的像素小世界方块/家具目录（全部 5 大主题）
  const BLOCKS = [
    // 基础建材（无限或初始赠送，方便孩子随手搭房子）
    { id: 'grass', name: '青草地砖', theme: 'pets', icon: '🟩', bg: '#7ED957', border: '#4CAF50', cat: 'build', starterQty: 20 },
    { id: 'wood', name: '原木方砖', theme: 'pets', icon: '🪵', bg: '#C68B59', border: '#8D5524', cat: 'build', starterQty: 20 },
    { id: 'brick', name: '红砖墙', theme: 'pets', icon: '🧱', bg: '#E07A5F', border: '#B24C34', cat: 'build', starterQty: 15 },
    { id: 'glass', name: '透明玻璃窗', theme: 'princess', icon: '🪟', bg: '#CBEFFF', border: '#66B8E8', cat: 'build', starterQty: 12 },

    // 萌宠乐园方块
    { id: 'pet_cat', name: '打盹小猫', theme: 'pets', icon: '🐱', bg: '#FFF3D6', border: '#FFB74D', cat: 'decor', starterQty: 2 },
    { id: 'pet_dog', name: '开心小狗', theme: 'pets', icon: '🐶', bg: '#FFE8CC', border: '#F59E0B', cat: 'decor', starterQty: 2 },
    { id: 'pet_house', name: '宠物小窝', theme: 'pets', icon: '🏡', bg: '#FDE68A', border: '#D97706', cat: 'decor', starterQty: 1 },
    { id: 'pet_flower', name: '向日葵花圃', theme: 'pets', icon: '🌻', bg: '#D9F99D', border: '#65A30D', cat: 'decor', starterQty: 4 },

    // 公主城堡方块
    { id: 'pri_wall', name: '粉晶城堡砖', theme: 'princess', icon: '🏰', bg: '#FBCFE8', border: '#EC4899', cat: 'build', starterQty: 10 },
    { id: 'pri_crown', name: '水晶皇冠台', theme: 'princess', icon: '👑', bg: '#FCE7F3', border: '#DB2777', cat: 'decor', starterQty: 1 },
    { id: 'pri_rose', name: '玫瑰花拱门', theme: 'princess', icon: '🌹', bg: '#FFE4E6', border: '#F43F5E', cat: 'decor', starterQty: 2 },
    { id: 'pri_unicorn', name: '独角兽雕像', theme: 'princess', icon: '🦄', bg: '#EDE9FE', border: '#8B5CF6', cat: 'decor', starterQty: 1 },

    // 恐龙探险方块
    { id: 'dino_stone', name: '火山岩石块', theme: 'dino', icon: '🪨', bg: '#A8A29E', border: '#57534E', cat: 'build', starterQty: 10 },
    { id: 'dino_palm', name: '热带大椰树', theme: 'dino', icon: '🌴', bg: '#BBF7D0', border: '#16A34A', cat: 'decor', starterQty: 3 },
    { id: 'dino_egg', name: '神秘恐龙蛋', theme: 'dino', icon: '🥚', bg: '#FEF9C3', border: '#CA8A04', cat: 'decor', starterQty: 2 },
    { id: 'dino_trex', name: '友善霸王龙', theme: 'dino', icon: '🦖', bg: '#DCFCE7', border: '#15803D', cat: 'decor', starterQty: 1 },

    // 奇幻太空方块
    { id: 'spc_tile', name: '银河星空砖', theme: 'space', icon: '🌌', bg: '#312E81', border: '#818CF8', cat: 'build', starterQty: 10 },
    { id: 'spc_rocket', name: '小火箭发射台', theme: 'space', icon: '🚀', bg: '#E0E7FF', border: '#4F46E5', cat: 'decor', starterQty: 1 },
    { id: 'spc_planet', name: '土星夜灯', theme: 'space', icon: '🪐', bg: '#DDD6FE', border: '#7C3AED', cat: 'decor', starterQty: 2 },
    { id: 'spc_star', name: '许愿流星', theme: 'space', icon: '⭐', bg: '#FEF08A', border: '#EAB308', cat: 'decor', starterQty: 3 },

    // 糖果甜品方块
    { id: 'cnd_brick', name: '姜饼饼干砖', theme: 'candy', icon: '🍪', bg: '#FDBA74', border: '#C2410C', cat: 'build', starterQty: 10 },
    { id: 'cnd_cake', name: '草莓大蛋糕', theme: 'candy', icon: '🎂', bg: '#FFE4E6', border: '#FB7185', cat: 'decor', starterQty: 2 },
    { id: 'cnd_ice', name: '冰淇淋甜筒树', theme: 'candy', icon: '🍦', bg: '#FEF3C7', border: '#F59E0B', cat: 'decor', starterQty: 2 },
    { id: 'cnd_rainbow', name: '彩虹糖果桥', theme: 'candy', icon: '🌈', bg: '#E0F2FE', border: '#38BDF8', cat: 'decor', starterQty: 2 }
  ];

  return {
    THEMES,
    THEME_LIST: Object.values(THEMES),
    WARDROBE,
    BLOCKS,
    getWardrobeItem(id) {
      return WARDROBE.find(w => w.id === id) || null;
    },
    getBlock(id) {
      return BLOCKS.find(b => b.id === id) || null;
    },
    getStarterWardrobeIds() {
      return WARDROBE.filter(w => w.starter).map(w => w.id);
    },
    getStarterInventory() {
      const inv = {};
      BLOCKS.forEach(b => {
        inv[b.id] = b.starterQty;
      });
      return inv;
    }
  };
})();
