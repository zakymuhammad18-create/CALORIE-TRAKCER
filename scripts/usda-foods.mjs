/**
 * USDA FoodData Central SR Legacy (domain publik) -> item database dengan nama Indonesia.
 * Sumber file: data/usda-sr-legacy.csv (diambil dari paket npm tempo-food-db, CC-BY-4.0,
 * "Food nutrition data from TempoLife (tempolife.app)"; data USDA-nya domain publik).
 * Nama Inggris asli disimpan sebagai alias agar tetap bisa dicari dalam bahasa Inggris.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const PHRASE = {
  'meat only': 'daging saja', 'meat and skin': 'daging dan kulit', 'meat and skin with breading': 'daging & kulit berbalut tepung',
  'variety meats and by-products': 'jeroan', 'mature seeds': 'biji tua', 'immature seeds': 'biji muda', 'solids and liquids': 'padatan & cairan',
  'without salt': 'tanpa garam', 'with salt': 'dengan garam', 'with salt added': 'ditambah garam', 'no salt added': 'tanpa tambahan garam',
  'without salt added': 'tanpa tambahan garam', 'dry heat': 'panas kering', 'moist heat': 'panas basah', 'dry mix': 'campuran kering',
  'cereals ready-to-eat': 'sereal siap makan', 'fast foods': 'makanan cepat saji', 'fast food': 'makanan cepat saji', 'mixed species': 'campuran spesies',
  'game meat': 'daging buruan', 'alcoholic beverage': 'minuman beralkohol', 'salad dressing': 'saus salad', 'with added solution': 'dengan larutan tambahan',
  'ready-to-serve': 'siap saji', 'reduced fat': 'rendah lemak', 'low fat': 'rendah lemak', 'lowfat': 'rendah lemak', 'low-fat': 'rendah lemak',
  'fat free': 'bebas lemak', 'fat-free': 'bebas lemak', 'nonfat': 'tanpa lemak', 'low sodium': 'rendah natrium', 'reduced sodium': 'rendah natrium',
  'prepared with water': 'diseduh air', 'prepared with equal volume water': 'dicampur air sama banyak', 'prepared with whole milk': 'dengan susu full cream',
  'prepared with 2% milk': 'dengan susu 2%', 'prepared-from-recipe': 'dari resep', 'ready-to-drink': 'siap minum', 'ready to drink': 'siap minum',
  'peanut butter': 'selai kacang', 'dark meat': 'daging gelap', 'light meat': 'daging putih', 'fried chicken': 'ayam goreng', 'french fried': 'goreng ala french fries',
  'french fries': 'kentang goreng', 'hash brown': 'hash brown', 'hash browns': 'hash brown', 'potato chips': 'keripik kentang', 'tortilla chips': 'keripik tortilla', 'ice creams': 'es krim', 'ice cream': 'es krim',
  'frozen novelties': 'es krim/es lilin', 'no sugar added': 'tanpa tambahan gula', 'sugar free': 'bebas gula', 'reduced sugar': 'rendah gula',
  'low calorie': 'rendah kalori', 'reduced calorie': 'rendah kalori', 'whole grain': 'gandum utuh', 'whole-wheat': 'gandum utuh', 'whole wheat': 'gandum utuh',
  'whole-grain': 'gandum utuh', 'wheat flour': 'tepung terigu', 'corn flour': 'tepung jagung', 'heavy syrup pack': 'sirup kental', 'light syrup pack': 'sirup encer',
  'water pack': 'dalam air', 'juice pack': 'dalam jus', 'canned in oil': 'kalengan dalam minyak', 'frozen concentrate': 'konsentrat beku',
  'orange juice': 'jus jeruk', 'apple juice': 'jus apel', 'grapefruit juice': 'jus grapefruit', 'energy drink': 'minuman energi', 'soymilk': 'susu kedelai',
  'coconut cream': 'krim kelapa', 'coconut meat': 'daging kelapa', 'coconut milk': 'santan', 'coconut water': 'air kelapa', 'sweet potato': 'ubi jalar',
  'brown rice': 'nasi merah/beras merah', 'rice cakes': 'kue beras', 'oat bran': 'dedak oat', 'mung beans': 'kacang hijau', 'kidney beans': 'kacang merah',
  'lima beans': 'kacang lima', 'refried beans': 'kacang refried', 'snap': 'buncis', 'green beans': 'buncis', 'sunflower seed kernels': 'biji bunga matahari',
  'mixed nuts': 'kacang campur', 'balsam-pear (bitter gourd)': 'pare', 'leafy tips': 'pucuk daun', 'brussels sprouts': 'kubis brussel',
  'mustard greens': 'sawi hijau', 'turnip greens': 'daun lobak', 'kernels on cob': 'jagung tongkol', 'chicken noodle': 'mi ayam',
  'macaroni and cheese': 'makaroni keju', 'clam chowder': 'sup kerang', 'submarine sandwich': 'roti isi panjang', 'luncheon meat': 'daging olahan (luncheon)',
  'pork sausage': 'sosis babi', 'egg white': 'putih telur', 'egg yolk': 'kuning telur', 'whole milk': 'susu full cream', 'nonfat milk': 'susu skim',
  'skim milk': 'susu skim', 'cream cheese': 'keju krim', 'cottage': 'cottage', 'sour cream': 'krim asam', 'whipped cream': 'krim kocok',
  'condensed': 'kental manis', 'evaporated': 'evaporasi', 'with skin': 'dengan kulit', 'without skin': 'tanpa kulit', 'skin only': 'kulit saja',
  'cooked in skin': 'dimasak dengan kulit', 'flesh and skin': 'daging dan kulit', 'bone-in': 'dengan tulang', 'from whole bird': 'dari ayam utuh',
  'breaded and fried': 'digoreng tepung', 'stir-fried': 'tumis', 'pan-fried': 'digoreng di wajan', 'oil roasted': 'sangrai minyak', 'oil-roasted': 'sangrai minyak',
  'dry roasted': 'sangrai', 'retail parts': 'potongan eceran', 'new zealand': 'Selandia Baru', 'soy sauce': 'kecap asin', 'fish sauce': 'kecap ikan',
  'oyster sauce': 'saus tiram', 'tomato sauce': 'saus tomat', 'hot sauce': 'saus pedas', 'sesame oil': 'minyak wijen', 'olive oil': 'minyak zaitun',
  'palm oil': 'minyak sawit', 'vegetable oil': 'minyak sayur', 'brown sugar': 'gula merah/cokelat', 'granulated': 'pasir', 'baking powder': 'baking powder',
  'chocolate chip': 'choco chip', 'milk chocolate': 'cokelat susu', 'dark chocolate': 'cokelat hitam', 'instant oatmeal': 'oatmeal instan',
  'gelatin desserts': 'agar/jeli', 'fruit cocktail': 'koktail buah', 'school lunch': 'makan siang sekolah (AS)', 'family style': 'gaya keluarga',
  'meatless': 'tanpa daging', 'grass-fed': 'pakan rumput', 'chinese': 'gaya Tionghoa', 'japanese': 'gaya Jepang', 'italian': 'gaya Italia', 'mexican': 'gaya Meksiko',
};

const WORD = {
  cooked: 'matang', raw: 'mentah', beef: 'daging sapi', canned: 'kalengan', boneless: 'tanpa tulang', pork: 'daging babi', fresh: 'segar', frozen: 'beku',
  boiled: 'rebus', lamb: 'daging domba', imported: 'impor', beverages: 'minuman', beverage: 'minuman', loin: 'has', chicken: 'ayam', fish: 'ikan',
  drained: 'ditiriskan', roasted: 'panggang', soup: 'sup', round: 'paha belakang (round)', white: 'putih', snacks: 'camilan', candies: 'permen',
  turkey: 'kalkun', braised: 'semur', chuck: 'sandung (chuck)', cured: 'diawetkan', beans: 'kacang', dry: 'kering', cheese: 'keju', veal: 'daging anak sapi',
  steak: 'steak', broiled: 'dipanggang', shoulder: 'bahu', rib: 'iga', ribs: 'iga', whole: 'utuh', ground: 'giling', plain: 'tawar', nuts: 'kacang',
  cereals: 'sereal', potatoes: 'kentang', potato: 'kentang', bread: 'roti', unprepared: 'belum diolah', dried: 'kering', cookies: 'kue kering', oil: 'minyak',
  leg: 'paha', sweet: 'manis', chocolate: 'cokelat', yellow: 'kuning', unsweetened: 'tanpa gula', red: 'merah', green: 'hijau', baked: 'dipanggang',
  instant: 'instan', sauce: 'saus', restaurant: 'restoran', breast: 'dada', corn: 'jagung', yogurt: 'yoghurt', grilled: 'bakar', powder: 'bubuk',
  crackers: 'biskuit krakers', milk: 'susu', puddings: 'puding', pudding: 'puding', fried: 'goreng', seeds: 'biji', cake: 'kue', roast: 'panggang',
  squash: 'labu', egg: 'telur', eggs: 'telur', tenderloin: 'has dalam', ham: 'ham', spices: 'rempah', stewed: 'direbus lama', drumstick: 'paha bawah',
  light: 'ringan', wine: 'anggur (wine)', vanilla: 'vanila', thigh: 'paha atas', sausage: 'sosis', brisket: 'sandung lamur', wing: 'sayap', wings: 'sayap',
  fluid: 'cair', rice: 'beras/nasi', tea: 'teh', peppers: 'cabai/paprika', prepared: 'disiapkan', mollusks: 'moluska', sweetened: 'dengan gula',
  toasted: 'dipanggang', salmon: 'salmon', sprouted: 'berkecambah', pie: 'pai', smoked: 'asap', crustaceans: 'krustasea', pasta: 'pasta', peas: 'kacang polong',
  wheat: 'gandum', kidney: 'ginjal', mushrooms: 'jamur', wild: 'liar', liver: 'hati', shank: 'sengkel', slice: 'iris', uncooked: 'mentah', coffee: 'kopi',
  gravy: 'kuah gravy', pizza: 'pizza', fruit: 'buah', muffins: 'muffin', lemon: 'lemon', chopped: 'cincang', soft: 'lunak', salted: 'asin', flank: 'sandung',
  microwaved: 'dimicrowave', tofu: 'tahu', syrups: 'sirup', syrup: 'sirup', apples: 'apel', apple: 'apel', bottled: 'botol', hard: 'keras', onions: 'bawang bombay',
  heart: 'jantung', domesticated: 'ternak', apricots: 'aprikot', pears: 'pir', carbonated: 'bersoda', black: 'hitam', commercial: 'komersial', noodles: 'mi',
  peanuts: 'kacang tanah', broccoli: 'brokoli', spinach: 'bayam', pancakes: 'panekuk', patty: 'patty', cherries: 'ceri', peaches: 'persik', margarine: 'margarin',
  popcorn: 'popcorn', tuna: 'tuna', oyster: 'tiram', mashed: 'tumbuk', bacon: 'bacon', soybeans: 'kedelai', tomatoes: 'tomat', tomato: 'tomat', cream: 'krim',
  sliced: 'iris', chestnuts: 'kastanye', unsalted: 'tanpa garam', original: 'original', brown: 'cokelat', duck: 'bebek', mild: 'sedang', blueberry: 'blueberry',
  strawberry: 'stroberi', oats: 'oat', steamed: 'kukus', breaded: 'bertepung', farmed: 'budidaya', sour: 'asam', crab: 'kepiting', imitation: 'tiruan',
  carrots: 'wortel', brain: 'otak', giblets: 'jeroan unggas', banana: 'pisang', bananas: 'pisang', seaweed: 'rumput laut', ripe: 'matang (buah)', butter: 'mentega',
  tongue: 'lidah', grapefruit: 'jeruk bali', plums: 'plum', shortening: 'mentega putih', biscuit: 'biskuit', biscuits: 'biskuit', cinnamon: 'kayu manis',
  shrimp: 'udang', creamy: 'lembut', asparagus: 'asparagus', cauliflower: 'kembang kol', doughnuts: 'donat', buttermilk: 'buttermilk', skinless: 'tanpa kulit',
  neck: 'leher', almonds: 'almon', coleslaw: 'coleslaw', pretzels: 'pretzel', beer: 'bir', orange: 'jeruk', oranges: 'jeruk', decaffeinated: 'tanpa kafein',
  pickled: 'acar', skin: 'kulit', beets: 'bit', cucumber: 'mentimun', pumpkin: 'labu kuning', zucchini: 'zukini', spaghetti: 'spageti', taro: 'talas',
  fudge: 'fudge', cherry: 'ceri', dinner: 'makan malam', kidneys: 'ginjal', lungs: 'paru', spleen: 'limpa', deer: 'rusa', salami: 'salami', sweeteners: 'pemanis',
  mozzarella: 'mozarela', blueberries: 'blueberry', vegetable: 'sayur', vegetables: 'sayuran', water: 'air', blue: 'biru', cod: 'kod', herring: 'herring',
  trout: 'trout', scallop: 'kerang scallop', mix: 'campuran', barbecue: 'barbeku', bbq: 'barbeku', chili: 'cabai', sugar: 'gula', lentils: 'lentil',
  seasoned: 'berbumbu', lettuce: 'selada', pickles: 'acar', radishes: 'lobak', glazed: 'berlapis gula', waffles: 'wafel', goose: 'angsa', dark: 'gelap',
  desserts: 'hidangan penutup', tapioca: 'tapioka', figs: 'ara', purple: 'ungu', pea: 'kacang polong', flour: 'tepung', tortillas: 'tortila', goat: 'kambing',
  powdered: 'bubuk', plantains: 'pisang tanduk', raspberries: 'raspberry', tomatoes_: '', catfish: 'lele', clam: 'kerang', mackerel: 'makarel',
  pineapple: 'nanas', papaya: 'pepaya', mango: 'mangga', mangos: 'mangga', guava: 'jambu biji', guavas: 'jambu biji', watermelon: 'semangka', melons: 'melon',
  avocados: 'alpukat', avocado: 'alpukat', grapes: 'anggur', durian: 'durian', jackfruit: 'nangka', rambutan: 'rambutan', lychees: 'leci', longans: 'kelengkeng',
  starfruit: 'belimbing', carambola: 'belimbing', tamarinds: 'asam jawa', limes: 'jeruk nipis', lime: 'jeruk nipis', coconut: 'kelapa', ginger: 'jahe',
  garlic: 'bawang putih', shallots: 'bawang merah', cabbage: 'kubis', kale: 'kale', okra: 'okra', eggplant: 'terong', cassava: 'singkong', yam: 'ubi',
  sesame: 'wijen', cashew: 'mete', squid: 'cumi', octopus: 'gurita', anchovy: 'teri', sardine: 'sardin', sardines: 'sardin', tilapia: 'nila', milkfish: 'bandeng',
  rabbit: 'kelinci', quail: 'puyuh', bison: 'bison', venison: 'daging rusa', honey: 'madu', jams: 'selai', jam: 'selai', jellies: 'jeli', ketchup: 'saus tomat',
  mayonnaise: 'mayones', mustard: 'mustard', vinegar: 'cuka', salt: 'garam', pepper: 'lada', juice: 'jus', drink: 'minuman', cola: 'kola', soda: 'soda',
  frankfurter: 'sosis frankfurter', bologna: 'sosis bologna', bratwurst: 'bratwurst', wagyu: 'wagyu', tripe: 'babat', oxtail: 'buntut', feet: 'kaki', gizzard: 'ampela',
  rolls: 'roti gulung', bagels: 'bagel', croissants: 'croissant', sandwich: 'sandwich', hamburger: 'hamburger', cheeseburger: 'cheeseburger', burrito: 'burrito',
  stewing: 'untuk semur', roasting: 'untuk dipanggang', broiler: 'pedaging (broiler)', fryers: 'pedaging', hen: 'ayam betina', capons: 'ayam kebiri',
  ostrich: 'burung unta', emu: 'emu', elk: 'rusa elk', back: 'punggung', arm: 'lengan', blade: 'bahu (blade)', rump: 'tanjung (rump)', sirloin: 'has luar (sirloin)',
  composite: 'campuran', lean: 'tanpa lemak', fat: 'lemak', separable: 'terpisah', trimmed: 'dirapikan', choice: 'kelas choice', select: 'kelas select',
  prime: 'kelas prime', all: 'semua', grades: 'kelas', heated: 'dipanaskan', chilled: 'didinginkan', refrigerated: 'didinginkan', homemade: 'buatan rumah',
  crust: 'kulit pai', filling: 'isian', topping: 'topping', with: 'dengan', without: 'tanpa', and: 'dan', or: 'atau', added: 'tambahan', from: 'dari',
};

const ORDER = ['raw', 'cooked'];
function tr(part) {
  const lower = part.toLowerCase().trim();
  if (PHRASE[lower]) return PHRASE[lower];
  const words = lower.split(/\s+/);
  const out = words.map((w) => {
    const bare = w.replace(/[()]/g, '');
    if (WORD[bare] !== undefined && WORD[bare] !== '') return w.replace(bare, WORD[bare]);
    return w;
  });
  return out.join(' ');
}

function drinkOf(name) {
  return /^(beverages|alcoholic beverage)|\bjuice\b|\bmilk, (whole|reduced|lowfat|nonfat|fluid)|soymilk|\bsoda\b|\bwater\b,|\bbeer\b|\bwine\b|\btea\b,.*brewed|coffee, brewed/i.test(name) &&
    !/powder|dry|mix,? dry|concentrate|instant/i.test(name);
}

const shortId = (s) => 'u' + createHash('sha1').update(s).digest('base64url').slice(0, 8);

export function loadUsdaFoods(path = 'data/usda-sr-legacy.csv') {
  const lines = readFileSync(path, 'utf8').trim().split('\n').slice(1);
  const items = [];
  for (const line of lines) {
    // CSV dengan tanda kutip untuk nama yang mengandung koma
    const cells = [];
    let cur = '';
    let q = false;
    for (const ch of line) {
      if (ch === '"') q = !q;
      else if (ch === ',' && !q) { cells.push(cur); cur = ''; } else cur += ch;
    }
    cells.push(cur);
    const [ref, name, kcal, p, c, f] = cells;
    const nums = [kcal, p, c, f].map((x) => (x === '' ? null : Number(x)));
    if (nums[0] === null || !Number.isFinite(nums[0])) continue;
    const parts = name.split(',').map((s) => s.trim()).filter(Boolean);
    // Bahasa Indonesia: kata benda utama dulu, lalu keterangan; "raw/cooked" di akhir.
    const head = parts.filter((x) => !ORDER.includes(x.toLowerCase()));
    const tail = parts.filter((x) => ORDER.includes(x.toLowerCase()));
    let id = head.concat(tail).map(tr).join(', ');
    id = id.charAt(0).toUpperCase() + id.slice(1);
    const drink = drinkOf(name);
    items.push({
      id: shortId(`usda:${ref}`),
      n: id,
      m: null,
      cat: 'USDA · bahan & makanan dasar',
      b: drink ? 'ml' : 'g',
      kcal: nums[0], p: nums[1] ?? 0, c: nums[2] ?? 0, f: nums[3] ?? 0,
      conf: 'A',
      v: 'masak',
      s: [],
      d: drink ? 1 : 0,
      a: [name],
      rec: 0,
      sg: drink ? 250 : 100,
      sl: drink ? '1 gelas (250 ml)' : '100 g',
      src: 'usda',
    });
  }
  return items;
}
