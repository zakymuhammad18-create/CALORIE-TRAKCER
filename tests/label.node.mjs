// node --test tests/label.node.mjs (Node >= 22.18)
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyLabel } from '../netlify/lib/label.mjs';
import { sanitizeAiComponents } from '../netlify/lib/food-search-core.mjs';
import { nutrientsFor, withAiBuffer, addN } from '../src/lib/foods.ts';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

// Load pure UI conversion functions without initializing Supabase or a DOM.
const ai = readFileSync(new URL('../src/lib/ai.ts', import.meta.url), 'utf8');
const code = ai.slice(ai.indexOf('export function aiNutrients'), ai.indexOf('function foodIdentity'));
const { aiNutrients, aiItemToFood } = Function('withAiBuffer',
  stripTypeScriptTypes(code.replaceAll('export function', 'function')) +
  '\nreturn { aiNutrients, aiItemToFood };')(withAiBuffer);

const label = { size: 100, servings: 1, kcal: 350, p: 9, c: 76, f: 1 };
const raw = { name:'Beras', grams:100, unit:'g', confidence:'tinggi', source:'label',
  kcal:350, p:9, c:76, f:1, label };
function classify(input, image = true, text = '') {
  return applyLabel(sanitizeAiComponents([input])[0], input, image, text);
}
const base = classify(raw);
test('foto label dan ubah porsi', () => {
  assert.deepEqual(aiNutrients(base), { kcal:350, p:9, c:76, f:1 });
  const food = aiItemToFood(base, 0);
  assert.deepEqual(nutrientsFor(food, 50), { kcal:175, p:4.5, c:38, f:0.5 });
  assert.equal(nutrientsFor(food, 200).kcal, 700);
});
test('salinan label dengan angka lengkap', () => {
  assert.equal(classify(raw,false,'label per sajian 100 g 350 kkal protein 9 g karbo 76 g lemak 1 g').source, 'label');
});
for (const [name, change] of Object.entries({
  'tanpa label':{label:undefined}, 'makro hilang':{label:{...label,p:null}},
  'buram':{confidence:'sedang'}, 'kemasan depan':{source:'estimate'},
  'sajian berbeda':{grams:200}, 'angka berbeda':{label:{...label,kcal:348}},
  'tanpa sumber':{source:undefined}, 'porsi ditebak':{label:{...label,servings:0}},
})) test(name, () => assert.equal(aiNutrients(classify({...raw,...change})).kcal,428));
test('label tidak terbukti dari teks merek',()=>assert.equal(aiNutrients(classify(raw,false,'Beras basmati')).kcal,428));
for (const photo of [true,false]) test('nasi goreng tek tek ' + (photo?'foto':'teks'),()=>{
  const dish = classify({...raw,name:'Nasi goreng tek tek',source:'estimate',label:undefined,
    kcal:545,p:16.1,c:65.7,f:24.2},photo,'Nasi goreng tek tek');
  assert.equal(aiNutrients(dish).kcal,632);
  assert.equal(nutrientsFor(aiItemToFood(dish,0),100).kcal,632);
  assert.equal(addN(aiNutrients(dish),aiNutrients(base)).kcal,982);
});
test('minuman dua sajian dan angka nol',()=>{
  const drink = classify({...raw,unit:'ml',grams:500,kcal:120,p:0,c:30,f:0,
    label:{size:250,servings:2,kcal:60,p:0,c:15,f:0}});
  assert.equal(aiNutrients(drink).kcal,120);
  assert.equal(nutrientsFor(aiItemToFood(drink,0),250).kcal,60);
});
test('per porsi tanpa gram',()=>{
  const serving = classify({...raw,unit:'porsi',grams:1,label:{...label,size:1}});
  assert.equal(nutrientsFor(aiItemToFood(serving,0),1.5).kcal,525);
});
