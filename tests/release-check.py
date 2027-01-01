from pathlib import Path
import hashlib, json, re, xml.etree.ElementTree as ET
from html.parser import HTMLParser
root=Path(__file__).resolve().parents[1]
web=root/'website'
class Assets(HTMLParser):
    def __init__(self): super().__init__(); self.paths=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag in ('script','img','link'):
            v=a.get('src') or a.get('href') or ''
            if v.startswith('/') and not v.startswith('//'): self.paths.append(v.lstrip('/').split('?')[0])
p=Assets(); p.feed((web/'index.html').read_text());
for name in p.paths: assert (web/name).is_file(), name
sw=(web/'sw.js').read_text(); entries=json.loads(re.search(r'workbox\.precacheAndRoute\((\[.*?\])',sw,re.S).group(1))
assert len(entries)==len({e['url'] for e in entries}), 'Duplicate cache entries'
for e in entries:
    f=web/e['url']; assert f.is_file(), f
    if e.get('revision'): assert hashlib.md5(f.read_bytes()).hexdigest()==e['revision'], f'Stale revision: {f}'
for f in (web/'plus').iterdir(): assert f.relative_to(web).as_posix() in {e['url'] for e in entries}, f
xml=list((root/'android').rglob('*.xml'))
for f in xml: ET.parse(f)
manifest=json.loads((web/'manifest.webmanifest').read_text())
for icon in manifest['icons']: assert (web/icon['src'].lstrip('/')).is_file(), icon
print(f'Release checks passed: {len(entries)} unique cached assets, {len(p.paths)} HTML references, {len(xml)} XML files, PWA icons.')
