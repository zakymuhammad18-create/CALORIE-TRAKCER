/**
 * F2 — Bubble tea & minuman teh kekinian: menu × ukuran × tingkat gula × topping.
 * Model: cairan = 70% volume cup (es ±30%). Takaran untuk cairan acuan 350 ml (cup ±500 ml), diskalakan linear.
 *  - Gula 100% = sirup fruktosa 35 ml per cairan acuan; 70/50/30/0% proporsional (0% = tanpa sirup tambahan).
 *  - Milk tea klasik = teh + creamer bubuk 25 g; fresh milk tea = teh 50% + susu segar 50%.
 *  - Topping 60 g untuk cup ±500 ml (diskalakan akar rasio volume): pearl 150 kkal/100 g (tapioka masak dalam sirup),
 *    pudding, grass jelly, nata de coco, aloe vera, red bean, popping boba, cheese/cream foam 40 g.
 *  - Brown sugar (Xing Fu Tang/Tiger Sugar/dll.) = sirup brown sugar tetap (tidak bisa diatur), 45 ml per acuan.
 * Keyakinan: medium–rendah (resep gerai tidak dipublikasikan) → conf AI (dapat buffer).
 */
import { drinkItem } from './f2-_drinks.mjs';

const LV5 = [[0, 'Gula 0%'], [30, 'Gula 30%'], [50, 'Gula 50%'], [70, 'Gula 70%'], [100, 'Gula 100%']];
const LV3 = [[100, 'Normal Sugar'], [50, 'Less Sugar'], [0, 'No Sugar']];
const LV2 = [[100, 'Normal Sugar'], [50, 'Less Sugar']];
const FIXED = [[100, '']];
const TOP = { pearl: ['boba', 'Pearl'], pudding: ['pudding', 'Pudding'], jelly: ['cincau', 'Grass Jelly'], nata: ['nata', 'Coconut Jelly'],
  aloe: ['aloe', 'Aloe Vera'], redbean: ['red_bean', 'Red Bean'], popping: ['popping', 'Popping Boba'], foam: ['foam', 'Cheese Foam'] };

// arketipe (takaran per cairan acuan 350 ml)
const R = {
  milkTea: { base: 'tea', ad: [['creamer_bubuk', 25]], a: ['milk tea', 'teh susu', 'boba'] },
  freshMilkTea: { base: 'teamilk', mr: 0.5, a: ['fresh milk tea', 'teh susu segar'] },
  pearlMilkTea: { base: 'tea', ad: [['creamer_bubuk', 25]], top: [['boba', 60]], a: ['pearl milk tea', 'boba milk tea', 'bubble tea'] },
  taro: { base: 'milk', ad: [['taro', 30]], sw: 0.4, a: ['taro milk'] },
  chocolate: { base: 'milk', ad: [['choc_premix', 30]], sw: 0.3, a: ['cokelat', 'coklat'] },
  matcha: { base: 'milk', ad: [['matcha', 5]], a: ['matcha latte', 'green tea latte'] },
  thai: { base: 'tea', ad: [['evap', 35], ['creamer_bubuk', 12]], sw: 0.3, fx: [['skm', 25]], a: ['thai tea', 'teh thailand'] },
  fruitTea: { base: 'tea', ad: [['fruit_syrup', 25]], a: ['fruit tea', 'teh buah'] },
  lemonTea: { base: 'tea', ad: [['lemon', 25]], a: ['lemon tea', 'es teh lemon'] },
  yakult: { base: 'tea', ad: [['yakult', 80]], sw: 0.6, a: ['yakult tea', 'yakult green tea'] },
  foamTea: { base: 'tea', top: [['foam', 40]], a: ['cheese tea', 'milk foam tea'] },
  pureTea: { base: 'tea', a: ['teh tawar', 'brewed tea'] },
  brownSugarMilk: { base: 'milk', sw: 0, fx: [['brown_syrup', 45]], top: [['boba', 60]], a: ['brown sugar boba', 'boba gula aren', 'brown sugar fresh milk'] },
  brownSugarMilkTea: { base: 'teamilk', mr: 0.6, sw: 0, fx: [['brown_syrup', 40]], top: [['boba', 60]], a: ['brown sugar milk tea'] },
  brownSugarMatcha: { base: 'milk', ad: [['matcha', 4]], sw: 0, fx: [['brown_syrup', 40]], top: [['boba', 60]], a: ['brown sugar matcha'] },
  brownSugarCocoa: { base: 'milk', ad: [['cocoa', 8]], sw: 0, fx: [['brown_syrup', 40]], top: [['boba', 60]], a: ['brown sugar cocoa'] },
  milo: { base: 'milk', ad: [['milo', 30]], sw: 0.3, a: ['es milo'] },
  kopiSusu: { base: 'milk', ad: [['espresso', 30], ['krimer', 15]], sk: 'aren', sw: 0.75, a: ['kopi susu'] },
  oreoMilk: { base: 'milk', ad: [['oreo', 20], ['choc_premix', 10]], sw: 0.5, a: ['oreo', 'cookies and cream'] },
  redvelvet: { base: 'milk', ad: [['redvelvet', 30]], sw: 0.3, a: ['red velvet'] },
  avocado: { base: 'milk', ad: [['alpukat', 70]], fx: [['skm', 20]], sw: 0.6, a: ['alpukat'] },
  lemonade: { base: 'water', ad: [['lemon', 60]], sw: 1.2, a: ['lemonade', 'es lemon'] },
  shake: { base: 'milk', ad: [['soft_serve', 80], ['fruit_syrup', 20]], sw: 0, a: ['milkshake'] },
};
const D = (n, key, extra = {}) => ({ ...R[key], ...extra, n, a: [...(R[key].a ?? []), ...(extra.a ?? [])] });

function build(brand, d, size, [pct, lbl], topKey) {
  const L = size.ml * 0.7;
  const sF = L / 350;
  const parts = [];
  let used = 0;
  for (const [k, amt] of d.ad ?? []) { parts.push([k, amt * sF]); used += amt * sF * 0.8; }
  for (const [k, amt] of d.fx ?? []) { parts.push([k, amt * sF]); used += amt * sF; }
  const syr = 35 * (d.sw ?? 1) * (pct / 100) * sF;
  if (syr) { parts.push([d.sk ?? 'fruktosa', syr]); used += syr; }
  const ts = Math.sqrt(sF);
  for (const [k, g] of d.top ?? []) { parts.push([k, g * ts]); used += g * ts * 0.5; }
  if (topKey) { const g = (topKey === 'foam' ? 40 : 60) * ts; parts.push([TOP[topKey][0], g]); used += g * 0.5; }
  const rest = Math.max(0, L - used);
  if (d.base === 'tea') parts.push(['teh', rest]);
  else if (d.base === 'milk') parts.push(['susu_full', rest]);
  else if (d.base === 'teamilk') { parts.push(['susu_full', rest * d.mr]); parts.push(['teh', rest * (1 - d.mr)]); }
  const tags = [size.l, lbl || null].filter(Boolean);
  return drinkItem({
    n: `${d.n}${topKey ? ` + ${TOP[topKey][1]}` : ''} (${tags.join(', ')})`,
    m: brand.m, cat: brand.cat ?? brand.m,
    a: [...(brand.a ?? []), ...(d.a ?? []), ...(topKey ? [TOP[topKey][1].toLowerCase()] : [])],
    s: ['snack'],
    sl: `1 cup ${size.l} (±${size.ml} ml, dengan es)`,
    sg: Math.round(L),
  }, parts);
}

function expand(brand) {
  const out = [];
  for (const d of brand.menu) {
    const sizes = d.sizes ?? brand.sizes;
    const levels = d.levels ?? (d.fx && !d.sw && !(d.ad ?? []).length ? FIXED : brand.levels);
    const tops = [null, ...(d.tops ?? brand.tops ?? [])];
    for (const size of sizes) for (const lv of levels) for (const t of tops) out.push(build(brand, d, size, lv, t));
  }
  return out;
}

const RL = [{ l: 'Regular', ml: 500 }, { l: 'Large', ml: 700 }];
const ML = [{ l: 'M', ml: 500 }, { l: 'L', ml: 700 }];
const ONE = [{ l: 'Regular', ml: 500 }];

const BRANDS = [
  {
    m: 'Chatime', a: ['chatime'], sizes: RL, levels: LV5, tops: ['pearl', 'pudding'],
    menu: [
      D('Chatime Milk Tea', 'milkTea'), D('Pearl Milk Tea', 'pearlMilkTea', { tops: ['pudding'] }), D('Roasted Milk Tea', 'milkTea', { ad: [['creamer_bubuk', 25], ['caramel', 8]] }),
      D('Hazelnut Milk Tea', 'milkTea', { ad: [['creamer_bubuk', 25], ['sirup', 10]], sw: 0.7 }), D('Taro Milk Tea', 'taro'), D('Thai Tea', 'thai'),
      D('Chocolate Milk Tea', 'chocolate'), D('Mango Green Tea', 'fruitTea', { tops: ['nata', 'aloe'] }), D('Passion Fruit Green Tea', 'fruitTea', { tops: ['nata', 'aloe'] }),
      D('Lychee Green Tea', 'fruitTea', { tops: ['nata', 'aloe'] }), D('Yakult Green Tea', 'yakult', { tops: ['nata'] }), D('Matcha Latte', 'matcha'),
      D('Brown Sugar Fresh Milk Tea', 'brownSugarMilkTea', { sizes: RL, tops: [] }),
    ],
  },
  {
    m: 'Gong Cha', a: ['gongcha', 'gong cha'], sizes: ML, levels: LV5, tops: ['pearl', 'jelly'],
    menu: [
      D('Milk Tea', 'milkTea'), D('Earl Grey Milk Tea', 'milkTea'), D('Milk Foam Black Tea', 'foamTea', { tops: ['pearl'] }),
      D('Milk Foam Green Tea', 'foamTea', { n: 'Milk Foam Green Tea Jasmine', tops: ['pearl'] }), D('Taro Milk Tea', 'taro'), D('Chocolate Milk Tea', 'chocolate'),
      D('Passion Fruit Green Tea', 'fruitTea', { tops: ['nata', 'aloe'] }), D('Lemon Green Tea', 'lemonTea', { tops: ['nata', 'aloe'] }),
      D('Mango Yakult', 'yakult', { tops: ['nata'] }), D('Matcha Milk', 'matcha', { tops: ['pearl', 'redbean'] }), D('Thai Milk Tea', 'thai'),
    ],
  },
  {
    m: 'Teguk', a: ['teguk'], sizes: [{ l: 'Regular', ml: 470 }, { l: 'Large', ml: 650 }], levels: LV3, tops: ['pearl', 'nata'],
    menu: [
      D('Teguk Original Milk Tea', 'milkTea'), D('Brown Sugar Fresh Milk', 'brownSugarMilk', { tops: [] }), D('Thai Tea', 'thai'), D('Taro', 'taro'),
      D('Matcha', 'matcha'), D('Cokelat', 'chocolate'), D('Lychee Tea', 'fruitTea', { tops: ['nata'] }), D('Lemon Tea', 'lemonTea', { tops: ['nata'] }),
      D('Mango Yakult', 'yakult', { tops: ['nata'] }), D('Red Velvet', 'redvelvet'),
    ],
  },
  {
    m: 'CHAGEE', a: ['chagee', 'cha ji'], sizes: [{ l: 'Medium', ml: 500 }, { l: 'Large', ml: 650 }], levels: LV5, tops: [],
    menu: [
      D('Bo Ya Jue Xian (Jasmine Fresh Milk Tea)', 'freshMilkTea', { a: ['boya', 'jasmine milk tea'] }), D('Oolong Fresh Milk Tea', 'freshMilkTea'),
      D('Earl Grey Fresh Milk Tea', 'freshMilkTea'), D('Osmanthus Oolong Fresh Milk Tea', 'freshMilkTea'), D('Snow Cap Jasmine Milk Tea', 'freshMilkTea', { top: [['foam', 40]] }),
      D('Jasmine Green Tea', 'pureTea', { levels: LV5 }), D('Lemon Jasmine Tea', 'lemonTea'),
    ],
  },
  {
    m: 'Xing Fu Tang', a: ['xing fu tang', 'xft', 'xingfutang'], sizes: [{ l: 'Regular', ml: 500 }], levels: FIXED, tops: [],
    menu: [
      D('Brown Sugar Boba Milk', 'brownSugarMilk'), D('Brown Sugar Boba Milk Tea', 'brownSugarMilkTea'), D('Brown Sugar Boba Matcha Milk', 'brownSugarMatcha'),
      D('Brown Sugar Boba Cocoa Milk', 'brownSugarCocoa'), D('Brown Sugar Boba Milk with Cheese Foam', 'brownSugarMilk', { top: [['boba', 60], ['foam', 35]] }),
    ],
  },
  {
    m: 'Tiger Sugar', a: ['tiger sugar', 'boba harimau'], sizes: ML, levels: FIXED, tops: [],
    menu: [
      D('Brown Sugar Boba Milk with Cream Mousse', 'brownSugarMilk', { top: [['boba', 60], ['foam', 35]] }), D('Brown Sugar Boba Fresh Milk', 'brownSugarMilk'),
      D('Brown Sugar Pearl Milk Tea', 'brownSugarMilkTea'), D('Brown Sugar Boba Matcha', 'brownSugarMatcha'),
      D('Black Tea Latte', 'freshMilkTea', { levels: LV3 }),
    ],
  },
  {
    m: 'Kokumi', a: ['kokumi'], sizes: [{ l: 'Regular', ml: 500 }], levels: LV2, tops: ['pearl'],
    menu: [
      D('Brown Sugar Boba Fresh Milk', 'brownSugarMilk', { tops: [] }), D('Kokumi Milk Tea', 'milkTea'), D('Thai Tea', 'thai'), D('Matcha Latte', 'matcha'),
      D('Choco Hazelnut', 'chocolate'), D('Oreo Milk', 'oreoMilk'), D('Mango Cheese Tea', 'fruitTea', { top: [['foam', 40]], tops: [] }),
    ],
  },
  {
    m: 'Momoyo', a: ['momoyo'], sizes: ONE, levels: FIXED, tops: [],
    menu: [
      D('Brown Sugar Boba Milk Tea', 'brownSugarMilkTea'), D('Pearl Milk Tea', 'pearlMilkTea', { levels: FIXED }), D('Fresh Lemonade', 'lemonade', { levels: FIXED }),
      D('Lemon Tea', 'lemonTea', { levels: FIXED }), D('Strawberry Shake', 'shake', { levels: FIXED }), D('Chocolate Shake', 'shake', { levels: FIXED, ad: [['soft_serve', 80], ['choc_sauce', 20]] }),
    ],
  },
  {
    m: 'Mixue', a: ['mixue', 'misyu'], sizes: ONE, levels: FIXED, tops: [],
    menu: [
      D('Fresh Squeezed Lemonade', 'lemonade'), D('Lemon Jasmine Tea', 'lemonTea'), D('Peach Earl Grey Tea', 'fruitTea'), D('Original Jasmine Tea', 'pureTea', { sw: 0.8 }),
      D('Pearl Milk Tea', 'pearlMilkTea'), D('Brown Sugar Pearl Milk Tea', 'milkTea', { top: [['boba', 60]], fx: [['brown_syrup', 30]], sw: 0.3 }),
      D('Coconut Jelly Milk Tea', 'milkTea', { top: [['nata', 60]] }), D('Strawberry Mi Shake', 'shake'), D('Oreo Mi Shake', 'shake', { ad: [['soft_serve', 80], ['oreo', 20]] }),
      D('Chocolate Lava Smoothie', 'shake', { ad: [['soft_serve', 60], ['choc_sauce', 30]] }), D('Kiwi Fruit Tea', 'fruitTea'), D('Mango Fruit Tea', 'fruitTea'),
    ],
  },
  {
    m: 'Es Teh Indonesia', a: ['es teh indonesia', 'eti', 'esteh'], sizes: [{ l: 'Regular', ml: 470 }, { l: 'Jumbo', ml: 650 }], levels: LV2, tops: [],
    menu: [
      D('Es Teh Original', 'pureTea', { levels: LV3 }), D('Es Teh Lemon', 'lemonTea'), D('Es Teh Leci', 'fruitTea'), D('Es Teh Markisa', 'fruitTea'),
      D('Es Teh Susu', 'milkTea'), D('Thai Tea', 'thai'), D('Green Tea Susu', 'matcha'), D('Milo', 'milo'), D('Cokelat', 'chocolate'), D('Kopi Susu Gula Aren', 'kopiSusu'),
      D('Teh Tarik', 'milkTea', { ad: [['creamer_bubuk', 15]], fx: [['skm', 20]], sw: 0.5 }), D('Chizu Red Velvet', 'redvelvet', { top: [['foam', 35]] }),
    ],
  },
  {
    m: 'Haus!', a: ['haus', 'haus indonesia'], sizes: [{ l: 'Regular', ml: 470 }, { l: 'Large', ml: 650 }], levels: LV2, tops: ['pearl', 'nata'],
    menu: [
      D('Thai Tea', 'thai'), D('Taro', 'taro'), D('Green Tea', 'matcha'), D('Red Velvet', 'redvelvet'), D('Cokelat', 'chocolate'), D('Milo Dinosaurus', 'milo', { ad: [['milo', 45]] }),
      D('Es Teh Haus', 'pureTea', { tops: ['nata'] }), D('Lemon Tea', 'lemonTea', { tops: ['nata'] }), D('Lychee Tea', 'fruitTea', { tops: ['nata'] }),
      D('Kopi Susu Gula Aren', 'kopiSusu', { tops: [] }), D('Alpukat Kocok', 'avocado', { tops: [] }), D('Oreo Milk', 'oreoMilk'),
    ],
  },
];

export function items() {
  return BRANDS.flatMap(expand);
}
