"""Reuse the shared Sr. Lhama widget on the standalone winter campaign page."""

from pathlib import Path
import sys


def build(target):
    prefix = '/* OCT Sr. Lhama — customer sales chat, isolated from checkout and pricing. */'
    suffix = '/* Google Customer Reviews / Store Widget - OCT */'
    stylesheet = '/* Sr. Lhama chat — original OCT support center, full screen on small devices. */'
    site_js = Path('js/site.js').read_text(encoding='utf-8')
    site_css = Path('css/site.css').read_text(encoding='utf-8')
    source = site_js[site_js.index(prefix):site_js.index(suffix)].rstrip()
    styles = site_css[site_css.index(stylesheet):].rstrip()
    if 'oct-llama-widget' not in source or 'oct-llama-launcher' not in styles:
        raise ValueError('Shared Sr. Lhama widget entry points are missing')
    target = Path(target)
    (target / 'winter-chat.js').write_text(source + '\n', encoding='utf-8')
    (target / 'winter-chat.css').write_text(styles + '\n', encoding='utf-8')


if __name__ == '__main__':
    build(sys.argv[1])
