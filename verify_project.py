"""Offline static integrity checks for FormSaathi AI; not an end-to-end test."""
from pathlib import Path
import json, re, sys
root=Path(__file__).parent
errors=[]
html=(root/'frontend/index.html').read_text(encoding='utf-8')
js=(root/'frontend/app.js').read_text(encoding='utf-8')
manifest=json.loads((root/'frontend/manifest.webmanifest').read_text(encoding='utf-8'))
for icon in manifest.get('icons',[]):
    p=root/'frontend'/icon['src'].lstrip('/')
    if not p.exists(): errors.append(f'Manifest icon missing: {p}')
for id in re.findall(r"\$\('#([A-Za-z0-9_-]+)'\)",js):
    if not re.search(r'id=["\']'+re.escape(id)+r'["\']',html): errors.append(f'JS selector missing in HTML: #{id}')
for path in ['/','/index.html','/style.css','/app.js','/favicon.svg','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png','/privacy.html','/offline.html']:
    file=root/'frontend'/path.lstrip('/')
    if not file.exists(): errors.append(f'Offline shell file missing: {path}')
if 'data.demo_mode' in js or 'demo answer' in html.lower(): errors.append('Possible demo language found in frontend')
if not (root/'backend/app.py').exists(): errors.append('Backend file missing')
if errors:
    print('STATIC CHECKS FAILED:')
    print('\n'.join('- '+e for e in errors));sys.exit(1)
print('Static integrity checks passed. (No Docker/runtime/API test performed.)')
