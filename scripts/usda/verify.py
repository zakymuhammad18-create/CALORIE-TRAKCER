"""Run from the folder containing the generated public/ tree."""
import json,hashlib
from pathlib import Path
index=json.loads(Path('public/usda-index.json').read_text())
assert index['basis']=='100 g' and index['market']=='US' and index['count']==100000
allrows=[]
for d in index['files']:
    a=(Path('public')/d['name']).read_bytes()
    assert hashlib.sha256(a).hexdigest()==d['sha256'] and len(a)<900000
    rows=json.loads(a)
    assert len(rows)==d['count']
    allrows.extend(rows)
assert len(allrows)==len(set(x[0] for x in allrows))==len(set(x[1] for x in allrows))==len(set((x[2].casefold(),x[3].casefold()) for x in allrows))==100000
for fid,g,b,n,k,p,c,f in allrows:
    assert len(g)==14 and g.isdigit() and sum(int(x)*[1,3][i%2] for i,x in enumerate(g[::-1]))%10==0 and b.strip() and n.strip()
    assert all(0<=a<=100 for a in [p,c,f]) and 0<k<=900 and 0<p+c+f<=100 and abs(k-4*p-4*c-9*f)<=max(20,k*.10)+1e-7
print('Verified',len(allrows),'distinct FDC IDs, GTINs and brand+product pairs. Payload bytes',sum((Path('public')/f['name']).stat().st_size for f in index['files']))
