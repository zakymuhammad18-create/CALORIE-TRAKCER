import os
from pathlib import Path
import duckdb,re,json,hashlib,unicodedata,collections
from decimal import Decimal
source='https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_branded_food_csv_2026-10-29.zip'
sha='8083c1ee3d64d34b2ce5339bfca691b5c46cc675e51a938a64cb7c7eb9eab5e5'
with open('branded.zip','rb') as z:assert hashlib.file_digest(z,'sha256').hexdigest()==sha
db=duckdb.connect('stage.db');db.execute("set threads=4; set memory_limit='2600MB'; set preserve_insertion_order=false")
q="""with latest as (select m.*, i.product, i.pub,lpad(gtin,14,'0') as code from merch m join identity_data i using (fid)
  where market in ('US','United States') and regexp_full_match(gtin,'[0-9]{8}|[0-9]{12,14}') and try_cast(pub as date) <= date '2026-10-29'
  qualify row_number() over (partition by lpad(gtin,14,'0') order by pub desc, modified desc, fid desc)=1)
select fid,code,brand,product,kcal,p,c,f,pub from latest join nutrition using(fid)
where ended is null and unit in ('g','grm') and portion>0 and portion<=5000
and length(brand) between 2 and 90 and length(product) between 3 and 140
and not regexp_matches(lower(coalesce(category,'') || ' ' || product),'(dietary supplement|supplements|tobacco|medicine|vitamin tablets|dog food|cat food|infant formula|pet food|capsules|medicated|baby food|breast milk)')
and kcal between 1 and 900 and p between 0 and 100 and c between 0 and 100 and f between 0 and 100 and p+c+f <= 100
and p+c+f > 0 and abs(kcal-4*p-4*c-9*f) <= greatest(20,kcal*0.10)
order by pub desc, fid desc"""
out=Path('public'); out.mkdir(exist_ok=True)
normalize=lambda x:re.sub('[^a-z0-9]+',' ',unicodedata.normalize('NFKD',x).encode('ascii','ignore').decode().lower()).strip()
def identity(b,n):
 b=normalize(b)
 n=re.sub(r'\b(?:\d+[ x]*)?\d+(?:[.,]\d+)?\s*(?:fl\s*)?(?:ounces?|oz|g|grams?|lbs?|pounds?|kg|ml|gal|packs?|ct|count|pk|pieces?|pt|qt|liters?)\b',' ',n.lower())
 n=normalize(n)
 n=re.sub(r'\b(?:each|case of \d+|pack of \d+|boxes?|bags?|bottles?|cans?|jars?|containers?|pouches?|packets?)\b',' ',n)
 n=' '.join(n.replace(b+' ','',1).split()) if n.startswith(b+' ') else ' '.join(n.split())
 return b,n
def valid(code):
 return int(code)>0 and sum(int(v)*(3 if i%2==0 else 1) for i,v in enumerate(code))%10==0
base=json.loads(Path(os.environ.get('TAKARAN_FOODS','../candidate/public/foods.json')).read_text())['items']
seen={identity(x.get('m') or '',x['n']) for x in base}
selected=[]; dates=collections.Counter()
counts=collections.Counter()
for fid,code,b,n,k,p,c,f,pub in db.execute(q).fetchall():
 counts['evaluated']+=1
 if not valid(code):counts['bad_gtin']+=1;continue
 b=' '.join(b.split());n=' '.join(n.split())
 key=identity(b,n)
 if key in seen or not key[0] or not key[1] or key[0] in ('brand','unbranded','unknown','generic','na','none','n a') or not re.search('[a-z]',key[1]):counts['duplicates_or_missing_identity']+=1;continue
 seen.add(key)
 selected.append([fid,code,b,n,k,p,c,f])
 dates[pub]+=1
 if len(selected)==100000:break
print(len(selected),dict(counts),min(dates),max(dates),flush=True)
assert len(selected)==100000
for path in out.glob('usda-??.json'):path.unlink()
files=[];chunk=[];size=2
def writechunk(chunk):
 content=('['+','.join(chunk)+']').encode()
 name='usda-%02d.json'%len(files)
 (out/name).write_bytes(content)
 files.append(dict(name=name,count=len(chunk),sha256=hashlib.sha256(content).hexdigest()))
for row in selected:
 s=json.dumps(row,ensure_ascii=False,separators=(',',':'));length=len(s.encode())+1
 if size+length>850000:writechunk(chunk);chunk=[];size=2
 chunk.append(s);size+=length
if chunk:writechunk(chunk)
metadata=dict(count=len(selected),files=files,source=source,sha256=sha,release='2026-10-29',license='USDA FoodData Central • CC0 1.0 • https://fdc.nal.usda.gov/',market='US',basis='100 g',schema=['fdc_id','gtin14','brand','product','kcal','protein_g','carbohydrate_g','fat_g'],status='USDA published, automatically filtered, not independently lab-tested',earliestPublication=min(dates),latestPublication=max(dates),sourceRevisions=2010212,filters=dict(counts),method='Latest published US revision per normalized GTIN; no discontinued flag; positive gram serving, complete per 100 g energy and macros; checked GTIN checksum, energy/macro plausibility, deduplicated normalized brand and product after removing package-size tokens.')
(out/'usda-index.json').write_text(json.dumps(metadata,indent=2,ensure_ascii=False))
print('Final',len(files),sum(x['count'] for x in files))
