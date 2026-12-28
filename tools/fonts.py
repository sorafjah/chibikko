# 使い方: python3 tools/fonts.py <node_modules/@fontsource の場所>
# 画面で使う字だけを、分割配布されている書体から集めて assets/*.woff2 にまとめる。文章を変えたら作り直す
import sys, glob, os, tempfile
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = sys.argv[1]
txt = ''.join(open(f, encoding='utf8').read() for f in glob.glob(root + '/src/*.js') + [root + '/index.html'])
need = {ord(c) for c in txt if ord(c) > 126 or c.isprintable()} | set(range(0x3041, 0x30ff)) | set(range(32, 127))
for fam, w, out in [('zen-maru-gothic', 700, 'zenmaru-700'), ('zen-maru-gothic', 900, 'zenmaru-900'), ('biz-udpgothic', 400, 'bizud-400'), ('biz-udpgothic', 700, 'bizud-700')]:
    left, parts, tmp = set(need), [], tempfile.mkdtemp()
    for f in sorted(glob.glob(f'{src}/{fam}/files/*-{w}-normal.woff2')):
        t = TTFont(f); have = set(t.getBestCmap()) & left
        if not have: continue
        left -= have; o = subset.Options(); o.layout_features = []; o.notdef_outline = True; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'vhea', 'vmtx', 'VORG', 'BASE', 'STAT', 'gasp', 'DSIG', 'fpgm', 'prep', 'cvt ']; o.hinting = False
        s = subset.Subsetter(o); s.populate(unicodes=have); s.subset(t); t.flavor = None; p = f'{tmp}/{len(parts)}.ttf'; t.save(p); parts.append(p)
    m = Merger().merge(parts); m.flavor = 'woff2'; m.save(f'{root}/assets/{out}.woff2')
    print(out, len(parts), os.path.getsize(f'{root}/assets/{out}.woff2'), 'ない字:', ''.join(map(chr, sorted(left)))[:60])
