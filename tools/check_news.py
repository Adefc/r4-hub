"""Cek news.json sebelum push: python3 tools/check_news.py"""
import json, re, sys
from urllib.parse import urlsplit
HOSTS = {"apple.com", "www.apple.com", "bloomberg.com", "www.bloomberg.com", "9to5mac.com", "www.macrumors.com", "macrumors.com", "appleinsider.com", "www.theverge.com", "techcrunch.com", "www.engadget.com", "medium.com", "x.com"}
ICONS = {"iphone", "watch", "airpods", "ios", "health", "siri", "ipad", "mac", "vision", "store", "apple"}
d = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "news.json", encoding="utf-8"))
err = []
if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(d.get("date", ""))): err.append("date harus YYYY-MM-DD")
if d.get("posted") and not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00", d["posted"]): err.append("posted harus ISO +08:00")
items = d.get("items") or []
if not items: err.append("items kosong")
for i, it in enumerate(items, 1):
    for k in ("icon", "title", "summary", "label"):
        if not str(it.get(k, "")).strip(): err.append(f"item {i}: {k} kosong")
    if it.get("icon") and it["icon"] not in ICONS: err.append(f"item {i}: icon '{it['icon']}' tidak dikenal")
    if not re.match(r"(?i)^(resmi|laporan kuat|rumor)", str(it.get("label", ""))): err.append(f"item {i}: label harus diawali Resmi / Laporan kuat / Rumor")
    if "url" in it:
        u = it["url"]
        ok = isinstance(u, str) and not re.search(r"[\s<>\"'\\]", u)
        if ok:
            p = urlsplit(u)
            ok = p.scheme == "https" and p.hostname in HOSTS and p.netloc == p.hostname and not p.query and not p.fragment
        if not ok: err.append(f"item {i}: url harus https, tanpa ?query, dan dari situs yang diizinkan")
    if "published" in it:
        pub = it["published"]
        if not (isinstance(pub, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", pub)): err.append(f"item {i}: published harus YYYY-MM-DD")
        elif re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(d.get("date", ""))) and pub > d["date"]: err.append(f"item {i}: published tidak boleh setelah date")
    rest = {k: v for k, v in it.items() if k != "url"}
    if re.search(r"https?://|<", json.dumps(rest, ensure_ascii=False)): err.append(f"item {i}: jangan ada link atau tag HTML (link hanya di kolom url)")
print("\n".join(err) or f"OK: {len(items)} berita, tanggal {d.get('date')}")
sys.exit(1 if err else 0)
