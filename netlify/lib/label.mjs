// Only the server may classify a component as a complete label.
// Keep estimates (including legacy responses) on the existing buffer path.
const fields = ['kcal', 'p', 'c', 'f'];
function transcribed(text, label) {
  const nums = (text.match(/\d+(?:[.,]\d+)?/g) || []).map(v => Number(v.replace(',', '.')));
  return /\b(label|informasi nilai gizi|nutrition facts|takaran saji)\b/i.test(text)
    && /\b(saji(?:an)?|porsi|serving)\b/i.test(text)
    && /kcal|kkal|kalori/i.test(text) && /protein|\bp\b/i.test(text)
    && /karbo|carb|\b[kc]\b/i.test(text) && /lemak|fat|\b[lf]\b/i.test(text)
    && fields.every(k => {
      const i = nums.indexOf(label[k]);
      if (i < 0) return false;
      nums.splice(i, 1);
      return true;
    });
}

export function applyLabel(item, raw, image, text) {
  const l = raw.label;
  if (!l || raw.source !== 'label' || item.confidence !== 'tinggi'
      || !['g','ml','porsi'].includes(raw.unit)
      || !(Number.isFinite(l.size) && l.size > 0 && l.size <= 5000)
      || !(Number.isFinite(l.servings) && l.servings > 0 && l.servings <= 100)
      || (raw.unit === 'porsi' && l.size !== 1)
      || (!image && !transcribed(text, l))
      || !fields.every(k => Number.isFinite(l[k]) && l[k] >= 0 && Number.isFinite(raw[k])
         && Math.abs(l[k] * l.servings - raw[k]) <= 0.051)
      || !Number.isFinite(raw.grams) || Math.abs(raw.grams - l.size * l.servings) > 0.001) {
    return item;
  }
  const result = { ...item, source: 'label', unit: raw.unit, grams: raw.grams,
    servingSize: l.size, servings: l.servings };
  for (const k of fields) result[k] = Number((l[k] * l.servings).toFixed(6));
  return result;
}
