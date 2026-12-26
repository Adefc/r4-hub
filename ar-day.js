// AR Bolttech & AR Operator untuk tanggal yang dipilih di kalender, coverage TSH Ade Fajri (11 store).
// Baca file data yang sama dengan yang di-push run harian, jadi ikut terbarui tanpa langkah tambahan.
(function () {
  const box = document.getElementById('arDay');
  if (!box) return;
  const TSH = 'Ade';
  const PROV = [['Telkomsel', 'tsel'], ['Indosat', 'isat'], ['XL', 'xl']];
  const get = (u, csv) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? (csv ? r.text() : r.json()) : null)).catch(() => null);
  function parseCSV(t) {  // RFC 4180: kutip ganda, koma & baris baru di dalam kutip
    if (!t) return [];
    const out = []; let row = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(f); out.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f || row.length) { row.push(f); out.push(row); }
    const h = out.shift() || [];
    return out.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
  }

  const rows = (j) => (Array.isArray(j) ? j : j && j.rows) || [];
  const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1).replace('.', ',') + '%' : '–');
  const num = (n) => Math.round(n).toLocaleString('id-ID');
  const rp = (n) => 'Rp ' + (n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' jt' : num(n));
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const load = () => Promise.all([
    get('bolttech/data/stores.json'), get('bolttech/data/info.json'),
    get('operator/data/storedaily.json'), get('operator/data/stores.json'), get('acc/data/acc.json'),
    get('financing/data/ti.csv', 1), get('financing/data/trx.csv', 1),
  ]).then(([bs, bi, od, os, ac, fti, ftrx]) => {
    const bStores = rows(bs).filter((s) => s.tsh === TSH && s.dd);
    const bInfo = rows(bi)[0] || {};
    // Bolttech: dd = "device/tecpro" per hari, dv = nilai TecPro per hari (indeks 0 = tgl 1)
    const bolt = {}, boltS = {};
    const month = (bInfo.cutoff || '').slice(0, 7);
    bStores.forEach((s) => {
      const dd = s.dd.split(';'), dv = (s.dv || '').split(';');
      dd.forEach((x, i) => {
        const [dev, tec] = x.split('/').map(Number);
        const k = `${month}-${String(i + 1).padStart(2, '0')}`;
        const o = (bolt[k] = bolt[k] || { dev: 0, tec: 0, val: 0, n: 0 });
        o.dev += dev || 0; o.tec += tec || 0; o.val += Number(dv[i]) || 0; o.n++;
        (boltS[k] = boltS[k] || {})[s.code] = { dev: dev || 0, tec: tec || 0 };
      });
    });
    const mine = rows(os).filter((s) => s.tsh === TSH && (!s.operator || s.operator === 'SEMUA'));
    const codes = new Set(mine.map((s) => s.code));
    const names = {};
    mine.forEach((s) => { names[s.code] = (s.store || s.code).replace(/^IBOX\s+/i, ''); });
    const op = {}, opS = {};
    rows(od).forEach((r) => {
      if (!codes.has(r.code)) return;
      const o = (op[r.date] = op[r.date] || { dev: 0, qty: 0, rev: 0 });
      o.dev += r.dev || 0; o.qty += r.qty_all || 0; o.rev += r.rev_all || 0;
      (opS[r.date] = opS[r.date] || {})[r.code] = { dev: r.dev || 0, qty: r.qty_all || 0 };
      PROV.forEach(([, k]) => { o['r_' + k] = (o['r_' + k] || 0) + (r['rev_' + k] || 0); o['q_' + k] = (o['q_' + k] || 0) + (r['qty_' + k] || 0); });
    });
    // Aksesori (tools/build_acc.py): baris per tanggal & store, sudah khusus 11 store Ade
    const acc = {}, accS = {};
    rows(ac).forEach((r) => {
      (accS[r.date] = accS[r.date] || {})[r.code] = r;
      const o = (acc[r.date] = acc[r.date] || { acc_q: 0, acc_v: 0, dev: 0, omset: 0 });
      o.acc_q += r.acc_q; o.acc_v += r.acc_v; o.dev += r.dev; o.omset += r.omset;
      o.t12 = (o.t12 || 0) + (r.t12 || 0); o.t24 = (o.t24 || 0) + (r.t24 || 0); o.t36 = (o.t36 || 0) + (r.t36 || 0);
    });
    // Trade-in (unit) & CNP (click & pickup: a_onl / sales) per tanggal, dari data Financing
    const fin = {}, finS = {};
    const fadd = (r, k, v) => { const o = (fin[r.date] = fin[r.date] || { ti: 0, cnp: 0, sales: 0, fn: 0 }); o[k] += v;
      const so = ((finS[r.date] = finS[r.date] || {})[r.site] = finS[r.date][r.site] || { ti: 0, cnp: 0, sales: 0, fn: 0 }); so[k] += v; };
    parseCSV(fti).forEach((r) => { if (codes.has(r.site)) fadd(r, 'ti', +r.ti_q || 0); });
    parseCSV(ftrx).forEach((r) => { if (codes.has(r.site)) { fadd(r, 'cnp', +r.a_onl || 0); fadd(r, 'sales', +r.sales || 0);
      // financing % = HCI+Indodana+Kredivo+Akulaku+SPayLater+lainnya ÷ sales (sama dashboard Financing)
      fadd(r, 'fn', ['hci', 'ind', 'kdv', 'akl', 'spl', 'fo'].reduce((t, k) => t + (+r['a_' + k] || 0), 0)); } });
    return { bolt, op, acc, fin, boltS, opS, accS, finS, names, stores: bStores.length };
  });
  // peta 3 teritori (sama dengan latar login, tapi tajam) untuk ruang kosong di Capture HD
  // peta seluruh Indonesia untuk Capture HD (dibuat tools/mkmap_wide.py dari Natural Earth); 3 teritori R4 berwarna
  const R4MAP_ID = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 940 358" aria-hidden="true"><path class="c" d="M960 371L960 378L376 378L730 378L731 376L734 376L736 373L737 376L739 378L748 377L751 378L755 376L758 378L760 375L764 374L763 373L763 365L760 362L751 361L746 358L749 356L753 358L755 356L757 356L764 362L767 360L769 360L774 366L781 368L788 369L798 373L805 372L811 376L814 376L828 368L827 371L828 372L824 376L825 377L829 375L831 378L837 378L835 375L839 371L841 371L844 377L847 376L849 378L818 378L949 378L944 378L947 372L949 373L953 351L957 350L959 346L960 346ZM665 115L668 115L669 111L673 109L673 106L674 104L684 101L684 110L676 114L675 117L682 121L684 125L688 128L679 124L670 123L668 126L670 137L675 147L679 150L676 149L675 148L671 146L668 140L664 137L664 126L661 122L661 120L662 115L659 109L663 95L668 89L671 88L668 95L670 98L670 105L668 109L663 112L663 113ZM881 297L876 300L863 300L870 285L876 281L885 280L889 284L890 286L886 293ZM705 189L710 192L718 192L721 195L723 200L725 200L727 203L726 209L710 201L707 199L700 199L700 201L699 201L689 199L689 197L685 198L683 201L679 201L673 195L668 202L668 196L674 189L690 189L693 191L700 188ZM647 194L651 195L655 200L655 205L644 208L634 204L631 200L631 195L632 194L634 195L641 193ZM566 304L559 307L552 307L543 310L542 308L538 308L537 310L531 311L521 308L512 308L508 309L506 306L507 300L509 301L517 297L522 297L539 304L549 301L556 305L559 304L561 301L567 298L568 296L565 296L567 294L570 295L570 299L566 302L567 303ZM510 319L514 322L516 325L520 325L527 333L524 336L519 338L513 336L510 333L502 327L492 326L489 322L491 321L496 319L506 320L509 318ZM475 298L477 299L480 297L482 298L484 300L485 299L489 298L491 301L492 306L485 307L487 309L479 309L478 305L474 309L458 313L451 314L446 312L447 303L453 299L461 301L466 306L469 307L474 305L475 304L466 299L465 295L468 294L472 294ZM443 304L440 308L442 310L438 311L431 309L427 308L427 307L431 307L432 307L431 301L438 296L444 299ZM419 295L424 300L417 304L414 308L412 309L413 306L409 302L401 299L400 294L409 296L413 293ZM231 165L233 169L234 176L237 181L246 183L244 185L242 190L243 193L230 188L228 185L229 182L226 178L226 176L224 175L221 174L216 174L213 173L213 171L217 168L218 164L222 163L224 167L225 165L224 163L226 162L230 163ZM656 300L648 306L643 308L640 310L618 318L610 323L609 325L599 335L585 339L582 337L583 335L584 334L582 331L584 324L590 319L602 315L608 311L614 305L626 302L642 301L649 298ZM630 -20L641 -20L642 -13L639 -8L634 -5L635 -3L634 6L631 -5L626 -15L624 -13L618 -2L622 3L623 8L623 12L619 19L617 20L615 17L615 11L611 15L609 14L594 7L592 4L590 -8L594 -15L591 -20L580 -20L578 -16L573 -20L567 -19L566 -20L559 -20L552 -6L549 -7L548 -10L552 -20ZM779 147L789 147L792 149L791 152L795 159L792 166L794 178L799 189L800 184L801 182L803 183L804 191L807 190L808 196L812 199L820 199L827 192L830 187L835 184L838 177L851 174L853 173L852 169L866 162L883 168L886 170L906 179L913 179L915 180L922 181L925 184L934 185L960 196L960 293L960 298L957 295L954 296L957 296L958 298L960 299L960 319L959 317L955 315L942 316L938 315L933 316L926 311L920 304L910 296L912 290L909 294L898 296L896 294L895 292L894 294L889 297L888 297L887 295L892 284L885 277L894 276L887 275L882 271L887 269L879 259L876 251L877 249L874 248L877 246L872 246L871 241L856 232L856 231L854 232L842 228L830 223L814 221L805 216L804 214L804 211L808 211L795 211L793 208L789 208L784 202L784 197L787 193L784 194L783 199L780 200L781 202L778 207L778 210L775 213L768 213L765 206L767 203L765 198L757 192L751 190L749 188L755 186L764 188L771 182L774 181L782 183L784 184L785 181L788 180L788 178L786 178L788 174L784 176L769 177L756 177L750 172L749 163L736 160L731 161L730 160L734 155L735 149L746 146L753 141L758 139L767 140ZM608 112L599 123L585 126L575 125L570 122L547 123L540 122L530 123L522 121L516 124L512 131L510 136L511 141L515 149L520 153L523 159L531 160L533 159L536 154L542 149L545 151L549 151L556 147L568 147L567 145L573 143L578 145L579 148L578 152L575 152L571 149L568 150L555 163L547 166L543 170L538 169L537 170L537 171L542 175L545 177L552 187L556 190L558 196L556 198L555 204L562 210L564 214L567 213L567 220L564 219L564 220L559 220L552 223L551 229L543 228L540 224L542 214L536 210L528 203L528 200L531 195L531 192L531 187L530 185L523 185L515 191L519 206L517 214L518 224L516 235L519 244L516 243L509 244L504 246L499 242L497 238L502 220L502 213L500 207L500 203L497 201L490 203L487 200L486 195L487 191L486 186L492 182L493 175L496 171L496 160L500 150L504 146L507 149L504 134L507 131L506 127L508 123L515 113L516 112L518 115L522 115L527 107L532 105L538 107L542 111L559 112L567 115L571 113L589 115L601 107L602 104L606 103L610 98L613 99L615 102ZM257 252L263 256L277 258L280 261L284 268L296 269L300 268L306 270L319 271L322 268L324 262L327 260L329 261L334 266L341 265L352 270L361 271L363 276L366 278L366 283L370 285L380 286L391 285L398 288L399 292L398 300L402 307L402 307L399 307L396 304L389 303L375 298L364 300L340 298L322 295L311 290L296 286L285 285L279 288L274 288L266 286L256 281L239 279L238 277L240 273L229 269L215 269L215 267L217 265L218 267L220 268L223 261L226 261L227 254L232 250L247 254L250 252L251 250ZM40 27L47 27L61 28L68 34L70 39L75 44L75 48L76 50L83 53L86 57L93 60L105 68L120 88L128 93L127 87L129 86L131 87L136 92L140 98L146 100L150 103L153 107L155 112L158 115L169 119L171 122L170 124L161 128L168 126L177 122L180 122L183 126L186 131L179 136L178 139L180 141L179 144L181 147L184 150L194 153L197 153L200 168L201 170L207 174L207 177L203 181L203 184L209 179L218 180L222 182L228 190L231 196L228 200L227 204L229 209L227 215L228 232L226 246L225 248L222 248L217 243L212 247L203 242L204 250L202 250L187 234L161 215L153 204L142 195L136 187L129 179L127 175L127 171L120 158L116 149L107 138L103 131L93 125L86 102L82 95L72 88L64 85L62 75L58 72L49 60L46 58L39 56L20 37L14 26L15 21L16 20L25 20L33 26ZM446 -2L446 0L448 -1L453 -7L455 -7L456 -2L462 2L464 5L462 8L463 12L460 14L466 13L470 11L472 15L469 16L469 18L475 16L477 16L480 17L482 20L495 25L495 28L493 30L483 33L475 32L474 35L481 42L481 44L470 47L464 45L460 49L459 50L466 58L463 59L460 57L459 59L451 60L457 63L457 68L462 71L463 73L461 73L464 74L463 75L466 77L471 86L471 88L466 91L472 98L483 106L490 112L488 114L481 116L474 115L468 110L469 114L465 117L460 127L459 138L461 147L455 151L448 156L446 156L445 153L445 159L436 168L438 168L439 170L438 173L436 175L441 176L441 178L441 182L436 183L436 184L438 184L437 190L435 192L433 191L435 195L431 199L429 204L415 210L403 215L401 200L399 202L397 201L396 199L397 197L395 199L392 198L389 200L384 201L383 200L382 196L377 197L371 191L369 196L365 198L362 200L356 198L348 203L346 203L346 193L344 190L343 192L337 191L329 193L327 192L328 190L324 192L321 190L315 191L312 172L309 169L311 163L310 157L306 152L295 148L297 145L293 142L292 140L294 132L295 131L289 125L288 114L289 109L293 107L290 107L292 102L298 94L303 91L304 95L307 97L312 98L317 98L324 101L328 101L332 104L334 104L331 101L333 97L335 89L334 88L334 84L335 83L337 85L339 84L339 79L340 77L345 75L370 69L388 47L390 40L398 39L410 32L411 32L411 34L419 33L422 28L419 27L418 24L422 20L425 21L428 20L431 14L433 9L440 2L445 -8L447 -7ZM582 166L580 166L580 163L581 162ZM533 10L534 12L538 13L536 15L534 13L529 14L528 13L531 10ZM387 274L383 274L379 276L373 276L365 275L365 273L367 270L371 270L389 269L392 272ZM802 -16L801 -15L800 -17L801 -20L802 -20L803 -20ZM762 358L760 355L760 353L761 353L762 351L763 355ZM955 346L954 347L953 345L954 344ZM842 360L841 361L840 360L844 355L846 352L845 356ZM719 366L722 367L720 369L716 367L712 369L711 366L713 366L714 365L713 362L716 359ZM722 360L730 359L735 356L741 361L739 364L738 364L736 366L729 371L720 364L717 356L719 356ZM515 27L514 29L512 28L508 31L506 31L507 29L513 25ZM552 3L549 4L546 0L548 -2L551 -3L556 0ZM818 145L828 147L833 152L838 154L836 155L832 156L827 154L825 148L823 150L819 147ZM819 164L846 167L848 168L842 169L835 170L820 165ZM809 154L807 154L806 153L808 151L810 153ZM888 300L882 299L881 298L882 297L886 295ZM717 166L719 168L718 170L718 171L715 173L708 172L705 169ZM730 158L727 158L726 157L723 152L728 150L731 150L731 151ZM728 148L727 149L718 150L721 149ZM726 132L736 135L737 138L734 139L730 139L724 134L722 134L723 135L725 138L727 138L728 140L725 141L724 138L721 139L720 137L715 136L717 133ZM679 91L676 91L674 86L677 83L681 80L684 83L682 88ZM655 142L652 142L653 138L654 137L656 138ZM656 148L653 147L654 144L655 144ZM661 138L664 141L662 144L663 146L666 146L668 148L665 150L662 147L660 148L659 147L659 145L656 141L657 139L659 140ZM673 165L671 166L661 167L658 165L658 164L659 161L663 159L668 161ZM805 246L805 255L803 259L799 259L793 252L796 252L797 249L794 246L797 246L800 241L802 241ZM801 261L797 268L794 270L791 267L792 261L793 262L794 261L792 261L792 257L793 256ZM769 250L767 252L769 246L772 238L773 239L772 244L769 247ZM766 249L765 251L764 250L763 244L765 245ZM676 205L670 207L668 206L670 204L675 202L677 202ZM574 223L574 228L572 226L571 227L569 235L573 236L574 239L571 240L570 240L568 242L566 245L563 245L562 242L565 236L567 224L569 221L571 220ZM563 237L561 240L558 239L556 240L557 235L558 233L557 229L557 227L564 224L565 231L562 235ZM551 241L550 241L546 237L547 234L549 234L551 235ZM575 214L573 217L572 217L569 213L570 212L574 212ZM631 181L630 180L627 173L628 171L630 172ZM630 168L637 168L636 169L619 171L618 169L619 168ZM609 166L612 167L613 166L614 168L616 168L616 170L613 170L610 171L607 170L598 172L597 169L598 165L603 165ZM574 155L575 160L577 157L579 157L581 159L579 162L575 161L574 164L572 163L574 162L573 158L568 164L566 161L568 156ZM547 140L548 142L544 142L545 140ZM646 51L644 52L646 47L644 44L645 41L646 41L648 46ZM623 63L620 63L619 58L619 57L621 59ZM521 258L520 261L519 254L520 248L521 250ZM727 298L726 299L730 294L732 294L734 295ZM737 292L732 292L732 289L735 281L741 276L741 275L744 275L745 276L743 277L744 281L742 285L738 289ZM707 291L706 293L704 293L702 290L702 288L706 288ZM666 294L672 295L670 297L666 296ZM646 285L646 287L642 288L639 291L631 290L627 292L626 290L630 285L634 286L642 283ZM569 350L567 350L567 347L571 346L577 341L578 345ZM548 344L544 343L547 341L550 341ZM602 295L602 296L605 295L612 296L612 299L599 301L597 300L599 298L598 297ZM596 299L594 302L591 303L590 301L589 301L590 298L592 299L595 296ZM588 297L586 298L581 303L575 303L580 298L578 298L582 298L586 296ZM576 299L576 300L571 300L572 297L577 297ZM499 307L498 307L498 304L499 301L500 301L501 302L501 303L499 305ZM418 271L416 272L414 270L418 269L421 271ZM468 51L465 52L463 50L464 47L468 48ZM463 66L461 65L461 63L464 64ZM436 209L432 213L430 206L432 199L435 197ZM304 156L300 158L299 157L300 152L302 152L305 153ZM276 58L274 59L272 58L275 56L272 55L270 52L270 51L275 48L278 52ZM225 75L224 74L224 71L225 71L227 72ZM144 90L145 93L144 96L142 98L139 97L138 92L143 89ZM159 112L158 113L156 110L155 104L159 107ZM160 103L160 105L152 102L151 99ZM171 117L170 118L161 115L159 114L160 112L161 109L170 115ZM173 115L172 115L165 111L165 109L166 109L171 112ZM176 121L173 121L174 118L176 120ZM179 119L177 116L178 115L180 118ZM190 108L193 109L193 110L191 112L189 112L189 109ZM202 108L203 111L202 115L200 115L199 113L199 111L195 112L195 110ZM206 136L207 135L210 138L208 138L204 136L201 137L199 136L201 132ZM199 139L202 141L200 144L198 144L197 145L195 141L196 140ZM185 139L179 139L181 137L184 138ZM274 192L273 195L271 197L270 196L267 194L266 195L262 196L262 193L261 190L263 183L267 183L274 186L276 189ZM60 103L69 113L66 121L64 120L62 115L58 113L56 108L52 103L55 104L57 101ZM157 242L156 242L153 239L153 238L157 239ZM119 196L119 199L117 197L114 188L115 188L119 192ZM114 187L113 188L110 188L109 184L110 182ZM107 179L102 177L101 175L101 173L102 172L104 173ZM93 168L87 165L82 156L84 151L87 150L89 153L95 165L95 167ZM79 143L78 144L76 143L79 137L76 132L78 132L81 137ZM39 85L26 79L24 75L25 75L26 74L28 74L38 82ZM338 84L336 83L336 77L337 77ZM453 -11L452 -10L451 -13L455 -15L455 -12ZM189 105L186 107L183 105L184 104L186 103L190 105ZM116 26L114 26L115 23L117 24ZM107 3L108 5L108 6L105 7L104 5L103 4ZM-12 -5L-13 -3L-17 -8L-16 -12L-13 -12L-11 -7ZM626 -7L625 -6L624 -9L624 -12L626 -11ZM570 303L569 304L568 304L568 303L570 301L573 302ZM461 299L460 299L460 296L463 295Z"/><path class="k" d="M440 44L454 45L461 49L457 49L458 50L464 53L460 53L467 58L463 59L459 56L460 60L451 60L454 60L455 62L459 63L455 67L462 70L461 72L464 73L461 74L465 74L462 75L466 77L472 85L471 88L467 90L468 91L465 91L490 112L486 116L478 116L472 114L468 110L471 116L465 117L459 130L461 133L459 143L463 140L460 146L463 147L457 150L456 148L450 156L446 157L445 152L445 159L441 161L441 164L434 168L439 168L439 173L436 175L442 176L441 179L430 177L427 179L424 165L421 162L426 158L426 154L419 150L415 138L417 132L414 132L410 135L411 118L386 121L389 115L387 112L394 107L394 103L397 102L401 103L404 95L407 94L406 87L414 82L411 80L411 75L415 71L419 71L422 63L421 54L423 49L427 44L430 47L433 44L438 46ZM303 90L301 94L303 100L320 115L334 110L340 113L346 112L352 109L353 103L359 101L369 101L369 104L382 107L388 103L394 103L394 107L387 112L388 117L383 126L376 127L380 133L375 139L375 143L373 141L362 146L352 147L328 165L330 165L330 173L333 186L323 194L321 189L315 192L313 184L316 182L313 181L312 171L308 169L311 165L311 158L305 151L305 149L304 152L301 149L296 149L295 145L300 146L292 142L291 137L294 137L293 132L296 132L289 126L287 115L290 113L289 108L295 104L290 108L291 101L295 98L297 93ZM305 154L300 158L299 155L300 152L304 152ZM396 201L397 196L394 200L392 196L391 199L383 201L382 195L377 197L376 195L377 197L371 190L369 194L370 195L363 200L354 199L348 203L346 203L345 187L344 191L341 192L337 190L330 194L325 193L333 186L329 163L333 163L342 156L343 152L352 147L358 147L374 142L375 143L375 139L380 133L376 127L381 127L385 121L391 119L398 120L409 117L412 121L409 126L410 135L414 132L417 132L415 138L419 150L426 154L424 161L423 159L418 161L417 173L408 177L406 186L400 190ZM441 179L440 183L436 183L436 184L438 183L436 192L433 188L432 192L435 195L432 197L429 204L403 216L401 199L398 202L396 201L400 190L406 186L408 177L417 173L419 161L424 159L421 162L424 165L427 179L430 177ZM436 206L436 210L432 213L432 211L430 205L432 198L436 197Z"/><path class="j" d="M343 267L346 268L350 268L352 270L359 269L361 270L362 269L364 275L362 276L364 277L365 276L366 277L365 283L373 287L376 288L381 286L386 287L391 284L393 286L399 288L397 300L399 304L402 306L402 308L397 307L398 305L396 304L390 304L389 303L384 302L375 298L363 301L349 298L346 297L344 299L339 297L329 297L330 294L335 291L336 289L334 286L334 277L339 278L342 275ZM421 270L416 271L416 272L414 271L415 269ZM364 247L365 249L363 249L362 248ZM391 270L392 272L388 273L387 275L382 275L380 277L373 276L373 275L373 277L365 275L364 273L367 270L388 269ZM397 274L398 276L396 275L396 273Z"/><path class="b" d="M595 322L597 321L599 316L602 315L604 313L608 311L609 313L612 312L613 313L613 316L609 316L611 322L610 323L610 325L598 335L592 335L591 338L586 339L581 339L579 339L580 336L585 333L584 332L582 333L582 331L583 329L583 328L584 324L590 319L592 321L594 320ZM573 301L574 301L573 301L570 302L569 304L568 304L568 302L570 301ZM526 331L527 333L524 336L521 337L519 338L518 337L513 336L511 334L509 332L504 329L503 327L499 327L498 328L495 327L492 326L489 323L490 321L495 319L501 319L503 319L506 320L509 318L512 321L515 322L515 325L517 325L520 325L523 330ZM504 304L506 304L504 306L504 307L504 308L503 308L502 307L503 306L503 304L504 305ZM501 302L501 304L500 303L499 304L500 304L499 306L499 307L498 307L498 306L498 301L499 301L499 302L501 302ZM577 297L576 300L571 300L571 299L574 297ZM571 298L570 299L568 299L568 301L566 301L567 304L559 307L552 307L546 310L544 309L543 310L542 308L538 308L537 310L533 310L531 311L528 311L527 308L525 309L522 308L516 309L513 307L510 308L508 309L508 308L506 307L506 303L507 302L507 300L508 301L510 301L510 300L512 300L516 297L518 298L518 297L519 298L522 298L522 297L525 299L530 299L531 300L536 301L538 304L540 304L542 303L543 301L544 302L548 302L550 301L551 302L556 305L560 304L560 303L560 302L562 300L565 299L568 298L569 296L565 296L566 294L567 293L570 295ZM578 344L578 346L577 346L575 347L574 348L570 349L569 350L567 350L566 348L570 346L573 345L578 341L577 344ZM549 341L550 341L550 342L548 344L545 344L544 343L548 341ZM579 335L580 336L579 337L578 337L578 338L578 338L577 338L576 339L576 337L578 335ZM589 297L589 297L586 298L584 301L583 300L581 301L582 303L581 303L580 302L578 304L575 303L580 299L577 298L581 297L580 299L582 299L582 298L583 298L583 296L584 297L586 296ZM596 296L596 298L593 303L591 303L590 301L588 301L590 298L591 298L592 300L595 296ZM613 296L612 299L600 301L599 301L597 301L597 300L599 297L601 296L598 297L600 295L601 295L602 296L604 295L609 295L612 295ZM463 295L464 296L461 300L460 299L460 298L460 296ZM443 298L445 300L444 303L440 308L440 309L442 309L441 310L439 310L439 309L438 309L438 311L437 310L432 310L431 309L430 310L427 308L427 306L428 307L432 307L431 301L431 300L438 296ZM492 295L493 296L492 297L490 297L491 295ZM494 304L493 307L489 307L488 306L484 307L489 308L489 309L487 309L484 308L479 309L478 309L478 308L479 306L478 304L478 305L473 309L470 309L468 311L465 310L458 313L454 312L453 314L450 314L445 312L445 311L445 309L446 308L445 305L446 304L447 303L447 302L450 302L454 299L459 302L459 300L461 300L462 302L462 301L463 303L465 304L466 305L465 305L466 306L468 306L469 307L471 305L476 305L476 304L475 303L474 304L471 301L469 301L464 297L465 295L469 294L473 295L474 297L476 299L479 297L483 298L484 299L483 303L485 299L487 298L489 298L491 301L491 305L493 305L493 303ZM421 305L422 307L422 308L420 307L419 306ZM422 298L424 300L424 300L422 302L416 304L414 307L414 308L415 307L415 309L412 309L414 307L413 305L409 301L401 299L399 296L399 294L407 296L410 295L414 293L420 295Z"/><g class="d"><circle cx="402" cy="198" r="4"/><circle cx="365" cy="277" r="4"/><circle cx="414" cy="305" r="4"/></g></svg>';
  const mapImg = new Promise((done) => {
    // warna menyatu dengan latar capture: laut transparan, pulau lain samar, 3 teritori tetap berwarna; tanpa blur
    const paint = { c: 'fill="#ffffff" fill-opacity=".06" stroke="#ffffff" stroke-opacity=".09" stroke-width=".8"',
      k: 'fill="#f97316" fill-opacity=".22" stroke="#fb923c" stroke-opacity=".7" stroke-width="1.1" stroke-linejoin="round"',
      j: 'fill="#3b82f6" fill-opacity=".24" stroke="#60a5fa" stroke-opacity=".75" stroke-width="1.1" stroke-linejoin="round"',
      b: 'fill="#a855f7" fill-opacity=".32" stroke="#c084fc" stroke-opacity=".85" stroke-width="1.1" stroke-linejoin="round"',
      d: 'fill="#ffffff" fill-opacity=".85"' };
    const svg = R4MAP_ID.replace('<svg ', '<svg width="940" height="358" ').replace(/class="([ckjbd])"/g, (m, k) => paint[k]);
    const im = new Image();
    im.onload = () => done(im); im.onerror = () => done(null);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
  let data = load();  // dimuat ulang saat Capture, supaya aplikasi yang lama terbuka tetap pakai file terbaru

  // jumlah s/d tanggal itu (bulan yang sama)
  const mtd = (map, key, f) => Object.keys(map).filter((k) => k.slice(0, 7) === key.slice(0, 7) && k <= key)
    .reduce((a, k) => { f.forEach((x) => { a[x] = (a[x] || 0) + map[k][x]; }); return a; }, {});

  const MON = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const last = (map) => { const k = Object.keys(map).sort().pop(); return k ? `, data terakhir ${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}` : ''; };
  const provs = (day, m) => `<div class="ar-prov">${PROV.map(([n, k]) => `<div class="ar-prov__r"><span>${n}</span><b>${rp(day['r_' + k])}</b><span>${num(day['q_' + k])} pkt</span><span class="ar-prov__m">MTD ${rp(m['r_' + k])}</span></div>`).join('')}</div>`;
  const tile = (name, day, m, a, b, unit, val, map, extra) => {
    if (!day) return `<div class="ar-tile"><div class="ar-tile__k">${name}</div><div class="ar-day__empty">Belum ada data${last(map)}</div></div>`;
    const arD = day[b] ? day[a] / day[b] : 0, arM = m[b] ? m[a] / m[b] : 0;
    const cls = !day[b] ? '' : arD >= arM ? 'ar-up' : 'ar-dn';
    return `<div class="ar-tile"><div class="ar-tile__k">${name}</div>
      <div class="ar-tile__v ${cls}">${pct(day[a], day[b])}</div>
      <div class="ar-tile__s">${num(day[a])} ${unit} / ${num(day[b])} device · ${rp(day[val])}</div>
      <div class="ar-tile__m">MTD ${pct(m[a], m[b])} <span class="ar-tile__s">(${num(m[a])}/${num(m[b])})</span></div>${extra ? extra(day, m) : ''}</div>`;
  };

  // AR & SOB aksesori; MTD dihitung dari hari pertama yang ada datanya 
  const accTile = (day, m, map, key, note) => {
    if (!day) return `<div class="ar-tile"><div class="ar-tile__k">AR &amp; SOB% Acc</div><div class="ar-day__empty">Belum ada data${last(map)}</div></div>`;
    const first = Object.keys(map).filter((k) => k.slice(0, 7) === key.slice(0, 7)).sort()[0];
    const from = first && +first.slice(8) > 1 ? ` <span class="ar-tile__s">· dari ${+first.slice(8)} ${MON[+first.slice(5, 7) - 1]}</span>` : '';
    const cls = (a, b, ma, mb) => (!b ? '' : a / b >= (mb ? ma / mb : 0) ? 'ar-up' : 'ar-dn');
    // AR Acc & SOB% Acc berdampingan dalam satu baris (Adee 26 Des); keterangan tanggal sekali saja
    return `<div class="ar-acc-pair">${note ? `<div class="ar-acc-pair__note">${note.replace(/^ · /, '')}</div>` : ''}<div class="ar-tile"><div class="ar-tile__k">AR Acc</div>
      <div class="ar-tile__v ${cls(day.acc_q, day.dev, m.acc_q, m.dev)}">${pct(day.acc_q, day.dev)}</div>
      <div class="ar-tile__s">${num(day.acc_q)} acc / ${num(day.dev)} device</div>
      <div class="ar-tile__m">MTD ${pct(m.acc_q, m.dev)} <span class="ar-tile__s">(${num(m.acc_q)}/${num(m.dev)})</span>${from}</div></div>
      <div class="ar-tile"><div class="ar-tile__k">SOB% Acc</div>
      <div class="ar-tile__v ${cls(day.acc_v, day.omset, m.acc_v, m.omset)}">${pct(day.acc_v, day.omset)}</div>
      <div class="ar-tile__s">${rp(day.acc_v)} / ${rp(day.omset)} omset</div>
      <div class="ar-tile__m">MTD ${pct(m.acc_v, m.omset)} <span class="ar-tile__s">(${rp(m.acc_v)})</span>${from}</div></div></div>`;
  };

  // Capture HD: tabel per store untuk tanggal yang tampil di kartu
  function capture(D, ka, ko, kb, kf, MAPI) {
    const lab = (x) => `${+x.slice(8)} ${MON[+x.slice(5, 7) - 1]}`;
    const codes = Object.keys(D.names).sort((a, b) => D.names[a].localeCompare(D.names[b]));
    const A = D.accS[ka] || {}, O = D.opS[ko] || {}, B = D.boltS[kb] || {}, F = D.finS[kf] || {};
    const p1 = (a, b) => (b ? ((a / b) * 100).toFixed(1).replace('.', ',') + '%' : '–');
    // standar Adee (26 Des): hijau = di atas/sama standar, merah = di bawah; trade-in 0 unit = merah
    const STD = { acc: 1.8, sob: 0.08, op: 0.30, bt: 0.35, cnp: 0.03 };
    // standar Financing (Adee 26 Des): rata-rata % harian area 3 bulan terakhir (1 tgl dua bulan lalu s/d tanggal aktif)
    const fy = +kf.slice(0, 4), fmo = +kf.slice(5, 7) - 3;
    const fFrom = `${fmo < 0 ? fy - 1 : fy}-${String(((fmo + 12) % 12) + 1).padStart(2, '0')}-01`;
    const fDays = Object.keys(D.fin).filter((x) => x >= fFrom && x <= kf && D.fin[x].sales > 0).sort();
    STD.fin = fDays.length ? fDays.reduce((t, x) => t + D.fin[x].fn / D.fin[x].sales, 0) / fDays.length : null;
    // standar per store (koreksi Adee): rata-rata % harian store itu sendiri di rentang yang sama
    const finStdS = {};
    Object.keys(D.finS).forEach((x) => { if (x < fFrom || x > kf) return; Object.entries(D.finS[x]).forEach(([cd, o]) => {
      if (!(o.sales > 0)) return; const a = (finStdS[cd] = finStdS[cd] || [0, 0, 0]); a[0] += o.fn / o.sales; a[1]++; a[2] += o.sales; }); });
    // L3M sales (Adee): rata-rata sales harian ex-VAT tiap store di rentang yang sama; Total = rata-rata harian area
    const l3m = (r) => (r.tot ? (fDays.length ? fDays.reduce((t, x) => t + D.fin[x].sales, 0) / fDays.length : null) : finStdS[r.c] ? finStdS[r.c][2] / finStdS[r.c][1] : null);
    const fStd = (r) => (r.tot ? STD.fin : finStdS[r.c] ? finStdS[r.c][0] / finStdS[r.c][1] : null);
    const fSt = (r) => { const sd = fStd(r); return r.f && r.f.sales && sd != null ? (r.f.fn / r.f.sales >= sd ? 1 : -1) : 0; };
    const pc1 = (v) => (v == null ? '–' : (v * 100).toFixed(1).replace('.', ',') + '%');
    const finStd = STD.fin == null ? '' : `${(STD.fin * 100).toFixed(1).replace('.', ',')}%`;
    const st = (a, b, k) => (b && STD[k] != null ? (a / b >= STD[k] ? 1 : -1) : 0);
    const GOOD = '#8fcfa4', BAD = '#e8a0a0', GOOD_BG = 'rgba(110,180,135,0.13)', BAD_BG = 'rgba(210,120,120,0.15)';
    const cols = [
      // sales overall hari itu, ex-VAT (sales di data Financing = SLS ex-tax per site)
      ['Sales', (r) => { const L = l3m(r); return [r.f && rp(r.f.sales), r.f && L != null ? `L3M ${rp(L)}` : '', r.f && L != null ? (r.f.sales >= L ? 1 : -1) : 0]; }, kf],
      ['AR Acc', (r) => [r.a && p1(r.a.acc_q, r.a.dev), r.a && `${num(r.a.acc_q)}/${num(r.a.dev)}`, r.a && st(r.a.acc_q, r.a.dev, 'acc')], ka],
      ['SOB% Acc', (r) => [r.a && p1(r.a.acc_v, r.a.omset), r.a && rp(r.a.acc_v), r.a && st(r.a.acc_v, r.a.omset, 'sob')], ka],
      ['AR Bolttech', (r) => [r.b && p1(r.b.tec, r.b.dev), r.b && `${num(r.b.tec)}/${num(r.b.dev)}`, r.b && st(r.b.tec, r.b.dev, 'bt')], kb],
      ['AR Operator', (r) => [r.o && p1(r.o.qty, r.o.dev), r.o && `${num(r.o.qty)}/${num(r.o.dev)}`, r.o && st(r.o.qty, r.o.dev, 'op')], ko],
      ['Trade-in', (r) => [r.f && `${num(r.f.ti)} unit`, r.f && !r.f.ti && !r.tot ? lastTi(r.c) : '', r.f && (r.f.ti ? 0 : -1)], kf],
      ['SOB CNP', (r) => [r.f && p1(r.f.cnp, r.f.sales), r.f && rp(r.f.cnp), r.f && st(r.f.cnp, r.f.sales, 'cnp')], kf],
      ['Financing', (r) => [r.f && p1(r.f.fn, r.f.sales), r.f && `avg ${pc1(fStd(r))}`, r.f && fSt(r)], kf],
    ];
    // trade-in 0 hari itu: tanggal terakhir ada trade-in + jumlah hari, dihitung inklusif (14 s/d 20 = 7 hari, aturan Adee)
    const lastTi = (code) => {
      const d = Object.keys(D.finS).filter((x) => x < kf && D.finS[x][code] && D.finS[x][code].ti > 0).sort().pop();
      return d ? `(${lab(d)}, ${Math.round((Date.parse(kf) - Date.parse(d)) / 864e5) + 1} hr)` : '(belum ada)';
    };
    const sum = (m, f) => Object.values(m).reduce((t, x) => { f.forEach((k) => { t[k] = (t[k] || 0) + (x[k] || 0); }); return t; }, {});
    // urutan store: paling banyak capai standar di atas; seri = rata-rata (nilai ÷ standar)
    const RAT = [(r) => r.a && r.a.dev && r.a.acc_q / r.a.dev / STD.acc, (r) => r.a && r.a.omset && r.a.acc_v / r.a.omset / STD.sob,
      (r) => r.o && r.o.dev && r.o.qty / r.o.dev / STD.op, (r) => r.b && r.b.dev && r.b.tec / r.b.dev / STD.bt,
      (r) => r.f && r.f.sales && r.f.cnp / r.f.sales / STD.cnp, (r) => r.f && r.f.sales && fStd(r) && r.f.fn / r.f.sales / fStd(r)];
    const rank = (r) => {
      const met = cols.filter(([h, f]) => h !== 'Sales' && (h === 'Trade-in' ? r.f && r.f.ti > 0 : f(r)[2] === 1)).length;
      const rs = RAT.map((g) => g(r)).filter((x) => typeof x === 'number');
      return met * 100 + (rs.length ? rs.reduce((t, x) => t + Math.min(x, 3), 0) / rs.length : 0);
    };
    const list = codes.map((c) => ({ c, n: D.names[c], a: A[c], o: O[c], b: B[c], f: F[c] }))
      .map((r) => ({ ...r, rk: rank(r) })).sort((x, y) => y.rk - x.rk)
      .concat([{ n: 'Total Ade Fajri', tot: 1, a: D.acc[ka], o: sum(O, ['qty', 'dev']), b: sum(B, ['tec', 'dev']), f: D.fin[kf] }]);
    const font = getComputedStyle(document.body).fontFamily;
    // kolom nama selebar nama terpanjang, semua baris satu ukuran & gaya (tanpa dipadatkan)
    const mc = document.createElement('canvas').getContext('2d');
    mc.font = `800 12px ${font}`;
    const NW = Math.max(150, ...list.map((r) => mc.measureText(r.n).width)) + 20;
    // kiri: kartu analisis area (harian + MTD), kanan: tabel per store
    const pctN = (x, y) => (y ? x / y : null);
    const bd = D.bolt[kb], bm = bd && mtd(D.bolt, kb, ['tec', 'dev']);
    const ax = D.acc[kb], axm = ax && mtd(D.acc, kb, ['t12', 't24', 't36']);
    const od = D.op[ko], om = od && mtd(D.op, ko, ['qty', 'dev'].concat(...PROV.map(([, x]) => ['r_' + x, 'q_' + x])));
    const ad = D.acc[ka], am = ad && mtd(D.acc, ka, ['acc_q', 'acc_v', 'dev', 'omset']);
    const tiles = [];
    const sd0 = D.fin[kf], sm0 = sd0 && mtd(D.fin, kf, ['sales']);
    if (sd0) tiles.push({ k: `Sales overall${kf === ka ? '' : ' · ' + lab(kf)}`, txt: rp(sd0.sales), up: null, s: 'tanpa PPN, 11 store', m: rp(sm0.sales), x: [] });
    if (bd) tiles.push({ k: `AR Bolttech${kb === ka ? '' : ' · ' + lab(kb)}`, v: pctN(bd.tec, bd.dev), mv: pctN(bm.tec, bm.dev), std: STD.bt, s: `${num(bd.tec)} TecPro / ${num(bd.dev)} device · standar 35%`, m: `(${num(bm.tec)}/${num(bm.dev)})`,
      x: ax && (ax.t12 + ax.t24 + ax.t36) ? [`Mix 24 bln ${p1(ax.t24, ax.t12 + ax.t24 + ax.t36)} (${num(ax.t24)}/${num(ax.t12 + ax.t24 + ax.t36)}) · MTD ${p1(axm.t24, axm.t12 + axm.t24 + axm.t36)}`] : [] });
    if (od) tiles.push({ k: `AR Operator${ko === ka ? '' : ' · ' + lab(ko)}`, v: pctN(od.qty, od.dev), mv: pctN(om.qty, om.dev), std: STD.op, s: `${num(od.qty)} paket / ${num(od.dev)} device · standar 30%`, m: `(${num(om.qty)}/${num(om.dev)})`,
      x: PROV.map(([n, k]) => `${n}  ${rp(od['r_' + k])} · ${num(od['q_' + k])} pkt · MTD ${rp(om['r_' + k])}`) });
    if (ad) {
      tiles.push({ k: 'AR Acc', v: pctN(ad.acc_q, ad.dev), mv: pctN(am.acc_q, am.dev), std: STD.acc, s: `${num(ad.acc_q)} acc / ${num(ad.dev)} device · standar 180%`, m: `(${num(am.acc_q)}/${num(am.dev)})`, x: [] });
      tiles.push({ k: 'SOB% Acc', v: pctN(ad.acc_v, ad.omset), mv: pctN(am.acc_v, am.omset), std: STD.sob, s: `${rp(ad.acc_v)} / ${rp(ad.omset)} omset · standar 8%`, m: `(${rp(am.acc_v)})`, x: [] });
    }
    const fd = D.fin[kf], fm = fd && mtd(D.fin, kf, ['ti', 'cnp', 'sales', 'fn']);
    if (fd) {
      tiles.push({ k: `Trade-in${kf === ka ? '' : ' · ' + lab(kf)}`, txt: `${num(fd.ti)} unit`, up: fd.ti > 0 ? null : false, s: 'unit trade-in hari itu', m: `${num(fm.ti)} unit`, x: [] });
      tiles.push({ k: `SOB CNP${kf === ka ? '' : ' · ' + lab(kf)}`, v: pctN(fd.cnp, fd.sales), mv: pctN(fm.cnp, fm.sales), std: STD.cnp, s: `${rp(fd.cnp)} / ${rp(fd.sales)} sales · standar 3%`, m: `(${rp(fm.cnp)})`, x: [] });
      tiles.push({ k: `Financing${kf === ka ? '' : ' · ' + lab(kf)}`, v: pctN(fd.fn, fd.sales), mv: pctN(fm.fn, fm.sales), std: STD.fin, s: `${rp(fd.fn)} / ${rp(fd.sales)} sales${finStd ? ' · avg area ' + finStd : ''}`, m: `(${rp(fm.fn)})`, x: [] });
    }
    // catatan otomatis di bawah tabel: toko tanpa jualan, di bawah standar, terbaik
    const has = (m) => Object.keys(m).length > 0;
    // shortcut: nama pendek 11 store Ade di-hardcode, store baru pakai nama panjang
    const SHORT = { X008: 'Lippo Kuta', X009: 'Teuku Umar', X061: 'TSM', X103: 'Gatsu', X109: 'Living World', X113: 'Kuta Square', X130: 'Seminyak Village', X136: 'Dewata Udayana', X140: 'Discovery', X162: 'Gianyar', X181: 'Imam Bonjol' };
    const stores = list.filter((r) => !r.tot).map((r) => ({ ...r, n: SHORT[r.c] || r.n }));
    const notes = [], zero = [];
    stores.forEach((r) => {
      const dev = (r.a && r.a.dev) || (r.o && r.o.dev) || (r.b && r.b.dev) || 0, z = [];
      if (!dev && (has(A) || has(O))) { zero.push(`${r.n} (tidak ada penjualan device)`); return; }
      if (has(O) && !(r.o && r.o.qty)) z.push('operator');
      if (has(B) && !(r.b && r.b.tec)) z.push('Bolttech');
      if (has(F) && !(r.f && r.f.ti)) z.push('trade-in');
      if (has(A) && !(r.a && r.a.acc_q)) z.push('acc');
      if (z.length) zero.push(`${r.n} (${z.join(', ')})`);
    });
    if (zero.length) notes.push('Tidak jualan: ' + zero.join(' · '));
    const below = [];
    cols.forEach(([h, f]) => {
      if (h === 'Trade-in') return;
      const n = stores.filter((r) => f(r)[2] === -1).map((r) => r.n);
      if (n.length) below.push(`${h} (${n.length}): ${n.join(', ')}`);
    });
    if (below.length) notes.push('Di bawah standar: ' + below.join(' · '));
    const score = stores.map((r) => {
      const v = cols.filter(([h]) => h !== 'Sales').map(([, f]) => f(r)[2]).filter((x) => x === 1 || x === -1);
      return { n: r.n, ok: v.filter((x) => x === 1).length, of: v.length };
    }).filter((x) => x.of).sort((a, b) => b.ok / b.of - a.ok / a.of || b.ok - a.ok);
    if (score.length && score[0].ok) {
      const best = score.filter((x) => x.ok === score[0].ok && x.of === score[0].of).map((x) => x.n);
      notes.push(`Terbaik: ${best.join(', ')} (${score[0].ok} dari ${score[0].of} indikator capai standar)`);
    }
    const th = (t) => 86 + t.x.length * 18 + (t.x.length ? 8 : 0);
    const S = 3, PAD = 16, GX = 14, LW = 310, CW = 92, RH = 40;
    const TX = PAD + LW + GX, TW = NW + CW * cols.length, W = TX + TW + PAD;
    // SOB CNP & Financing area (side) pindah ke bawah Catatan di kolom kanan (Adee 26 Des), sisanya di kiri
    const TOP = 54;  // judul tinggal satu baris
    // tukar posisi (Adee 26 Des): semua kartu area di kiri (SOB CNP & Financing di bawah Trade-in), peta di kanan bawah Catatan
    const leftT = tiles;
    const leftH = leftT.reduce((h, t) => h + th(t) + 10, 0);
    // bungkus catatan per baris sesuai lebar gambar
    // catatan di ruang kosong bawah tabel per store (kolom kanan), huruf kecil
    mc.font = `500 10.5px ${font}`;
    const wrap = (t) => t.split(' ').reduce((ls, w) => { const l = ls[ls.length - 1]; if (l && mc.measureText(l + ' ' + w).width < TW - 28) ls[ls.length - 1] = l + ' ' + w; else ls.push(w); return ls; }, []);
    const nl = notes.map(wrap);
    const NH = nl.length ? 34 + nl.reduce((h, l) => h + l.length * 14 + 5, 0) : 0;
    const GH = 24, NY = TOP + GH + RH * (list.length + 1) + 10;
    const SY = NY + (NH ? NH + 4 : 0), MH = MAPI ? Math.max(220, TOP + leftH - 10 - SY) : 0;  // peta setinggi sisa kolom kiri, min 220 supaya peta Indonesia cukup lebar
    const BODY = Math.max(TOP + 6 + leftH, MH ? SY + MH + 6 : NY + NH);
    const H = BODY + 46;
    const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
    const c = cv.getContext('2d'); c.scale(S, S);
    const fmt = (v) => (v == null ? '–' : (v * 100).toFixed(1).replace('.', ',') + '%');
    c.fillStyle = '#111827'; c.fillRect(0, 0, W, H);
    // judul satu baris (Adee 26 Des): Data .. · REVIEW HARIAN .. · AR & SOB ..
    const same = ka === ko && ko === kb;
    let hx = PAD;
    const hpart = (txt, color, f) => { c.fillStyle = color; c.font = f; c.fillText(txt, hx, 36); mc.font = f; hx += mc.measureText(txt).width + 12; };
    hpart(`Data ${lab(same ? ka : (ka || ko || kb))}`, '#f8fafc', `700 19px ${font}`);
    hpart('REVIEW HARIAN · AR COVERAGE ADE FAJRI · 11 STORE', '#ff8c42', `700 11px ${font}`);
    hpart(same ? 'AR & SOB% Acc · AR Operator · AR Bolttech' : `Acc ${lab(ka)} · Operator ${lab(ko)} · Bolttech ${lab(kb)}`, '#94a3b8', `500 11px ${font}`);
    // kartu area
    const drawTile = (t, X, Y, w, h) => {
      c.beginPath(); c.roundRect ? c.roundRect(X, Y, w, h, 12) : c.rect(X, Y, w, h); c.fillStyle = '#1a2232'; c.fill();
      c.textAlign = 'left';
      c.fillStyle = '#94a3b8'; c.font = `700 12px ${font}`; c.fillText(t.k, X + 14, Y + 22);
      const up = t.txt ? t.up : t.v == null || t.std == null ? null : t.v >= t.std;
      c.fillStyle = up == null ? '#f8fafc' : up ? GOOD : BAD; c.font = `800 24px ${font}`; c.fillText(t.txt || fmt(t.v), X + 14, Y + 50);
      c.fillStyle = '#94a3b8'; c.font = `500 11.5px ${font}`; c.fillText(t.s, X + 14, Y + 67, w - 28);
      c.fillStyle = '#f8fafc'; c.font = `700 12px ${font}`; const mt = t.txt ? 'MTD ' : `MTD ${fmt(t.mv)} `; c.fillText(mt, X + 14, Y + 82);
      c.fillStyle = '#94a3b8'; c.font = `500 11.5px ${font}`; mc.font = `700 12px ${font}`; c.fillText(t.m, X + 14 + mc.measureText(mt).width + 2, Y + 82);
      t.x.forEach((line, i) => { c.fillStyle = '#cbd5e1'; c.font = `500 11px ${font}`; c.fillText(line, X + 14, Y + 104 + i * 18, w - 28); });
    };
    let ly = TOP;
    leftT.forEach((t) => { const h = th(t); drawTile(t, PAD, ly, LW, h); ly += h + 10; });
    // peta R4 di kanan bawah Catatan (warna = latar login, tajam); 3 teritori selalu utuh, sisa kotak diisi peta sekitarnya
    if (MH) {
      // peta lebar seluruh Indonesia, dimuat utuh di ruang kanan bawah, tanpa kotak (menyatu dengan latar)
      const sc = Math.min(TW / 940, (MH - 8) / 358), mw = 940 * sc, mh = 358 * sc;
      c.drawImage(MAPI, TX + (TW - mw) / 2, SY + (MH - mh) / 2, mw, mh);
    }
    // tabel per store
    let y = TOP;
    // grup kolom (permintaan Adee): Aksesoris | VAS | Lainnya, dengan garis pemisah
    const GROUPS = [['Sales', 0, 1], ['Aksesoris', 1, 3], ['VAS', 3, 5], ['Lainnya', 5, cols.length]];
    GROUPS.forEach(([g, a, b]) => {
      const gx = TX + NW + CW * a, gw = CW * (b - a);
      c.fillStyle = '#26324a'; c.fillRect(gx + 2, y, gw - 4, GH - 4);
      c.fillStyle = '#ffb27a'; c.font = `800 11px ${font}`; c.textAlign = 'center'; c.fillText(g.toUpperCase(), gx + gw / 2, y + 14);
    });
    y += GH;
    const gTop = y;
    c.fillStyle = '#1e2636'; c.fillRect(TX, y, TW, RH);
    c.fillStyle = '#cbd5e1'; c.font = `700 11.5px ${font}`; c.textAlign = 'left'; c.fillText('Store', TX + 8, y + 25);
    c.textAlign = 'center'; cols.forEach(([h], i) => c.fillText(h, TX + NW + CW * i + CW / 2, y + 25));
    list.forEach((r, j) => {
      y += RH;
      c.fillStyle = r.tot ? '#3a2a1c' : j % 2 ? '#161d2b' : '#111827'; c.fillRect(TX, y, TW, RH);
      c.textAlign = 'left'; c.fillStyle = r.tot ? '#ffb27a' : '#f1f5f9'; c.font = `${r.tot ? 800 : 600} 12px ${font}`;
      c.fillText(r.n, TX + 8, y + 24);
      c.textAlign = 'center';
      cols.forEach(([, f], i) => {
        const [v, sub, sd] = f(r), x = TX + NW + CW * i + CW / 2;
        if (sd) { c.fillStyle = sd > 0 ? GOOD_BG : BAD_BG; c.fillRect(x - CW / 2 + 3, y + 3, CW - 6, RH - 6); }
        c.fillStyle = sd > 0 ? GOOD : sd < 0 ? BAD : r.tot ? '#ffb27a' : '#f8fafc'; c.font = `700 13px ${font}`; c.fillText(v || '–', x, y + 19);
        c.fillStyle = '#94a3b8'; c.font = `500 9.5px ${font}`; c.fillText(sub || '', x, y + 32);
      });
    });
    c.fillStyle = '#4b5a78';
    GROUPS.forEach(([, a]) => c.fillRect(TX + NW + CW * a - 1, gTop, 2, y + RH - gTop));
    c.textAlign = 'left';
    if (nl.length) {
      let ny = NY;
      c.beginPath(); c.roundRect ? c.roundRect(TX, ny, TW, NH - 6, 12) : c.rect(TX, ny, TW, NH - 6); c.fillStyle = '#1a2232'; c.fill();
      c.fillStyle = '#ffb27a'; c.font = `700 11px ${font}`; c.fillText('Catatan', TX + 14, ny + 20);
      ny += 36;
      nl.forEach((ls) => { ls.forEach((l, i) => { c.fillStyle = i ? '#cbd5e1' : '#e2e8f0'; c.font = `500 10.5px ${font}`; c.fillText((i ? '   ' : '• ') + l, TX + 14, ny); ny += 14; }); ny += 5; });
    }
    c.fillStyle = '#64748b'; c.font = `500 10px ${font}`;
    c.fillText(`Standar: AR Acc 180% · SOB% Acc 8% · AR Operator 30% · AR Bolttech 35% · SOB CNP 3% · Financing vs avg harian tiap store${fDays.length ? ` (${lab(fDays[0])}–${lab(kf)})` : ''}, area ${finStd || '–'} · Trade-in 0 = merah`, PAD, H - 26);
    c.fillText('Urutan store: paling banyak capai standar di atas · Hijau = di atas/sama standar, merah = di bawah · Acc tanpa AirPods & Apple Watch · device = iPhone, iPad, Mac · Sales Review R4', PAD, H - 12);
    if (window.r4ShowCapture) window.r4ShowCapture(cv, `review-harian-${ka || ko || kb}.png`, 'Review harian ' + lab(ka || ko || kb));
  }

  // product mix TecPro 24 bulan = qty 24 bln / qty 12+24+36 bln (data dari acc.json, aturan durasi = dashboard Bolttech)
  const mix = (acc, key) => {
    const a = acc[key];
    if (!a || !(a.t12 + a.t24 + a.t36)) return null;
    const m = mtd(acc, key, ['t12', 't24', 't36']);
    return () => `<div class="ar-tile__m">Mix 24 bln ${pct(a.t24, a.t12 + a.t24 + a.t36)} <span class="ar-tile__s">(${num(a.t24)}/${num(a.t12 + a.t24 + a.t36)}) · MTD ${pct(m.t24, m.t12 + m.t24 + m.t36)}</span></div>`;
  };

  function show(d) {
    if (!(d instanceof Date)) return;
    const k = iso(d);
    data.then((D) => {
      const { bolt, op, acc, fin, stores } = D;
      // tanggal hari ini/mendatang belum punya data (run harian = s/d kemarin): tampilkan tanggal data terakhir
      const top = (map) => Object.keys(map).sort().pop() || '';
      const kb = !bolt[k] && k > top(bolt) ? top(bolt) : k, ko = !op[k] && k > top(op) ? top(op) : k;
      const ka = !acc[k] && k > top(acc) ? top(acc) : k;
      const kf = !fin[k] && k > top(fin) ? top(fin) : k;
      const b = bolt[kb], o = op[ko], a = acc[ka];  // trade-in & CNP hanya di Capture (kf)
      const tag = (x) => x === k ? '' : ` · data ${+x.slice(8)} ${MON[+x.slice(5, 7) - 1]}`;
      box.innerHTML = `<div class="ar-day__head"><div class="ar-day__cap">AR coverage Ade Fajri · ${stores} store${tag(kb < ko ? kb : ko)}</div>
        <button type="button" class="btn-mini-pill ar-day__capbtn" aria-label="Capture HD" title="Capture HD"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/></svg></button></div>
        <div class="ar-day__grid">
          ${tile('AR Bolttech', b, b && mtd(bolt, kb, ['tec', 'dev']), 'tec', 'dev', 'TecPro', 'val', bolt, mix(acc, kb))}
          ${tile('AR Operator', o, o && mtd(op, ko, ['qty', 'dev'].concat(...PROV.map(([, x]) => ['r_' + x, 'q_' + x]))), 'qty', 'dev', 'paket', 'rev', op, provs)}
          ${accTile(a, a && mtd(acc, ka, ['acc_q', 'acc_v', 'dev', 'omset']), acc, ka, tag(ka))}
        </div>`;
      box.querySelector('.ar-day__capbtn').addEventListener('click', () => { data = load(); Promise.all([data, mapImg]).then(([N, M]) => capture(N, ka, ko, kb, kf, M)); });
    });
  }
  document.addEventListener('cal:pick', (e) => show(e.detail));
  show(window.__calPick);
})();
