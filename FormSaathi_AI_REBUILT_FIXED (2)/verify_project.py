"""Static integrity checks for FormSaathi AI cloud/local files; not an E2E test."""
from pathlib import Path
import json, re, sys
root = Path(__file__).parent
errors = []
html = (root / 'frontend/index.html').read_text(encoding='utf-8')
js = (root / 'frontend/app.js').read_text(encoding='utf-8')
worker = (root / 'worker.js').read_text(encoding='utf-8')
config_text = (root / 'wrangler.jsonc').read_text(encoding='utf-8')
config = json.loads(config_text)
manifest = json.loads((root / 'frontend/manifest.webmanifest').read_text(encoding='utf-8'))
for icon in manifest.get('icons', []):
    icon_path = root / 'frontend' / icon['src'].lstrip('/')
    if not icon_path.exists(): errors.append(f'Manifest icon missing: {icon_path}')
for selector in re.findall(r"\$\('#([A-Za-z0-9_-]+)'\)", js):
    if not re.search(r'id=["\']' + re.escape(selector) + r'["\']', html): errors.append(f'JS selector missing in HTML: #{selector}')
required_frontend = ['index.html', 'style.css', 'app.js', 'favicon.svg', 'favicon.ico', 'manifest.webmanifest', 'privacy.html', 'offline.html', 'sw.js', 'robots.txt', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png']
for rel in required_frontend:
    if not (root / 'frontend' / rel).exists(): errors.append(f'Frontend file missing: {rel}')
if not (root / 'backend/app.py').exists(): errors.append('Original local backend missing')
if not (root / 'backend/Dockerfile').exists() or not (root / 'docker-compose.yml').exists(): errors.append('Local Docker files missing')
if config.get('main') != 'worker.js': errors.append('Wrangler main entry must be worker.js')
if config.get('ai', {}).get('binding') != 'AI': errors.append('Workers AI binding must be named AI')
if '@cf/google/gemma-4-26b-a4b-it' not in worker: errors.append('Worker must use current Gemma 4 model ID')
if '@cf/meta/llama-3.1-8b-instruct' in worker: errors.append('Deprecated Llama 3.1 model ID remains in Worker')
assets = config.get('assets', {})
if assets.get('directory') != './frontend' or assets.get('binding') != 'ASSETS': errors.append('Static asset binding configuration is incorrect')
if not assets.get('run_worker_first'): errors.append('Worker API/SEO routes must run Worker first')
for route in ['/api/health', '/api/chat', '/api/search', '/robots.txt', '/sitemap.xml']:
    if route not in worker: errors.append(f'Worker route text missing: {route}')
if (root / 'frontend/sitemap.xml').exists():
    errors.append('Placeholder/static sitemap should be removed; Worker generates host-specific sitemap')
if 'Local AI' in html: errors.append('Cloud UI still contains local AI wording')
if 'data.demo_mode' in js: errors.append('Frontend references demo mode behavior')
if errors:
    print('STATIC CHECKS FAILED:')
    print('\n'.join('- ' + e for e in errors))
    sys.exit(1)
print('Static integrity checks passed. (No cloud deployment, inference, or live-search test performed.)')
