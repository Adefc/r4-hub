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
    '#r4lk .mp .c{fill:rgba(255,255,255,.075);stroke:rgba(255,255,255,.1);stroke-width:1;filter:blur(2.5px)}' +
    '#r4lk .mp .k,#r4lk .mp .j,#r4lk .mp .b{stroke-width:1.6;stroke-linejoin:round}' +
    '#r4lk .mp .k{fill:rgba(249,115,22,.18);stroke:rgba(251,146,60,.55);filter:blur(2.5px) drop-shadow(0 0 16px rgba(249,115,22,.4))}' +
    '#r4lk .mp .j{fill:rgba(59,130,246,.2);stroke:rgba(96,165,250,.6);filter:blur(2.5px) drop-shadow(0 0 16px rgba(59,130,246,.4))}' +
    '#r4lk .mp .b{fill:rgba(168,85,247,.28);stroke:rgba(192,132,252,.7);filter:blur(2px) drop-shadow(0 0 14px rgba(168,85,247,.45))}' +
    '#r4lk .mp .d circle{fill:rgba(255,255,255,.85);filter:blur(1px) drop-shadow(0 0 8px #fff)}' +
    '#r4lk form{position:relative;z-index:1;width:100%;max-width:380px;display:flex;flex-direction:column;gap:14px;padding:28px 22px 24px;border-radius:24px;' +
    'background:rgba(22,27,34,.5);border:1px solid rgba(255,255,255,.1);box-shadow:0 24px 60px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.06);' +
    '-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}' +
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
  var MAP = '<svg class="mp" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 780 732" aria-hidden="true"><path class="c" d="M438 626L448 636L433 645L429 653L424 653L426 648L418 640L403 634L399 625L418 627L426 623ZM62 367L66 375L68 388L75 399L93 403L88 406L84 416L87 423L60 413L56 406L58 400L52 392L51 387L48 385L42 383L32 385L25 382L26 379L35 373L37 364L43 361L48 369L50 366L49 361L53 360L59 362ZM820 -40L820 76L820 57L820 65L817 65L789 51L783 44L779 20L788 9L787 3L779 -7L767 -13L762 -13L759 -10L756 4L747 -1L744 -8L740 -2L734 -1L732 -9L725 -11L719 -6L706 22L701 23L696 17L702 5L705 -12L710 -18L715 -22L736 -26L740 -29L740 -34L744 -39L771 -40L774 -37L775 -28L770 -22L772 -22L788 -29L793 -40ZM816 260L797 281L770 288L751 287L743 281L740 280L694 283L681 280L661 282L643 279L632 284L623 298L621 308L621 317L630 335L641 342L647 355L661 356L666 354L671 345L683 333L690 337L699 337L711 330L736 330L733 326L747 323L755 326L757 331L755 340L749 340L742 335L736 336L710 362L694 368L686 376L676 373L674 375L674 378L683 386L691 390L703 410L712 416L716 428L713 431L710 445L723 455L728 463L734 463L736 469L735 476L729 474L729 476L719 477L705 482L702 485L702 493L686 491L681 487L679 483L685 464L673 457L657 442L656 436L662 427L663 420L662 410L660 407L646 407L630 418L630 422L636 434L637 448L634 463L637 485L631 506L637 524L632 522L618 523L609 528L599 521L594 513L604 477L605 461L599 449L600 442L594 438L580 442L575 436L572 426L574 417L571 409L584 399L587 386L593 377L592 356L600 336L608 327L614 334L609 304L615 298L612 290L617 282L631 261L633 261L637 266L644 266L655 250L663 247L676 250L684 257L717 259L734 266L743 262L777 266L801 251L804 244L812 241L820 232L820 253ZM115 540L127 549L153 551L161 559L164 569L167 572L192 575L200 572L213 576L237 578L243 572L248 561L253 557L259 557L267 567L282 566L290 571L300 572L303 576L322 577L326 589L332 592L332 602L341 606L360 609L383 605L396 612L398 620L395 636L404 649L403 651L398 650L391 645L378 643L350 631L327 636L280 632L244 626L222 616L191 608L170 607L158 612L149 611L132 608L111 599L78 595L77 590L81 582L58 574L30 573L31 569L35 567L35 570L39 571L46 559L51 558L55 545L63 537L93 544L100 540L102 536ZM-40 91L-40 291L-40 279L-29 298L-40 308L-39 330L-18 341L-6 342L1 373L3 377L14 384L13 389L6 397L6 404L19 395L36 395L43 400L56 416L62 429L56 436L54 445L57 453L53 467L55 500L53 527L50 533L45 532L34 522L23 530L6 521L7 536L4 536L-27 503L-40 493ZM492 32L492 36L497 34L505 21L509 22L512 33L524 39L528 46L525 52L526 60L520 65L533 62L540 58L545 66L537 69L539 72L550 67L554 68L561 71L564 76L590 85L590 92L585 96L567 101L550 100L547 107L562 120L562 125L540 130L528 126L520 135L519 137L531 152L525 155L520 151L518 155L502 155L514 163L514 172L524 177L526 182L523 183L528 185L526 187L531 190L543 207L542 211L532 219L543 232L566 247L579 261L576 265L561 267L548 265L536 256L539 264L530 271L521 291L519 313L522 331L510 337L497 349L492 347L490 342L490 353L471 371L477 371L478 377L477 382L473 386L481 388L483 392L481 400L473 402L472 404L475 403L473 416L469 419L467 417L470 425L462 434L458 444L430 456L406 466L401 435L398 439L394 438L392 435L394 429L389 434L383 431L378 436L368 438L365 437L364 428L354 430L341 417L339 427L330 433L324 436L311 433L296 442L293 441L293 422L288 416L285 419L275 417L257 423L253 420L256 416L248 421L243 416L230 419L224 380L218 375L221 361L219 351L211 340L190 332L195 326L186 320L185 316L188 300L190 299L178 286L177 263L178 255L185 250L180 250L183 240L191 232L195 223L205 219L209 226L215 229L225 232L234 231L247 238L256 239L264 244L269 244L261 238L266 230L271 214L268 212L268 205L270 203L274 205L278 205L278 195L281 190L289 186L340 174L377 130L381 117L397 114L420 99L422 99L421 104L437 101L443 92L439 90L437 83L444 76L445 78L450 79L455 75L462 65L466 55L480 39L490 21L493 22ZM666 57L669 60L677 61L672 65L669 62L657 64L655 62L662 56ZM374 584L366 584L359 589L345 589L331 586L329 583L335 576L343 575L379 575L383 580ZM630 90L628 93L625 91L615 98L613 97L613 95L627 87ZM704 43L698 43L692 35L697 33L702 30L713 36ZM747 482L748 493L745 489L742 490L739 506L739 507L742 506L746 509L747 513L742 517L739 516L737 521L732 527L726 527L723 520L731 508L734 485L738 478L743 475ZM726 511L723 516L716 513L712 515L713 506L716 503L713 494L715 491L728 485L730 497L725 506ZM702 518L699 519L692 510L695 504L699 503L702 506ZM750 465L746 469L743 469L739 461L741 459L748 460ZM819 368L820 376L820 378L813 376L797 380L793 374L797 366L807 365ZM748 347L750 356L754 350L757 349L762 353L758 360L751 357L749 364L745 362L747 360L746 352L736 363L732 357L736 347ZM641 552L639 559L638 544L639 531L641 536ZM435 579L432 580L429 576L437 574L442 578ZM537 138L529 140L525 135L528 130L535 133ZM472 455L464 462L461 448L465 434L471 430ZM208 347L200 351L197 350L199 339L205 339L210 342ZM153 152L147 154L144 152L150 148L144 146L140 141L140 138L150 131L156 141L156 147ZM3 251L7 258L4 266L0 266L-3 262L-2 258L-10 259L-10 256L-6 253ZM11 307L14 306L20 311L17 313L8 308L3 310L-2 308L2 299ZM-1 313L4 319L0 324L-3 323L-5 326L-10 319L-8 315ZM-31 314L-40 314L-38 309L-31 311ZM148 420L147 426L142 429L139 429L134 423L133 426L125 428L124 422L123 417L127 403L134 401L149 408L152 413ZM506 13L503 15L503 10L511 6L511 11ZM-21 247L-27 249L-34 247L-32 243L-27 242L-20 245Z"/><path class="k" d="M522 163L527 164L526 170L522 167ZM526 133L535 133L537 138L529 140L525 135ZM388 241L395 240L402 241L408 226L412 224L413 221L410 214L411 210L427 199L423 195L423 186L430 179L432 180L438 179L443 162L443 142L447 132L454 126L461 128L469 125L477 128L481 125L504 127L523 133L519 137L531 152L525 155L520 151L518 155L502 155L507 156L514 163L515 165L513 170L514 172L524 177L526 182L523 183L528 185L526 187L531 190L543 207L542 211L535 218L532 219L543 232L566 247L579 261L576 265L561 267L548 265L536 256L539 264L530 271L521 291L519 313L522 322L522 331L510 337L500 348L497 349L492 347L490 342L490 353L471 371L477 371L477 382L473 386L481 388L482 394L460 391L455 394L453 387L453 382L450 380L450 371L444 359L449 357L452 352L452 343L450 344L438 335L431 312L434 300L427 300L420 307L419 304L421 298L418 289L423 279L419 271L407 275L395 276L381 274L371 278L377 271L378 266L375 264L375 261L388 251ZM208 340L210 346L199 351L197 350L199 339ZM388 241L388 251L375 261L375 264L378 266L377 271L366 284L365 288L353 290L359 302L357 308L350 314L352 317L350 322L346 319L323 328L315 330L305 329L286 341L283 347L277 351L265 361L260 361L257 365L261 366L260 379L266 396L266 409L248 421L243 416L230 419L224 380L218 375L221 361L219 351L215 344L207 338L192 334L191 329L195 326L186 320L185 316L188 300L190 299L178 286L176 268L178 255L185 250L180 250L183 240L191 232L195 223L205 219L202 224L205 229L206 235L240 266L264 258L279 260L292 260L297 255L303 254L307 242L319 238L338 237L340 243L361 248L365 251L376 243ZM471 441L472 455L464 462L461 444L465 434L471 430ZM482 394L481 400L473 402L472 404L475 403L473 416L469 419L467 417L466 419L470 425L462 434L458 444L408 467L405 464L404 448L401 435L398 439L393 437L400 415L411 408L416 397L416 391L425 388L433 381L434 371L437 357L447 354L447 357L444 359L450 371L450 380L453 382L453 387L455 394L460 391ZM393 437L394 429L389 434L383 431L378 436L368 438L365 437L364 428L354 430L341 417L339 427L330 433L324 436L311 433L294 442L293 441L293 422L288 416L285 419L275 417L257 423L253 420L266 409L266 396L260 379L261 366L257 365L260 361L265 361L277 351L283 347L286 341L299 333L305 329L315 330L346 319L350 322L352 317L350 314L357 308L359 302L353 290L365 288L371 278L381 274L395 276L407 275L419 271L422 275L423 279L418 289L421 298L419 304L420 307L427 300L434 300L431 312L437 331L441 338L445 339L450 344L452 343L452 352L449 357L447 357L447 354L437 357L434 371L433 381L425 388L416 391L416 397L411 408L400 415Z"/><path class="j" d="M323 532L326 529L328 529L329 530L329 532L328 534L324 534ZM343 575L379 575L383 578L383 580L375 582L373 585L366 584L359 589L348 589L342 588L331 586L329 583L335 576ZM392 584L395 583L397 585L396 587L394 587ZM287 569L290 571L300 572L305 576L322 577L326 589L332 592L332 602L341 606L350 609L360 609L383 605L395 611L398 616L395 636L398 642L404 647L404 649L403 651L398 650L391 645L386 645L378 643L350 631L341 633L327 636L305 633L280 632L258 629L259 625L269 618L272 614L271 609L268 608L269 605L267 601L269 590L278 592L284 586L284 578L285 572Z"/><path class="b" d="M439 649L442 647L445 649L444 651L443 652ZM442 628L448 635L448 636L442 641L433 645L429 652L428 653L426 654L424 653L426 651L426 648L424 645L422 643L414 637L405 635L403 634L399 629L399 625L405 625L413 627L418 627L420 627L426 623L428 623ZM731 644L719 649L704 650L686 656L683 653L677 653L673 657L661 657L642 652L625 651L616 654L612 648L615 637L619 637L634 630L644 630L678 643L699 638L713 645L717 644L722 637L734 632L737 629L730 627L734 624L739 626L740 633L732 639L734 642ZM621 675L629 680L632 686L640 687L653 702L648 708L638 712L626 708L620 702L604 691L583 688L578 681L581 678L592 675L612 675L618 672ZM550 633L554 634L560 631L564 631L569 637L570 633L577 632L582 638L584 648L570 649L573 653L557 654L555 647L548 654L516 661L502 664L492 660L491 647L493 641L507 635L523 637L532 648L539 649L548 646L549 644L533 634L530 626L537 624L545 625ZM486 645L481 653L483 655L475 657L461 655L454 652L455 650L461 651L463 650L462 637L476 628L489 633ZM820 637L819 687L797 706L770 714L764 711L766 707L769 703L764 699L768 685L779 675L803 666L816 659L820 654ZM738 736L733 736L734 730L742 728L754 719L757 726L749 732ZM695 724L688 722L695 718L700 718L699 721ZM803 626L804 628L820 627L820 634L795 637L797 627ZM791 633L787 640L783 642L781 638L777 638L781 633L784 635L791 628ZM777 631L771 632L762 643L749 641L759 633L756 631L764 632L771 628ZM753 634L752 636L741 636L744 631L753 631ZM599 650L595 649L595 643L598 637L599 639L602 639L602 642L598 647ZM522 635L520 634L520 627L527 626Z"/><g class="d"><circle cx="404" cy="433" r="4"/><circle cx="330" cy="590" r="4"/><circle cx="429" cy="646" r="4"/></g></svg>';
  window.R4MAP = MAP;  // dipakai Capture HD harian (peta tajam di ruang kosong)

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

  // Semua tombol Capture HD di semua halaman: ikon kamera saja, kotak membulat bergaris tipis (Adee 26 Des).
  // Fungsi tombol tidak diubah; teks lama dipakai sebagai aria-label.
  if (typeof document !== 'undefined') {
    var CAM = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/></svg>';
    var isCap = /^(\uD83D\uDCF7\s*)?capture(\s+hd)?\b/i;
    var camify = function (root) {
      if (!root || !root.querySelectorAll) return;
      var list = root.matches && root.matches('button, a') ? [root] : [];
      Array.prototype.push.apply(list, root.querySelectorAll('button, a.btn, a[role="button"]'));
      list.forEach(function (b) {
        var t = (b.textContent || '').trim();
        if (b.classList.contains('r4-capbtn') && !t) return;
        if (!t || t.length > 40 || !isCap.test(t)) return;
        if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', t.replace(/^\uD83D\uDCF7\s*/, ''));
        if (!b.title) b.title = 'Capture HD';
        b.classList.add('r4-capbtn');
        b.innerHTML = CAM;
      });
    };
    var css = document.createElement('style');
    css.textContent = 'button.r4-capbtn,a.r4-capbtn{width:38px!important;height:38px!important;min-width:38px!important;min-height:38px!important;padding:0!important;' +
      'display:inline-flex!important;align-items:center;justify-content:center;flex:none;border-radius:12px!important;overflow:hidden;white-space:nowrap;' +
      'border:1px solid rgba(128,128,128,.32)!important;background:rgba(128,128,128,.12)!important;color:inherit!important;font-size:0!important;line-height:0!important;box-shadow:none!important;gap:0!important}' +
      'button.r4-capbtn svg,a.r4-capbtn svg{width:18px;height:18px;flex:none}' +
      // ikon lama dari ::before/::after (Financing, Operator, Bolttech, dll.) disembunyikan: satu kamera saja (Adee 26 Des)
      '.r4-capbtn::before,.r4-capbtn::after{content:none!important;display:none!important}';
    var start = function () {
      document.head.appendChild(css);
      camify(document.body);
      new MutationObserver(function (ms) {
        ms.forEach(function (m) {
          if (m.type === 'characterData') { var el = m.target.parentElement; if (el) camify(el.closest('button, a') || el); return; }
          m.addedNodes.forEach(function (n) { if (n.nodeType === 1) camify(n); else if (n.parentElement) camify(n.parentElement.closest('button, a') || n.parentElement); });
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  }
})(typeof window !== 'undefined' ? window : globalThis);
