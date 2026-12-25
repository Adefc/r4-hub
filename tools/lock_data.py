#!/usr/bin/env python3
"""Kunci (enkripsi) file data dashboard sebelum commit. Cukup lock.json (kunci publik); tidak butuh password.

  python3 -I tools/lock_data.py           kunci semua file data yang masih terbuka (aman diulang)
  python3 -I tools/lock_data.py --check   exit 1 kalau masih ada file data terbuka (jalankan sebelum push)

File data = semua file di <folder>/data/ plus focus.json. Format: lihat dash/lock.js.
Butuh paket cryptography (python3 -m pip install cryptography).
"""
import base64, gzip, json, os, sys
from pathlib import Path
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

MAGIC = b'R4E1'
ROOT = Path(__file__).resolve().parent.parent


def data_files(root=None):
    root = root or ROOT
    files = [p for p in root.glob('*/data/*') if p.is_file()]
    if (root / 'focus.json').is_file():
        files.append(root / 'focus.json')
    return sorted(files)


def public_key(root=None):
    root = root or ROOT
    raw = base64.b64decode(json.loads((root / 'lock.json').read_text())['pub'])
    return ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), raw)


def lock_bytes(pub, data):
    eph = ec.generate_private_key(ec.SECP256R1())
    key = HKDF(hashes.SHA256(), 32, b'\0' * 32, b'r4-dash-v1').derive(eph.exchange(ec.ECDH(), pub))
    iv = os.urandom(12)
    epk = eph.public_key().public_bytes(Encoding.X962, PublicFormat.UncompressedPoint)
    return MAGIC + epk + iv + AESGCM(key).encrypt(iv, gzip.compress(data, mtime=0), None)


def main():
    open_files = [p for p in data_files() if not p.read_bytes().startswith(MAGIC)]
    if '--check' in sys.argv:
        for p in open_files:
            print('TERBUKA:', p.relative_to(ROOT))
        print('OK: semua file data terkunci' if not open_files else f'GAGAL: {len(open_files)} file data belum dikunci')
        sys.exit(1 if open_files else 0)
    pub = public_key()
    for p in open_files:
        p.write_bytes(lock_bytes(pub, p.read_bytes()))
        print('dikunci:', p.relative_to(ROOT))
    print(f'{len(open_files)} file dikunci, {len(data_files()) - len(open_files)} sudah terkunci')


if __name__ == '__main__':
    main()
