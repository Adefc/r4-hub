#!/usr/bin/env python3
"""AR & SOB% Aksesori harian untuk kartu kalender menu (coverage TSH Ade Fajri, 11 store iBox Bali).

  python3 -I tools/build_acc.py OUT.json [--seed OLD.json] SLS-007_hari1.tsv [SLS-007_hari2.tsv ...]

OUT = {"rows": [{date, code, acc_q, acc_v, dev, omset}], "meta": []}, nilai excl. tax (permintaan Adee 26 Des,
sama dengan tabel review hariannya). Masukan: SLS-007 (TSV, kolom total_nett_amount_exc_tax) atau ledger operator
(CSV, boleh .gz, tanpa kolom excl.: dipakai with_tax / 1,11; dicek 17-19 Des, semua baris 11 store ini PPN 11%).
--seed: hasil run sebelumnya (salinan TERBUKA); hari yang ada di file SLS-007 menimpa hari yang sama di seed.
Kategori dari kode item_group (4 huruf awal) + item_group_desc:
  device  = ET01 Smartphone, ET03 Tablet, ET05 Laptop/Mac (tanpa unit demo)
  aksesori= ET02..ET16 selain device, ET10 RepCont (TecPro/ACPP), Com-Soft (software),
            True Wireless-Aple & Headphone-Aple (AirPods), Smart Watch-Aple (Apple Watch)
  omset   = semua baris store itu.
  t12/t24/t36 = qty TecPro (brand Tecprotec / Samsung Care Plus) per durasi, aturan dur() sama dengan Bolttech
  (mix 24 bulan = t24 / (t12+t24+t36)).
"""
import csv, gzip, json, re, sys

# shortcut: daftar 11 store Ade ditulis tetap; ubah bila STO berubah.
STORES = {'X008', 'X009', 'X061', 'X103', 'X109', 'X113', 'X130', 'X136', 'X140', 'X162', 'X181'}
DEVICE = {'ET01', 'ET03', 'ET05'}
NOT_ACC = ('Com-Soft', 'True Wireless-Aple', 'Headphone-Aple', 'Smart Watch-Aple')


def dur(desc):  # sama dengan update_day.py channel Bolttech
    d = (desc or '').upper()
    if 'EXTENDED WARRANTY' in d: return None
    m = re.search(r'ADLD(\d+)', d)
    if m: return int(m.group(1))
    m = re.search(r'(\d)\s*YR', d)
    if m: return 12 * int(m.group(1))
    m = re.search(r'(\d+)\s*(BLN|BULAN|MONTH)', d)
    return int(m.group(1)) if m else 12


def kind(code, desc, art):
    if code in DEVICE:
        return None if 'DEMO' in (desc + art).upper() else 'dev'
    if code.startswith('ET') and code[2:4].isdigit() and 2 <= int(code[2:4]) <= 16 and code != 'ET10' and not desc.startswith(NOT_ACC):
        return 'acc'
    return None


def read(path):
    op = gzip.open if path.endswith('.gz') else open
    lines = op(path, 'rt', encoding='utf-8', errors='replace').read().splitlines()
    start = next(i for i, l in enumerate(lines) if l.startswith('sales_org'))
    out = {}
    for r in csv.DictReader(lines[start:], delimiter='\t' if '\t' in lines[start] else ','):
        code = (r.get('site_code') or '').strip()
        if code not in STORES:
            continue
        try:
            q = float(r.get('quantity') or 0)
            v = float(r['total_nett_amount_exc_tax'] or 0) if 'total_nett_amount_exc_tax' in r else float(r.get('total_nett_amount_with_tax') or 0) / 1.11
        except ValueError:
            continue
        o = out.setdefault((r['order_date'], code), {'date': r['order_date'], 'code': code, 'acc_q': 0, 'acc_v': 0, 'dev': 0, 'omset': 0, 't12': 0, 't24': 0, 't36': 0})
        o['omset'] += v
        if (r.get('brand_name') or '').strip() in ('Tecprotec', 'Samsung Care Plus'):
            du = dur(r.get('article_description'))
            if du in (12, 24, 36): o['t%d' % du] += q
            continue
        k = kind((r.get('item_group') or '')[:4], (r.get('item_group_desc') or '').strip(), r.get('article_description') or '')
        if k == 'dev':
            o['dev'] += q
        elif k == 'acc':
            o['acc_q'] += q; o['acc_v'] += v
    return out


def main(a):
    out = a.pop(0)
    rows = {}
    if a and a[0] == '--seed':
        a.pop(0)
        rows = {(r['date'], r['code']): r for r in json.load(open(a.pop(0)))['rows']}
    for f in a:
        day = read(f)
        for d in {k[0] for k in day}:  # file menimpa seluruh hari itu
            rows = {k: v for k, v in rows.items() if k[0] != d}
        rows.update(day)
    res = sorted(({k: (round(v) if isinstance(v, float) else v) for k, v in r.items()} for r in rows.values()), key=lambda r: (r['date'], r['code']))
    json.dump({'rows': res, 'meta': []}, open(out, 'w'), separators=(',', ':'))
    print('hari:', sorted({r['date'] for r in res}), 'baris:', len(res))


if __name__ == '__main__':
    assert kind('ET02', 'Mobile-Skin-Lamina', '') == 'acc' and kind('ET09', 'True Wireless-Aple', '') is None
    assert kind('ET07', 'Smart Watch-Aple', '') is None and kind('ET05', 'Laptop-Aple', 'MB AIR') == 'dev'
    assert dur('PR3-ADLD24-APPLE-06') == 24 and dur('ACS-TECPRO-2YR-7999K-20P') == 24 and dur('ACS-TECPRO-1YR-2599K') == 12
    assert kind('ET10', 'RepCont-TecProtec', '') is None and kind('ET06', 'Com-Soft-Microsoft', '') is None
    main(sys.argv[1:])
