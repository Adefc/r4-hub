/* Kunci data dashboard R4.
   File data di repo terenkripsi: "R4E1" + kunci publik sementara (65 B) + iv (12 B) + AES-GCM(gzip(isi)).
   Kunci AES = HKDF-SHA256(ECDH P-256(kunci sementara, kunci dashboard)). Kunci privat dashboard ada di lock.json,
   dibungkus AES-GCM dengan kunci dari password (PBKDF2-SHA256). Password tidak pernah disimpan di mana pun.
   Mengunci data cukup dengan kunci publik: tools/lock_data.py.
   Muat di <head> sebelum skrip lain. data-core = hanya fungsi (halaman setup). R4Lock.logout() = keluar. */
(function (G) {
  'use strict';
  var C = G.crypto.subtle, TE = new TextEncoder();
  var MAGIC = [82, 52, 69, 49], INFO = TE.encode('r4-dash-v1'), EC = { name: 'ECDH', namedCurve: 'P-256' };

  function unb64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function b64(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }

  async function pwKey(pass, salt, iter) {
    var k = await C.importKey('raw', TE.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: iter }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  // Bungkus kunci privat (pkcs8) dengan password -> isi lock.json.
  async function wrap(pkcs8, pubRaw, pass, user) {
    var salt = G.crypto.getRandomValues(new Uint8Array(16)), iv = G.crypto.getRandomValues(new Uint8Array(12)), iter = 600000;
    var ct = await C.encrypt({ name: 'AES-GCM', iv: iv }, await pwKey(pass, salt, iter), pkcs8);
    return { v: 1, user: user, kdf: 'PBKDF2-SHA256', iter: iter, salt: b64(salt), iv: b64(iv), priv: b64(ct), pub: b64(pubRaw) };
  }
  async function makeLock(pass, user) {
    var kp = await C.generateKey(EC, true, ['deriveBits']);
    return wrap(await C.exportKey('pkcs8', kp.privateKey), await C.exportKey('raw', kp.publicKey), pass, user);
  }
  async function pkcs8Of(lock, pass) {
    try { return await C.decrypt({ name: 'AES-GCM', iv: unb64(lock.iv) }, await pwKey(pass, unb64(lock.salt), lock.iter), unb64(lock.priv)); }
    catch (e) { throw new Error('Password salah'); }
  }
  async function unlock(lock, pass) { return C.importKey('pkcs8', await pkcs8Of(lock, pass), EC, false, ['deriveBits']); }
  // Ganti password: kunci dashboard tetap sama, jadi data tidak perlu dikunci ulang.
  async function rewrap(lock, oldPass, newPass) { return wrap(await pkcs8Of(lock, oldPass), unb64(lock.pub), newPass, lock.user); }

  function isLocked(u8) { if (u8.length <= 81) return false; for (var i = 0; i < 4; i++) if (u8[i] !== MAGIC[i]) return false; return true; }
  async function decrypt(priv, u8) {
    var epk = await C.importKey('raw', u8.slice(4, 69), EC, false, []);
    var hk = await C.importKey('raw', await C.deriveBits({ name: 'ECDH', public: epk }, priv, 256), 'HKDF', false, ['deriveKey']);
    var k = await C.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: INFO }, hk, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    var gz = await C.decrypt({ name: 'AES-GCM', iv: u8.slice(69, 81) }, k, u8.slice(81));
    return new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }

  var core = { makeLock: makeLock, unlock: unlock, rewrap: rewrap, isLocked: isLocked, decrypt: decrypt };
  if (typeof document === 'undefined') { G.R4LockCore = core; return; } // tes di node
  G.R4Lock = core;
  var me = document.currentScript;
  if (me.hasAttribute('data-core')) return;

  var ROOT = new URL('../', me.src).href, rawFetch = G.fetch.bind(G), giveKey, keyP = new Promise(function (r) { giveKey = r; });

  function db(mode, fn) {
    return new Promise(function (res, rej) {
      var o = indexedDB.open('r4lock', 1);
      o.onupgradeneeded = function () { o.result.createObjectStore('k'); };
      o.onerror = function () { rej(o.error); };
      o.onsuccess = function () {
        var tx = o.result.transaction('k', mode), q = fn(tx.objectStore('k'));
        tx.oncomplete = function () { res(q.result); };
        tx.onerror = function () { rej(tx.error); };
      };
    });
  }
  function logout() { sessionStorage.removeItem('r4lock'); return db('readwrite', function (s) { return s.delete('priv'); }).catch(function () {}); }
  core.logout = function () { logout().then(function () { location.reload(); }); };

  G.fetch = function (input, init) {
    var url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href);
    if (url.origin !== location.origin || (init && init.method && init.method !== 'GET')) return rawFetch(input, init);
    return rawFetch(input, init).then(function (r) {
      if (!r.ok) return r;
      return r.clone().arrayBuffer().then(function (buf) {
        var u8 = new Uint8Array(buf);
        if (!isLocked(u8)) return r;
        return keyP.then(function (k) { return decrypt(k, u8); }).then(function (plain) {
          return new Response(plain, { status: 200, headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream' } });
        }, function (e) {
          // kunci di perangkat tidak cocok (mis. kunci dashboard dibuat ulang): keluar dan minta masuk lagi, sekali saja
          if (!sessionStorage.getItem('r4lock_retry')) { sessionStorage.setItem('r4lock_retry', '1'); logout().then(function () { location.reload(); }); }
          throw e;
        });
      });
    });
  };

  var CSS = '#r4lk{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px 20px;overflow:auto;' +
    'color:#e6edf3;font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#0a0d14}' +
    // latar: cahaya oranye & biru lembut + grid tipis yang memudar ke tepi (CSS saja, tanpa gambar)
    '#r4lk:before,#r4lk:after{content:"";position:fixed;inset:0;pointer-events:none}' +
    '#r4lk:before{background:radial-gradient(60vmax 60vmax at 0% 0%,rgba(249,115,22,.38),transparent 60%),' +
    'radial-gradient(55vmax 55vmax at 100% 100%,rgba(56,99,235,.32),transparent 60%),radial-gradient(40vmax 40vmax at 90% 10%,rgba(168,85,247,.16),transparent 60%)}' +
    '#r4lk:after{background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);' +
    'background-size:32px 32px;-webkit-mask-image:radial-gradient(circle at 50% 45%,#000 0,transparent 75%);mask-image:radial-gradient(circle at 50% 45%,#000 0,transparent 75%)}' +
    '#r4lk .mp{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:.8}' +
    '#r4lk .mp .c{fill:rgba(255,255,255,.04);stroke:rgba(255,255,255,.06);stroke-width:1;filter:blur(3px)}' +
    '#r4lk .mp .k,#r4lk .mp .j,#r4lk .mp .b{stroke-width:1.6;stroke-linejoin:round}' +
    '#r4lk .mp .k{fill:rgba(249,115,22,.18);stroke:rgba(251,146,60,.55);filter:blur(2.5px) drop-shadow(0 0 16px rgba(249,115,22,.4))}' +
    '#r4lk .mp .j{fill:rgba(59,130,246,.2);stroke:rgba(96,165,250,.6);filter:blur(2.5px) drop-shadow(0 0 16px rgba(59,130,246,.4))}' +
    '#r4lk .mp .b{fill:rgba(168,85,247,.28);stroke:rgba(192,132,252,.7);filter:blur(2px) drop-shadow(0 0 14px rgba(168,85,247,.45))}' +
    '#r4lk .mp .d circle{fill:rgba(255,255,255,.85);filter:blur(1px) drop-shadow(0 0 8px #fff)}' +
    '#r4lk .mp .l text{fill:rgba(255,255,255,.6);font:700 19px system-ui,-apple-system,sans-serif;letter-spacing:.18em}' +
    '#r4lk form{position:relative;z-index:1;width:100%;max-width:380px;display:flex;flex-direction:column;gap:14px;padding:28px 22px 24px;border-radius:24px;' +
    'background:rgba(22,27,34,.62);border:1px solid rgba(255,255,255,.09);box-shadow:0 24px 60px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.06);' +
    '-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}' +
    '#r4lk .lg{width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;color:#fff;' +
    'background:linear-gradient(135deg,#fb923c,#ea580c);box-shadow:0 10px 30px rgba(249,115,22,.45);margin-bottom:4px}' +
    '#r4lk .t{font-size:24px;font-weight:700}#r4lk .s{color:#a3adb8;font-size:14px;margin:-8px 0 6px}' +
    '#r4lk label{font-size:14px;color:#a3adb8;display:flex;flex-direction:column;gap:6px}' +
    '#r4lk input{font:inherit;color:inherit;background:rgba(13,17,23,.72);border:1px solid #30363d;border-radius:14px;padding:14px;min-height:50px;box-sizing:border-box}' +
    '#r4lk input:focus{outline:2px solid #f97316;outline-offset:1px;border-color:transparent}' +
    '#r4lk button{font:inherit;font-weight:700;color:#fff;background:linear-gradient(135deg,#fb923c,#ea580c);border:0;border-radius:14px;min-height:52px;cursor:pointer;' +
    'box-shadow:0 10px 24px rgba(234,88,12,.35);margin-top:4px}' +
    '#r4lk button:active{transform:scale(.98)}#r4lk button[disabled]{opacity:.6}#r4lk .e{color:#ff7b72;font-size:14px;min-height:20px;margin:-4px 0}' +
    '#r4lk .f{color:#6e7681;font-size:12px;text-align:center}' +
    '@media (prefers-reduced-transparency:reduce){#r4lk form{background:#161b22;-webkit-backdrop-filter:none;backdrop-filter:none}}';

  // Peta 3 teritori Region 4 (Natural Earth 50m, domain publik; dibuat tools/mkmap.py)
  var MAP = '<svg class="mp" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 708 834" aria-hidden="true"><path class="c" d="M863 793L844 800L822 801L806 808L795 810L791 805L781 805L776 811L767 810L758 812L729 804L715 805L703 803L691 807L684 798L688 781L694 782L717 771L733 770L741 775L757 778L783 791L814 783L835 794L842 792L849 782L867 774L871 769L862 767L867 762L875 765L876 776L865 785L867 790ZM697 838L709 846L713 855L726 856L746 878L738 888L722 894L705 888L696 878L672 862L658 862L641 858L634 847L638 842L654 838L684 839L693 834ZM591 775L596 777L605 772L613 773L619 781L621 776L632 774L635 776L639 783L639 790L644 796L642 799L636 801L630 798L621 800L626 806L620 804L602 807L599 796L587 806L568 812L560 811L539 818L529 818L520 822L503 816L503 796L506 788L513 786L526 778L537 782L550 782L564 799L574 800L582 795L588 795L590 792L582 785L575 784L565 777L560 768L561 765L571 761L583 763ZM494 793L487 805L491 809L479 812L458 808L448 806L447 803L448 801L458 802L461 801L460 782L469 774L480 768L499 776L500 779ZM423 765L429 768L438 780L416 793L409 805L405 807L401 806L404 802L404 798L393 786L370 777L365 769L365 763L392 767L405 760ZM-141 376L-134 388L-131 407L-122 424L-95 430L-102 435L-107 450L-104 460L-111 459L-129 450L-144 445L-150 435L-148 426L-156 414L-157 407L-162 404L-171 401L-186 403L-196 399L-196 394L-182 385L-182 375L-179 373L-169 368L-162 380L-159 376L-161 368L-155 366L-145 368ZM989 216L978 226L962 248L949 253L921 258L892 256L881 247L876 246L807 250L787 246L757 249L731 244L724 245L714 252L704 266L701 274L697 288L698 302L702 315L710 328L727 338L736 358L758 360L765 356L773 343L791 326L800 332L814 332L833 321L869 321L866 316L886 310L899 315L902 323L899 336L890 336L885 330L879 328L870 330L864 334L846 357L831 369L808 378L799 388L795 390L790 390L780 386L777 389L777 393L786 399L790 405L802 410L821 441L834 450L834 459L840 468L835 473L831 493L851 509L852 515L857 521L867 520L870 530L868 540L859 536L859 541L844 541L823 548L819 553L820 564L818 566L811 567L795 563L787 557L785 551L788 533L793 522L788 517L775 511L751 489L750 480L759 466L760 457L759 441L755 436L742 434L735 436L712 453L711 459L720 477L722 498L719 507L718 521L721 553L713 585L719 600L722 611L715 608L693 611L679 618L664 607L659 601L658 595L667 569L667 561L673 541L673 518L665 500L666 489L658 484L636 488L628 480L625 465L627 452L623 439L642 425L646 404L655 392L657 386L654 376L655 360L666 330L679 317L687 328L679 281L680 279L686 277L688 274L685 262L691 249L698 242L699 234L710 224L712 218L715 217L721 225L727 227L732 225L741 214L748 201L754 197L761 196L769 200L780 201L787 210L792 212L808 211L822 214L842 215L866 225L870 225L874 221L880 219L932 225L952 215L961 205L968 202L972 192L983 188L995 174L1006 177L1010 186L1003 193L998 205ZM-62 636L-56 643L-44 649L-16 654L-9 652L-4 653L7 664L12 680L17 683L54 688L66 685L85 690L108 690L122 693L127 690L131 684L138 667L146 661L154 662L167 677L177 678L188 675L200 682L215 684L221 690L248 692L255 709L264 714L264 729L277 735L291 739L306 739L340 734L361 744L363 756L359 780L363 790L372 797L372 800L371 802L364 800L353 793L346 794L332 790L291 773L277 775L257 781L223 775L187 774L132 765L98 749L53 738L20 736L10 738L3 744L-11 743L-36 737L-51 729L-67 724L-106 721L-117 718L-119 715L-119 710L-113 699L-147 688L-189 686L-188 680L-182 676L-181 681L-175 683L-169 676L-165 664L-162 666L-157 663L-152 643L-148 637L-140 631L-134 634L-103 638L-94 642L-88 640L-83 637L-81 630ZM504 -125L503 -120L511 -124L524 -142L530 -140L534 -125L553 -115L558 -105L558 -100L553 -96L555 -84L553 -80L546 -77L565 -80L576 -87L583 -76L572 -71L574 -66L591 -73L597 -72L607 -68L612 -60L633 -50L647 -50L651 -46L651 -36L644 -30L616 -22L599 -25L592 -23L587 -14L595 -4L610 6L612 8L609 13L576 21L558 15L552 24L546 28L544 31L550 37L550 40L560 48L563 55L554 58L547 52L543 58L519 59L526 60L537 70L539 74L535 81L537 84L553 92L554 99L550 100L558 103L554 106L563 111L569 123L580 137L578 143L569 152L563 154L581 174L614 197L627 210L634 213L635 217L630 223L608 227L588 224L571 210L575 218L574 223L561 232L547 262L544 295L549 309L550 322L530 332L516 347L511 349L504 347L500 339L501 356L489 364L487 372L473 383L481 383L483 391L481 399L475 404L488 408L490 414L488 427L475 429L474 432L479 431L476 450L470 455L466 452L466 458L471 464L466 467L459 477L453 492L411 510L378 526L375 525L372 498L368 479L363 485L357 483L354 478L357 470L350 478L341 473L334 480L318 483L314 481L313 468L308 467L297 471L278 452L274 467L261 475L252 480L233 475L224 479L210 489L205 488L205 459L198 449L194 455L178 452L152 460L146 456L150 451L138 457L130 449L119 452L114 455L111 454L102 396L94 388L98 368L95 352L83 337L63 328L56 329L52 324L52 320L58 314L46 306L43 299L48 277L51 274L33 255L31 221L34 208L44 201L37 202L41 186L52 174L59 161L74 154L79 165L88 170L103 174L117 173L137 183L150 184L162 192L169 192L159 187L158 183L159 178L165 172L166 162L172 148L169 144L169 133L171 130L177 134L183 133L183 118L187 111L200 105L223 101L275 86L303 52L331 21L337 1L354 0L361 -4L396 -25L399 -25L398 -18L418 -20L422 -22L429 -30L431 -36L424 -39L421 -49L432 -60L433 -57L440 -56L444 -56L449 -61L451 -67L460 -77L464 -92L486 -115L501 -143L506 -141L507 -134ZM766 -89L769 -84L779 -84L781 -82L774 -76L769 -81L761 -78L757 -79L752 -78L749 -81L750 -84L758 -90ZM327 702L315 703L304 709L284 709L262 704L260 700L268 690L280 689L334 688L341 695L329 699ZM711 -39L707 -34L703 -37L702 -34L689 -28L685 -28L686 -32L706 -44L708 -44ZM822 -110L814 -109L805 -121L806 -124L811 -125L819 -128L835 -120L831 -119L828 -113ZM819 602L815 604L805 591L808 585L808 582L814 581L818 586ZM808 300L810 303L809 306L801 305L797 308L795 308L796 305L801 300ZM728 654L725 664L722 647L723 642L725 623L728 630ZM809 911L798 909L808 902L816 903L815 908ZM664 800L659 800L659 791L663 782L665 784L669 785L669 789L663 796ZM419 694L414 695L409 693L409 690L410 688L421 686L429 692ZM571 33L560 36L554 29L556 21L558 20L569 25ZM556 79L555 81L550 76L549 70L557 72ZM474 508L462 519L460 516L461 505L457 498L463 476L472 471ZM79 347L67 353L62 350L65 335L73 335L81 338L82 342ZM-5 55L-13 57L-18 54L-9 47L-19 45L-24 37L-24 33L-9 23L-9 27L0 37L0 46ZM-12 456L-14 465L-21 470L-25 469L-28 464L-33 461L-35 466L-47 469L-46 463L-48 460L-50 451L-48 448L-44 430L-34 428L-20 432L-11 438L-7 446ZM179 131L175 130L174 112L177 110ZM549 778L545 777L545 767L556 765Z"/><path class="k" d="M549 70L554 70L557 72L555 81L550 76ZM555 26L569 25L571 33L560 36L554 29ZM349 188L359 186L367 189L369 188L376 175L378 165L384 162L386 157L382 146L383 141L394 135L407 125L407 122L401 118L401 106L411 94L415 96L423 94L426 88L427 75L430 69L429 58L430 40L437 24L443 21L448 15L457 19L464 15L470 14L481 18L487 14L491 16L522 16L533 18L543 24L550 26L546 28L544 31L550 37L550 40L560 48L563 55L559 57L554 58L547 52L546 56L543 58L519 59L526 60L537 70L539 74L535 81L537 84L553 92L554 99L550 100L558 103L554 106L563 111L569 123L580 137L578 143L573 146L569 152L563 154L581 174L614 197L627 210L634 213L635 217L630 223L621 226L608 227L588 224L582 220L577 214L571 210L575 218L574 223L571 226L561 232L547 262L544 295L549 309L550 322L530 332L516 347L511 349L504 347L500 339L500 345L502 352L501 356L489 364L487 372L476 379L473 383L481 383L483 391L481 399L475 404L488 408L490 414L489 418L456 412L448 417L445 407L446 399L441 396L440 383L432 364L439 362L444 354L444 341L440 342L434 335L424 329L419 311L416 307L412 295L417 276L413 274L407 276L396 287L394 282L397 273L393 259L394 254L401 244L399 238L395 232L380 236L376 239L359 241L347 237L338 237L334 240L323 242L331 232L333 224L328 222L328 217L348 203ZM29 368L33 370L33 373L26 376L24 370ZM78 336L81 338L81 345L67 353L64 353L62 350L65 335L73 335ZM349 188L348 203L328 217L328 222L333 224L331 232L315 251L313 257L308 260L301 259L295 261L303 272L305 279L302 287L296 291L291 298L294 301L291 309L286 304L251 318L246 318L239 321L223 320L220 324L214 325L195 337L191 342L191 347L181 352L164 368L157 368L151 373L157 376L158 388L156 395L157 404L164 420L164 440L138 457L130 449L119 452L114 455L111 454L102 396L100 393L94 388L94 381L97 375L98 368L95 352L88 342L77 333L53 327L52 324L52 320L58 314L46 306L43 299L43 292L48 277L51 274L40 261L33 255L30 228L34 208L44 201L37 202L41 186L52 174L59 161L74 154L68 162L70 168L74 169L75 179L98 202L126 224L162 213L173 213L185 216L192 215L205 215L211 209L221 207L227 190L245 182L273 182L275 183L276 190L303 198L307 197L313 202L330 190ZM476 488L480 481L482 480L481 484L479 494ZM473 488L475 502L473 505L474 508L462 519L460 516L461 505L457 498L457 493L463 476L472 471ZM489 418L488 427L483 428L477 427L475 429L474 432L479 431L476 450L473 454L470 455L466 452L465 455L471 464L466 467L459 477L453 492L378 526L374 523L372 498L368 479L363 485L355 481L366 449L374 445L377 442L383 437L385 430L390 421L389 416L390 412L404 408L416 398L414 396L418 390L416 382L422 362L437 358L437 362L432 364L440 383L441 396L446 399L445 407L448 417L456 412ZM355 481L354 478L357 470L350 478L347 477L341 473L334 480L324 483L318 483L314 481L313 468L308 467L297 471L278 452L274 467L261 475L252 480L233 475L224 479L213 488L207 489L205 488L205 459L202 452L198 449L194 455L186 454L178 452L159 459L152 460L148 459L146 456L147 453L164 440L164 420L157 404L156 395L158 388L157 376L151 373L157 368L164 368L181 352L191 347L191 342L195 337L214 325L220 324L223 320L239 321L246 318L251 318L286 304L291 309L294 301L291 298L296 291L302 287L305 279L303 272L295 261L301 259L308 260L313 257L315 251L323 242L334 240L338 237L347 237L359 241L376 239L380 236L395 232L399 238L401 244L394 254L393 259L397 273L394 282L396 287L407 276L413 274L417 276L412 295L416 307L419 311L421 322L424 329L427 332L434 335L440 342L444 341L444 354L439 362L437 362L437 358L422 362L416 382L418 390L414 396L416 398L404 408L390 412L389 416L390 421L385 430L383 437L377 442L374 445L366 449Z"/><path class="j" d="M251 624L255 620L257 620L260 621L259 625L258 627L252 627ZM280 689L334 688L340 694L341 695L329 699L326 703L315 703L309 708L304 709L288 709L278 709L262 704L260 700L268 690ZM354 702L357 700L359 701L361 704L360 706L357 706ZM197 680L200 682L215 684L221 690L224 690L235 690L248 692L255 709L264 714L264 729L277 735L291 739L306 739L321 738L340 734L359 742L361 744L363 750L363 756L359 772L359 780L363 790L372 797L372 800L371 802L364 800L359 798L356 795L353 793L346 794L332 790L291 773L277 775L270 778L257 781L223 775L187 774L176 772L153 769L154 763L162 757L170 752L174 746L172 740L167 738L169 733L167 728L168 715L169 711L183 715L184 712L192 705L192 694L194 684Z"/><path class="b" d="M425 799L430 796L433 799L433 802L431 804ZM429 768L437 778L438 780L430 787L416 793L414 796L410 804L408 806L405 807L401 806L404 802L404 798L402 794L399 790L387 782L380 780L373 779L370 777L365 769L364 766L365 763L373 764L386 767L392 767L396 766L405 760L407 760L423 765Z"/><g class="d"><circle cx="371" cy="475" r="4"/><circle cx="261" cy="711" r="4"/><circle cx="409" cy="795" r="4"/></g><g class="l"><text x="318" y="102" text-anchor="middle">KALIMANTAN</text><text x="234" y="813" text-anchor="middle">JAWA TIMUR</text><text x="450" y="819" text-anchor="start">BALI</text></g></svg>';

  function gate(msg) {
    var show = function () {
      if (document.getElementById('r4lk')) return;
      var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      var el = document.createElement('div'); el.id = 'r4lk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'r4lkT');
      el.innerHTML = MAP + '<form autocomplete="on"><div class="lg" aria-hidden="true">R4</div><div class="t" id="r4lkT">Sales Review R4</div><div class="s">Masuk untuk membuka dashboard</div>' +
        '<label>Username<input type="text" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>' +
        '<label>Password<input type="password" name="password" autocomplete="current-password" required></label>' +
        '<div class="e" role="alert" aria-live="polite"></div><button type="submit">Masuk</button><div class="f">Data terkunci · Region 4</div></form>';
      document.body.appendChild(el);
      el.querySelector('.mp').setAttribute('preserveAspectRatio', innerWidth < innerHeight ? 'xMidYMid slice' : 'xMidYMid meet');
      var f = el.querySelector('form'), err = el.querySelector('.e'), btn = el.querySelector('button');
      if (msg) err.textContent = msg;
      f.username.focus();
      f.addEventListener('submit', async function (ev) {
        ev.preventDefault(); err.textContent = ''; btn.disabled = true; btn.textContent = 'Membuka…';
        try {
          var lock = await (await rawFetch(ROOT + 'lock.json', { cache: 'no-cache' })).json();
          if (f.username.value.trim().toLowerCase() !== lock.user) throw new Error('Username atau password salah');
          var key = await unlock(lock, f.password.value).catch(function () { throw new Error('Username atau password salah'); });
          sessionStorage.setItem('r4lock', '1'); sessionStorage.removeItem('r4lock_retry');
          await db('readwrite', function (s) { return s.put({ key: key, session: true }, 'priv'); }).catch(function () {});
          el.remove(); giveKey(key);
        } catch (e) {
          err.textContent = /salah/.test(e.message) ? e.message : 'Gagal membuka. Cek koneksi lalu coba lagi.';
          btn.disabled = false; btn.textContent = 'Masuk';
        }
      });
    };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  }

  db('readonly', function (s) { return s.get('priv'); }).then(function (v) {
    // selalu minta login: kunci hanya berlaku selama tab/aplikasi ini terbuka (Adee, 25 Des)
    if (v && v.key && sessionStorage.getItem('r4lock')) giveKey(v.key);
    else { if (v) logout(); gate(sessionStorage.getItem('r4lock_retry') ? 'Silakan masuk lagi.' : ''); }
  }, function () { gate(''); });
})(typeof window !== 'undefined' ? window : globalThis);
