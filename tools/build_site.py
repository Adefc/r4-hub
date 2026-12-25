import json, csv, io, os, re, shutil, sys
SRC = '/home/user/export'
ASSETS = os.path.join(SRC, 'assets')
DST = sys.argv[1]
MAP = {'racing': 'racing-apple', 'google': 'google-review', 'financing': 'financing', 'operator': 'operator', 'bolttech': 'bolttech'}
for src, dst in MAP.items():
    s = os.path.join(SRC, src); d = os.path.join(DST, dst)
    if os.path.isdir(d): shutil.rmtree(d)
    os.makedirs(os.path.join(d, 'data'))
    dash = {}
    for line in open(os.path.join(s, 'dash.jsonl')):
        o = json.loads(line); dash[o['id']] = o['data']
    sets = json.load(open(os.path.join(s, 'datasets.json')))
    cfg = {'title': dash.get('meta', {}).get('title', dst), 'params': dash.get('params', {}), 'datasets': {}}
    for k, v in sets.items():
        cfg['datasets'][k] = {'file': v['source']['name'], 'format': v['source']['format'], 'title': v.get('title'),
                              'updated': (v.get('updated') or {}).get('at')}
    json.dump(cfg, open(os.path.join(d, 'datasets.json'), 'w'), ensure_ascii=False, indent=1)
    for f in os.listdir(os.path.join(s, 'files')):
        txt = open(os.path.join(s, 'files', f), encoding='utf-8').read()
        for bid in set(re.findall(r'/_blob/([0-9a-f]{32})', txt)):
            a = [x for x in os.listdir(ASSETS) if x.startswith(bid + '.')][0]
            os.makedirs(os.path.join(d, 'assets'), exist_ok=True)
            shutil.copy(os.path.join(ASSETS, a), os.path.join(d, 'assets', a))
            txt = txt.replace('/_blob/' + bid, 'assets/' + a)
        open(os.path.join(d, 'page.html' if f == 'index.html' else f), 'w', encoding='utf-8').write(txt)
    for f in os.listdir(os.path.join(s, 'data')):
        p = os.path.join(s, 'data', f); q = os.path.join(d, 'data', f)
        if f.endswith('.json'):
            j = json.load(open(p))
            if isinstance(j, dict) and 'meta' in j: j['meta'] = []
            json.dump(j, open(q, 'w'), ensure_ascii=False, separators=(',', ':'))
        else:
            shutil.copy(p, q)
    title = cfg['title'].replace('&', '&amp;').replace('<', '&lt;')
    open(os.path.join(d, 'index.html'), 'w').write(f'''<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="theme-color" content="#0d1117">
<link rel="icon" href="../favicon.svg">
<link rel="stylesheet" href="../dash/base.css">
<script src="../dash/d3.min.js"></script>
<script src="../dash/dash.js"></script>
</head>
<body>
<div id="dash-loading">Memuat dashboard…</div>
<div id="dash-root"></div>
<a class="dash-back" href="../">← Menu</a>
<script>DashBoot({{base: './'}});</script>
</body>
</html>
''')
    print(dst, sorted(os.listdir(d)))
