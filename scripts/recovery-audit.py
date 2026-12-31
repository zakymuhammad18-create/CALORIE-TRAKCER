import json,gzip,hashlib,re,collections
a=json.load(open('public/foods.json'))['items']
b=[]
for part in json.load(open('public/catalog/index.json'))['files']:
 data=gzip.open('public/catalog/'+part['name'],'rb').read()
 assert hashlib.sha256(data).hexdigest()==part['sha256']
 b.extend(json.loads(data))
def norm(s):return re.sub(r'[^\w]+',' ',s.lower()).strip()
def key(x):return (norm(x.get('m','')),norm(x['n']),x['b'],x.get('sg'),x.get('sl'))
print('legacy rows, distinct id, distinct proxy key, duplicate excess, merchant keys, incomplete, conf',len(a),len(set(x['id'] for x in a)),len(set(map(key,a))),len(a)-len(set(map(key,a))),len(set(key(x) for x in a if x.get('m'))),sum(any(x.get(y)==None for y in ['kcal','p','c','f']) for x in a),collections.Counter(x.get('conf') for x in a))
print('US rows, FDC IDs, GTIN, brand+name, incomplete',len(b),len(set(x[0] for x in b)),len(set(x[1] for x in b)),len(set((norm(x[2]),norm(x[3])) for x in b)),sum(None in x[4:] for x in b))
