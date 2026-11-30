/**
 * F2 — Kopi kekinian & chain kopi Indonesia: menu inti × ukuran × hangat/dingin × gula × susu.
 * Dekomposisi: espresso 30 ml/shot, susu (sisa volume cair), sirup gula aren/sirup rasa (1 pump ≈ 10 ml),
 * krimer, SKM, saus, foam, whipped cream. Es batu 0 kkal; cairan dingin = 70% volume gelas.
 * Volume gelas = ukuran cup gerai yang umum (Regular ±350 ml, Large ±500 ml; Starbucks Tall 354 / Grande 473 /
 * Venti 591 hot, 709 iced). Takaran sirup = estimasi resep kopi kekinian (keyakinan medium–rendah → conf AI),
 * kecuali americano/latte/cappuccino polos (resep jelas → conf B).
 */
import { expandBrand } from './f2-_drinks.mjs';

// ── Arketipe resep (takaran untuk cairan acuan 245 ml) ──
const A = {
  americano: { k: 'black', a: ['kopi hitam', 'long black'] },
  latte: { k: 'latte', a: ['cafe latte', 'kopi susu tanpa gula'] },
  cappuccino: { k: 'cap', a: ['capucino', 'cappucino'] },
  flat: { k: 'flat', xs: 1.5 },
  aren: { k: 'kopsus', sw: [['aren', 25]], ad: [['krimer', 15]], a: ['es kopi susu gula aren', 'kopi susu', 'kosu'] },
  arenPlain: { k: 'kopsus', sw: [['aren', 25]], a: ['es kopi susu gula aren', 'kopi susu', 'aren latte'] },
  skm: { k: 'kopsus', sw: [['skm', 30]], a: ['spanish latte', 'kopi susu skm'] },
  vanilla: { k: 'latte', sw: [['sirup', 20]], a: ['vanilla latte'] },
  hazelnut: { k: 'latte', sw: [['sirup', 20]], a: ['hazelnut latte'] },
  caramel: { k: 'latte', sw: [['sirup', 12], ['caramel', 12]], a: ['caramel latte'] },
  butterscotch: { k: 'latte', sw: [['sirup', 15], ['caramel', 8]], a: ['butterscotch latte'] },
  macchiato: { k: 'latte', sw: [['sirup', 15], ['caramel', 10]], a: ['caramel macchiato', 'karamel makiato'] },
  mocha: { k: 'latte', sw: [['choc_sauce', 25]], a: ['mocha', 'moka', 'mochaccino'] },
  whiteMocha: { k: 'latte', sw: [['white_choc_sauce', 25]], a: ['white mocha'] },
  seasalt: { k: 'latte', sw: [['sirup', 18]], top: [['sea_salt_foam', 30]], a: ['sea salt', 'salted cream'] },
  pandan: { k: 'kopsus', sw: [['pandan_syrup', 22]], ad: [['krimer', 10]], a: ['kopi pandan'] },
  avocado: { k: 'kopsus', sw: [['skm', 25]], ad: [['alpukat', 60]], hot: false, a: ['kopi alpukat', 'avocado coffee'] },
  coconut: { k: 'kopsus', sw: [['sirup', 15]], ad: [['santan', 40]], a: ['kopi kelapa'] },
  biscoff: { k: 'latte', sw: [['sirup', 15], ['caramel', 8]], top: [['biscoff', 8]], hot: false, a: ['biscoff latte'] },
  doubleShot: { k: 'kopsus', xs: 2, sw: [['aren', 20]], ad: [['krimer', 15]], a: ['dua shot', 'double shot'] },
  matcha: { k: 'nc', ad: [['matcha', 5]], sw: [['sirup', 20]], s: ['snack'], a: ['green tea latte', 'matcha latte'] },
  chocolate: { k: 'nc', ad: [['cocoa', 8], ['choc_sauce', 10]], sw: [['sirup', 22]], s: ['snack'], a: ['cokelat', 'coklat', 'es coklat'] },
  redvelvet: { k: 'nc', ad: [['redvelvet', 25]], sw: [['sirup', 10]], s: ['snack'], a: ['red velvet latte'] },
  taro: { k: 'nc', ad: [['taro', 25]], sw: [['sirup', 10]], s: ['snack'], a: ['taro latte'] },
  milkTea: { k: 'teamilk', mr: 0.5, sw: [['sirup', 20]], s: ['sarapan', 'snack'], a: ['teh susu', 'milk tea'] },
  thai: { k: 'tea', ad: [['evap', 30], ['creamer_bubuk', 10]], sw: [['skm', 30]], s: ['snack'], a: ['thai tea', 'teh thailand'] },
  lemonTea: { k: 'tea', sw: [['fruktosa', 25]], ad: [['lemon', 15]], milk: false, s: ['snack'], a: ['es lemon tea', 'teh lemon'] },
  frapCaramel: { k: 'frap', sw: [['coffee_base', 30], ['caramel', 15]], top: [['whip', 20]], s: ['snack'], a: ['frappe', 'frappuccino'] },
  frapMocha: { k: 'frap', sw: [['coffee_base', 25], ['choc_sauce', 20]], top: [['whip', 20]], s: ['snack'], a: ['frappe', 'frappuccino'] },
  frapCookies: { k: 'frap', xs: 0, sw: [['coffee_base', 25], ['choc_sauce', 10]], ad: [['oreo', 15]], top: [['whip', 20]], s: ['snack'], a: ['cookies and cream'] },
  frapMatcha: { k: 'frap', xs: 0, ad: [['matcha', 5]], sw: [['coffee_base', 30]], top: [['whip', 20]], s: ['snack'], a: ['green tea frappe'] },
};
const M = (n, key, extra = {}) => ({ ...A[key], ...extra, n, a: [...(A[key].a ?? []), ...(extra.a ?? [])] });

const KEKINIAN = {
  iced: [{ l: 'Regular', ml: 350, shots: 1 }, { l: 'Large', ml: 500, shots: 2 }],
  hot: [{ l: 'Regular', ml: 240, shots: 1 }],
};

const BRANDS = [
  {
    m: 'Kopi Kenangan', a: ['kenangan', 'kopken', 'kopi kenangan'], sizes: KEKINIAN, milks: ['full', 'oat'],
    menu: [
      M('Kopi Kenangan Mantan', 'aren', { a: ['kopi mantan'] }), M('Kopi Dolce', 'skm'), M('Magic Spanish Latte', 'skm'),
      M('Butterscotch Sea Salt Latte', 'seasalt'), M('Hazelnut Latte', 'hazelnut'), M('Caramel Macchiato', 'macchiato'),
      M('Caffe Latte', 'latte'), M('Cappuccino', 'cappuccino'), M('Americano', 'americano'), M('Avocuddle', 'avocado'),
      M('Dua Shot Iced Shaken', 'doubleShot', { hot: false }), M('Kopi Kenangan Black Aren', 'americano', { sw: [['aren', 25]], a: ['americano aren'] }),
      M('Choco Kenangan', 'chocolate'), M('Matcha Latte', 'matcha'), M('Milk Tea Kenangan', 'milkTea'),
    ],
  },
  {
    m: 'Janji Jiwa', a: ['jiwa', 'kopi janji jiwa', 'jj'], sizes: KEKINIAN, milks: ['full', 'oat'],
    menu: [
      M('Kopi Susu Jiwa', 'aren', { a: ['es kopi susu janji jiwa'] }), M('Kopi Susu Hazelnut', 'hazelnut'), M('Kopi Susu Caramel', 'caramel'),
      M('Kopi Susu Pandan', 'pandan'), M('Kopi Susu Avocado', 'avocado'), M('Caffe Latte', 'latte'), M('Cappuccino', 'cappuccino'),
      M('Americano', 'americano'), M('Choco Hazelnut', 'chocolate', { sw: [['sirup', 30]] }), M('Matcha Latte', 'matcha'),
      M('Red Velvet Latte', 'redvelvet'), M('Taro Latte', 'taro'),
    ],
  },
  {
    m: 'Tomoro Coffee', a: ['tomoro'], sizes: KEKINIAN, milks: ['full', 'oat'],
    menu: [
      M('Tomoro Aren Latte', 'arenPlain'), M('Spanish Latte', 'skm'), M('Butterscotch Latte', 'butterscotch'), M('Caramel Macchiato', 'macchiato'),
      M('Vanilla Latte', 'vanilla'), M('Hazelnut Latte', 'hazelnut'), M('Coconut Latte', 'coconut'), M('Caffe Latte', 'latte'),
      M('Cappuccino', 'cappuccino'), M('Americano', 'americano'), M('Matcha Latte', 'matcha'), M('Chocolate', 'chocolate'),
    ],
  },
  {
    m: 'Fore Coffee', a: ['fore'], milks: ['full', 'oat', 'almond'],
    sizes: { iced: [{ l: 'Regular', ml: 330, shots: 1 }, { l: 'Large', ml: 500, shots: 2 }], hot: [{ l: 'Regular', ml: 240, shots: 1 }] },
    menu: [
      M('Aren Latte', 'arenPlain'), M('Pandan Latte', 'pandan'), M('Gula Merah Latte', 'arenPlain'), M('Butterscotch Latte', 'butterscotch'),
      M('Buttercream Latte', 'vanilla', { top: [['foam', 20]] }), M('Caramel Latte', 'caramel'), M('Hazelnut Latte', 'hazelnut'),
      M('Classic Latte', 'latte'), M('Cappuccino', 'cappuccino'), M('Americano', 'americano'), M('Mocha Latte', 'mocha'),
      M('Matcha Latte', 'matcha'), M('Chocolate', 'chocolate'),
    ],
  },
  {
    m: 'Point Coffee', a: ['point coffee', 'kopi indomaret', 'point'], milks: ['full'],
    sizes: { iced: [{ l: 'Regular', ml: 350, shots: 1 }, { l: 'Large', ml: 470, shots: 2 }], hot: [{ l: 'Regular', ml: 240, shots: 1 }], frap: [{ l: 'Regular', ml: 400, shots: 1 }] },
    menu: [
      M('Aren Latte', 'arenPlain'), M('Cafe Dolce', 'skm'), M('Caramel Macchiato', 'macchiato'), M('Hazelnut Latte', 'hazelnut'),
      M('Vanilla Latte', 'vanilla'), M('Caffe Mocha', 'mocha'), M('Caffe Latte', 'latte'), M('Cappuccino', 'cappuccino'),
      M('Americano', 'americano'), M('Matcha Latte', 'matcha'), M('Chocolate', 'chocolate'),
      M('Caramel Frappe', 'frapCaramel'), M('Mocha Frappe', 'frapMocha'),
    ],
  },
  {
    m: 'Kopi Kulo', a: ['kulo'], sizes: KEKINIAN, milks: ['full'],
    menu: [
      M('Es Kopi Kulo', 'aren', { hot: false }), M('Kopi Susu Hazelnut', 'hazelnut'), M('Kopi Susu Caramel', 'caramel'), M('Kopi Alpukat', 'avocado'),
      M('Kopi Susu Pandan', 'pandan'), M('Americano', 'americano'), M('Caffe Latte', 'latte'), M('Matcha Latte', 'matcha'),
      M('Red Velvet', 'redvelvet'), M('Taro', 'taro'), M('Cokelat', 'chocolate'),
    ],
  },
  {
    m: 'Kopi Soe', a: ['soe'], sizes: KEKINIAN, milks: ['full'],
    menu: [
      M('Es Kopi Soe', 'aren', { hot: false }), M('Kopi Soe Pandan', 'pandan'), M('Kopi Soe Hazelnut', 'hazelnut'), M('Kopi Soe Caramel', 'caramel'),
      M('Kopi Soe Alpukat', 'avocado'), M('Americano', 'americano'), M('Caffe Latte', 'latte'), M('Cokelat Soe', 'chocolate'), M('Matcha Soe', 'matcha'),
    ],
  },
  {
    m: 'Kopi Nako', a: ['nako'], sizes: KEKINIAN, milks: ['full', 'oat'],
    menu: [
      M('Es Kopi Nako', 'aren', { hot: false }), M('Kopi Susu Pandan Nako', 'pandan'), M('Kopi Susu Kelapa', 'coconut'), M('Kopi Susu Hazelnut', 'hazelnut'),
      M('Americano', 'americano'), M('Caffe Latte', 'latte'), M('Cappuccino', 'cappuccino'), M('Matcha Latte', 'matcha'), M('Cokelat Nako', 'chocolate'),
    ],
  },
  {
    m: 'Flash Coffee', a: ['flash'], milks: ['full', 'oat'],
    sizes: { iced: [{ l: 'Regular', ml: 360, shots: 2 }, { l: 'Large', ml: 480, shots: 2 }], hot: [{ l: 'Regular', ml: 240, shots: 2 }] },
    menu: [
      M('Aren Latte', 'arenPlain'), M('Spanish Latte', 'skm'), M('Butterscotch Latte', 'butterscotch'), M('Caramel Latte', 'caramel'),
      M('Mocha', 'mocha'), M('Caffe Latte', 'latte'), M('Flat White', 'flat', { iced: false }), M('Americano', 'americano'), M('Matcha Latte', 'matcha'),
    ],
  },
  {
    m: 'ZUS Coffee', a: ['zus', 'zus coffee'], milks: ['full', 'oat'],
    sizes: { iced: [{ l: 'Regular', ml: 360, shots: 2 }, { l: 'Large', ml: 500, shots: 2 }], hot: [{ l: 'Regular', ml: 240, shots: 2 }] },
    menu: [
      M('CEO Latte', 'latte', { sw: [['sirup', 15]], top: [['foam', 15]] }), M('Spanish Latte', 'skm'), M('Velvet Creme Latte', 'vanilla', { top: [['foam', 20]] }),
      M('Buttercreme Latte', 'butterscotch', { top: [['foam', 15]] }), M('Aren Latte', 'arenPlain'), M('Coconut Latte', 'coconut'),
      M('Caffe Latte', 'latte'), M('Americano', 'americano'), M('Matcha Latte', 'matcha'), M('Chocolate', 'chocolate'),
    ],
  },
  {
    m: 'Excelso', a: ['excelso'], milks: ['full'],
    sizes: { iced: [{ l: 'Regular', ml: 400, shots: 2 }], hot: [{ l: 'Regular', ml: 250, shots: 1 }], frap: [{ l: 'Regular', ml: 450, shots: 1 }] },
    menu: [
      M('Caffe Latte', 'latte'), M('Cappuccino', 'cappuccino'), M('Americano', 'americano'), M('Caffe Mocha', 'mocha'), M('Caramel Macchiato', 'macchiato'),
      M('Hazelnut Latte', 'hazelnut'), M('Vanilla Latte', 'vanilla'), M('Kopi Susu Gula Aren', 'arenPlain'), M('Matcha Latte', 'matcha'),
      M('Chocolate', 'chocolate'), M('Caramel Frappe', 'frapCaramel'), M('Mocha Frappe', 'frapMocha'),
    ],
  },
  {
    m: 'Toko Kopi Tuku', a: ['tuku', 'kopi tuku'], milks: ['full'],
    sizes: { iced: [{ l: 'Regular', ml: 350, shots: 1 }], hot: [{ l: 'Regular', ml: 240, shots: 1 }] },
    menu: [
      M('Es Kopi Susu Tetangga', 'aren', { hot: false, sugars: ['normal', 'less'], extraSizes: [{ l: 'Literan', ml: 1000, shots: 4, noIce: true, u: 'botol' }], a: ['kopi tetangga'] }),
      M('Es Kopi Susu Tetangga Pandan', 'pandan', { hot: false }), M('Latte', 'latte', { a: [] }), M('Cappuccino', 'cappuccino'), M('Americano', 'americano'),
      M('Es Cokelat Tetangga', 'chocolate', { hot: false }),
    ],
  },
  {
    m: 'Kopi Lain Hati', a: ['lain hati'], sizes: KEKINIAN, milks: ['full'],
    menu: [
      M('Kopi Susu Lain Hati', 'aren', { hot: false }), M('Kopi Susu Pandan', 'pandan'), M('Kopi Susu Hazelnut', 'hazelnut'), M('Kopi Susu Caramel', 'caramel'),
      M('Kopi Susu Alpukat', 'avocado'), M('Americano', 'americano'), M('Caffe Latte', 'latte'), M('Matcha', 'matcha'), M('Taro', 'taro'),
      M('Red Velvet', 'redvelvet'), M('Cokelat', 'chocolate'),
    ],
  },
  {
    m: 'Djournal Coffee', a: ['djournal'], milks: ['full', 'oat'],
    sizes: { iced: [{ l: 'Regular', ml: 400, shots: 2 }], hot: [{ l: 'Regular', ml: 250, shots: 1 }] },
    menu: [
      M('Kopi Susu Santai', 'aren'), M('Caffe Latte', 'latte'), M('Cappuccino', 'cappuccino'), M('Americano', 'americano'), M('Caramel Latte', 'caramel'),
      M('Hazelnut Latte', 'hazelnut'), M('Caffe Mocha', 'mocha'), M('Matcha Latte', 'matcha'), M('Chocolate', 'chocolate'),
    ],
  },
  {
    m: 'Starbucks Indonesia', cat: 'Starbucks Indonesia', a: ['starbucks', 'sbux', 'sbucks'], milks: ['full', 'oat', 'almond', 'soy'], sugars: ['normal'],
    sizes: {
      iced: [{ l: 'Tall', ml: 354, shots: 1 }, { l: 'Grande', ml: 473, shots: 2 }, { l: 'Venti', ml: 709, shots: 3 }],
      hot: [{ l: 'Tall', ml: 354, shots: 1 }, { l: 'Grande', ml: 473, shots: 2 }, { l: 'Venti', ml: 591, shots: 2 }],
      frap: [{ l: 'Tall', ml: 354, shots: 1 }, { l: 'Grande', ml: 473, shots: 2 }, { l: 'Venti', ml: 709, shots: 3 }],
    },
    menu: [
      M('Caffè Latte', 'latte'), M('Cappuccino', 'cappuccino'), M('Flat White', 'flat', { iced: false }), M('Caramel Macchiato', 'macchiato'),
      M('Caffè Mocha', 'mocha', { top: [['whip', 20]] }), M('White Chocolate Mocha', 'whiteMocha', { top: [['whip', 20]] }),
      M('Vanilla Latte', 'vanilla'), M('Hazelnut Latte', 'hazelnut'), M('Asian Dolce Latte', 'skm', { a: ['dolce latte'] }),
      M('Green Tea Latte', 'matcha', { ad: [], sw: [], k: 'nc', milk: true }), M('Signature Chocolate', 'chocolate', { top: [['whip', 20]] }),
      M('Caramel Frappuccino', 'frapCaramel'), M('Mocha Frappuccino', 'frapMocha'), M('Java Chip Frappuccino', 'frapMocha', { ad: [['oreo', 15]] }),
      M('Green Tea Cream Frappuccino', 'frapMatcha'),
    ],
  },
];
// Green Tea Latte Starbucks memakai matcha premix bergula (bukan sirup terpisah)
BRANDS.at(-1).menu.find((d) => d.n === 'Green Tea Latte').ad = [['matcha_premix', 18]];

export function items() {
  return BRANDS.flatMap(expandBrand);
}
