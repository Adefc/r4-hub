#!/usr/bin/env python3
"""AR & SOB% Aksesori harian untuk kartu kalender menu (coverage TSH Ade Fajri, 11 store iBox Bali).

  python3 -I tools/build_acc.py OUT.json [--stores PETA.json[,PETA_2027-01.json]] [--seed OLD.json] SLS-007_hari1.tsv [SLS-007_hari2.tsv ...]

--stores (sejak 31 Des, filter TSH & territory menu Aksesoris): semua store R4 dari PETA.json
  ({"tsh": {nama TSH: [territory, LOB, "kode kode ..."]}}), bukan cuma 11 store Ade; ikut ditulis OUT_stores.json
  {rows: [{code, name, ter, lob, tsh}]}. Dipakai untuk acc/data/acc_r4*.json (file SLS-007 semua org).
  Beberapa peta dipisah koma: peta dengan "from" (YYYY-MM-DD) berlaku untuk baris mulai tanggal itu (STO baru per periode),
  peta tanpa "from" untuk tanggal sebelumnya; OUT_stores.json ambil TSH/territory dari peta terbaru yang memuat store itu.

OUT = {"rows": [{date, code, acc_q, acc_v, dev, omset}], "meta": []}, nilai excl. tax (permintaan Adee 26 Des,
sama dengan tabel review hariannya). Masukan: SLS-007 (TSV, kolom total_nett_amount_exc_tax) atau ledger operator
(CSV, boleh .gz, tanpa kolom excl.: dipakai with_tax / 1,11; dicek 17-19 Des, semua baris 11 store ini PPN 11%).
--seed: hasil run sebelumnya (salinan TERBUKA); hari yang ada di file SLS-007 menimpa hari yang sama di seed.
Kategori dari kode item_group (4 huruf awal) + item_group_desc:
  device  = ET01 Smartphone, ET03 Tablet, ET05 Laptop/Mac (tanpa unit demo)
  aksesori= ET02..ET16 selain device, ET10 RepCont (TecPro/ACPP),
            True Wireless-Aple & Headphone-Aple (AirPods), Smart Watch-Aple (Apple Watch); Com-Soft (Microsoft Office) ikut acc sejak 2 Jan 2027 (Adee)
  omset   = semua baris store itu.
  Ikut ditulis di folder OUT (menu Aksesoris, sejak 30 Des 2026; seed = file bernama sama di folder --seed):
    OUT_ero.json  {rows: [{date, code, ero, acc_q, acc_v, dev, omset}]}  per ERO (kolom sales_name)
    OUT_mix.json  {rows: [{date, code, cat, brand, q, v}]}  aksesori per kategori (dari item_group_desc) & brand
    OUT_trx.json  {rows: [{date, code, ero, trx, td, dvo, ao, d12, d3, dva, vo, gold, accd, devq, dvo_v, gold_v}]}  per struk (pos_number):
                  trx = struk, td = struk berisi iPhone/iPad/Mac, dvo = device saja, ao = acc tanpa device, d12/d3 = device + 1-2 / >2 acc
                  (dengan atau tanpa VAS), dva = device + VAS tanpa acc, vo = VAS tanpa device & acc, gold = device + acc + VAS,
                  accd/devq = qty acc & device di struk device, dvo_v/gold_v = nilai struk device saja / golden. VAS = TecPro + operator (ET18).
                  ERO struk = sales_name baris bernilai terbesar.
    OUT_sku.json  {rows: [{date, code, cat, sku, q, v}]}  aksesori per SKU (article_description)
    OUT_model.json {rows: [{date, code, model, ip, trx, case, tg, chg, pb}]}  per model iPhone: ip = qty iPhone, trx = struk,
                  case/tg/chg/pb = qty acc kategori itu di struk yang sama (struk dengan >1 model: acc ke model terbanyak)
    OUT_type.json {rows: [{date, code, type, dev, acc, accv, trx, trxa}]}  AR Acc per tipe device (sejak 31 Des): acc di struk ikut tipe
                  device terbanyak di struk itu (iPhone/iPad/Mac, non-Apple = 'HP lain'/'Tablet lain'/'Laptop lain'), struk tanpa device = 'Tanpa device';
                  dev = qty tipe itu, trx/trxa = struk tipe itu / yang berisi acc. Jumlah acc & dev semua tipe = acc_q & dev store.
    OUT_pair.json {rows: [{date, code, a, b, n}]}  pasangan barang dalam satu struk (kategori acc + iPhone/iPad/Mac/AirPods/Apple Watch),
                  n = jumlah struk berisi keduanya
  tp = qty semua TecPro/Samsung Care Plus, op = qty kartu operator (ET18 tanpa E-Voucher); AR VAS menu Review = (tp + op) / dev (sejak 1 Jan 2027).
  t12/t24/t36 = qty TecPro (brand Tecprotec / Samsung Care Plus) per durasi, aturan dur() sama dengan Bolttech
  (mix 24 bulan = t24 / (t12+t24+t36)).
"""
import csv, gzip, json, re, sys

# shortcut: daftar 11 store Ade ditulis tetap; ubah bila STO berubah.
STORES = {'X008', 'X009', 'X061', 'X103', 'X109', 'X113', 'X130', 'X136', 'X140', 'X162', 'X181'}
SITE = {}  # kode store -> site_desc dari file yang dibaca
PER = []  # [(from, set kode)] urut tanggal, dari --stores; kosong = STORES untuk semua tanggal


def allowed(code, d):
    """Store ikut dihitung di tanggal d menurut peta STO yang berlaku saat itu."""
    s = [c for f, c in PER if f <= d]
    return not PER or code in (s[-1] if s else PER[0][1])
DEVICE = {'ET01', 'ET03', 'ET05'}
NOT_ACC = ('True Wireless-Aple', 'Headphone-Aple', 'Smart Watch-Aple')


def dur(desc):  # sama dengan update_day.py channel Bolttech
    d = (desc or '').upper()
    if 'EXTENDED WARRANTY' in d: return None
    m = re.search(r'ADLD(\d+)', d)
    if m: return int(m.group(1))
    m = re.search(r'(\d)\s*YR', d)
    if m: return 12 * int(m.group(1))
    m = re.search(r'(\d+)\s*(BLN|BULAN|MONTH)', d)
    return int(m.group(1)) if m else 12


CATS = [('Tempered glass', ('Skin', 'Skn')), ('Charger', ('Chrgr',)), ('Kabel & adaptor', ('Cable', 'Adptr')), ('Powerbank', ('Pwrbnk',)),
        ('Case & cover', ('Cas&Cov', 'Sleeve', 'Case')), ('Audio', ('Earphone', 'Audio', 'AUDIO', 'Speaker', 'Wireless', 'Headphone')),
        ('DJI', ('DJI',)), ('Keyboard, mouse & periferal', ('Mous', 'Prphal')), ('Strap', ('Straps',)), ('Storage', ('Storage',))]


def cat(desc, art=''):
    a = art.upper()
    if desc in ('Mobile Accessories', 'Tablet Accessories'):  # grup campuran: pakai nama artikel
        if 'BANK' in a: return 'Powerbank'
        if 'CABLE' in a: return 'Kabel & adaptor'
        if any(k in a for k in ('GAN', 'ADAPTOR', 'WIRELESS', 'CHARG', 'CPD')): return 'Charger'
        if any(k in a for k in ('FOLIO', 'COMBO TOUCH', 'CASE')): return 'Case & cover'
    for name, keys in CATS:
        if any(k in desc for k in keys): return name
    return 'Lainnya'


PEN = ('ip', 'ap', 'aw', 'mac', 'ipad', 'c_ori', 'c_oth', 'pb', 'tg', 'ap_case', 'aw_band', 'aw_case', 'm_slv', 'm_mct', 'm_hub', 'm_case', 'm_tg',
       'i_pen', 'i_kyb', 'i_case', 'i_tg', 'mhl', 'hk', 'jbl', 'dji_q', 'dji_v')


# Store non-iBox (Erafone, SES, dll) juga jual device & acc merek lain: kolom penetrasi hanya untuk device Apple dan acc yang jelas untuk device itu
APL = {'ip': r'IPHONE|\bIP ?\d', 'mac': r'MACBOOK|\bMB ?(AIR|PRO)|\bMAC\b|IMAC', 'ipad': r'IPAD', 'aw': r'\bAW\b|APPLE WATCH|\bAPP WATCH'}
FAM = {'ip': 'ip', 'c_ori': 'ip', 'c_oth': 'ip', 'tg': 'ip', 'mac': 'mac', 'm_slv': 'mac', 'm_mct': 'mac', 'm_hub': 'mac', 'm_case': 'mac', 'm_tg': 'mac',
       'ipad': 'ipad', 'i_pen': 'ipad', 'i_kyb': 'ipad', 'i_case': 'ipad', 'i_tg': 'ipad', 'aw_band': 'aw', 'aw_case': 'aw'}


def pen(group, desc, art, brand, ibox=True):
    """pen_() untuk store iBox; store lain: kolom device/acc Apple hanya bila item group -Aple atau nama artikel menyebut device itu."""
    k = pen_(group, desc, art, brand)
    if ibox or k not in FAM: return k
    return k if desc.endswith(('-Aple', '-Apple')) or re.search(APL[FAM[k]], art.upper()) else None


def pen_(group, desc, art, brand):
    """Kolom tabel Penetrasi Acc (contoh Adee 30 Des) untuk satu baris -> nama kolom atau None. Unit demo tidak dihitung."""
    a, b = art.upper(), brand.upper()
    if 'DEMO' in a: return None
    if group == 'ET01': return 'ip'
    if group == 'ET03': return 'ipad'
    if group == 'ET05': return 'mac'
    if desc == 'True Wireless-Aple': return 'ap'
    if desc == 'Smart Watch-Aple': return None if 'CHARGER' in a else 'aw'
    if b == 'MARSHALL': return 'mhl'
    if b == 'HARMAN KARDON': return 'hk'
    if b == 'JBL': return 'jbl'
    if 'DJI' in desc or b == 'DJI': return 'dji_q'
    if 'Cas&Cov' in desc and 'AIRPOD' in a: return 'ap_case'
    if 'Cas&Cov' in desc and re.search(r'\bAW\b|WATCH', a): return 'aw_case'
    if desc.startswith('Wear-Straps'): return 'aw_band'
    if desc == 'Mobile-Cas&Cov-Aple': return 'c_ori'
    if desc.startswith('Mobile-Cas&Cov'): return 'c_oth'
    if 'Pwrbnk' in desc or (desc == 'Mobile Accessories' and 'BANK' in a): return 'pb'
    if desc.startswith('Mobile-Skin'): return 'tg'
    if 'SLEEVE' in a: return 'm_slv'
    if desc == 'ComMous-Keyrd-Aple': return 'm_mct'
    if desc == 'Com-Chrgr-Aple' or desc.startswith('Com-Prphal') or desc == 'ComCable-Adptr-Oth' or 'MAGSAFE 3' in a: return 'm_hub'
    if desc.startswith('CompLaptp-Case'): return 'm_case'
    if desc.startswith('Computer Acc-Skn'): return 'm_tg'
    if 'PENCIL' in a: return 'i_pen'
    if ('KEYBOARD' in a and 'IPAD' in a) or 'COMBO TOUCH' in a: return 'i_kyb'
    if desc.startswith('Tablet-Cas&Cov') or 'FOLIO' in a: return 'i_case'
    if desc.startswith('Tablet-Skin'): return 'i_tg'
    return None


def dji_line(art):
    """Lini produk DJI dari nama artikel (permintaan Adee 30 Des); dipakai sebagai 'brand' di kategori DJI."""
    a = art.upper()
    if 'POCKET' in a: return 'DJI Osmo Pocket'
    if 'ACTION' in a: return 'DJI Osmo Action'
    if 'OSMO MOBILE' in a or 'GIMBAL' in a or ' RS ' in a: return 'DJI Osmo Mobile & gimbal'
    if 'MIC' in a: return 'DJI Mic'
    if any(k in a for k in ('DRONE', 'MINI', 'AIR', 'AVATA', 'FLIP', 'NEO', 'MAVIC', 'FLY MORE')): return 'DJI Drone'
    return 'DJI lainnya'


def model(art):
    """'IPHONE 18 PRO MAX 256GB BURGUNDY' -> 'iPhone 18 Pro Max'."""
    m = re.search(r'(IPHONE.*?)\s+\d+\s*(GB|TB)', art.upper())  # 'PO IPHONE DUO 256GB', 'APPLE IPHONE 17 PRO 256GB' juga
    w = (m.group(1) if m else art.upper()[:20]).split()
    return ' '.join('iPhone' if x == 'IPHONE' else x.title() if x.isalpha() else x if x.isdigit() else x.lower() for x in w)


def item(group, desc, art, k):
    """Barang untuk analisis pasangan dalam satu struk."""
    g = group[:4]
    if k == 'dev': return {'ET01': 'iPhone', 'ET03': 'iPad', 'ET05': 'Mac'}.get(g)
    if desc == 'True Wireless-Aple' and 'DEMO' not in art.upper(): return 'AirPods'
    if desc == 'Smart Watch-Aple' and 'CHARGER' not in art.upper(): return 'Apple Watch'
    if k == 'acc': return cat(desc, art)
    return None


def kind(code, desc, art):
    if code in DEVICE:
        return None if 'DEMO' in (desc + art).upper() else 'dev'
    if code.startswith('ET') and code[2:4].isdigit() and 2 <= int(code[2:4]) <= 16 and code != 'ET10' and not desc.startswith(NOT_ACC):
        return 'acc'
    return None


def iso(d):
    """'11/1/2026' (file histori SLS-007, M/D/YYYY) -> '2026-11-01'; tanggal ISO dibiarkan."""
    d = (d or '').strip()
    if '/' in d:
        m, dd, y = d.split('/')[:3]
        return '%04d-%02d-%02d' % (int(y[:4]), int(m), int(dd))
    return d[:10]


def read(path):
    """-> (per store, per ERO, per kategori & brand), kunci diawali (tanggal, store)."""
    op = gzip.open if path.endswith('.gz') else open
    lines = op(path, 'rt', encoding='utf-8', errors='replace').read().splitlines()
    start = next(i for i, l in enumerate(lines) if l.startswith('sales_org'))
    out, ero, mix, pos, sku = {}, {}, {}, {}, {}
    for r in csv.DictReader(lines[start:], delimiter='\t' if '\t' in lines[start] else ','):
        code = (r.get('site_code') or '').strip()
        if code not in STORES:
            continue
        SITE[code] = (r.get('site_desc') or '').strip() or SITE.get(code, code)
        try:
            q = float(r.get('quantity') or 0)
            v = float(r['total_nett_amount_exc_tax'] or 0) if 'total_nett_amount_exc_tax' in r else float(r.get('total_nett_amount_with_tax') or 0) / 1.11
        except ValueError:
            continue
        d = iso(r['order_date'])
        if not allowed(code, d):
            continue
        o = out.setdefault((d, code), dict({'date': d, 'code': code, 'acc_q': 0, 'acc_v': 0, 'dev': 0, 'omset': 0, 't12': 0, 't24': 0, 't36': 0, 'tp': 0, 'op': 0}, **{k: 0 for k in PEN}))
        pk = pen((r.get('item_group') or '')[:4], (r.get('item_group_desc') or '').strip(), r.get('article_description') or '', r.get('brand_name') or '', code.startswith('X'))
        if pk:
            o[pk] += q
            if pk == 'dji_q': o['dji_v'] += v
        name = (r.get('sales_name') or '').strip() or '(tanpa nama)'
        e = ero.setdefault((d, code, name), {'date': d, 'code': code, 'ero': name, 'acc_q': 0, 'acc_v': 0, 'dev': 0, 'omset': 0})
        o['omset'] += v; e['omset'] += v
        t = pos.setdefault((d, code, (r.get('pos_number') or '').strip()), {'ero': {}, 'dev': 0, 'acc': 0, 'vas': 0, 'v': 0, 'models': {}, 'cats': {}, 'items': set(), 'types': {}, 'accv': 0})
        t['v'] += v; t['ero'][name] = t['ero'].get(name, 0) + v
        if (r.get('item_group') or '')[:4] in ('ET10', 'ET18'): t['vas'] += q
        if (r.get('item_group') or '')[:4] == 'ET18' and not (r.get('item_group_desc') or '').startswith('E-Voucher'): o['op'] += q
        if (r.get('brand_name') or '').strip() in ('Tecprotec', 'Samsung Care Plus'):
            o['tp'] += q
            du = dur(r.get('article_description'))
            if du in (12, 24, 36): o['t%d' % du] += q
            continue
        desc = (r.get('item_group_desc') or '').strip()
        k = kind((r.get('item_group') or '')[:4], desc, r.get('article_description') or '')
        art = r.get('article_description') or ''
        if q > 0:
            it = item(r.get('item_group') or '', desc, art, k)
            if it: t['items'].add(it)
        if k == 'dev':
            o['dev'] += q; e['dev'] += q; t['dev'] += q
            ty = dtype((r.get('item_group') or '')[:4], r.get('brand_name') or ''); t['types'][ty] = t['types'].get(ty, 0) + q
            if (r.get('item_group') or '')[:4] == 'ET01' and 'IPHONE' in art.upper(): mo = model(art); t['models'][mo] = t['models'].get(mo, 0) + q  # per model iPhone saja (store Erafone jual Android)
        elif k == 'acc':
            o['acc_q'] += q; o['acc_v'] += v; e['acc_q'] += q; e['acc_v'] += v; t['acc'] += q; t['accv'] += v
            b = (r.get('brand_name') or '').strip() or 'Lainnya'
            c = cat(desc, r.get('article_description') or '')
            if c == 'DJI': b = dji_line(r.get('article_description') or '')
            m = mix.setdefault((d, code, c, b), {'date': d, 'code': code, 'cat': c, 'brand': b, 'q': 0, 'v': 0})
            m['q'] += q; m['v'] += v
            ck = {'c_ori': 'case', 'c_oth': 'case', 'tg': 'tg', 'pb': 'pb'}.get(pk) or ('chg' if desc.startswith('Mobile-Chrgr') or (c == 'Charger' and desc == 'Mobile Accessories') else None)
            if ck: t['cats'][ck] = t['cats'].get(ck, 0) + q  # acc iPhone untuk penetrasi per model
            a = (r.get('article_description') or '').strip()
            u = sku.setdefault((d, code, c, a), {'date': d, 'code': code, 'cat': c, 'sku': a, 'q': 0, 'v': 0})
            u['q'] += q; u['v'] += v
    mod, pair = {}, {}
    for (d, code, _), t in pos.items():
        if t['models']:
            mo = max(t['models'], key=t['models'].get)
            x = mod.setdefault((d, code, mo), {'date': d, 'code': code, 'model': mo, 'ip': 0, 'trx': 0, 'case': 0, 'tg': 0, 'chg': 0, 'pb': 0})
            x['trx'] += 1; x['ip'] += sum(t['models'].values())
            for kk, qq in t['cats'].items(): x[kk] += qq
        its = sorted(t['items'])
        for i in range(len(its)):
            for j in range(i + 1, len(its)):
                y = pair.setdefault((d, code, its[i], its[j]), {'date': d, 'code': code, 'a': its[i], 'b': its[j], 'n': 0}); y['n'] += 1
    return out, ero, mix, trx_rows(pos), sku, mod, pair, type_rows(pos)


def dtype(group, brand):
    apple = brand.strip().upper() == 'APPLE'
    return {'ET01': ('iPhone', 'HP lain'), 'ET03': ('iPad', 'Tablet lain'), 'ET05': ('Mac', 'Laptop lain')}[group][0 if apple else 1]


def type_rows(pos):
    res = {}
    for (d, code, _), t in pos.items():
        tys = {k: q for k, q in t['types'].items() if q}
        if not tys and not t['acc']: continue
        top = max(tys, key=tys.get) if tys and t['dev'] > 0 else 'Tanpa device'
        for ty in set(tys) | {top}:
            o = res.setdefault((d, code, ty), {'date': d, 'code': code, 'type': ty, 'dev': 0, 'acc': 0, 'accv': 0, 'trx': 0, 'trxa': 0})
            o['dev'] += tys.get(ty, 0)
            if ty == top: o['acc'] += t['acc']; o['accv'] += t['accv']; o['trx'] += 1; o['trxa'] += t['acc'] > 0
    return res


TRX = ('trx', 'td', 'dvo', 'ao', 'd12', 'd3', 'dva', 'vo', 'gold', 'accd', 'devq', 'dvo_v', 'gold_v')


def trx_rows(pos):
    res = {}
    for (d, code, _), t in pos.items():
        name = max(t['ero'], key=t['ero'].get)
        o = res.setdefault((d, code, name), dict({'date': d, 'code': code, 'ero': name}, **{k: 0 for k in TRX}))
        D, A, V = t['dev'] > 0, t['acc'], t['vas'] > 0
        o['trx'] += 1
        if D:
            o['td'] += 1; o['accd'] += max(A, 0); o['devq'] += t['dev']
            if A <= 0 and not V: o['dvo'] += 1; o['dvo_v'] += t['v']
            elif A <= 0: o['dva'] += 1
            else:
                o['d12' if A <= 2 else 'd3'] += 1
                if V: o['gold'] += 1; o['gold_v'] += t['v']
        elif A > 0: o['ao'] += 1
        elif V: o['vo'] += 1
    return res


def merge(old, day):
    for d in {k[0] for k in day}:  # file menimpa seluruh hari itu
        old = {k: v for k, v in old.items() if k[0] != d}
    old.update(day)
    return old


def save(path, rows, keys):
    res = sorted(({k: (round(v) if isinstance(v, float) else v) for k, v in r.items()} for r in rows.values()), key=lambda r: tuple(r[k] for k in keys))
    json.dump({'rows': res, 'meta': []}, open(path, 'w'), separators=(',', ':'))
    return res


def main(a):
    out = a.pop(0)
    side = lambda base, sfx: base[:-5] + sfx + '.json' if base.endswith('.json') else base + sfx
    KEYS = {'': ('date', 'code'), '_ero': ('date', 'code', 'ero'), '_mix': ('date', 'code', 'cat', 'brand'), '_trx': ('date', 'code', 'ero'), '_sku': ('date', 'code', 'cat', 'sku'), '_model': ('date', 'code', 'model'), '_pair': ('date', 'code', 'a', 'b'), '_type': ('date', 'code', 'type')}
    sets = {sfx: {} for sfx in KEYS}
    peta = None
    if a and a[0] == '--stores':
        a.pop(0); maps = sorted((json.load(open(f)) for f in a.pop(0).split(',')), key=lambda m: m.get('from', ''))
        PER[:] = [(m.get('from', ''), {c for v in m['tsh'].values() for c in v[2].split()}) for m in maps]
        peta = {}  # kode -> (tsh, territory, lob) dari peta terbaru yang memuat store itu
        for m in maps:
            for c, nm in m.get('names', {}).items(): SITE.setdefault(c, nm)  # nama STO, ditimpa site_desc file penjualan
            for t, v in m['tsh'].items():
                for c in v[2].split(): peta[c] = (t, v[0], v[1])
        STORES.clear(); STORES.update(peta)
    if a and a[0] == '--seed':
        a.pop(0); seed = a.pop(0)
        for sfx, ks in KEYS.items():
            try: sets[sfx] = {tuple(r[k] for k in ks): r for r in json.load(open(side(seed, sfx)))['rows']}
            except FileNotFoundError: pass  # seed lama tanpa file _ero/_mix: hari yang tidak ada di file baru jadi kosong
    for f in a:
        for sfx, day in zip(KEYS, read(f)):
            sets[sfx] = merge(sets[sfx], day)
    for sfx, ks in KEYS.items():
        res = save(side(out, sfx), sets[sfx], ks)
        print(side(out, sfx), 'hari:', len({r['date'] for r in res}), 'baris:', len(res))
    if peta:
        rows = [{'code': c, 'name': SITE.get(c, c), 'ter': v[1], 'lob': v[2], 'tsh': v[0]} for c, v in peta.items()]
        json.dump({'rows': rows, 'meta': []}, open(side(out, '_stores'), 'w'), separators=(',', ':'))
        print(side(out, '_stores'), 'store:', len(rows))


if __name__ == '__main__':
    assert kind('ET02', 'Mobile-Skin-Lamina', '') == 'acc' and kind('ET09', 'True Wireless-Aple', '') is None
    assert kind('ET07', 'Smart Watch-Aple', '') is None and kind('ET05', 'Laptop-Aple', 'MB AIR') == 'dev'
    assert dur('PR3-ADLD24-APPLE-06') == 24 and dur('ACS-TECPRO-2YR-7999K-20P') == 24 and dur('ACS-TECPRO-1YR-2599K') == 12
    assert cat('Mobile-Skin-Lamina') == 'Tempered glass' and cat('Mobile-Pwrbnk-IT') == 'Powerbank' and cat('Speaker-Mhl') == 'Audio' and cat('CamVid-Act-Cam-DJI') == 'DJI'
    assert cat('Mobile-Chrgr-Aple') == 'Charger' and cat('ComCable-Adptr-Aple') == 'Kabel & adaptor' and cat('Mobile Accessories', 'ACM MAGBANK MW10') == 'Powerbank' and cat('Mobile-Storage-Oth') == 'Storage'
    assert pen('ET02', 'Mobile Accessories', 'ACM MAGBANK MW10 MAG.WIRELESS P.BANK BLK', 'ACMIC') == 'pb' and pen('ET02', 'Mobile-Cas&Cov-Oth', 'UNQ CLYDE AIRPODS PRO 3 PINK', 'UNIQ') == 'ap_case'
    assert pen('ET01', 'Smartphone-Smsng', 'SAMSUNG GALAXY A57', 'SAMSUNG', False) is None and pen('ET01', 'Smartphone-Aple', 'IPHONE 17 256GB', 'APPLE', False) == 'ip'
    assert pen('ET02', 'Mobile-Skin-Lamina', 'LMA NEOFLEX FLEXGUARD FILM - CLR', 'Lamina', False) is None and pen('ET02', 'Mobile-Skin-Lamina', 'LMA TEMPERED GLASS IPHONE 15 + APP', 'Lamina', False) == 'tg'
    assert pen('ET07', 'Wear-Straps-Smsng', 'SAM WATCH9 METAL BAND', 'SAMSUNG', False) is None and pen('ET02', 'Mobile-Cas&Cov-Oth', 'ACM CASE IP18 PM UNION GREY', 'ACMIC', False) == 'c_oth'
    assert pen('ET07', 'Smart Watch-Aple', 'APP APPLE WATCH MAG FAST CHARGER USBC 1M', 'APPLE') is None and pen('ET09', 'Speaker-Mhl', 'x', 'Marshall') == 'mhl' and pen('ET01', 'Smartphone-Aple', 'IPHONE DEMO', 'APPLE') is None
    _t = trx_rows({('d', 'X', '1'): {'ero': {'A': 5, 'B': 9}, 'dev': 1, 'acc': 3, 'vas': 1, 'v': 9}, ('d', 'X', '2'): {'ero': {'B': 1}, 'dev': 1, 'acc': 0, 'vas': 0, 'v': 1}})
    assert _t[('d', 'X', 'B')]['gold'] == 1 and _t[('d', 'X', 'B')]['d3'] == 1 and _t[('d', 'X', 'B')]['dvo'] == 1 and _t[('d', 'X', 'B')]['td'] == 2
    assert dji_line('DJI POCKET 3') == 'DJI Osmo Pocket' and dji_line('DJI OSMO POCKET 4P VLOG COMBO') == 'DJI Osmo Pocket' and dji_line('DJI MIC MINI 2S (2TX1RX)') == 'DJI Mic'
    assert dji_line('DJI MINI 4K (GL)') == 'DJI Drone' and dji_line('DJI OSMO MOBILE 8') == 'DJI Osmo Mobile & gimbal' and dji_line('DJI OSMO ACTION 6 ADV COMBO') == 'DJI Osmo Action'
    assert model('IPHONE 18 PRO MAX 256GB BURGUNDY') == 'iPhone 18 Pro Max' and model('IPHONE DUO 512GB NIGHT SKY') == 'iPhone Duo' and model('IPHONE 15 128GB PINK') == 'iPhone 15' and model('PO IPHONE DUO 256GB X') == 'iPhone Duo' and model('IPHONE 17E 256GB') == 'iPhone 17e'
    assert item('ET0102', 'Smartphone-Aple', 'x', 'dev') == 'iPhone' and item('ET09', 'True Wireless-Aple', 'AIRPODS 4', None) == 'AirPods'
    PER[:] = [('', {'A'}), ('2027-01-01', {'B'})]
    assert allowed('A', '2026-12-31') and not allowed('A', '2027-01-02') and allowed('B', '2027-01-01') and not allowed('B', '2026-12-30')
    PER[:] = []
    _y = type_rows({('d', 'X', '1'): {'types': {'iPhone': 1, 'iPad': 2}, 'dev': 3, 'acc': 4, 'accv': 9}, ('d', 'X', '2'): {'types': {}, 'dev': 0, 'acc': 1, 'accv': 2}})
    assert _y[('d', 'X', 'iPad')]['acc'] == 4 and _y[('d', 'X', 'iPhone')]['dev'] == 1 and _y[('d', 'X', 'iPhone')]['acc'] == 0 and _y[('d', 'X', 'Tanpa device')]['acc'] == 1
    assert dtype('ET01', 'APPLE') == 'iPhone' and dtype('ET03', 'SAMSUNG') == 'Tablet lain'
    assert iso('11/1/2026') == '2026-11-01' and iso('2026-12-29') == '2026-12-29'
    assert kind('ET10', 'RepCont-TecProtec', '') is None and kind('ET06', 'Com-Soft-Microsoft', '') == 'acc' and kind('ET17', 'Gimick-Mktg-Oth', '') is None
    main(sys.argv[1:])
