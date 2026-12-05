"""Create the static release ZIP after node tools/build-catalog.mjs and git add."""
import argparse
import re
import subprocess
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = 'https://yarga.gallery/'
CONSENT_VERSION = '2026-12-05'
PUBLIC_PAGES = {
    'index.html', 'catalog.html', 'about.html', 'business.html', 'designers.html',
    'payment.html', 'delivery.html', 'projects.html', 'requisites.html',
}
REMOVED_ASSETS = {
    f'assets/manrope-{weight}.ttf' for weight in ('regular', 'medium', 'semibold')
}

def publishable(name):
    if name.startswith('assets/'):
        return name not in REMOVED_ASSETS
    if name.startswith('models/'):
        return name.endswith('.html')
    return '/' not in name and Path(name).suffix in {'.html', '.css', '.js'}

def production_html(name, html):
    html = re.sub(r'<meta name="robots" content="noindex,follow" data-preview-only>', '', html)
    if 'rel="canonical"' not in html:
        url = DOMAIN + ('' if name == 'index.html' else name)
        html = html.replace('</head>', f'<link rel="canonical" href="{url}"></head>')
    if name.startswith('models/'):
        # Keep relative URLs in the GitHub Pages build and explicit site URLs here.
        html = html.replace('<base href="../">', '<base href="/">')
        html = re.sub(r'(\b(?:href|src)=")(?![a-z][a-z0-9+.-]*:|/|#)([^"\s]+)', r'\1/\2', html)
    if name in {'personal-data-policy.html', 'personal-data-consent.html'}:
        html = re.sub(r'<!-- preview -->.*?<!-- /preview -->', '', html, flags=re.DOTALL)
        html, blocks = re.subn(r'<!-- live (.*?) /live -->', r'\1', html, flags=re.DOTALL)
        if not blocks:
            raise ValueError(f'В {name} отсутствует текст для рабочего сайта')
    return html

def sitemap(pages):
    urls = ET.Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for page in sorted(pages, key=lambda value: (value != 'index.html', value)):
        node = ET.SubElement(urls, 'url')
        ET.SubElement(node, 'loc').text = DOMAIN + ('' if page == 'index.html' else page)
    return ET.tostring(urls, encoding='utf-8', xml_declaration=True)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    archive_path = parser.parse_args().archive.resolve()
    names = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT, text=True, encoding='utf-8').rstrip('\0').split('\0')
    files = sorted(name for name in names if publishable(name))
    catalog = [name for name in files if name.startswith('catalog-') and name.endswith('.html')]
    models = [name for name in files if name.startswith('models/')]
    if len(catalog) != 6 or not models or any(not (ROOT / name).is_file() for name in files):
        raise SystemExit('Пересоберите каталог и добавьте изменения в Git перед упаковкой')
    missing = (PUBLIC_PAGES | {'lead-config.js','personal-data-policy.html','personal-data-consent.html'}) - set(files)
    if missing:
        raise SystemExit(f'Файлы отсутствуют в Git: {sorted(missing)}')
    archive_path.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(archive_path, 'w', compression=ZIP_DEFLATED, compresslevel=5) as archive:
        for name in files:
            if name.endswith('.html'):
                archive.writestr(name, production_html(name, (ROOT / name).read_text(encoding='utf-8')))
            elif name == 'lead-config.js':
                archive.writestr(name, f"window.YargaLeadConfig = {{ endpoint: '/api/leads.php', consentVersion: '{CONSENT_VERSION}' }};\n")
            else:
                archive.write(ROOT / name, name)
        archive.writestr('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {DOMAIN}sitemap.xml\n')
        archive.writestr('sitemap.xml', sitemap(PUBLIC_PAGES | set(catalog) | set(models)))
    print(f'{archive_path}: {len(catalog)} разделов, {len(models)} моделей, {archive_path.stat().st_size/1048576:.1f} МБ')

if __name__ == '__main__':
    main()
