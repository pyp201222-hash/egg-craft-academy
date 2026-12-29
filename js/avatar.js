// Q萌蛋仔动态 SVG 形象渲染器（支持肤色、头饰、翅膀/道具、随身小宠物和情绪表情）
window.EggyAvatar = (function () {
  function renderBack(backId) {
    switch (backId) {
      case 'back_wings':
        return `
          <g class="eggy-back">
            <ellipse cx="32" cy="76" rx="20" ry="12" transform="rotate(-24 32 76)" fill="#E9D5FF" stroke="#A855F7" stroke-width="3"/>
            <ellipse cx="108" cy="76" rx="20" ry="12" transform="rotate(24 108 76)" fill="#E9D5FF" stroke="#A855F7" stroke-width="3"/>
            <ellipse cx="36" cy="92" rx="14" ry="8" transform="rotate(14 36 92)" fill="#FBCFE8" stroke="#EC4899" stroke-width="2.5"/>
            <ellipse cx="104" cy="92" rx="14" ry="8" transform="rotate(-14 104 92)" fill="#FBCFE8" stroke="#EC4899" stroke-width="2.5"/>
          </g>`;
      case 'back_jetpack':
        return `
          <g class="eggy-back">
            <rect x="22" y="64" width="16" height="32" rx="7" fill="#94A3B8" stroke="#334155" stroke-width="3"/>
            <rect x="102" y="64" width="16" height="32" rx="7" fill="#94A3B8" stroke="#334155" stroke-width="3"/>
            <path d="M25 97 L30 112 L35 97 Z" fill="#FF8A5B"/>
            <path d="M105 97 L110 112 L115 97 Z" fill="#FF8A5B"/>
          </g>`;
      case 'back_tail':
        return `
          <g class="eggy-back">
            <path d="M98 86 Q124 88 126 70 Q116 102 96 100 Z" fill="#4ADE80" stroke="#166534" stroke-width="3"/>
            <polygon points="108,78 115,69 116,80" fill="#FACC15" stroke="#166534" stroke-width="2"/>
          </g>`;
      case 'back_wand':
        return `
          <g class="eggy-back">
            <line x1="106" y1="92" x2="124" y2="54" stroke="#F472B6" stroke-width="5" stroke-linecap="round"/>
            <text x="112" y="56" font-size="22">⭐</text>
          </g>`;
      case 'back_lollipop':
        return `
          <g class="eggy-back">
            <line x1="105" y1="94" x2="122" y2="62" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
            <circle cx="122" cy="56" r="13" fill="#FF6B9D" stroke="#FFF" stroke-width="3"/>
            <circle cx="122" cy="56" r="7" fill="none" stroke="#FFE4EC" stroke-width="3" stroke-dasharray="6 4"/>
          </g>`;
      case 'back_paw':
        return `<text x="98" y="96" font-size="26">🐾</text>`;
      default:
        return '';
    }
  }

  function renderHat(hatId) {
    switch (hatId) {
      case 'hat_cat':
        return `
          <g class="eggy-hat">
            <polygon points="44,44 38,20 60,34" fill="#FF9EB5" stroke="#5C3A21" stroke-width="3.5" stroke-linejoin="round"/>
            <polygon points="96,44 102,20 80,34" fill="#FF9EB5" stroke="#5C3A21" stroke-width="3.5" stroke-linejoin="round"/>
            <polygon points="45,39 42,27 54,35" fill="#FFE4EC"/>
            <polygon points="95,39 98,27 86,35" fill="#FFE4EC"/>
          </g>`;
      case 'hat_bunny':
        return `
          <g class="eggy-hat">
            <ellipse cx="52" cy="22" rx="9" ry="20" transform="rotate(-12 52 22)" fill="#FFFFFF" stroke="#5C3A21" stroke-width="3.5"/>
            <ellipse cx="52" cy="23" rx="4.5" ry="12" transform="rotate(-12 52 23)" fill="#FFB3C6"/>
            <ellipse cx="88" cy="22" rx="9" ry="20" transform="rotate(12 88 22)" fill="#FFFFFF" stroke="#5C3A21" stroke-width="3.5"/>
            <ellipse cx="88" cy="23" rx="4.5" ry="12" transform="rotate(12 88 23)" fill="#FFB3C6"/>
          </g>`;
      case 'hat_crown':
        return `
          <g class="eggy-hat">
            <path d="M46 38 L50 16 L62 28 L70 12 L78 28 L90 16 L94 38 Z" fill="#FFD447" stroke="#784212" stroke-width="3.5" stroke-linejoin="round"/>
            <circle cx="70" cy="29" r="4" fill="#FF6B9D"/>
            <circle cx="56" cy="31" r="3" fill="#58B4FF"/>
            <circle cx="84" cy="31" r="3" fill="#58B4FF"/>
          </g>`;
      case 'hat_bow':
        return `
          <g class="eggy-hat">
            <ellipse cx="56" cy="32" rx="14" ry="9" transform="rotate(-15 56 32)" fill="#FF6B9D" stroke="#701A43" stroke-width="3"/>
            <ellipse cx="84" cy="32" rx="14" ry="9" transform="rotate(15 84 32)" fill="#FF6B9D" stroke="#701A43" stroke-width="3"/>
            <circle cx="70" cy="33" r="6" fill="#FFD447" stroke="#701A43" stroke-width="2.5"/>
          </g>`;
      case 'hat_dino':
        return `
          <g class="eggy-hat">
            <path d="M42 42 Q70 12 98 42" fill="#4ADE80" stroke="#166534" stroke-width="3.5"/>
            <polygon points="54,28 58,15 65,25" fill="#FACC15" stroke="#166534" stroke-width="2.5"/>
            <polygon points="67,24 72,11 78,24" fill="#FACC15" stroke="#166534" stroke-width="2.5"/>
            <polygon points="79,28 86,16 89,29" fill="#FACC15" stroke="#166534" stroke-width="2.5"/>
          </g>`;
      case 'hat_astro':
        return `
          <g class="eggy-hat">
            <circle cx="70" cy="70" r="46" fill="rgba(186, 230, 253, 0.25)" stroke="#60A5FA" stroke-width="4"/>
            <path d="M40 46 Q52 34 66 36" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
          </g>`;
      case 'hat_star':
        return `
          <g class="eggy-hat">
            <line x1="70" y1="34" x2="70" y2="16" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
            <text x="58" y="22" font-size="22">🌟</text>
          </g>`;
      case 'hat_cake':
        return `
          <g class="eggy-hat">
            <rect x="48" y="20" width="44" height="20" rx="8" fill="#FFF0F5" stroke="#EC4899" stroke-width="3"/>
            <path d="M48 30 Q59 38 70 30 Q81 38 92 30" fill="none" stroke="#FF6B9D" stroke-width="4"/>
            <text x="60" y="22" font-size="18">🍓</text>
          </g>`;
      case 'hat_donut':
        return `
          <g class="eggy-hat">
            <ellipse cx="70" cy="31" rx="22" ry="10" fill="#F59E0B" stroke="#78350F" stroke-width="3"/>
            <ellipse cx="70" cy="29" rx="18" ry="6.5" fill="#FF85B3"/>
            <ellipse cx="70" cy="30" rx="7" ry="3" fill="#FFF7EC"/>
          </g>`;
      default:
        return '';
    }
  }

  function renderPet(petId) {
    const map = {
      pet_kitty: '🐱',
      pet_puppy: '🐶',
      pet_unicorn: '🦄',
      pet_trex: '🦖',
      pet_alien: '👾',
      pet_bear: '🧸'
    };
    const ico = map[petId];
    if (!ico) return '';
    return `<text x="6" y="124" font-size="30" class="eggy-pet-badge">${ico}</text>`;
  }

  function renderSVG(avatarState, opts = {}) {
    const av = avatarState || { body: 'body_cream', hat: 'hat_cat', back: 'back_none', pet: 'pet_kitty' };
    const bodyItem = window.ThemesDB.getWardrobeItem(av.body) || window.ThemesDB.WARDROBE[0];
    const mood = opts.mood || 'happy'; // happy | excited | surprised
    const animClass = opts.animate ? 'eggy-idle' : '';

    let mouth = `<path d="M60 80 Q70 89 80 80" fill="none" stroke="#5C3A21" stroke-width="4" stroke-linecap="round"/>`;
    if (mood === 'excited') {
      mouth = `<path d="M58 78 Q70 94 82 78 Z" fill="#FF6B8B" stroke="#5C3A21" stroke-width="3.5" stroke-linejoin="round"/>`;
    } else if (mood === 'surprised') {
      mouth = `<circle cx="70" cy="83" r="6" fill="#FF6B8B" stroke="#5C3A21" stroke-width="3"/>`;
    }

    const eyes = mood === 'excited'
      ? `<path d="M49 67 Q55 60 61 67" fill="none" stroke="#3D2C2E" stroke-width="4" stroke-linecap="round"/>
         <path d="M79 67 Q85 60 91 67" fill="none" stroke="#3D2C2E" stroke-width="4" stroke-linecap="round"/>`
      : `<circle cx="55" cy="66" r="6.5" fill="#3D2C2E"/>
         <circle cx="53" cy="63.5" r="2.2" fill="#FFFFFF"/>
         <circle cx="85" cy="66" r="6.5" fill="#3D2C2E"/>
         <circle cx="83" cy="63.5" r="2.2" fill="#FFFFFF"/>`;

    return `
      <svg class="${animClass}" viewBox="0 0 140 140" width="100%" height="100%" aria-label="我的蛋仔">
        ${renderBack(av.back)}
        <!-- 脚丫 -->
        <ellipse cx="54" cy="118" rx="11" ry="7" fill="#FF9F43" stroke="#5C3A21" stroke-width="3"/>
        <ellipse cx="86" cy="118" rx="11" ry="7" fill="#FF9F43" stroke="#5C3A21" stroke-width="3"/>
        <!-- 圆滚滚蛋壳身体 -->
        <ellipse cx="70" cy="76" rx="39" ry="43" fill="${bodyItem.color || '#FFE599'}" stroke="#5C3A21" stroke-width="4"/>
        <!-- 软萌小肚皮 -->
        <ellipse cx="70" cy="91" rx="24" ry="18" fill="${bodyItem.belly || '#FFF8DC'}" opacity="0.88"/>
        <!-- 可爱小手 -->
        <ellipse cx="31" cy="82" rx="8" ry="11" transform="rotate(20 31 82)" fill="${bodyItem.color || '#FFE599'}" stroke="#5C3A21" stroke-width="3.5"/>
        <ellipse cx="109" cy="82" rx="8" ry="11" transform="rotate(-20 109 82)" fill="${bodyItem.color || '#FFE599'}" stroke="#5C3A21" stroke-width="3.5"/>
        <!-- 腮红与五官 -->
        <ellipse cx="44" cy="76" rx="6.5" ry="4" fill="#FF85A1" opacity="0.65"/>
        <ellipse cx="96" cy="76" rx="6.5" ry="4" fill="#FF85A1" opacity="0.65"/>
        ${eyes}
        ${mouth}
        ${renderHat(av.hat)}
        ${renderPet(av.pet)}
      </svg>`;
  }

  return { renderSVG };
})();
