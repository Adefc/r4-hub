// Tes kunci data: node tools/test_lock.js  (butuh python3 + cryptography). Tidak menyentuh file repo.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const assert = require('assert');
require('../dash/lock.js');
const L = globalThis.R4LockCore;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r4lock-'));
  const lock = await L.makeLock('tes-password-panjang', 'adefajri');
  fs.writeFileSync(path.join(dir, 'lock.json'), JSON.stringify(lock));
  fs.mkdirSync(path.join(dir, 'x', 'data'), { recursive: true });
  const plain = 'date,store,amt\n2026-12-24,Teuku Umar,123\n'.repeat(500);
  fs.writeFileSync(path.join(dir, 'x', 'data', 'a.csv'), plain);
  fs.writeFileSync(path.join(dir, 'x', 'data', 'empty.json'), '');
  const py = `import sys,shutil;sys.path.insert(0,${JSON.stringify(__dirname)});import lock_data as m;from pathlib import Path
m.ROOT=Path(${JSON.stringify(dir)});sys.argv=['x'];m.main();m.main()
try:
  sys.argv=['x','--check'];m.main()
except SystemExit as e: assert e.code==0`;
  execFileSync('python3', ['-c', py], { stdio: 'inherit' });

  const key = await L.unlock(lock, 'tes-password-panjang');
  for (const [f, want] of [['a.csv', plain], ['empty.json', '']]) {
    const u8 = new Uint8Array(fs.readFileSync(path.join(dir, 'x', 'data', f)));
    assert(L.isLocked(u8), f + ' terkunci');
    assert.strictEqual(new TextDecoder().decode(await L.decrypt(key, u8)), want);
  }
  await assert.rejects(L.unlock(lock, 'salah'), /Password salah/);
  const lock2 = await L.rewrap(lock, 'tes-password-panjang', 'password-baru-123');
  assert.strictEqual(lock2.pub, lock.pub);
  const k2 = await L.unlock(lock2, 'password-baru-123');
  assert.strictEqual(new TextDecoder().decode(await L.decrypt(k2, new Uint8Array(fs.readFileSync(path.join(dir, 'x', 'data', 'a.csv'))))), plain);
  await assert.rejects(L.unlock(lock2, 'tes-password-panjang'), /Password salah/);
  fs.rmSync(dir, { recursive: true });
  console.log('OK: kunci, buka, password salah ditolak, ganti password');
})().catch((e) => { console.error(e); process.exit(1); });
