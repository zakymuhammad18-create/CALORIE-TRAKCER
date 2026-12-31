"""Run after verify.py. Copy resulting catalog/ to public/catalog/ in the application."""
from pathlib import Path
import gzip,json,hashlib
p=Path('public')
d=Path('catalog')
d.mkdir(exist_ok=True)
m=json.loads((p/'usda-index.json').read_text())
for f in m['files']:
    data=(p/f['name']).read_bytes()
    assert hashlib.sha256(data).hexdigest()==f['sha256']
    f['name']+='.bin'
    (d/f['name']).write_bytes(gzip.compress(data,mtime=0))
m['encoding']='gzip, digest of decompressed JSON'
(d/'index.json').write_text(json.dumps(m))
