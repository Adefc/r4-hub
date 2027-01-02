(function(){
var B=window.BV, C=['#ff8c42','#5fe0b8','#f2c26b','#79b8ff','#ec4899','#a78bfa','#2dd4bf','#fb7185']; /* palet tema iBox Analytics */
/* ---- Region 4: filter territory untuk semua data, calc dan gambar ---- */
var TOTK='Total'; B.state.ter=B.state.ter||'';
var _dd=dash.data.bind(dash), _dc=dash.calc.bind(dash), _dw=dash.draw.bind(dash), CALCS={}, DRAWS=[];
var FIL={stores:1,daily:1,weekly:1,ero:1};
B.state.lob=B.state.lob||''; B.state.tshG=B.state.tshG||'';
function passF(x,id){ var T=B.state.ter||'', L=B.state.lob||'', G=B.state.tshG||''; if(T&&x.ter!==T) return false; if(G&&x.tsh!==G) return false;
if(L&&lobOf(x)!==L) return false; return true; }
/* LOB = atasan TSH (Syahrir, Deni Agus Halim, Nanang Khotib, Fajar Fadhillah) dari kolom LOB file target */
var _lobm=null, _lobd=null; function lobOf(x){ if(x.lob) return x.lob; var r=_dd('stores'); if(r.status!=='ok'||!r.data) return ''; if(_lobd!==r.data){ _lobd=r.data; _lobm={}; r.data.forEach(s=>{ if(s.lob) _lobm[s.ter+'|'+s.tsh]=s.lob; }); } return _lobm[x.ter+'|'+x.tsh]||''; }
function LOBS(T){ var r=_dd('stores'); if(r.status!=='ok'||!r.data) return []; T=T||''; var seen={}, out=[]; r.data.forEach(s=>{ if(s.lob&&s.lob!=='-'&&(!T||s.ter===T)&&!seen[s.lob]){ seen[s.lob]=1; out.push(s.lob); } }); return out.sort(); }
function lobTer(L){ var r=_dd('stores'); var s=r.status==='ok'&&r.data?r.data.find(x=>x.lob===L):null; return s?s.ter:''; }
function aggTsh(st){ var i0=_dd('info'), I=(i0.data&&i0.data[0])||{}; var day=Number(I.day)||1, dim=Number(I.days_in_month)||30, dl=Math.max(1,dim-day), wd=Number(I.week_days)||7;
var F=['target','mtd','w_prev','w_cur','dev','tec','m12','m24','m36','prev','prev_dev','prev_tec','d0','d7','a7','prev_same','ly','ly_tec','ytd','ytd_ly','l3m_tec','l3m_dev','rf_q','rf_a'];
function fin(g,extra){ var o={}; F.forEach(f=>o[f]=d3.sum(g,s=>Number(s[f])||0)); var est=o.mtd/day*dim;
Object.assign(o,{ach:o.target?o.mtd/o.target:0,est:est,est_pct:o.target?est/o.target:0,need_daily:(o.target-o.mtd)/dl,wow:o.w_prev?(o.w_cur*7/wd)/o.w_prev-1:null,
ar:o.dev?o.tec/o.dev:0,ar_prev:o.prev_dev?o.prev_tec/o.prev_dev:null,mix_total:o.m12+o.m24+o.m36,mom:o.prev?est/o.prev-1:null,stores:g.length},extra);
o.ar_mom=(o.ar_prev!=null&&o.dev)?o.ar-o.ar_prev:null; return o; }
var out=[], by={}; st.forEach(s=>{ (by[s.tsh]=by[s.tsh]||[]).push(s); });
Object.keys(by).sort((a,b)=>d3.sum(by[b],s=>Number(s.mtd))-d3.sum(by[a],s=>Number(s.mtd))).forEach(k=>out.push(fin(by[k],{tsh:k,ter:by[k][0].ter,lob:by[k][0].lob,level:'tsh'})));
out.push(fin(st,{tsh:TOTK,ter:B.state.ter||'R4',level:'total'})); return out; }
function DD(id){ var r=_dd(id), T=B.state.ter||''; if(r.status!=='ok'||!r.data) return r;
if(id==='tsh'){ if(B.state.lob||B.state.tshG){ var sv=DD('stores'); if(sv.status!=='ok') return sv; return Object.assign({},r,{data:aggTsh(sv.data)}); }
return Object.assign({},r,{data:r.data.filter(x=>T?x.ter===T:(x.level==='tsh'||x.ter==='R4'))}); }
if(FIL[id]&&(T||B.state.lob||B.state.tshG)) return Object.assign({},r,{data:r.data.filter(x=>passF(x,id))});
var c=CALCS[id]; if(c){ var ins=c.inputs.map(x=>DD(x)); if(ins.some(x=>x.status!=='ok')) return r;
try{ return Object.assign({},r,{data:c.fn.apply(null,ins.map(x=>x.data))}); }catch(e){ return r; } }
return r; }
function DC(id,o){ CALCS[id]=o; return _dc(id,o); }
function DW(n,fn){ if(fn){ if(DRAWS.indexOf(n)<0) DRAWS.push(n); return _dw(n,fn); } return _dw(n); }
function TERS(){ var i0=_dd('info'); var t=i0.status==='ok'&&i0.data&&i0.data[0]&&i0.data[0].territories; if(typeof t==='string'){ try{ t=JSON.parse(t); }catch(e){ t=[]; } } return Array.isArray(t)?t:[]; }
function AREA(){ var T=B.state.ter, base='Region 4'; if(T){ var t=TERS().find(x=>x.ter===T); base=t?t.label:T; } return base+(B.state.lob?' · LOB '+B.state.lob:'')+(B.state.tshG?' · TSH '+B.state.tshG:''); }
B.AREA=AREA;
try{ Object.defineProperty(B,'ORDER',{configurable:true,get:function(){ var d=DD('tsh'); return d.status==='ok'&&d.data?d.data.filter(x=>x.level==='tsh').map(x=>x.tsh):[]; }}); }catch(e){}
var swT=0;
function applyView(mut){ var ov=document.getElementById('bv-swload'); if(ov) ov.hidden=false; clearTimeout(swT);
setTimeout(()=>{ try{ mut(); var s=document.getElementById('bv-f-tsh'); if(s) s.value=''; B.state.tsh=''; DRAWS.forEach(n=>{ try{ _dw(n); }catch(e){} }); }finally{ swT=setTimeout(()=>{ if(ov) ov.hidden=true; },220); } },40); }
function setTer(T){ applyView(()=>{ B.state.ter=T||''; B.state.tshG=''; if(B.state.lob&&LOBS(B.state.ter).indexOf(B.state.lob)<0) B.state.lob=''; }); }
/* pilih LOB = territory otomatis ikut territory LOB tsb */
function setLob(L){ applyView(()=>{ B.state.lob=L||''; B.state.tshG=''; if(L){ var t=lobTer(L); if(t) B.state.ter=t; } }); }
function setTshG(G){ applyView(()=>{ B.state.tshG=G||''; }); }
DW('lobpick',sel=>{ var r=_dd('stores'); if(r.status!=='ok'||!r.data) return; var ls=LOBS(), lab={}; TERS().forEach(x=>lab[x.ter]=x.label);
sel.replaceChildren(new Option('Semua LOB',''),...ls.map(l=>new Option(l+' · '+(lab[lobTer(l)]||lobTer(l)),l))); sel.value=B.state.lob||''; sel.onchange=()=>setLob(sel.value); });
DW('tshpick',sel=>{ var r=_dd('tsh'); if(r.status!=='ok'||!r.data) return; var T=B.state.ter||'', L=B.state.lob||'';
var list=r.data.filter(x=>x.level==='tsh'&&(!T||x.ter===T)&&(!L||lobOf(x)===L)); sel.replaceChildren(new Option('Semua TSH',''),...list.map(x=>new Option(x.tsh,x.tsh))); sel.value=B.state.tshG||''; sel.onchange=()=>setTshG(sel.value); });
if(B.state.ter==='') B.state.ter='BALI NUSRA';
/* tampilan awal saat link dibuka: Bali Nusra · TSH Ade */
if(!B.state.__init){ B.state.__init=1; B.state.ter='BALI NUSRA'; B.state.tshG='Ade'; }
DW('terpick',sel=>{ var i0=_dd('info'); var ts=TERS();
if(!ts.length) return; sel.replaceChildren(...ts.map(t=>new Option(t.label,t.ter)),new Option('Semua (Region 4)',''));
sel.value=B.state.ter||''; sel.onchange=()=>setTer(sel.value); });
DW('arealabel',el=>{ el.textContent=AREA(); });
DW('loader',el=>{ var ids=['info','tsh','stores','daily','weekly','ero'], st=ids.map(id=>_dd(id).status), ok=st.filter(s=>s==='ok').length, err=st.indexOf('error')>=0;
if(ok===ids.length){ el.hidden=true; el.replaceChildren(); return; }
el.hidden=false; el.replaceChildren(); var c=B.mk('div','bv-ld-card');
if(err) c.append(B.mk('b',null,'Data gagal dimuat — coba refresh halaman.'));
else c.append(B.mk('i','bv-ld-spin'),B.mk('b',null,'Memuat data…'));
el.append(c); });
DW('armonth',el=>{ el.replaceChildren(); var d=DD('tsh'); if(d.status!=='ok'||!d.data) return; var rs=d.data.filter(x=>x.level==='tsh'), tt=d.data.find(x=>x.tsh===TOTK);
el.append(B.mk('b','h','AR bulan ini vs bulan lalu (MTD vs full bulan lalu)')); var box=B.mk('div','bv-arm');
function chip(r,label,tot){ var s=B.mk('span',tot?'tot':null); s.append(document.createTextNode(label+' '),B.mk('b',null,B.pct(r.ar,1)),B.mk('em',null,'vs '+(r.ar_prev==null?'—':B.pct(r.ar_prev,1))));
if(r.ar_mom!=null){ var v=Number(r.ar_mom); s.append(B.mk('b',v>=0?'ok':'bad',(v>0?'+':v<0?'−':'')+String((Math.round(Math.abs(v)*1000)/10).toFixed(1)).replace('.',',')+' pp')); } box.append(s); }
if(tt) chip(tt,'Total '+AREA(),true); if(!(tt&&rs.length===1)) rs.forEach(r=>chip(r,r.tsh)); el.append(box); }); // 1 TSH: baris TSH = baris total, tidak diulang
document.addEventListener('click',ev=>{ var b=ev.target.closest&&ev.target.closest('.bv-terbtn'); if(!b) return; setTer(b.getAttribute('data-ter')); });
var SC={ok:'var(--color-ok)',warn:'var(--color-warn)',bad:'var(--color-bad)'};

DC('risk',{inputs:['stores'],title:'Store dengan estimasi < 85%',description:'Jumlah store bertarget yang estimasi akhir bulannya di bawah 85% target.',
fn:(stores)=>stores.filter(s=>Number(s.target)>0&&Number(s.est_pct)<0.85).length});
DC('nosale7',{inputs:['stores'],title:'Store tanpa penjualan TecPro 7+ hari',description:'Jumlah store yang 7 hari atau lebih belum menjual TecPro.',
fn:(stores)=>stores.filter(s=>Number(s.nosale_days)>=7).length});
DC('avg7',{inputs:['daily'],title:'Rata-rata harian 7 hari terakhir',description:'Rata-rata total penjualan harian Bali Nusra pada 7 tanggal terakhir.',
fn:(daily)=>{ var by={}; daily.forEach(d=>{ by[d.date]=(by[d.date]||0)+Number(d.value); }); var ds=Object.keys(by).sort().slice(-7); return ds.length?Math.round(ds.reduce((a,k)=>a+by[k],0)/ds.length):null; }});
DC('ar_week',{inputs:['weekly'],title:'Attach rate per minggu per TSH',description:'Unit TecPro dibagi unit device per minggu, per TSH dan total Bali Nusra.',
fn:(weekly)=>{ var m={}; weekly.forEach(x=>{ [x.tsh,TOTK].forEach(k=>{ var key=k+'|'+x.week; var o=m[key]||(m[key]={tsh:k,week:x.week,dev:0,tec:0}); o.dev+=Number(x.dev); o.tec+=Number(x.tec); }); });
return Object.values(m).map(o=>Object.assign(o,{ar:o.dev?o.tec/o.dev:null})).sort((a,b)=>a.tsh<b.tsh?-1:a.tsh>b.tsh?1:(a.week<b.week?-1:1)); }});
DC('ar_wow',{inputs:['ar_week'],title:'Attach rate minggu ini vs minggu lalu',description:'AR minggu terakhir dibanding minggu sebelumnya per TSH; delta dalam poin persen.',
fn:(rows)=>{ var by={}; (rows||[]).forEach(r=>{ (by[r.tsh]=by[r.tsh]||[]).push(r); });
return Object.keys(by).map(k=>{ var a=by[k].sort((x,y)=>x.week<y.week?-1:1); var c=a[a.length-1], p=a[a.length-2]||{}; return {tsh:k,week_cur:c.week,week_prev:p.week||null,ar_cur:c.ar,ar_prev:p.ar==null?null:p.ar,delta:(c.ar!=null&&p.ar!=null)?c.ar-p.ar:null}; }); }});
DC('cum',{inputs:['daily','tsh','info'],title:'Kumulatif harian vs jalur target',description:'Penjualan kumulatif per tanggal dibanding jalur target linear (target ÷ hari sebulan × hari).',
fn:(daily,tsh,info)=>{ var tot=tsh.find(x=>x.tsh===TOTK); var dim=info.length?Number(info[0].days_in_month):30; var by={}; daily.forEach(d=>{ by[d.date]=(by[d.date]||0)+Number(d.value); });
var acc=0; return Object.keys(by).sort().map((dt,i)=>{ acc+=by[dt]; return {date:dt,day:i+1,value:by[dt],cumulative:acc,target_path:tot?Math.round(Number(tot.target)/dim*(i+1)):null}; }); }});

var CH_ORDER=['Erafone','iBox','Samsung','Xiaomi','Huawei','Honor','XL','Lainnya'];
var _chm=null, _chd=null; function chMap(){ var r=_dd('stores'); if(r.status!=='ok'||!r.data) return {}; if(_chd!==r.data){ _chd=r.data; _chm={}; r.data.forEach(s=>{ if(s.ch) _chm[s.store]=s.ch; }); } return _chm; }
function chOf(s){ var mc=chMap()[s]; if(mc) return mc; var n=String(s).toUpperCase(); if(/^(XIAOMI|MI[- ]STORE)/.test(n)) return 'Xiaomi'; if(/^HONOR/.test(n)) return 'Honor'; if(/^SPS\b/.test(n)) return 'Samsung'; if(/^(ERAFONE|MEGASTORE)/.test(n)) return 'Erafone'; if(/^IBOX/.test(n)) return 'iBox'; if(/^(SES|SEP|SAMSUNG)\b/.test(n)) return 'Samsung'; if(/^HUAWEI/.test(n)) return 'Huawei'; if(/^XL/.test(n)) return 'XL'; return 'Lainnya'; }
B.chOf=chOf; B.CH_ORDER=CH_ORDER;
DC('channel',{inputs:['stores','info','weekly'],title:'Pencapaian per channel',description:'Store dikelompokkan dari nama: Erafone (ERAFONE… dan MEGASTORE…), Samsung (SES/SEP/SAMSUNG…), iBox (IBOX…), Huawei (HUAWEI…), XL (XLC…). Angka = jumlah store; % dihitung ulang dari jumlah itu.',
fn:(stores,info,weekly)=>{ var i=info[0]||{}; var dl=Number(i.days_left)||1, wd=Number(i.week_days)||7; var F=['target','mtd','est','prev','w_prev','w_cur','dev','tec','m12','m24','m36'];
var m={}; CH_ORDER.forEach(c=>{ m[c]={channel:c,stores:0,nosale7:0}; F.forEach(f=>m[c][f]=0); });
stores.forEach(s=>{ var o=m[chOf(s.store)]; o.stores++; if(Number(s.nosale_days)>=7) o.nosale7++; F.forEach(f=>o[f]+=Number(s[f])||0); });
var wk={}; weekly.forEach(x=>{ var k=chOf(x.store)+'|'+x.week; var o=wk[k]||(wk[k]={dev:0,tec:0}); o.dev+=Number(x.dev); o.tec+=Number(x.tec); });
var weeks=Array.from(new Set(weekly.map(x=>x.week))).sort(); var wc=weeks[weeks.length-1], wp=weeks[weeks.length-2];
return CH_ORDER.map(c=>m[c]).filter(o=>o.stores>0).map(o=>{ var a=wk[o.channel+'|'+wc], b=wk[o.channel+'|'+wp]; var ac=a&&a.dev?a.tec/a.dev:null, ap=b&&b.dev?b.tec/b.dev:null;
return Object.assign(o,{ach:o.target?o.mtd/o.target:null,est_pct:o.target?o.est/o.target:null,need_daily:(o.target-o.mtd)/dl,wow:o.w_prev?(o.w_cur*7/wd)/o.w_prev-1:null,mom:o.prev?o.est/o.prev-1:null,
ar:o.dev?o.tec/o.dev:null,mix_total:o.m12+o.m24+o.m36,week_cur:wc,ar_week:ac,ar_delta:(ac!=null&&ap!=null)?ac-ap:null}); }); }});

function info(){ var d=DD('info'); if(!(d.status==='ok'&&d.data.length)) return null; var o=d.data[0];
['trend','dow_w','lobs','territories'].forEach(k=>{ if(typeof o[k]==='string'){ try{ o[k]=JSON.parse(o[k]); }catch(e){} } }); return o; }
function total(){ var d=DD('tsh'); return d.status==='ok'?d.data.find(x=>x.tsh===TOTK):null; }
function tshRows(){ var d=DD('tsh'); return d.status==='ok'?d.data.filter(x=>x.level==='tsh').sort((a,b)=>B.ORDER.indexOf(a.tsh)-B.ORDER.indexOf(b.tsh)):null; }
/* ===== Tabel dipisah per territory saat isi tabel mencakup lebih dari 1 territory (20/12): subtotal tiap territory, grand total di bawah ===== */
function terLabel(t){ var x=TERS().find(o=>o.ter===t); return x?x.label:t; }
function terSplit(rows){ var ts={}; rows.forEach(r=>{ if(r&&r.ter) ts[r.ter]=1; }); if(Object.keys(ts).length<2) return null;
var ord=TERS().map(t=>t.ter); Object.keys(ts).forEach(t=>{ if(ord.indexOf(t)<0) ord.push(t); });
return ord.filter(t=>ts[t]).map(t=>({ter:t,label:terLabel(t),rows:rows.filter(r=>r&&r.ter===t)})); }
/* baris subtotal territory untuk tabel TSH: angka dari baris total territory di data TSH (sama dengan baris Total saat filter territory itu), cadangan: jumlah store */
function terSubRow(T,members){ var raw=_dd('tsh'), s=null; if(!B.state.lob&&!B.state.tshG&&raw.status==='ok'&&raw.data) s=raw.data.find(x=>x.level==='total'&&x.ter===T);
if(!s){ var st=_dd('stores'); s=aggTsh(((st.data)||[]).filter(x=>x.ter===T&&members.some(m=>m.tsh===x.tsh))).slice(-1)[0]; }
return Object.assign({},s,{level:'sub',ter:T,tsh:terLabel(T),_sub:1,_members:members}); }
function terGroup(rows){ var body=rows.filter(r=>r.level==='tsh'), rest=rows.filter(r=>r.level!=='tsh'), gs=terSplit(body); if(!gs) return rows; var out=[];
gs.forEach(g=>{ out.push.apply(out,g.rows); out.push(terSubRow(g.ter,g.rows)); }); return out.concat(rest); }
function soloTsh(){ var d=DD('tsh'); return !!B.state.tshG&&d.status==='ok'&&d.data.filter(x=>x.level==='tsh').length===1; }
function tLbl(r){ return r._sub?r.tsh:r.level==='total'?'Total '+AREA():r.tsh; }
function tCls(r){ return r._sub?'tot bv-subt':r.level==='total'?'tot':null; }
/* subtotal untuk baris store/ERO: jumlah field yang sama, persen dihitung ulang dari jumlah */
function sumStores(g,label){ return Object.assign(aggTsh(g).slice(-1)[0],{tsh:label,store:label,_sub:1}); }
function terWow(T){ return wowOf(x=>x.ter===T); }
function wowOf(pf){ var d=DD('weekly'); if(d.status!=='ok'||!d.data) return null; var m={}; d.data.forEach(x=>{ if(!pf(x)) return; var o=m[x.week]||(m[x.week]={dev:0,tec:0}); o.dev+=Number(x.dev); o.tec+=Number(x.tec); });
var ws=Object.keys(m).sort(); if(!ws.length) return null; var f=o=>o&&o.dev?o.tec/o.dev:null, c=f(m[ws[ws.length-1]]), p=f(m[ws[ws.length-2]]); return {week_cur:ws[ws.length-1],ar_cur:c,delta:(c!=null&&p!=null)?c-p:null}; }
function terHead(label,n){ var tr=B.mk('tr','bv-terh'), td=B.mk('td',null,label); td.colSpan=n; tr.append(td); return tr; }
B.terSplit=terSplit; B.terGroup=terGroup;
function skel(el,on){ el.classList.toggle('dash-skeleton',!!on); }
function dailyTab(){ var d=DD('daily'); if(d.status!=='ok') return null; var names=B.ORDER.filter(n=>d.data.some(x=>x.tsh===n));
var dates=Array.from(new Set(d.data.map(x=>x.date))).sort();
return {names:names,rows:dates.map(dt=>{ var o={date:dt,total:0}; names.forEach(n=>o[n]=0); d.data.forEach(x=>{ if(x.date===dt){ o[x.tsh]=(o[x.tsh]||0)+Number(x.value); o.total+=Number(x.value);} }); return o; })}; }
function tipIn(box){ var t=B.mk('div','bv-tip'); t.hidden=true; box.append(t); return t; }
function place(t,box,ev){ var bx=box.getBoundingClientRect(); var px=ev.clientX-bx.left, py=ev.clientY-bx.top; t.hidden=false;
t.style.left=Math.max(4,Math.min(px+12,box.clientWidth-t.offsetWidth-4))+'px'; t.style.top=Math.max(4,py-24)+'px'; }
function trow(t,a,b,color,bold){ var r=B.mk('div','r'); var x=B.mk('span',null,a); if(color) x.style.color=color; r.append(x,B.mk('span',null,b)); if(bold) r.style.fontWeight='600'; t.append(r); }
var dfmt=s=>{ var p=String(s).split('-'); return p.length===3?(+p[2])+' '+['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'][+p[1]-1]+' '+p[0]:String(s); };
var BULAN={January:'Januari',February:'Februari',March:'Maret',April:'April',May:'Mei',June:'Juni',July:'Juli',August:'Agustus',September:'September',October:'Oktober',November:'November',December:'Desember'};

document.querySelectorAll('.bv-nav a').forEach(a=>{ a.addEventListener('click',ev=>{ var id=(a.getAttribute('href')||'').slice(1); var t=id==='ringkasan'?(document.querySelector('.bv-shell')||document.getElementById(id)):document.getElementById(id); if(!t) return; ev.preventDefault();
if(id==='definisi') t.open=true; t.scrollIntoView({behavior:'smooth',block:'start'}); document.querySelectorAll('.bv-nav a').forEach(x=>x.classList.remove('on')); a.classList.add('on'); }); });

DW('month',el=>{ var i=info(); skel(el,!i); el.textContent=i?(BULAN[i.month]||i.month)+' '+i.cutoff.slice(0,4):'—'; });
DW('cutoff',el=>{ var i=info(); skel(el,!i); el.textContent=i?dfmt(i.cutoff):'—'; });
DW('info',el=>{ var i=info(); skel(el,!i); el.textContent=i?String(i[el.getAttribute('data-k')]):'—'; });
DW('tot',el=>{ var t=total(); skel(el,DD('tsh').status==='loading'); if(!t){ el.textContent='—'; return; }
var v=Number(t[el.getAttribute('data-field')]); el.textContent=B.fmt(v,el.getAttribute('data-fmt')); var c=el.getAttribute('data-color');
el.classList.remove('ok','warn','bad'); if(c==='est') el.classList.add(B.status(v)); if(c==='sign') el.classList.add(v>=0?'ok':'bad'); });
DW('avg7',el=>{ var d=DD('avg7'); skel(el,d.status==='loading'); el.textContent=d.status==='ok'&&d.data!=null?B.rp(d.data)+'/hari':'—'; });

DW('spark',el=>{ el.replaceChildren(); var kind=el.getAttribute('data-kind'), col='var('+el.getAttribute('data-color')+')'; var vals=null, bars=false, ref=null, labs=null, vf=v=>B.pct(v,1), tipf=null;
var dt=dailyTab(), t=total(), i=info();
if(kind==='daily'&&dt) vals=dt.rows.map(r=>r.total);
if(kind==='last7'&&dt){ var l7=dt.rows.slice(-7); vals=l7.map(r=>r.total); labs=l7.map(r=>String(+r.date.slice(8))); bars=true; if(t) ref=Number(t.need_daily);
vf=v=>B.f0(v/1e6); tipf=(v,k)=>labs[k]+' · '+B.rp(v)+(ref?(v>=ref?' (di atas':' (di bawah')+' kebutuhan '+B.rp(ref)+')':''); }
if(kind==='cum'){ var c=DD('cum'); if(c.status==='ok'&&c.data){ vals=c.data.map(r=>r.cumulative); } }
if(kind==='weeks'&&dt){ var isow=s=>{ var d=new Date(s+'T00:00:00Z'); var day=d.getUTCDay()||7; d.setUTCDate(d.getUTCDate()+4-day); var y0=new Date(Date.UTC(d.getUTCFullYear(),0,1)); return Math.ceil(((d-y0)/864e5+1)/7); };
var wk={}; dt.rows.forEach(r=>{ var w=isow(r.date); var o=wk[w]||(wk[w]={w:w,v:0,n:0}); o.v+=r.total; o.n++; });
var ws=Object.values(wk).sort((a,b)=>a.w-b.w).slice(-4); var lastW=ws[ws.length-1];
vals=ws.map(o=>o===lastW&&o.n<7?o.v*7/o.n:o.v); labs=ws.map(o=>'W'+o.w); bars=true;
vf=v=>B.f0(v/1e6)+' jt'; tipf=(v,k)=>{ var o=ws[k]; return labs[k]+' · '+B.rp(o.v)+(o.n<7?' ('+o.n+' hari; pro-rata 7 hari '+B.rp(v)+')':''); }; }
if(kind==='ar'){ var aw=DD('ar_week'); if(aw.status==='ok'&&aw.data){ var awr=aw.data.filter(r=>r.tsh===TOTK).slice(-4); vals=awr.map(r=>Number(r.ar)||0); labs=awr.map(r=>r.week); bars=true; } }
if(!vals||!vals.length) return; var W=Math.max(60,el.clientWidth), LB=labs?30:0, H=38+LB, HB=H-LB;
var svg=d3.select(el).append('svg').attr('width',W).attr('height',H).attr('role','img').attr('aria-label',labs?(kind==='ar'?'Attach rate':'Penjualan')+' per minggu: '+labs.map((w,i)=>w+' '+vf(vals[i])).join(', '):'Grafik mini');
var mx=d3.max(vals.concat(ref||0))||1;
if(bars){ var x=d3.scaleBand().domain(d3.range(vals.length)).range([0,W]).padding(0.25); var y=d3.scaleLinear().domain([0,mx]).range([HB,2]);
svg.selectAll('rect').data(vals).join('rect').attr('x',(v,i)=>x(i)).attr('width',x.bandwidth()).attr('y',v=>y(v)).attr('height',v=>HB-y(v)).attr('rx',2).style('fill',col).style('opacity',(v,i)=>i===vals.length-1?1:0.55)
.append('title').text((v,i)=>labs?(tipf?tipf(v,i):labs[i]+' · '+vf(v)):'');
if(labs){ svg.selectAll('text.wk').data(labs).join('text').attr('class','wk').attr('x',(w,i)=>x(i)+x.bandwidth()/2).attr('y',HB+13).attr('text-anchor','middle').style('font-size','11px').style('font-weight',(w,i)=>i===labs.length-1?700:600).style('fill','var(--color-fg)').text(w=>w);
svg.selectAll('text.wv').data(vals).join('text').attr('class','wv').attr('x',(v,i)=>x(i)+x.bandwidth()/2).attr('y',H-2).attr('text-anchor','middle').style('font-size','10.5px').style('font-weight',(v,i)=>i===vals.length-1?700:400).style('fill',(v,i)=>i===vals.length-1?'var(--color-fg)':'var(--cds-text-secondary)').text(v=>vf(v)); }
if(ref){ svg.append('line').attr('x1',0).attr('x2',W).attr('y1',y(ref)).attr('y2',y(ref)).style('stroke','var(--color-fg)').style('stroke-dasharray','3 3').style('opacity',0.5); } return; }
var x2=d3.scaleLinear().domain([0,vals.length-1]).range([2,W-2]); var y2=d3.scaleLinear().domain([kind==='cum'?0:d3.min(vals)*0.85,mx]).range([H-2,3]);
var gid='bvg'+kind+Math.round(Math.random()*1e6); var g=svg.append('defs').append('linearGradient').attr('id',gid).attr('x1',0).attr('x2',0).attr('y1',0).attr('y2',1);
g.append('stop').attr('offset','0%').style('stop-color',col).style('stop-opacity',0.35); g.append('stop').attr('offset','100%').style('stop-color',col).style('stop-opacity',0);
svg.append('path').attr('d',d3.area().x((v,i)=>x2(i)).y0(H).y1(v=>y2(v))(vals)).style('fill','url(#'+gid+')');
svg.append('path').attr('d',d3.line().x((v,i)=>x2(i)).y(v=>y2(v))(vals)).style('fill','none').style('stroke',col).style('stroke-width',1.8); });

DW('arw',el=>{ el.replaceChildren(); var o=tshWow(TOTK); var d=DD('ar_wow'); skel(el,d.status==='loading'); if(!o){ el.textContent='—'; return; }
var c=B.mk('b',null,B.pct(o.ar_cur,1)); var p=B.mk('b',null,o.ar_prev==null?'—':B.pct(o.ar_prev,1)); var dl=B.mk('b',o.delta==null?null:(o.delta>=0?'ok':'bad'),o.delta==null?'':pp(o.delta));
B.mark(c,'ar_wow','ar_cur','tsh=Total'); if(o.ar_prev!=null) B.mark(p,'ar_wow','ar_prev','tsh=Total');
el.append(document.createTextNode(o.week_cur+' '),c,document.createTextNode(' vs '+(o.week_prev||'')+' '),p,document.createTextNode(' ('),dl,document.createTextNode(')')); });

/* tabel AR per minggu (8 minggu) + WtW dan MoM */
DW('arwtw',el=>{ el.replaceChildren(); var w=DD('ar_week'), t=DD('tsh'); if(w.status!=='ok'||!w.data||!w.data.length||t.status!=='ok') return; el.hidden=soloTsh(); if(el.hidden) return; /* 1 TSH: baris sama dengan grafik AR mingguan di atas */
var weeks=Array.from(new Set(w.data.map(r=>r.week))).sort(), names=B.state.ter?B.ORDER.concat([TOTK]):Array.from(new Set(w.data.map(r=>r.tsh))).filter(n=>n!==TOTK).concat([TOTK]);
var tm={}; t.data.forEach(r=>{ tm[r.tsh]=r; });
var subOf={}, gW=!B.state.ter?terSplit(t.data.filter(r=>r.level==='tsh')):null; if(gW){ names=[]; gW.forEach(g=>{ g.rows.forEach(r=>names.push(r.tsh)); var key='\u0001'+g.ter; names.push(key); subOf[key]=terSubRow(g.ter,g.rows); }); names.push(TOTK); }
function subWeeks(T){ var m={}; (DD('weekly').data||[]).forEach(x=>{ if(x.ter!==T) return; var o=m[x.week]||(m[x.week]={dev:0,tec:0}); o.dev+=Number(x.dev); o.tec+=Number(x.tec); }); return weeks.map(x=>m[x]?{ar:m[x].dev?m[x].tec/m[x].dev:null}:null); }
var last=weeks[weeks.length-1];
var tb=mkTbl(['TSH'].concat(weeks.map((x,k)=>x+(x===last?' (berjalan)':'')),['WtW% AR','MoM% AR','AR bulan lalu']),1);
function rel(c,p){ return c!=null&&p?B.spct(c/p-1):'—'; }
names.filter(n=>subOf[n]||w.data.some(r=>r.tsh===n)).forEach(n=>{ var sr=subOf[n], rs=sr?subWeeks(sr.ter):weeks.map(x=>w.data.find(r=>r.tsh===n&&r.week===x)), cells=[[sr?sr.tsh:n===TOTK?'Total '+AREA():n]];
rs.forEach((r,k)=>{ var ar=r&&r.ar!=null?Number(r.ar):null, pr=k&&rs[k-1]&&rs[k-1].ar!=null?Number(rs[k-1].ar):null, sp=B.mk('span','bv-mixt'); sp.append(B.mk('b',null,ar==null?'—':B.pct(ar,1)));
if(ar!=null&&pr!=null) sp.append(B.mk('small',ar>=pr?'ok':'bad',pp(ar-pr)+' · '+B.spct(pr?ar/pr-1:0))); cells.push([sp]); });
var c=rs[rs.length-1], p=rs[rs.length-2], ca=c&&c.ar!=null?Number(c.ar):null, pa=p&&p.ar!=null?Number(p.ar):null, wt=ca!=null&&pa?ca/pa-1:null;
cells.push([wt==null?'—':B.mk('b',wt>=0?'ok':'bad',B.spct(wt))]);
var tr=sr||tm[n], cur=tr&&tr.dev?Number(tr.ar):null, prv=tr&&tr.ar_prev!=null?Number(tr.ar_prev):null, mm=cur!=null&&prv?cur/prv-1:null;
cells.push([mm==null?'—':B.mk('b',mm>=0?'ok':'bad',B.spct(mm)+' ('+pp(cur-prv)+')')],[prv==null?'—':B.pct(prv,1)]);
tb.body.append(row(cells,sr?'tot bv-subt':n===TOTK?'tot':null)); });
el.append(B.mk('b','h','AR per minggu: WtW% dan MoM%'),tb.wrap,B.mk('div','bv-tag','WtW% = AR minggu terakhir ÷ AR minggu sebelumnya − 1 (minggu berjalan baru '+HARI[wdOf(info().cutoff)]+', jadi masih sedikit data). Angka kecil di tiap sel = selisih dan perubahan % terhadap minggu sebelumnya. MoM% = AR MTD bulan ini ÷ AR bulan lalu penuh − 1.')); });

DW('archart',el=>{ el.replaceChildren(); var d=DD('ar_week'); if(d.status!=='ok'||!d.data||!d.data.length){ if(d.status==='error') el.append(B.mk('div','bv-empty','Data mingguan gagal dimuat.')); return; }
if(!B.state.ter){ var wr=_dd('weekly'), i0=_dd('info'), lab={}; TERS().forEach(x=>lab[x.ter]=x.label);
var mm={}; (wr.data||[]).forEach(x=>{ var k=(lab[x.ter]||x.ter)+'|'+x.week; var o=mm[k]||(mm[k]={tsh:lab[x.ter]||x.ter,week:x.week,dev:0,tec:0}); o.dev+=Number(x.dev); o.tec+=Number(x.tec); });
d={status:'ok',data:Object.values(mm).map(o=>Object.assign(o,{ar:o.dev?o.tec/o.dev:null})).concat(d.data.filter(r=>r.tsh===TOTK))}; }
var weeks=Array.from(new Set(d.data.map(r=>r.week))).sort(); var names=(B.state.ter?B.ORDER:Array.from(new Set(d.data.map(r=>r.tsh))).filter(n=>n!==TOTK)).filter(n=>d.data.some(r=>r.tsh===n)).concat([TOTK]);
var col=(n,i)=>n===TOTK?'var(--color-fg)':C[i%C.length];
var W=Math.max(280,el.clientWidth), H=250, m={t:18,r:120,b:28,l:44}; if(W<520) m.r=14;
var x=d3.scalePoint().domain(weeks).range([m.l,W-m.r]).padding(0.3);
var vals=d.data.map(r=>r.ar).filter(v=>v!=null); var y=d3.scaleLinear().domain([Math.max(0,d3.min(vals)-0.05),d3.max(vals)+0.05]).nice().range([H-m.b,m.t]);
var svg=d3.select(el).append('svg').attr('width',W).attr('height',H).attr('role','img').attr('aria-label','Garis attach rate mingguan per TSH');
svg.append('g').attr('transform','translate('+m.l+',0)').call(d3.axisLeft(y).ticks(5).tickSize(-(W-m.l-m.r)).tickFormat(v=>Math.round(v*100)+'%')).call(g=>g.select('.domain').remove());
svg.append('g').attr('transform','translate(0,'+(H-m.b)+')').call(d3.axisBottom(x).tickSize(0).tickPadding(8)).call(g=>g.select('.domain').remove());
var ends=[];
names.forEach((n,i)=>{ var rs=weeks.map(w=>d.data.find(r=>r.tsh===n&&r.week===w)).filter(r=>r&&r.ar!=null); var c=col(n,i), tot=n===TOTK;
svg.append('path').attr('d',d3.line().x(r=>x(r.week)).y(r=>y(r.ar))(rs)).style('fill','none').style('stroke',c).style('stroke-width',tot?3.2:2).style('stroke-dasharray',tot?'6 4':null).style('opacity',tot?1:0.9);
svg.selectAll(null).data(rs).join('circle').attr('cx',r=>x(r.week)).attr('cy',r=>y(r.ar)).attr('r',tot?4.5:3.5).style('fill','var(--color-panel)').style('stroke',c).style('stroke-width',2);
var last=rs[rs.length-1]; if(last) ends.push({n:n,c:c,y:y(last.ar),v:last.ar,tot:tot}); });
if(m.r>60){ ends.sort((a,b)=>a.y-b.y); for(var k=1;k<ends.length;k++){ if(ends[k].y-ends[k-1].y<14) ends[k].y=ends[k-1].y+14; }
ends.forEach(e=>{ svg.append('text').attr('x',W-m.r+10).attr('y',e.y+4).style('fill',e.c).style('font-weight',e.tot?700:600).text((e.tot?'Total':e.n)+' '+B.pct(e.v,1)); }); }
var tip=tipIn(el); var hl=svg.append('line').attr('y1',m.t).attr('y2',H-m.b).style('stroke','var(--cds-chart-reference)').style('opacity',0);
svg.append('rect').attr('x',m.l).attr('y',m.t).attr('width',W-m.l-m.r).attr('height',H-m.t-m.b).style('fill','transparent')
.on('pointermove',ev=>{ var px=d3.pointer(ev)[0]; var w=weeks.reduce((a,b)=>Math.abs(x(b)-px)<Math.abs(x(a)-px)?b:a); hl.attr('x1',x(w)).attr('x2',x(w)).style('opacity',1);
tip.replaceChildren(B.mk('div',null,'Minggu '+w)); names.forEach((n,i)=>{ var r=d.data.find(q=>q.tsh===n&&q.week===w); if(r) trow(tip,n===TOTK?'Total':n,(r.ar==null?'—':B.pct(r.ar,1))+' · '+B.f0(r.tec)+'/'+B.f0(r.dev),col(n,i),n===TOTK); }); place(tip,el,ev); })
.on('pointerleave',()=>{ tip.hidden=true; hl.style('opacity',0); }); });

DW('trend',el=>{ el.replaceChildren(); var d=DD('daily'); if(d.status==='error'){ el.append(B.mk('div','bv-empty','Data harian gagal dimuat.')); return; }
var dt=dailyTab(), t=total(); if(!dt||!dt.rows.length) return; var rows=dt.rows;
var W=Math.max(260,el.clientWidth), H=240, m={t:36,r:10,b:24,l:44};
var x=d3.scaleLinear().domain([0,rows.length-1]).range([m.l,W-m.r]); var need=t?Number(t.target)/(Number((info()||{}).days_in_month)||30):0;
var y=d3.scaleLinear().domain([0,Math.max(d3.max(rows,r=>r.total),need)*1.12]).nice().range([H-m.b,m.t]);
var svg=d3.select(el).append('svg').attr('width',W).attr('height',H).attr('role','img').attr('aria-label','Tren penjualan TecPro harian Bali Nusra');
svg.append('g').attr('transform','translate('+m.l+',0)').call(d3.axisLeft(y).ticks(4).tickSize(-(W-m.l-m.r)).tickFormat(v=>v>=1e6?f(v):v)).call(g=>g.select('.domain').remove());
function f(v){ return B.f0(v/1e6)+'jt'; }
var every=Math.ceil(rows.length/Math.max(1,Math.floor((W-m.l-m.r)/28)));
svg.append('g').attr('transform','translate(0,'+(H-m.b)+')').call(d3.axisBottom(x).tickValues(d3.range(0,rows.length,every)).tickFormat(i=>+rows[i].date.slice(8)).tickSize(0).tickPadding(8)).call(g=>g.select('.domain').remove());
var col=C[0]||'var(--color-fg)'; var gid='bvtr'+Math.round(Math.random()*1e6);
var g=svg.append('defs').append('linearGradient').attr('id',gid).attr('x1',0).attr('x2',0).attr('y1',0).attr('y2',1);
g.append('stop').attr('offset','0%').style('stop-color',col).style('stop-opacity',0.35); g.append('stop').attr('offset','100%').style('stop-color',col).style('stop-opacity',0.02);
svg.append('path').attr('d',d3.area().x((r,i)=>x(i)).y0(H-m.b).y1(r=>y(r.total))(rows)).style('fill','url(#'+gid+')');
svg.append('path').attr('d',d3.line().x((r,i)=>x(i)).y(r=>y(r.total))(rows)).style('fill','none').style('stroke',col).style('stroke-width',2.2);
svg.selectAll('circle.p').data(rows).join('circle').attr('class','p').attr('cx',(r,i)=>x(i)).attr('cy',r=>y(r.total)).attr('r',2.6).style('fill','var(--color-panel)').style('stroke',col).style('stroke-width',1.6);
var imax=d3.maxIndex(rows,r=>r.total), imin=d3.minIndex(rows,r=>r.total), il=rows.length-1;
var lbx=[il]; if(imax!==il&&Math.abs(x(imax)-x(il))>90) lbx.push(imax); lbx.forEach(i=>{ svg.append('text').attr('x',x(i)).attr('y',y(rows[i].total)-8).attr('text-anchor',i===il?'end':(x(i)-m.l<34?'start':'middle')).style('fill','var(--color-fg)').style('font-weight',600).text(B.f0(rows[i].total/1e6)+'jt'); });
if(need){ svg.append('line').attr('x1',m.l).attr('x2',W-m.r).attr('y1',y(need)).attr('y2',y(need)).style('stroke','var(--color-bad)').style('stroke-dasharray','5 4').style('opacity',0.8);
svg.append('text').attr('x',W-m.r).attr('y',12).attr('text-anchor','end').style('fill','var(--color-bad)').text('- - target rata-rata '+B.rp(need)+'/hari'); }
var tip=tipIn(el); var hl=svg.append('line').attr('y1',m.t).attr('y2',H-m.b).style('stroke','var(--cds-chart-reference)').style('opacity',0);
svg.append('rect').attr('x',m.l).attr('y',m.t).attr('width',W-m.l-m.r).attr('height',H-m.t-m.b).style('fill','transparent')
.on('pointermove',ev=>{ var px=d3.pointer(ev)[0]; var i=Math.max(0,Math.min(rows.length-1,Math.round(x.invert(px)))); var r=rows[i]; hl.attr('x1',x(i)).attr('x2',x(i)).style('opacity',1);
tip.replaceChildren(B.mk('div',null,dfmt(r.date))); (dt.names.length<=8?dt.names:[]).forEach((n,j)=>trow(tip,n,B.rp(r[n]),C[j%C.length])); trow(tip,'Total',B.rp(r.total),null,true); place(tip,el,ev); })
.on('pointerleave',()=>{ tip.hidden=true; hl.style('opacity',0); }); });

DW('donut',el=>{ el.replaceChildren(); var kind=el.getAttribute('data-kind'); var t=total(), rs=tshRows(); if(!t||!rs) return;
var items, centerTop, centerSub;
if(kind==='tsh'&&!B.state.ter){ var raw=_dd('tsh'), i0=_dd('info'); var labs={}; TERS().forEach(x=>labs[x.ter]=x.label);
items=(raw.data||[]).filter(x=>x.level==='total'&&x.ter!=='R4').map((r,i)=>({k:labs[r.ter]||r.ter,v:Number(r.mtd),c:C[i%C.length],w:'tsh=Total&ter='+B.enc(r.ter),f:'mtd'})); centerTop=B.rp(t.mtd); centerSub='MTD'; }
else if(kind==='tsh'){ items=rs.map((r,i)=>({k:r.tsh,v:Number(r.mtd),c:C[i%C.length],w:'tsh='+B.enc(r.tsh),f:'mtd'})); centerTop=B.rp(t.mtd); centerSub='MTD'; }
else { items=[['m12','12 bulan','var(--k1)'],['m24','24 bulan','var(--k2)'],['m36','36 bulan','var(--k4)']].map(p=>({k:p[1],v:Number(t[p[0]]),c:p[2],w:'tsh=Total',f:p[0]})); centerTop=B.f0(t.mix_total); centerSub='unit'; }
var sum=d3.sum(items,d=>d.v)||1; var box=B.mk('div'); box.style.position='relative'; el.append(box);
var S=Math.max(104,Math.min(128,box.clientWidth||128)); var R=S/2;
var svg=d3.select(box).append('svg').attr('width',S).attr('height',S).attr('role','img').attr('aria-label',kind==='tsh'?'Donut kontribusi MTD per TSH':'Donut product mix TecPro');
var g=svg.append('g').attr('transform','translate('+R+','+R+')');
var arc=d3.arc().innerRadius(R*0.62).outerRadius(R).padAngle(0.015).cornerRadius(2);
var tip=tipIn(box);
g.selectAll('path').data(d3.pie().sort(null).value(d=>d.v)(items)).join('path').attr('d',arc).style('fill',d=>d.data.c)
.on('pointermove',(ev,d)=>{ tip.replaceChildren(B.mk('div',null,d.data.k)); trow(tip,kind==='tsh'?'MTD':'Unit',kind==='tsh'?B.rp(d.data.v):B.f0(d.data.v)); trow(tip,'Porsi',B.pct(d.data.v/sum,1),null,true); place(tip,box,ev); })
.on('pointerleave',()=>{ tip.hidden=true; });
g.append('text').attr('text-anchor','middle').attr('y',2).style('font-family','var(--bv-head)').style('font-weight',700).style('font-size',S>130?'18px':'15px').style('fill','var(--color-fg)').text(centerTop);
g.append('text').attr('text-anchor','middle').attr('y',18).style('font-size','11px').style('fill','var(--cds-text-secondary)').text(centerSub);
var ul=B.mk('ul','bv-leg'); items.forEach(d=>{ var li=B.mk('li'); var i=B.mk('i'); i.style.background=d.c; var b=B.mark(B.mk('b',null,kind==='tsh'?B.rp(d.v):B.f0(d.v)),'tsh',d.f,d.w);
li.append(i,B.mk('span',null,d.k),b,B.mk('small',null,' '+B.pct(d.v/sum))); ul.append(li); }); el.append(ul); });

function hbars(el,rows,opt){ el.replaceChildren(); if(!rows.length){ el.append(B.mk('div','bv-empty','Tidak ada data.')); return; }
var mx=opt.max||d3.max(rows,opt.val)||1;
rows.forEach((r,ix)=>{ var w=B.mk('div','bv-hb'); var l=B.mk('span','l',opt.label(r)); l.title=opt.label(r);
var t=B.mk('span','t'); var i=B.mk('i'); i.style.width=Math.min(100,opt.val(r)/mx*100)+'%'; i.style.background=opt.color(r,ix); t.append(i);
(opt.marks||[]).forEach(mv=>{ var u=B.mk('u'); u.style.left=Math.min(100,mv/mx*100)+'%'; t.append(u); });
var v=B.mark(B.mk('span','v',opt.text(r)),opt.src,opt.field,opt.where(r)); var wrap=B.mk('span','v'); wrap.append(v); if(opt.sub){ wrap.append(B.mk('small',null,' '+opt.sub(r))); }
w.append(l,t,wrap); el.append(w); }); }

DW('top5',el=>{ var d=DD('stores'); if(d.status!=='ok'){ el.replaceChildren(); return; }
hbars(el,d.data.slice().sort((a,b)=>b.mtd-a.mtd).slice(0,10),{val:r=>Number(r.mtd),label:r=>r.store,color:()=>C[0]||'var(--k1)',text:r=>B.rp(r.mtd),src:'stores',field:'mtd',where:r=>'store='+B.enc(r.store)}); });
DW('topar',el=>{ var d=DD('stores'); if(d.status!=='ok'){ el.replaceChildren(); return; }
hbars(el,d.data.filter(s=>s.dev>=20).sort((a,b)=>b.ar-a.ar).slice(0,10),{max:0.6,val:r=>Number(r.ar),label:r=>r.store,color:()=>'var(--k5)',text:r=>B.pct(r.ar,1),src:'stores',field:'ar',where:r=>'store='+B.enc(r.store)}); });
DW('tshbars',el=>{ var rs=tshRows(), i=info(); if(!rs){ el.replaceChildren(); return; }
hbars(el,rs,{max:1.3,marks:[1],val:r=>Number(r.ach),label:r=>r.tsh,color:r=>SC[B.status(r.est_pct)],text:r=>B.pct(r.ach),sub:r=>'est '+B.pct(r.est_pct),src:'tsh',field:'ach',where:r=>'tsh='+B.enc(r.tsh)}); });

DW('cumchart',el=>{ el.replaceChildren(); var c=DD('cum'), t=total(), i=info(); if(c.status!=='ok'||!c.data||!c.data.length||!t||!i) return; var rows=c.data;
var dim=Number(i.days_in_month), W=Math.max(260,el.clientWidth), H=230, m={t:16,r:12,b:24,l:44};
var x=d3.scaleLinear().domain([1,dim]).range([m.l,W-m.r]); var y=d3.scaleLinear().domain([0,Math.max(Number(t.target),Number(t.est))*1.05]).nice().range([H-m.b,m.t]);
var svg=d3.select(el).append('svg').attr('width',W).attr('height',H).attr('role','img').attr('aria-label','Penjualan kumulatif dibanding jalur target');
svg.append('g').attr('transform','translate('+m.l+',0)').call(d3.axisLeft(y).ticks(4).tickSize(-(W-m.l-m.r)).tickFormat(v=>v>=1e9?L(v/1e9)+'M':B.f0(v/1e6)+'jt')).call(g=>g.select('.domain').remove());
function L(v){ return String(Math.round(v*10)/10).replace('.',','); }
svg.append('g').attr('transform','translate(0,'+(H-m.b)+')').call(d3.axisBottom(x).ticks(Math.min(10,Math.floor(W/50))).tickFormat(d3.format('d')).tickSize(0).tickPadding(8)).call(g=>g.select('.domain').remove());
var col='var(--k2)'; var gid='bvcu'+Math.round(Math.random()*1e6); var g=svg.append('defs').append('linearGradient').attr('id',gid).attr('x1',0).attr('x2',0).attr('y1',0).attr('y2',1);
g.append('stop').attr('offset','0%').style('stop-color',col).style('stop-opacity',0.35); g.append('stop').attr('offset','100%').style('stop-color',col).style('stop-opacity',0.02);
svg.append('line').attr('x1',x(0.0001+1)).attr('x2',x(dim)).attr('y1',y(Number(t.target)/dim)).attr('y2',y(Number(t.target))).style('stroke','var(--color-fg)').style('stroke-dasharray','5 4').style('opacity',0.55);
svg.append('text').attr('x',x(dim)-6).attr('y',y(Number(t.target))+16).attr('text-anchor','end').text('Target '+B.rp(t.target));
svg.append('path').attr('d',d3.area().x(r=>x(r.day)).y0(H-m.b).y1(r=>y(r.cumulative))(rows)).style('fill','url(#'+gid+')');
svg.append('path').attr('d',d3.line().x(r=>x(r.day)).y(r=>y(r.cumulative))(rows)).style('fill','none').style('stroke',col).style('stroke-width',2.4);
var last=rows[rows.length-1]; svg.append('line').attr('x1',x(last.day)).attr('y1',y(last.cumulative)).attr('x2',x(dim)).attr('y2',y(Number(t.est))).style('stroke',col).style('stroke-dasharray','2 4').style('stroke-width',2);
svg.append('circle').attr('cx',x(dim)).attr('cy',y(Number(t.est))).attr('r',4).style('fill',col);
svg.append('text').attr('x',x(dim)-8).attr('y',y(Number(t.est))-8).attr('text-anchor','end').style('fill','var(--color-fg)').style('font-weight',600).text('Est '+B.rp(t.est));
svg.append('circle').attr('cx',x(last.day)).attr('cy',y(last.cumulative)).attr('r',3.5).style('fill','var(--color-panel)').style('stroke',col).style('stroke-width',2);
var tip=tipIn(el);
svg.append('rect').attr('x',m.l).attr('y',m.t).attr('width',W-m.l-m.r).attr('height',H-m.t-m.b).style('fill','transparent')
.on('pointermove',ev=>{ var dd=Math.round(x.invert(d3.pointer(ev)[0])); var r=rows.find(q=>q.day===dd); if(!r){ tip.hidden=true; return; }
tip.replaceChildren(B.mk('div',null,dfmt(r.date))); trow(tip,'Kumulatif',B.rp(r.cumulative),col); trow(tip,'Jalur target',B.rp(r.target_path)); trow(tip,'Selisih',B.rp(r.cumulative-r.target_path),null,true); place(tip,el,ev); })
.on('pointerleave',()=>{ tip.hidden=true; }); });

DW('gauge',el=>{ el.replaceChildren(); var t=total(), i=info(); if(!t) return;
var v=Number(t.est_pct), a=Number(t.ach), ideal=i?i.day/i.days_in_month:null;
var W=Math.max(240,el.clientWidth), S=Math.min(W,400), R=S/2-60, cy=R+46, H=cy+14;
var svg=d3.select(el).append('svg').attr('width',W).attr('height',H).attr('role','img').attr('aria-label','Gauge estimasi akhir bulan '+B.pct(v,1)+' dan pencapaian MTD '+B.pct(a)+' terhadap target');
var gid='bvgg'+Math.round(Math.random()*1e6); var lg=svg.append('defs').append('linearGradient').attr('id',gid).attr('x1','0%').attr('x2','100%');
lg.append('stop').attr('offset','0%').style('stop-color','var(--k1)'); lg.append('stop').attr('offset','100%').style('stop-color',SC[B.status(v)]);
var g=svg.append('g').attr('transform','translate('+(W/2)+','+cy+')');
var sc=d3.scaleLinear().domain([0,1.5]).range([-Math.PI/2,Math.PI/2]).clamp(true);
var zone=d3.arc().innerRadius(R+5).outerRadius(R+9);
[[0,0.85,'bad'],[0.85,1,'warn'],[1,1.5,'ok']].forEach(z=>g.append('path').attr('d',zone({startAngle:sc(z[0]),endAngle:sc(z[1])})).style('fill',SC[z[2]]).style('opacity',0.6));
var main=d3.arc().innerRadius(R*0.74).outerRadius(R).cornerRadius(R*0.12);
g.append('path').attr('d',main({startAngle:-Math.PI/2,endAngle:Math.PI/2})).style('fill','var(--cds-chart-grid)');
g.append('path').attr('d',main({startAngle:-Math.PI/2,endAngle:sc(v)})).style('fill','url(#'+gid+')');
var inner=d3.arc().innerRadius(R*0.55).outerRadius(R*0.65).cornerRadius(R*0.05);
g.append('path').attr('d',inner({startAngle:-Math.PI/2,endAngle:Math.PI/2})).style('fill','var(--cds-chart-grid)');
g.append('path').attr('d',inner({startAngle:-Math.PI/2,endAngle:sc(a)})).style('fill','var(--k3)');
if(ideal!=null){ var ia=sc(ideal); g.append('line').attr('x1',Math.sin(ia)*R*0.51).attr('y1',-Math.cos(ia)*R*0.51).attr('x2',Math.sin(ia)*R*0.69).attr('y2',-Math.cos(ia)*R*0.69).style('stroke','var(--color-fg)').style('stroke-width',2.5).style('stroke-linecap','round'); }
d3.range(0,1.51,0.25).forEach(tv=>{ var ta=sc(tv), major=Math.abs(tv-1)<1e-6, sx=Math.sin(ta), cx=-Math.cos(ta);
g.append('line').attr('x1',sx*(R+12)).attr('y1',cx*(R+12)).attr('x2',sx*(R+(major?22:17))).attr('y2',cx*(R+(major?22:17))).style('stroke',major?'var(--color-fg)':'var(--cds-chart-axis)').style('stroke-width',major?2.5:1.2);
g.append('text').attr('x',sx*(R+32)).attr('y',cx*(R+32)+4).attr('text-anchor',Math.abs(sx)<0.2?'middle':(sx<0?'end':'start')).style('font-size','11px').style('font-weight',major?700:400).style('fill',major?'var(--color-fg)':'var(--cds-text-secondary)').text(Math.round(tv*100)+'%'); });
var ng=g.append('g'); ng.append('path').attr('d','M -4.5 0 L 0 '+(-R*0.88)+' L 4.5 0 Z').style('fill','var(--color-fg)');
ng.append('circle').attr('r',9).style('fill','var(--color-fg)'); ng.append('circle').attr('r',3.5).style('fill','var(--color-panel)');
var deg=sc(v)*180/Math.PI; var motion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
if(motion&&!el.__bvDone){ el.__bvDone=1; ng.attr('transform','rotate(-90)').transition().duration(1000).ease(d3.easeCubicOut).attr('transform','rotate('+deg+')'); } else ng.attr('transform','rotate('+deg+')');
var box=B.mk('div','bv-gv'); var big=B.mark(B.mk('div','bv-gnum '+B.status(v),B.pct(v,1)),'tsh','est_pct','tsh=Total');
box.append(big,B.mk('div','bv-gcap','Estimasi akhir bulan vs target'));
var leg=B.mk('div','bv-gleg');
function chip(bg,label,valEl){ var s=B.mk('span'); var c=B.mk('i'); c.style.background=bg; s.append(c,document.createTextNode(label)); if(valEl) s.append(valEl); return s; }
leg.append(chip('linear-gradient(90deg,var(--k1),'+SC[B.status(v)]+')','Estimasi (luar)'), chip('var(--k3)','MTD ',B.mark(B.mk('b',null,B.pct(a)),'tsh','ach','tsh=Total')));
if(ideal!=null){ var s3=B.mk('span'); var c3=B.mk('i'); c3.style.cssText='width:3px;height:12px;background:var(--color-fg);border-radius:1px'; s3.append(c3,document.createTextNode('Ideal hari ini '+B.pct(ideal))); leg.append(s3); }
box.append(leg); el.append(box); });
DW('gauge-old',el=>{ el.replaceChildren(); var t=total(); if(!t) return; var v=Number(t.est_pct); var W=Math.min(320,Math.max(200,el.clientWidth)), H=170, R=Math.min(W/2-10,130);
var svg=d3.select(el).append('svg').attr('width',W).attr('height',H).attr('role','img').attr('aria-label','Gauge estimasi akhir bulan dibanding target');
var g=svg.append('g').attr('transform','translate('+W/2+','+(R+12)+')'); var sc=d3.scaleLinear().domain([0,1.5]).range([-Math.PI/2,Math.PI/2]).clamp(true);
var arc=d3.arc().innerRadius(R*0.72).outerRadius(R).cornerRadius(4);
g.append('path').attr('d',arc({startAngle:-Math.PI/2,endAngle:Math.PI/2})).style('fill','var(--cds-chart-grid)');
g.append('path').attr('d',arc({startAngle:-Math.PI/2,endAngle:sc(v)})).style('fill',SC[B.status(v)]);
var a=sc(1); g.append('line').attr('x1',Math.sin(a)*R*0.66).attr('y1',-Math.cos(a)*R*0.66).attr('x2',Math.sin(a)*R*1.04).attr('y2',-Math.cos(a)*R*1.04).style('stroke','var(--color-fg)').style('stroke-width',2);
g.append('text').attr('x',Math.sin(a)*R*1.04).attr('y',-Math.cos(a)*R*1.04-6).attr('text-anchor','middle').text('100%');
g.append('text').attr('x',-R*0.86).attr('y',16).attr('text-anchor','middle').text('0%'); g.append('text').attr('x',R*0.86).attr('y',16).attr('text-anchor','middle').text('150%');
var big=B.mark(B.mk('div',B.status(v),B.pct(v,1)),'tsh','est_pct','tsh=Total'); big.style.cssText='position:absolute;left:0;right:0;top:'+(R*0.55+12)+'px;font-family:var(--bv-head);font-weight:700;font-size:1.9rem;line-height:1';
var cap=B.mk('div',null,'estimasi pencapaian'); cap.style.cssText='position:absolute;left:0;right:0;top:'+(R*0.55+46)+'px;font-size:11px;color:var(--color-fg-muted);text-transform:uppercase;letter-spacing:.05em';
el.append(big,cap); });

DW('insights',el=>{ el.replaceChildren(); var t=total(), rs=tshRows(), st=DD('stores'), rk=DD('risk'), a7=DD('avg7'), n7=DD('nosale7');
if(!t||!rs||st.status!=='ok') return;
function item(color,ico,parts){ var li=B.mk('li'); var d=B.mk('span','d',ico); d.style.background=color; var p=B.mk('span'); parts.forEach(x=>p.append(x)); li.append(d,p); el.append(li); }
function m(text,src,field,where,cls){ var b=B.mark(B.mk('b',cls||null,text),src,field,where); return b; }
var tw='tsh=Total'; var ev=Number(t.est_pct);
item(SC[B.status(ev)],ev>=1?'↑':'!',['Estimasi akhir bulan ',m(B.pct(ev),'tsh','est_pct',tw,B.status(ev)),ev>=1?' dari target — on track untuk tercapai.':' dari target — perlu dorongan di sisa hari.']);
if(t.mom!=null){ var mm=Number(t.mom); item(mm>=0?'var(--color-ok)':'var(--color-bad)',mm>=0?'↗':'↘',['Dibanding bulan lalu (',m(B.rp(t.prev),'tsh','prev',tw),'), estimasi bulan ini ',mm>=0?'naik ':'turun ',m(B.spct(mm),'tsh','mom',tw,mm>=0?'ok':'bad'),'.']); }
var srt=rs.slice().sort((a,b)=>b.est_pct-a.est_pct), hi=srt[0], lo=srt[srt.length-1];
if(srt.length>1) item('var(--k1)','★',[m(hi.tsh,'tsh','tsh','tsh='+B.enc(hi.tsh)),' memimpin dengan estimasi ',m(B.pct(hi.est_pct),'tsh','est_pct','tsh='+B.enc(hi.tsh),B.status(hi.est_pct)),'; terendah ',m(lo.tsh,'tsh','tsh','tsh='+B.enc(lo.tsh)),' di ',m(B.pct(lo.est_pct),'tsh','est_pct','tsh='+B.enc(lo.tsh),B.status(lo.est_pct)),'.']);
if(a7.status==='ok'&&a7.data!=null){ var b7=B.mk('b',a7.data>=Number(t.need_daily)?'ok':'bad',B.rp(a7.data)); b7.setAttribute('data-source','avg7');
item('var(--k3)','≈',['Rata-rata 7 hari terakhir ',b7,'/hari vs kebutuhan ',m(B.rp(t.need_daily),'tsh','need_daily',tw),'/hari.']); }
if(rk.status==='ok'){ var br=B.mk('b','bad',String(rk.data)); br.setAttribute('data-source','risk'); item('var(--color-bad)','↓',['Ada ',br,' store dengan estimasi di bawah 85% target.']); }
if(n7.status==='ok'&&n7.data>0){ var bn=B.mk('b','warn',String(n7.data)); bn.setAttribute('data-source','nosale7'); item('var(--k4)','⏱',[bn,' store belum jual TecPro 7 hari atau lebih.']); }
var top=st.data.slice().sort((a,b)=>b.mtd-a.mtd)[0]; if(top) item('var(--k2)','$',['Kontributor terbesar: ',m(top.store,'stores','store','store='+B.enc(top.store)),' dengan MTD ',m(B.rp(top.mtd),'stores','mtd','store='+B.enc(top.store)),'.']); });

function mini(r){ var box=B.mk('span','bv-mixc'); box.append(mini0(r)); var tot=Number(r.mix_total)||0;
if(tot){ var p24=Number(r.m24)/tot, p36=Number(r.m36)/tot; var t=B.mk('span','bv-mixt'); var hi=B.mk('b',p24+p36>=0.5?'ok':null,B.pct(p24+p36)); t.append(hi, B.mk('small',null,'24: '+B.pct(p24)+' · 36: '+B.pct(p36))); box.append(t); }
else box.append(B.mk('span','bv-mixt','—'));
return box; }
function pp(v){ return (v>0?'+':v<0?'−':'')+String((Math.round(Math.abs(v)*1000)/10).toFixed(1)).replace('.',',')+' pp'; }
function tshWow(t){ var d=DD('ar_wow'); return d.status==='ok'&&d.data?d.data.find(x=>x.tsh===t):null; }
function storeWow(s){ var d=DD('weekly'); if(d.status!=='ok') return null; var a=d.data.filter(x=>x.store===s).sort((x,y)=>x.week<y.week?-1:1); if(!a.length) return null;
var f=x=>x&&Number(x.dev)?Number(x.tec)/Number(x.dev):null; var c=a[a.length-1], ac=f(c), ap=f(a[a.length-2]); return {week_cur:c.week,ar_cur:ac,delta:(ac!=null&&ap!=null)?ac-ap:null}; }
function arCell(r,isStore){ var w=B.mk('span','bv-mixt'); w.append(B.mk('b',null,B.pct(r.ar,1))); var o=r._wow!==undefined?r._wow:r._sub?(r.ter?terWow(r.ter):null):isStore?storeWow(r.store):tshWow(r.tsh);
if(o&&o.ar_cur!=null) w.append(B.mk('small',o.delta==null?null:(o.delta>=0?'ok':'bad'),o.week_cur+' '+B.pct(o.ar_cur,1)+(o.delta==null?'':' ('+pp(o.delta)+')')));
else if(o) w.append(B.mk('small',null,o.week_cur+' —'));
return w; }
function momEl(r){ return r.mom==null?B.mk('span','bv-tag','baru'):B.mk('span',r.mom>=0?'ok':'bad',B.spct(r.mom)); }
function mini0(r){ var w=B.mk('span','bv-mini'); var tot=Number(r.mix_total)||0; if(!tot){ w.style.background='var(--cds-chart-grid)'; return w; }
[['m12','--k1'],['m24','--k2'],['m36','--k4']].forEach(p=>{ var i=B.mk('i'); i.style.width=(Number(r[p[0]])/tot*100)+'%'; i.style.background='var('+p[1]+')'; w.append(i); });
w.title='12 bln '+r.m12+' · 24 bln '+r.m24+' · 36 bln '+r.m36; return w; }
function achCell(v,ideal){ var w=B.mk('span','bv-cb'); var b=B.mk('span','bar'); var i=B.mk('i'); i.style.width=Math.min(100,v*100)+'%'; i.style.background=C[0]||'var(--k1)'; b.append(i);
if(ideal!=null){ var u=B.mk('i'); u.style.cssText='left:'+(ideal*100)+'%;width:2px;background:var(--color-fg);border-radius:0'; b.append(u); } w.append(b,B.mk('span',null,B.pct(v))); return w; }
function row(cells,cls){ var tr=B.mk('tr',cls); cells.forEach(c=>{ var td=B.mk('td',c[1]||null); if(typeof c[0]==='string') td.textContent=c[0]; else td.append(c[0]); tr.append(td); }); return tr; }
function failRow(el,msg){ var tr=B.mk('tr'); var td=B.mk('td','bv-empty',msg); td.colSpan=11; tr.append(td); el.append(tr); }

DW('tshrows',el=>{ var d=DD('tsh'), i=info(); el.replaceChildren(); if(d.status==='error'){ failRow(el,'Data TSH gagal dimuat.'); return; } if(d.status!=='ok') return;
var ideal=i?i.day/i.days_in_month:null;
terGroup(d.data.slice().sort((a,b)=>(a.level==='total')-(b.level==='total')||B.ORDER.indexOf(a.tsh)-B.ORDER.indexOf(b.tsh))).forEach(r=>{
var tr=row([[tLbl(r)],[B.f0(r.stores),'opt'],[B.rp(r.target)],[B.rp(r.mtd)],[achCell(r.ach,ideal)],[B.rp(r.est),'opt'],[B.mk('span','bv-chip '+B.status(r.est_pct),B.pct(r.est_pct))],
[B.rp(r.need_daily),'opt'],[B.mk('span',r.wow>=0?'ok':'bad',B.spct(r.wow))],[momEl(r)],[arCell(r,false)],[mini(r),'opt'],[incCell(incTsh(r))]], tCls(r)); if(!r._sub) tr.setAttribute('data-key',B.enc(r.tsh)); el.append(tr); });
/* 1 TSH dipilih: tabel scorecard cuma mengulang kartu KPI, jadi diganti satu baris estimasi insentif */
var solo=soloTsh(), fs=document.getElementById('fs-tsh'), sec=document.getElementById('scorecard'); if(fs) fs.style.display=solo?'none':'';
if(sec){ var h=sec.querySelector('h2'), p0=sec.querySelector('p:not(.bv-solo)'), sp=sec.querySelector('.bv-solo'); if(!sp){ sp=B.mk('p','bv-solo'); sec.append(sp); }
if(h) h.textContent=solo?'Estimasi insentif TSH':'Scorecard per TSH'; if(p0) p0.hidden=solo; sp.hidden=!solo; sp.replaceChildren();
if(solo){ var r1=d.data.find(x=>x.level==='tsh'); sp.append(B.mk('b',null,'TSH '+r1.tsh+': '),incCell(incTsh(r1)),B.mk('div','bv-tag','Proyeksi akhir bulan: unit 12/24/36 bln × tarif TSH, tier dari % estimasi revenue TSH, ditambah insentif AR.')); } } });

var INC={unit:{iBox:{sl:[[3150,13000,0],[5600,17900,0],[6700,26900,0],[9000,35900,0]],tsh:[[2700,11500,0],[4800,15400,0],[5700,23000,0],[7700,30800,0]]},
Erafone:{sl:[[3000,6150,10500],[3800,7200,13500],[6000,11200,17600],[6400,12000,19500]],tsh:[[2600,5200,9000],[3200,6100,11700],[5200,9600,15000],[5400,10313,16700]]}},
arSL:{Erafone:[500000,750000,1000000,1250000,1500000],iBox:[0,750000,1000000,1250000,1500000]},arTSH:[1000000,1200000,1500000,2200000,3000000]};
function grp(tsh,c){ var st=DD('stores'); if(st.status!=='ok') return null; var g=st.data.filter(s=>s.tsh===tsh&&chOf(s.store)===c); if(!g.length) return null;
var tg=d3.sum(g,s=>Number(s.target)), es=d3.sum(g,s=>Number(s.est)); return {stores:g,est_pct:tg?es/tg:null,m12:d3.sum(g,s=>Number(s.m12)),m24:d3.sum(g,s=>Number(s.m24)),m36:d3.sum(g,s=>Number(s.m36))}; }
function unitPay(rt,o){ return Number(o.m12)*rt[0]+Number(o.m24)*rt[1]+Number(o.m36)*rt[2]; }
function revTier(a){ a=Number(a); if(!(a>=0.01)) return null; return a<=0.60?0:a<=0.85?1:a<=1?2:3; }
function arTier(a){ a=Number(a); if(!(a>=0.15)) return null; return a<0.20?0:a<0.25?1:a<0.30?2:a<0.35?3:4; }
var TIERS=['1–60%','>60–85%','>85–100%','>100%'], ARTIERS=['15–20%','20–25%','25–30%','30–35%','≥35%'];
function projF(){ var i=info(); return i?Number(i.days_in_month)/Number(i.day):1; }
INC.arSL.Xiaomi=INC.arSL.Erafone;
function tshEst(n){ var d=_dd('tsh'); var t=d.status==='ok'&&d.data?d.data.find(x=>x.level==='tsh'&&x.tsh===n):null; return t?Number(t.est_pct):null; }
function incStore(r){ var c=chOf(r.store); if(c!=='Erafone'&&c!=='iBox'&&c!=='Xiaomi') return null; var te=tshEst(r.tsh), g={est_pct:te}; var k=INC.unit[c]&&te!=null?revTier(te):null, mtd=0;
if(k!=null) mtd=unitPay(INC.unit[c].sl[k],r);
var u=mtd*projF(); var a=arTier(r.ar), ar=a==null?0:INC.arSL[c][a];
return {unit_mtd:Math.round(mtd),unit:Math.round(u),ar:ar,total:Math.round(u)+ar,tier:k,artier:a,ch:c,basis:'TSH '+r.tsh,basis_pct:g?g.est_pct:null}; }
function incTsh(r){ if(DD('stores').status!=='ok') return null;
if(r.level==='total'||r._sub){ var parts=(r._sub?r._members:(tshRows()||[])).map(incTsh).filter(Boolean); return {unit_mtd:d3.sum(parts,p=>p.unit_mtd),unit:d3.sum(parts,p=>p.unit),ar:d3.sum(parts,p=>p.ar),total:d3.sum(parts,p=>p.total),tiers:[],_sum:1}; }
var te=tshEst(r.tsh); if(te==null) te=Number(r.est_pct); var mtd=0, tiers=[], k=revTier(te); ['Erafone','iBox'].forEach(c=>{ var g=grp(r.tsh,c); if(!g) return; if(k!=null) mtd+=unitPay(INC.unit[c].tsh[k],g); tiers.push(c+' '+B.f0(g.m12)+'/'+B.f0(g.m24)+(c==='Erafone'?'/'+B.f0(g.m36):'')+' unit'); });
tiers.unshift('TSH est '+B.pct(te)+(k!=null?' → tier '+TIERS[k]:''));
var arS=(DD('stores').data||[]).filter(s=>s.tsh===r.tsh&&['Erafone','iBox','Xiaomi'].indexOf(chOf(s.store))>=0), arD=d3.sum(arS,s=>Number(s.dev)), arT=d3.sum(arS,s=>Number(s.tec)), arV=arD?arT/arD:null;
var u=mtd*projF(); var a=arTier(arV), ar=a==null?0:INC.arTSH[a]; return {unit_mtd:Math.round(mtd),unit:Math.round(u),ar:ar,total:Math.round(u)+ar,tiers:tiers,artier:a}; }
function incCell(o){ var w=B.mk('span','bv-mixt'); if(!o){ w.append(B.mk('b',null,'—')); w.title='Tidak termasuk skema insentif (bukan Erafone/iBox)'; return w; }
w.append(B.mk('b',o.total>0?null:'bad',o.total>0?B.rp(o.total):'Rp0'));
w.append(B.mk('small',null,'unit '+(o.unit?B.rp(o.unit):'—')+' (mtd '+(o.unit_mtd?B.rp(o.unit_mtd):'—')+') · AR '+(o.ar?B.rp(o.ar):'—')));
if(o._sum){ w.title='Jumlah estimasi insentif dari baris di atasnya'; return w; }
var t=o.tiers?o.tiers.join('; '):(o.tier!=null?o.basis+' est '+B.pct(o.basis_pct)+' → tier '+TIERS[o.tier]:'');
w.title=(t?'Tier revenue: '+t+'. ':'')+(o.artier!=null?'Tier AR '+ARTIERS[o.artier]+'.':'AR di bawah 15%: tidak dapat insentif AR.'); return w; }
B.incStore=incStore;

function chData(){ var d=DD('channel'); return d.status==='ok'&&d.data?d.data:null; }
function chArCell(r){ var w=B.mk('span','bv-mixt'); w.append(B.mk('b',null,r.ar==null?'—':B.pct(r.ar,1)));
if(r.ar_week!=null) w.append(B.mk('small',r.ar_delta==null?null:(r.ar_delta>=0?'ok':'bad'),r.week_cur+' '+B.pct(r.ar_week,1)+(r.ar_delta==null?'':' ('+pp(r.ar_delta)+')'))); return w; }
DW('chcards',el=>{ el.replaceChildren(); var rs=chData(), i=info(); var d=DD('channel'); if(d.status==='error'){ el.append(B.mk('div','bv-empty','Data channel gagal dimuat.')); return; } if(!rs) return;
var ideal=i?i.day/i.days_in_month:null; var totM=d3.sum(rs,r=>r.mtd)||1;
rs.forEach((r,ix)=>{ var w='channel='+B.enc(r.channel); var c=B.mk('div','bv-card bv-ch'); c.style.setProperty('--chc',C[ix%C.length]||'var(--k1)');
var hd=B.mk('div','bv-ch-h'); hd.append(B.mk('b',null,r.channel==='Lainnya'?'Lainnya':r.channel),B.mk('span','bv-tag',r.stores+' store · '+B.pct(r.mtd/totM)+' dari MTD')); c.append(hd);
var big=B.mark(B.mk('div','bv-big',B.rp(r.mtd)),'channel','mtd',w); c.append(big);
var sub=B.mk('div','bv-sub'); sub.append(B.mark(B.mk('b',null,B.pct(r.ach)),'channel','ach',w),document.createTextNode(' dari target '),B.mark(B.mk('b',null,B.rp(r.target)),'channel','target',w)); c.append(sub);
var bar=B.mk('div','bv-ch-bar'); var bi=B.mk('i'); bi.style.width=Math.min(100,(r.ach||0)*100)+'%'; bar.append(bi); if(ideal!=null){ var u=B.mk('u'); u.style.left=(ideal*100)+'%'; bar.append(u); } c.append(bar);
var g=B.mk('div','bv-ch-g');
function kv(lbl,el2){ var x=B.mk('div'); x.append(B.mk('span',null,lbl),el2); g.append(x); }
kv('Estimasi',B.mark(B.mk('b','bv-chip '+B.status(r.est_pct),B.pct(r.est_pct)),'channel','est_pct',w));
kv('MoM',r.mom==null?B.mk('b','bv-tag','baru'):B.mark(B.mk('b',r.mom>=0?'ok':'bad',B.spct(r.mom)),'channel','mom',w));
kv('WoW',r.wow==null?B.mk('b',null,'—'):B.mark(B.mk('b',r.wow>=0?'ok':'bad',B.spct(r.wow)),'channel','wow',w));
kv('Butuh/hari',B.mark(B.mk('b',null,r.need_daily<=0?'tercapai':B.rp(r.need_daily)),'channel','need_daily',w));
kv('Attach rate',chArCell(r));
var p2436=r.mix_total?(r.m24+r.m36)/r.mix_total:null; kv('Mix 24+36 bln',B.mk('b',p2436!=null&&p2436>=0.5?'ok':null,p2436==null?'—':B.pct(p2436)));
c.append(g);
if(r.nosale7>0){ var ns=B.mk('div','bv-ch-ns'); ns.append(B.mark(B.mk('b','bad',String(r.nosale7)),'channel','nosale7',w),document.createTextNode(' store belum jual TecPro ≥7 hari')); c.append(ns); }
el.append(c); }); });
DW('chrows',el=>{ var d=DD('channel'), i=info(); el.replaceChildren(); if(d.status==='error'){ failRow(el,'Data channel gagal dimuat.'); return; } var rs=chData(); if(!rs) return;
var ideal=i?i.day/i.days_in_month:null; var dl=i?Number(i.days_left)||1:1;
var T={channel:'Total',stores:0,nosale7:0}; ['target','mtd','est','prev','w_prev','w_cur','dev','tec','m12','m24','m36','mix_total'].forEach(f=>T[f]=d3.sum(rs,r=>r[f]));
T.stores=d3.sum(rs,r=>r.stores); T.ach=T.mtd/T.target; T.est_pct=T.est/T.target; T.need_daily=(T.target-T.mtd)/dl; T.wow=T.w_prev?(T.w_cur*7/((i&&i.week_days)||7))/T.w_prev-1:null; T.mom=T.prev?T.est/T.prev-1:null; T.ar=T.dev?T.tec/T.dev:null;
var o=tshWow(TOTK); if(o){ T.week_cur=o.week_cur; T.ar_week=o.ar_cur; T.ar_delta=o.delta; }
rs.concat([T]).forEach(r=>{ var tr=row([[r.channel],[B.f0(r.stores),'opt'],[B.rp(r.target)],[B.rp(r.mtd)],[achCell(r.ach,ideal)],[B.rp(r.est),'opt'],[B.mk('span','bv-chip '+B.status(r.est_pct),B.pct(r.est_pct))],
[B.rp(r.need_daily),'opt'],[B.mk('span',r.wow==null?null:r.wow>=0?'ok':'bad',r.wow==null?'—':B.spct(r.wow))],[momEl(r)],[chArCell(r)],[mini(r),'opt']], r===T?'tot':null);
if(r!==T) tr.setAttribute('data-key',B.enc(r.channel)); el.append(tr); }); });

function eroRate(p){ p=Number(p); if(!(p>=0)) return null; return p>=1.2?0.08:p>=1?0.05:p>=0.8?0.03:0.015; }
var ERO_TIER=p=>p>=1.2?'>=120%':p>=1?'100-120%':p>=0.8?'80-100%':'<80%';
function eroInc(e,storesById,inf){ var s=storesById[e.store]; if(!s) return null; var r=eroRate(s.est_pct); if(r==null) return null; var f=inf?Number(inf.days_in_month)/Number(inf.day):1;
var v=Math.max(0,Number(e.tec_amt)); return {rate:r,tier:ERO_TIER(Number(s.est_pct)),mtd:Math.round(v*r),est:Math.round(v*f*r),est_pct:Number(s.est_pct)}; }
DC('ero_sum',{inputs:['ero','stores','info'],title:'Ringkasan produktivitas & insentif ERO',description:'Jumlah ERO yang punya transaksi bulan ini, berapa yang sudah/belum jual TecPro, rata-rata unit TecPro per ERO, dan total estimasi insentif ERO (pengali sesuai % estimasi store: >=120% 8%, 100-120% 5%, 80-100% 3%, <80% 1,5% x nilai TecPro diproyeksikan ke akhir bulan).',
fn:(ero,stores,info)=>{ var n=ero.length, sold=ero.filter(e=>Number(e.tec)>0).length, tec=ero.reduce((a,e)=>a+Number(e.tec),0), dev=ero.reduce((a,e)=>a+Number(e.dev),0), idle=ero.filter(e=>Number(e.tec)>0&&Number(e.days_since)>=7).length;
var sb={}; stores.forEach(s=>sb[s.store]=s); var inf=info[0]; var inc=ero.reduce((a,e)=>{ var o=eroInc(e,sb,inf); return a+(o?o.est:0); },0);
return [{k:'ero',v:n},{k:'sold',v:sold},{k:'nosold',v:n-sold},{k:'avg_tec',v:tec?ero.reduce((a,e)=>a+Number(e.tec_amt),0)/tec:null},{k:'ar',v:dev?tec/dev:null},{k:'idle7',v:idle},{k:'inc',v:inc}]; }});
function eroIncOf(e){ var sd=DD('stores'); if(sd.status!=='ok') return null; if(!eroIncOf._m||eroIncOf._d!==sd.data){ eroIncOf._m={}; sd.data.forEach(s=>eroIncOf._m[s.store]=s); eroIncOf._d=sd.data; } return eroInc(e,eroIncOf._m,info()); }
function eroSum(k){ var d=DD('ero_sum'); if(d.status!=='ok'||!d.data) return null; var r=d.data.find(x=>x.k===k); return r?r.v:null; }
DW('erokpi',el=>{ var k=el.getAttribute('data-k'), v=eroSum(k), d=DD('ero_sum'); skel(el,d.status==='loading'); if(v==null){ el.textContent='—'; return; }
el.textContent=k==='avg_tec'?B.rp(v):k==='ar'?B.pct(v,1):k==='inc'?B.rp(v):B.f0(v); });
function eroIncCell(o){ var w=B.mk('span','bv-mixt'); if(!o){ w.append(B.mk('b',null,'—')); return w; }
w.append(B.mk('b',o.est>0?null:'bad',B.rp(o.est))); w.append(B.mk('small',null,String(o.rate*100).replace('.',',')+'% · store '+B.pct(o.est_pct)+' · mtd '+B.rp(o.mtd)));
w.title='Store est '+B.pct(o.est_pct,1)+' → tier '+o.tier+' → pengali '+String(o.rate*100).replace('.',',')+'% × nilai TecPro (diproyeksikan ke akhir bulan)'; return w; }
function eroNorm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim(); }
function eroFiltered(){ var d=DD('ero'); if(d.status!=='ok') return null; var q=eroNorm(B.state.eq);
return d.data.filter(e=>(!B.state.tsh||e.tsh===B.state.tsh)&&(!q||q.split(' ').every(w=>eroNorm(e.ero).indexOf(w)>=0||eroNorm(e.store).indexOf(w)>=0))); }
DW('erodetail',el=>{ el.replaceChildren(); var f=eroFiltered(), all=DD('ero'); var show=f&&B.state.eq&&f.length===1; el.hidden=!show; if(!show) return;
var e=f[0], sd=DD('stores'), s=sd.status==='ok'?sd.data.find(x=>x.store===e.store):null, ic=eroIncOf(e);
var byAmt=(a,b)=>Number(b.tec_amt)-Number(a.tec_amt); var inStore=all.data.filter(x=>x.store===e.store).sort(byAmt), rankS=inStore.indexOf(e)+1, rankA=all.data.slice().sort(byAmt).indexOf(e)+1;
var hd=B.mk('div','bv-ed-h'); var nm=B.mk('div'); nm.append(B.mk('b',null,e.ero),B.mk('span','bv-tag',e.store+' · '+e.tsh)); hd.append(nm);
hd.append(B.mk('span','bv-chip '+(s?B.status(s.est_pct):''),'Store est '+(s?B.pct(s.est_pct):'—'))); el.append(hd);
var g=B.mk('div','bv-ed-g'); function kv(l,v,cls,sub){ var x=B.mk('div'); x.append(B.mk('span',null,l),B.mk('b',cls||null,v)); if(sub) x.append(B.mk('small',null,sub)); g.append(x); }
var tec=Number(e.tec), mt=Number(e.mix_total)||0, ds=e.days_since;
kv('Nilai TecPro',B.rp(e.tec_amt),null,s&&s.mtd?B.pct(Number(e.tec_amt)/Number(s.mtd))+' dari MTD store':null);
kv('Unit TecPro',B.f0(tec),tec>0?null:'bad','dari '+B.f0(e.dev)+' device');
kv('Attach rate',e.ar==null?'—':B.pct(e.ar,1),null,s?'store '+B.pct(s.ar,1):null);
kv('Mix 24+36 bln',mt?B.pct((Number(e.m24)+Number(e.m36))/mt):'—',mt&&(Number(e.m24)+Number(e.m36))/mt>=0.5?'ok':null,'12: '+B.f0(e.m12)+' · 24: '+B.f0(e.m24)+' · 36: '+B.f0(e.m36));
kv('Hari ada penjualan',B.f0(e.days_sold)+' hari',null,'dari '+(info()?info().day:'—')+' hari berjalan');
kv('Tidak jual TecPro',tec>0&&e.last_sale?ds+' hari':'belum jual',tec>0&&ds<3?null:ds>=7||!(tec>0)?'bad':'warn',e.last_sale?'terakhir jual '+dfmt(e.last_sale)+' · data s/d '+(info()?dfmt(info().cutoff):'—'):null);
kv('Peringkat',`#${rankS} dari ${inStore.length} di store`,null,`#${rankA} dari ${all.data.length} se-${AREA()}`);
kv('Est. insentif ERO',ic?B.rp(ic.est):'—',null,ic?'pengali '+String(ic.rate*100).replace('.',',')+'% (store '+ic.tier+') · mtd '+B.rp(ic.mtd):null);
el.append(g);
if(mt){ var bar=B.mk('div','bv-ed-mix'); [['m12','--k1','12 bln'],['m24','--k2','24 bln'],['m36','--k4','36 bln']].forEach(p=>{ var v=Number(e[p[0]]); if(!v) return; var i=B.mk('i',null,p[2]+' '+B.f0(v)); i.style.flex=String(v); i.style.background='var('+p[1]+')'; bar.append(i); }); el.append(bar); } });
/* ERO belum jual TecPro >= 3 hari (1-2 hari dianggap wajar: off/libur) */
DW('eronosale',el=>{ el.replaceChildren(); var d=DD('ero'), i=info(); if(d.status==='error'){ el.append(B.mk('div','bv-empty','Data ERO gagal dimuat.')); return; } if(d.status!=='ok'||!i) return; var day=+i.day;
var rows=d.data.filter(e=>!B.state.tsh||e.tsh===B.state.tsh).map(e=>{ var sold=+e.tec>0&&e.last_sale; return {e:e,ds:sold?+e.days_since:day,never:!sold}; })
.filter(x=>x.ds>=3).sort((a,b)=>b.ds-a.ds||String(a.e.store).localeCompare(String(b.e.store))||String(a.e.ero).localeCompare(String(b.e.ero)));
var n7=rows.filter(x=>x.ds>=7&&!x.never).length, n3=rows.filter(x=>x.ds<7).length, nn=rows.filter(x=>x.never).length;
var sm=B.mk('div','bv-eronos-sum');
function chip(cls,v,l){ var s=B.mk('span',cls); s.append(B.mk('b',null,String(v)),document.createTextNode(' '+l)); sm.append(s); }
chip('bad',nn,'belum jual sama sekali bulan ini'); chip('bad',n7,'tidak jual ≥ 7 hari'); chip('warn',n3,'tidak jual 3–6 hari');
el.append(sm);
if(!rows.length){ el.append(B.mk('div','bv-empty','Tidak ada ERO yang 3 hari atau lebih belum jual TecPro — bagus!')); return; }
var wrap=B.mk('div','bv-scroll bv-eronos-scroll'), tb=B.mk('table','bv-tbl'), th=B.mk('thead'), hr=B.mk('tr');
['ERO','Store','TSH','Tidak jual','Terakhir jual TecPro','TecPro MTD'].forEach((h,k)=>{ var c=B.mk('th',null,h); if(k===1||k===2) c.style.textAlign='left'; hr.append(c); }); th.append(hr); tb.append(th);
var body=B.mk('tbody');
rows.forEach(x=>{ var e=x.e, cls=x.ds>=7?'bad':'warn'; var st=B.mk('span','bv-store',e.store); st.title=e.store;
var tr=row([[e.ero],[st],[e.tsh],[B.mk('b',cls,x.ds+' hari')],[x.never?B.mk('span','bad','belum jual bulan ini'):B.mk('span',null,dfmt(e.last_sale))],[B.f0(+e.tec)+' unit']]);
tr.children[1].style.textAlign='left'; tr.children[2].style.textAlign='left'; body.append(tr); });
tb.append(body); wrap.append(tb); el.append(wrap);
var fw=el.closest&&el.closest('.bv-fswrap.bv-full'); if(fw&&B.fsRefit) setTimeout(()=>B.fsRefit(fw),30); });
DW('erocount',el=>{ var f=eroFiltered(); el.textContent=f?f.length+' ERO':'—'; });
/* badge peringkat 1-3 AR & Mix 24+36 (27/12): dari semua ERO di filter TSH/territory (bukan hasil cari/urut/halaman), syarat >=10 TecPro, seri -> TecPro lebih banyak */
function eroRank(g){ var ok=g.filter(e=>+e.tec>=10), R={ar:new Map(),mix:new Map()}; [['ar',e=>+e.ar||0],['mix',e=>(+e.m24 + +e.m36)/(+e.mix_total||1)]].forEach(p=>ok.slice().sort((a,b)=>p[1](b)-p[1](a)||b.tec-a.tec).slice(0,3).forEach((e,k)=>R[p[0]].set(e,k+1))); return R; }
function rkIn(el,n){ if(n){ var s=B.mk('span','bv-rk r'+n,'#'+n); s.title='Peringkat '+n+' (min. 10 TecPro)'; (el.querySelector('b')||el).append(' ',s); } return el; }
DW('erorows',el=>{ var d=DD('ero'), sd=DD('stores'); el.replaceChildren(); if(d.status==='error'){ failRow(el,'Data ERO gagal dimuat.'); return; }
var f=eroFiltered(); if(!f) return; var RK=eroRank(d.data.filter(e=>!B.state.tsh||e.tsh===B.state.tsh)), mtd={}; if(sd.status==='ok') sd.data.forEach(s=>mtd[s.store]=Number(s.mtd));
var k=B.state.esort||'tec_amt', dir=B.state.edir||-1; var val=(e,key)=>key==='mix2436'?(Number(e.mix_total)?(Number(e.m24)+Number(e.m36))/Number(e.mix_total):-1):key==='inc'?((eroIncOf(e)||{}).est||0):key==='share'?(mtd[e.store]?Number(e.tec_amt)/mtd[e.store]:0):key==='days_since'?(e.days_since==null?999:Number(e.days_since)):Number(e[key]);
f=f.slice().sort((a,b)=>k==='ero'||k==='store'?dir*String(a[k]).localeCompare(String(b[k])):dir*(val(a,k)-val(b,k)));
function subE(g,label,cls){ var dv=d3.sum(g,e=>Number(e.dev)), tc=d3.sum(g,e=>Number(e.tec)), am=d3.sum(g,e=>Number(e.tec_amt)), us={}; g.forEach(e=>us[e.store]=1); var sm=d3.sum(Object.keys(us),k=>mtd[k]||0);
var mx={m12:d3.sum(g,e=>Number(e.m12)),m24:d3.sum(g,e=>Number(e.m24)),m36:d3.sum(g,e=>Number(e.m36))}; mx.mix_total=mx.m12+mx.m24+mx.m36; var ic=d3.sum(g,e=>{ var o=eroIncOf(e); return o?o.est:0; });
var nm=B.mk('div'); nm.append(B.mk('span','bv-store',label)); var st=B.mk('div'); st.append(B.mk('span','bv-tag',B.f0(g.length)+' ERO · '+B.f0(Object.keys(us).length)+' store'));
el.append(row([[nm],[st],[B.f0(dv),'opt'],[B.f0(tc)],[dv?B.pct(tc/dv,1):'—'],[B.rp(am)],[sm?B.pct(am/sm):'—','opt'],[mini(mx)],['—','opt'],['—'],[B.mk('b',null,B.rp(ic))]],cls)); }
var gsE=terSplit(f), seqE=gsE?[].concat.apply([],gsE.map(g=>g.rows.concat([{_s:g}]))).concat([{_t:1}]):f;
seqE.forEach(e=>{ if(e._s){ subE(e._s.rows,e._s.label,'tot bv-subt'); return; } if(e._t){ subE(f,'Total '+AREA(),'tot'); return; }
var nm=B.mk('div'); nm.append(B.mk('span','bv-store',e.ero)); var st=B.mk('div'); var sn=B.mk('span','bv-store',e.store); sn.title=e.store; st.append(sn,B.mk('span','bv-tag',e.tsh));
var tec=Number(e.tec), ds=e.days_since; var sh=mtd[e.store]?Number(e.tec_amt)/mtd[e.store]:null;
var last=tec>0&&e.last_sale?B.mk('span',ds>=7?'bad':ds>=3?'warn':null,ds+' hari'):B.mk('span','bad','belum jual');
var tr=row([[nm],[st],[B.f0(e.dev),'opt'],[B.mk('span',tec>0?null:'bad',B.f0(tec))],[rkIn(B.mk('span',null,e.ar==null?'—':B.pct(e.ar,1)),RK.ar.get(e))],[B.rp(e.tec_amt)],[sh==null?'—':B.pct(sh),'opt'],[rkIn(mini(e),RK.mix.get(e))],[B.f0(e.days_sold),'opt'],[last],[eroIncCell(eroIncOf(e))]]);
tr.setAttribute('data-key',B.enc(e.store)+','+B.enc(e.ero)); el.append(tr); });
if(!f.length) failRow(el,'Tidak ada ERO untuk filter ini.'); });
(function(){ var inp=document.getElementById('bv-esearch'), clr=document.getElementById('bv-esearch-x'); if(!inp) return; var tmr=0;
function apply(){ B.state.eq=inp.value; if(clr) clr.hidden=!inp.value; DW('erorows'); DW('erocount'); DW('erodetail'); }
inp.addEventListener('input',()=>{ clearTimeout(tmr); tmr=setTimeout(apply,120); });
inp.addEventListener('keydown',ev=>{ if(ev.key==='Escape'){ inp.value=''; apply(); } });
if(clr) clr.addEventListener('click',()=>{ inp.value=''; apply(); inp.focus(); });
document.addEventListener('click',ev=>{ var tr=ev.target.closest&&ev.target.closest('#bv-etbl tbody tr[data-key]'); if(!tr) return; var nm=tr.querySelector('td .bv-store'); if(!nm) return;
inp.value=nm.textContent; apply(); var d=document.getElementById('bv-edetail'); if(d) d.scrollIntoView({behavior:'smooth',block:'nearest'}); }); })();
document.querySelectorAll('#bv-etbl th button[data-esort]').forEach(b=>b.addEventListener('click',()=>{ var k=b.getAttribute('data-esort');
if(B.state.esort===k) B.state.edir=-(B.state.edir||-1); else { B.state.esort=k; B.state.edir=(k==='ero'||k==='store'||k==='days_since')?1:-1; }
document.querySelectorAll('#bv-etbl th').forEach(th=>th.classList.remove('sorted')); b.parentElement.classList.add('sorted'); DW('erorows'); }));

DW('tshfilter',sel=>{ var rs=tshRows()||[]; sel.replaceChildren(new Option('Semua TSH',''),...rs.map(r=>new Option(r.tsh,r.tsh))); sel.value=B.state.tsh;
sel.onchange=()=>{ B.state.tsh=sel.value; DW('storerows'); DW('list'); DW('storecount'); DW('erorows'); DW('erocount'); DW('erodetail'); DW('eronosale'); }; });
function filtered(){ var d=DD('stores'); if(d.status!=='ok') return null; return d.data.filter(s=>!B.state.tsh||s.tsh===B.state.tsh); }
DW('storecount',el=>{ var f=filtered(); el.textContent=f?f.filter(s=>!B.state.status||B.status(s.est_pct)===B.state.status).length+' store':'—'; });
DW('storerows',el=>{ var d=DD('stores'), i=info(); el.replaceChildren(); if(d.status==='error'){ failRow(el,'Data store gagal dimuat.'); return; }
var f=filtered(); if(!f) return; var ideal=i?i.day/i.days_in_month:null; f=f.filter(s=>!B.state.status||B.status(s.est_pct)===B.state.status);
var k=B.state.sort, dir=B.state.dir; var iv=r=>{ var o=incStore(r); return o?o.total:-1; };
f.sort((a,b)=>k==='store'?dir*String(a.store).localeCompare(String(b.store)):k==='inc'?dir*(iv(a)-iv(b)):dir*(Number(a[k])-Number(b[k])));
function subSt(g,label,cls,T){ var a=sumStores(g,label), ss={}; g.forEach(x=>ss[x.store]=1); a.ter=T||''; a._wow=wowOf(x=>ss[x.store]); var ps=g.map(incStore).filter(Boolean);
var nm=B.mk('div'); nm.append(B.mk('span','bv-store',label),B.mk('span','bv-tag',B.f0(g.length)+' store'));
el.append(row([[nm],[B.rp(a.target),'opt'],[B.rp(a.mtd)],[achCell(a.ach,ideal)],[B.mk('span','bv-chip '+B.status(a.est_pct),B.pct(a.est_pct))],[B.rp(a.need_daily),'opt'],
[B.mk('span',a.wow>0?'ok':a.wow<0?'bad':null,(a.w_prev||a.w_cur)?B.spct(a.wow):'—'),'opt'],[momEl(a)],[B.f0(a.tec),'opt'],[arCell(a,true)],[mini(a),'opt'],['','opt'],
[incCell(ps.length?{unit_mtd:d3.sum(ps,p=>p.unit_mtd),unit:d3.sum(ps,p=>p.unit),ar:d3.sum(ps,p=>p.ar),total:d3.sum(ps,p=>p.total),tiers:[],_sum:1}:null)]],cls)); }
var gsS=terSplit(f), seqS=gsS?[].concat.apply([],gsS.map(g=>g.rows.concat([{_s:g}]))).concat([{_t:1}]):f.concat(f.length>1?[{_t:1}]:[]);
seqS.forEach(r=>{ if(r._s){ subSt(r._s.rows,r._s.label,'tot bv-subt',r._s.ter); return; } if(r._t){ subSt(f,'Total '+(!gsS&&B.state.tsh?'TSH '+B.state.tsh:AREA()),'tot'); return; }
var nm=B.mk('div'); var sn=B.mk('span','bv-store',r.store); sn.title=r.store; nm.append(sn,B.mk('span','bv-tag',r.tsh)); var ns=Number(r.nosale_days)||0;
var tr=row([[nm],[B.rp(r.target),'opt'],[B.rp(r.mtd)],[achCell(r.ach,ideal)],[B.mk('span','bv-chip '+B.status(r.est_pct),B.pct(r.est_pct))],[B.rp(r.need_daily),'opt'],
[B.mk('span',r.wow>0?'ok':r.wow<0?'bad':null,(r.w_prev||r.w_cur)?B.spct(r.wow):'—'),'opt'],[momEl(r)],[B.f0(r.tec),'opt'],[arCell(r,true)],[mini(r),'opt'],[B.mk('span',ns>=7?'bad':ns>=3?'warn':null,ns+' hr'),'opt'],[incCell(incStore(r))]]);
tr.setAttribute('data-key',B.enc(r.store)); el.append(tr); });
if(!f.length) failRow(el,'Tidak ada store untuk filter ini.'); else el.querySelectorAll('tr').forEach(tr=>{ var c=tr.lastElementChild; if(c) c.setAttribute('data-nocap',''); }); });

DW('list',el=>{ var kind=el.getAttribute('data-kind'); el.replaceChildren(); var f=filtered(); if(!f){ if(DD('stores').status==='error') el.append(B.mk('li','bv-empty','Gagal dimuat.')); return; }
var rows,field,fmt,cls=()=>'';
if(kind==='top'){ rows=f.filter(s=>s.target>0).sort((a,b)=>b.est_pct-a.est_pct); field='est_pct'; fmt=v=>B.pct(v); cls=B.status; }
else if(kind==='bottom'){ rows=f.filter(s=>s.mom!=null).sort((a,b)=>a.mom-b.mom); field='mom'; fmt=v=>B.spct(v); cls=v=>v<0?'bad':'ok'; }
else if(kind==='nosale'){ rows=f.filter(s=>Number(s.nosale_days)>=1).sort((a,b)=>b.nosale_days-a.nosale_days||String(a.store).localeCompare(String(b.store))); field='nosale_days'; fmt=v=>v+' hari'; cls=v=>v>=7?'bad':v>=3?'warn':''; }
else { rows=f.filter(s=>s.tec>0&&Number(s.m24)+Number(s.m36)===0).sort((a,b)=>b.tec-a.tec); field='tec'; fmt=v=>B.f0(v)+' unit'; }
if(kind!=='nosale'&&kind!=='no2436') rows=rows.slice(0,10); if(!rows.length){ el.append(B.mk('li','bv-empty','Tidak ada — bagus!')); return; }
rows.forEach((r,ix)=>{ var li=B.mk('li'); var s=B.mk('span','s',r.store); s.title=r.store+' · '+r.tsh;
li.append(B.mk('span','n',String(ix+1)),s,B.mark(B.mk('span','v '+(cls(Number(r[field]))||''),fmt(Number(r[field]))),'stores',field,'store='+B.enc(r.store))); el.append(li); }); });

/* ---------- Komparasi antar 2 TSH (boleh beda territory; tidak ikut filter header) ---------- */
function incTshRaw(r){ var sd=_dd('stores'); if(sd.status!=='ok'||!sd.data) return null; var st=sd.data.filter(s=>s.tsh===r.tsh&&s.ter===r.ter);
var te=tshEst(r.tsh); if(te==null) te=Number(r.est_pct); var k=revTier(te), mtd=0;
['Erafone','iBox'].forEach(c=>{ var g=st.filter(s=>chOf(s.store)===c); if(!g.length||k==null) return; mtd+=unitPay(INC.unit[c].tsh[k],{m12:d3.sum(g,s=>+s.m12),m24:d3.sum(g,s=>+s.m24),m36:d3.sum(g,s=>+s.m36)}); });
var arS=st.filter(s=>['Erafone','iBox','Xiaomi'].indexOf(chOf(s.store))>=0), D=d3.sum(arS,s=>+s.dev), T=d3.sum(arS,s=>+s.tec), a=arTier(D?T/D:0);
var u=mtd*projF(), ar=a==null?0:INC.arTSH[a]; return {total:Math.round(u)+ar,ar:ar,unit:Math.round(u),tier:k}; }
var CMP_MAX=2, CMP_CH=['#ff8c42','#79b8ff','#5fe0b8','#f2c26b','#ec4899','#a78bfa','#2dd4bf','#9aa3b5'];
function cmpLines(box,ser,xs,o){ var W=Math.max(260,box.clientWidth||300), H=220, m={t:14,r:14,b:26,l:46};
var x=d3.scalePoint().domain(xs).range([m.l,W-m.r]); var vals=[].concat(...ser.map(s=>s.v.filter(v=>v!=null)),o.refLine||[]);
var y=d3.scaleLinear().domain([0,(d3.max(vals)||1)*1.08]).nice().range([H-m.b,m.t]);
var svg=d3.select(box).append('svg').attr('width',W).attr('height',H).attr('role','img').attr('aria-label',o.label);
svg.append('g').attr('transform','translate('+m.l+',0)').call(d3.axisLeft(y).ticks(4).tickSize(-(W-m.l-m.r)).tickFormat(o.yf)).call(g=>g.select('.domain').remove());
var every=Math.ceil(xs.length/Math.max(1,Math.floor((W-m.l-m.r)/32)));
svg.append('g').attr('transform','translate(0,'+(H-m.b)+')').call(d3.axisBottom(x).tickValues(xs.filter((v,i)=>i%every===0||i===xs.length-1)).tickFormat(o.xf||(v=>v)).tickSize(0).tickPadding(8)).call(g=>g.select('.domain').remove());
if(o.refLine) svg.append('path').attr('d',d3.line().x((v,i)=>x(xs[i])).y(v=>y(v))(o.refLine)).style('fill','none').style('stroke','var(--color-fg)').style('stroke-dasharray','4 4').style('opacity',.45);
ser.forEach(s=>{ var pts=s.v.map((v,i)=>[xs[i],v]).filter(p=>p[1]!=null);
svg.append('path').attr('d',d3.line().x(p=>x(p[0])).y(p=>y(p[1]))(pts)).style('fill','none').style('stroke',s.c).style('stroke-width',2.2);
svg.selectAll(null).data(pts).join('circle').attr('cx',p=>x(p[0])).attr('cy',p=>y(p[1])).attr('r',xs.length>12?2:3).style('fill','var(--color-panel)').style('stroke',s.c).style('stroke-width',1.6); });
var tip=tipIn(box), hl=svg.append('line').attr('y1',m.t).attr('y2',H-m.b).style('stroke','var(--cds-chart-reference)').style('opacity',0);
svg.append('rect').attr('x',m.l).attr('y',m.t).attr('width',W-m.l-m.r).attr('height',H-m.t-m.b).style('fill','transparent')
.on('pointermove',ev=>{ var px=d3.pointer(ev)[0]; var k=0; xs.forEach((v,i)=>{ if(Math.abs(x(v)-px)<Math.abs(x(xs[k])-px)) k=i; }); hl.attr('x1',x(xs[k])).attr('x2',x(xs[k])).style('opacity',1);
tip.replaceChildren(B.mk('div',null,(o.xt||(v=>v))(xs[k]))); ser.forEach(s=>trow(tip,s.n,s.v[k]==null?'—':o.tf(s.v[k]),s.c)); if(o.refLine) trow(tip,o.refName,o.tf(o.refLine[k])); place(tip,box,ev); })
.on('pointerleave',()=>{ tip.hidden=true; hl.style('opacity',0); }); }
function cmpStack(box,rows,keys,cols,names,fmt){
rows.forEach(r=>{ var tot=d3.sum(keys,k=>r.vals[k]||0); var w=B.mk('div','bv-cmp-sb'); var l=B.mk('span','l'); var d=B.mk('i'); d.style.background=r.c; l.append(d,document.createTextNode(r.n)); l.title=r.n;
var bar=B.mk('span','bar'); keys.forEach((k,j)=>{ var v=r.vals[k]||0; if(v<=0) return; var s=B.mk('i'); s.style.flex=String(v); s.style.background=cols[j]; s.title=names[j]+': '+fmt(v)+' ('+B.pct(v/tot)+')'; if(v/tot>=0.14) s.textContent=B.pct(v/tot); bar.append(s); });
if(!(tot>0)) bar.append(B.mk('em',null,'—')); w.append(l,bar); box.append(w); });
var lg=B.mk('div','bv-cmp-lg'); keys.forEach((k,j)=>{ if(!rows.some(r=>(r.vals[k]||0)>0)) return; var s=B.mk('span'); var d=B.mk('i'); d.style.background=cols[j]; s.append(d,document.createTextNode(names[j])); lg.append(s); }); box.append(lg); }
DW('cmp',el=>{ el.replaceChildren(); var td=_dd('tsh'), sd=_dd('stores'), dd=_dd('daily'), wd=_dd('weekly'), ed=_dd('ero'), i=info();
if([td,sd,dd,wd,ed].some(x=>x.status==='error')){ el.append(B.mk('div','bv-empty','Data gagal dimuat.')); return; }
if([td,sd,dd,wd,ed].some(x=>x.status!=='ok'||!x.data)||!i) return;
var all=td.data.filter(x=>x.level==='tsh'), lab={}; TERS().forEach(t=>lab[t.ter]=t.label);
if(!B.state.cmp) B.state.cmp=['',''];
var pair=[0,1].map(j=>{ var n=B.state.cmp[j]||''; return all.some(x=>x.tsh===n)?n:''; }); if(pair[0]&&pair[0]===pair[1]) pair[1]='';
var sel=pair.filter(Boolean);
var col=k=>C[k%C.length]||'var(--k1)';
var pk=B.mk('div','bv-cmp-pick');
for(var s=0;s<CMP_MAX;s++){ (function(s){ var w=B.mk('label','bv-cmp-slot'); var hd=B.mk('span'); var dot=B.mk('i'); dot.style.background=col(s); hd.append(dot,document.createTextNode(s===0?'TSH A':'TSH B'));
var sl=document.createElement('select'); sl.className='dash-select'; sl.setAttribute('aria-label','Pilih TSH ke-'+(s+1)); sl.append(new Option('Pilih TSH',''));
TERS().forEach(t=>{ var og=document.createElement('optgroup'); og.label=t.label; all.filter(x=>x.ter===t.ter).forEach(x=>og.append(new Option(x.tsh,x.tsh))); og.children.length&&sl.append(og); });
sl.value=pair[s]||''; sl.onchange=()=>{ var a=pair.slice(); a[s]=sl.value; if(a[0]&&a[0]===a[1]) a[1-s]=''; B.state.cmp=a; DW('cmp'); };
w.append(hd,sl); pk.append(w); })(s); }
el.append(pk);
if(sel.length<2){ el.append(B.mk('div','bv-empty','Pilih TSH A dan TSH B untuk mulai membandingkan (boleh beda territory).')); return; }
var weeks=Array.from(new Set(wd.data.map(w=>w.week))).sort(), wLast=weeks[weeks.length-1];
var ms=sel.map(n=>{ var r=all.find(x=>x.tsh===n), st=sd.data.filter(s=>s.tsh===r.tsh&&s.ter===r.ter), er=ed.data.filter(e=>e.tsh===r.tsh&&e.ter===r.ter);
var wk=wd.data.filter(w=>w.tsh===r.tsh&&w.ter===r.ter), byW=weeks.map(w=>{ var g=wk.filter(x=>x.week===w), dv=d3.sum(g,x=>+x.dev), tc=d3.sum(g,x=>+x.tec); return dv?tc/dv:null; });
var tecU=d3.sum(er,e=>+e.tec), tecA=d3.sum(er,e=>+e.tec_amt), sb={}; st.forEach(s=>sb[s.store]=s);
var mt=+r.mix_total||0, chv={}; st.forEach(s=>{ var c=chOf(s.store); chv[c]=(chv[c]||0)+(+s.mtd||0); });
return {r:r,st:st,er:er,byW:byW,arW:byW[byW.length-1],asp:tecU?tecA/tecU:null,mix:mt?(+r.m24+ +r.m36)/mt:null,chv:chv,
eroInc:d3.sum(er,e=>{ var o=eroInc(e,sb,i); return o?o.est:0; }),inc:incTshRaw(r),sl:d3.sum(st,s=>{ var o=incStore(s); return o?o.total:0; }),
top:st.slice().sort((a,b)=>b.mtd-a.mtd)[0],risk:st.filter(s=>+s.target>0&&+s.est_pct<0.85).length,ns7:st.filter(s=>+s.nosale_days>=7).length,
eroN:er.length,eroNo:er.filter(e=>!(+e.tec>0)).length,dly:dd.data.filter(x=>x.tsh===r.tsh&&x.ter===r.ter)}; });
var P=v=>B.pct(v), P1=v=>B.pct(v,1);
var DEF=[{g:'Profil'},
{l:'Territory',v:m=>lab[m.r.ter]||m.r.ter},{l:'LOB',v:m=>m.r.lob||'—'},{l:'Jumlah store',v:m=>+m.r.stores,f:B.f0,t:'n'},
{g:'Pencapaian'},
{l:'Target',v:m=>+m.r.target,f:B.rp,t:'r'},{l:'MTD',v:m=>+m.r.mtd,f:B.rp,t:'r',b:'hi'},{l:'% Ach',v:m=>+m.r.ach,f:P,t:'p',b:'hi'},
{l:'Estimasi akhir bulan',v:m=>+m.r.est,f:B.rp,t:'r',b:'hi'},{l:'% Estimasi',v:m=>+m.r.est_pct,f:P,t:'p',b:'hi',st:1},{l:'Butuh / hari',v:m=>+m.r.need_daily,f:B.rp,t:'r',b:'lo'},
{l:'WoW',v:m=>m.r.wow==null?null:+m.r.wow,f:B.spct,t:'p',b:'hi'},{l:'MoM',v:m=>m.r.mom==null?null:+m.r.mom,f:B.spct,t:'p',b:'hi'},
{g:'Attach rate & produk'},
{l:'Unit TecPro',v:m=>+m.r.tec,f:B.f0,t:'n',b:'hi'},{l:'Device',v:m=>+m.r.dev,f:B.f0,t:'n'},{l:'AR MTD',v:m=>+m.r.ar,f:P1,t:'p',b:'hi'},
{l:'AR bulan lalu',v:m=>m.r.ar_prev==null?null:+m.r.ar_prev,f:P1,t:'p'},{l:'AR minggu ini ('+wLast+')',v:m=>m.arW,f:P1,t:'p',b:'hi'},
{l:'Mix 24+36 bulan',v:m=>m.mix,f:P,t:'p',b:'hi'},{l:'ASP (nilai ÷ qty TecPro)',v:m=>m.asp,f:B.rp,t:'r',b:'hi'},
{g:'Store & ERO'},
{l:'Store estimasi < 85%',v:m=>m.risk,f:B.f0,t:'n',b:'lo'},{l:'Store tidak jual ≥ 7 hari',v:m=>m.ns7,f:B.f0,t:'n',b:'lo'},
{l:'ERO bertransaksi',v:m=>m.eroN,f:B.f0,t:'n'},{l:'ERO belum jual TecPro',v:m=>m.eroNo,f:B.f0,t:'n',b:'lo'},{l:'Store MTD terbesar',v:m=>m.top?m.top.store:'—'},
{g:'Estimasi insentif (proyeksi akhir bulan)'},
{l:'Insentif TSH',v:m=>m.inc?m.inc.total:0,f:B.rp,t:'r',b:'hi'},{l:'Insentif Store Leader (total)',v:m=>m.sl,f:B.rp,t:'r',b:'hi'},{l:'Insentif ERO (total)',v:m=>m.eroInc,f:B.rp,t:'r',b:'hi'}];
function diff(d,v){ if(v[0]==null||v[1]==null||typeof v[0]!=='number') return '—'; var x=v[0]-v[1]; if(d.t==='p') return pp(x); if(d.t==='r') return (x>0?'+':'')+B.rp(x); return (x>0?'+':'')+B.f0(x); }
var wrap=B.mk('div','bv-scroll bv-cmp-scroll'), tb=B.mk('table','bv-tbl bv-cmp-tbl'), th=B.mk('thead'), hr=B.mk('tr'); hr.append(B.mk('th',null,'Metrik'));
ms.forEach((m,k)=>{ var c=B.mk('th'); var d=B.mk('i'); d.style.background=col(k); c.append(d,document.createTextNode((k?'B · ':'A · ')+m.r.tsh)); hr.append(c); });
hr.append(B.mk('th',null,'Selisih (A − B)')); th.append(hr); tb.append(th);
var body=B.mk('tbody');
DEF.forEach(d=>{ if(d.g){ var tr=B.mk('tr','grp'); var td0=B.mk('td',null,d.g); td0.colSpan=4; tr.append(td0); body.append(tr); return; }
var v=ms.map(d.v), nums=v.filter(x=>typeof x==='number'&&isFinite(x)), best=null;
if(d.b&&nums.length>=2&&d3.min(nums)!==d3.max(nums)) best=d.b==='hi'?d3.max(nums):d3.min(nums);
var tr=B.mk('tr'); tr.append(B.mk('td',null,d.l));
v.forEach(x=>{ var txt=x==null?'—':(d.f?d.f(x):String(x)); var td=B.mk('td',best!=null&&x===best?'best':null);
if(d.st&&x!=null){ td.append(B.mk('span','bv-chip '+B.status(x),txt)); } else td.textContent=txt; if(!d.f) td.classList.add('txt'); tr.append(td); });
var dc=B.mk('td','diff',diff(d,v)); if(d.b&&typeof v[0]==='number'&&typeof v[1]==='number'&&v[0]!==v[1]){ var good=d.b==='hi'?v[0]>v[1]:v[0]<v[1]; dc.classList.add(good?'ok':'bad'); } tr.append(dc);
body.append(tr); });
tb.append(body); wrap.append(tb); el.append(wrap);
el.append(B.mk('p','bv-cmp-note','Angka hijau = lebih baik di antara kedua TSH. Selisih = TSH A − TSH B; hijau berarti TSH A lebih baik, merah berarti TSH B lebih baik.'));
var grid=B.mk('div','bv-cmp-grid'); el.append(grid);
function card(title,sub,noLeg){ var c=B.mk('div','bv-card'); var h=B.mk('h2',null,title); if(sub) h.append(B.mk('small',null,sub)); c.append(h);
if(!noLeg){ var lg=B.mk('div','bv-cmp-lg'); ms.forEach((m,k)=>{ var s=B.mk('span'); var d=B.mk('i'); d.style.background=col(k); s.append(d,document.createTextNode(m.r.tsh)); lg.append(s); }); c.append(lg); }
var bx=B.mk('div','bv-chart bv-cmp-chart'); c.append(bx); grid.append(c); return bx; }
var dates=Array.from(new Set(dd.data.map(x=>x.date))).sort(), dim=+i.days_in_month||30;
function byDay(m){ var by={}; m.dly.forEach(x=>by[x.date]=(by[x.date]||0)+(+x.value)); return by; }
cmpLines(card('Kumulatif pencapaian vs target','% dari target per hari · putus-putus = jalur ideal'),ms.map((m,k)=>{ var by=byDay(m), acc=0, tg=+m.r.target||0; return {n:m.r.tsh,c:col(k),v:dates.map(dt=>{ acc+=by[dt]||0; return tg?acc/tg:null; })}; }),dates,
{label:'Kumulatif pencapaian per TSH',yf:v=>Math.round(v*100)+'%',xf:d=>+d.slice(8),xt:dfmt,tf:v=>B.pct(v,1),refLine:dates.map((d,j)=>(j+1)/dim),refName:'Jalur ideal'});
cmpLines(card('Penjualan harian','nilai TecPro per hari'),ms.map((m,k)=>{ var by=byDay(m); return {n:m.r.tsh,c:col(k),v:dates.map(dt=>by[dt]||0)}; }),dates,
{label:'Penjualan harian per TSH',yf:v=>v>=1e6?B.f0(v/1e6)+'jt':v,xf:d=>+d.slice(8),xt:dfmt,tf:B.rp});
cmpLines(card('Attach rate per minggu','minggu terakhir masih berjalan'),ms.map((m,k)=>({n:m.r.tsh,c:col(k),v:m.byW})),weeks,{label:'Attach rate mingguan per TSH',yf:v=>Math.round(v*100)+'%',tf:v=>B.pct(v,1)});
var chs=CH_ORDER.filter(c=>ms.some(m=>(m.chv[c]||0)>0));
cmpStack(card('Komposisi MTD per channel','porsi MTD tiap TSH',1),ms.map((m,k)=>({n:m.r.tsh,c:col(k),vals:m.chv})),chs,chs.map(c=>CMP_CH[CH_ORDER.indexOf(c)]),chs,B.rp);
cmpStack(card('Product mix TecPro','porsi unit 12 / 24 / 36 bulan',1),ms.map((m,k)=>({n:m.r.tsh,c:col(k),vals:{m12:+m.r.m12,m24:+m.r.m24,m36:+m.r.m36}})),['m12','m24','m36'],['var(--k1)','var(--k2)','var(--k4)'],['12 bulan','24 bulan','36 bulan'],v=>B.f0(v)+' unit');
cmpStack(card('Store per status estimasi','jumlah store ≥100% / 85–99% / <85%',1),ms.map((m,k)=>{ var o={ok:0,warn:0,bad:0}; m.st.filter(s=>+s.target>0).forEach(s=>o[B.status(+s.est_pct)]++); return {n:m.r.tsh,c:col(k),vals:o}; }),['ok','warn','bad'],['var(--color-ok)','var(--color-warn)','var(--color-bad)'],['On track ≥100%','Waspada 85–99%','Kritis <85%'],v=>B.f0(v)+' store');
});

/* ---------- Export PDF (dibuat langsung di browser) ---------- */
var PDF_WR=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
var PDF_WB=[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
/* versi lama (3 halaman) — tidak dipakai; diganti PdfDoc/buildReport 6 halaman di bawah */
function PdfDoc_v1(){ var W=842, H=595, pages=[], cur=null;
function clean(s){ return String(s==null?'':s).replace(/[—–−]/g,'-').replace(/·/g,'|').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/→/g,'->').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/…/g,'...').replace(/[   ]/g,' ').replace(/[^\x20-\x7e]/g,''); }
function n(v){ return (Math.round(v*100)/100).toString(); }
function col(hex){ var h=String(hex||'#000').replace('#',''); return [0,2,4].map(i=>n(parseInt(h.substr(i,2),16)/255)).join(' '); }
function tw(s,size,bold){ s=clean(s); var t=bold?PDF_WB:PDF_WR, w=0; for(var i=0;i<s.length;i++) w+=t[s.charCodeAt(i)-32]||556; return w*size/1000; }
var api={W:W,H:H,width:tw,
page:function(){ cur=[]; pages.push(cur); },
rect:function(x,y,w,h,fill,stroke,lw){ var c=''; if(fill) c+=col(fill)+' rg '; if(stroke) c+=col(stroke)+' RG '+n(lw||0.6)+' w '; c+=n(x)+' '+n(H-y-h)+' '+n(w)+' '+n(h)+' re '+(fill&&stroke?'B':fill?'f':'S'); cur.push(c); },
line:function(x1,y1,x2,y2,color,lw,dash){ cur.push((dash?'['+dash+'] 0 d ':'')+col(color)+' RG '+n(lw||0.6)+' w '+n(x1)+' '+n(H-y1)+' m '+n(x2)+' '+n(H-y2)+' l S'+(dash?' [] 0 d':'')); },
text:function(x,y,s,o){ o=o||{}; var size=o.size||9, b=!!o.bold; s=clean(s); if(o.max){ while(s.length>1&&tw(s,size,b)>o.max) s=s.slice(0,-2)+'.'; }
var w=tw(s,size,b); if(o.align==='right') x-=w; else if(o.align==='center') x-=w/2;
cur.push('BT /'+(b?'F2':'F1')+' '+n(size)+' Tf '+col(o.color||'#1b2333')+' rg '+n(x)+' '+n(H-y)+' Td ('+s.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')+') Tj ET'); return w; },
wrap:function(s,maxw,size,bold){ var words=clean(s).split(' '), lines=[], l=''; words.forEach(wd=>{ var t=l?l+' '+wd:wd; if(tw(t,size,bold)>maxw&&l){ lines.push(l); l=wd; } else l=t; }); if(l) lines.push(l); return lines; },
bytes:function(){ var objs=[]; objs[1]='<< /Type /Catalog /Pages 2 0 R >>';
objs[3]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'; objs[4]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
var kids=[]; pages.forEach((p,i)=>{ var po=5+i*2, co=po+1, body=p.join('\n'); kids.push(po+' 0 R');
objs[po]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+co+' 0 R >>';
objs[co]='<< /Length '+body.length+' >>\nstream\n'+body+'\nendstream'; });
objs[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pages.length+' >>';
var out='%PDF-1.4\n', offs=[]; for(var k=1;k<objs.length;k++){ offs[k]=out.length; out+=k+' 0 obj\n'+objs[k]+'\nendobj\n'; }
var xr=out.length; out+='xref\n0 '+objs.length+'\n0000000000 65535 f \n'; for(k=1;k<objs.length;k++) out+=String(offs[k]).padStart(10,'0')+' 00000 n \n';
out+='trailer\n<< /Size '+objs.length+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF\n';
var u=new Uint8Array(out.length); for(k=0;k<out.length;k++) u[k]=out.charCodeAt(k)&255; return u; } };
return api; }

var PC={navy:'#14234b',fg:'#1b2333',mute:'#6b7385',line:'#d9deea',soft:'#f3f5fa',ok:'#1f9d6b',warn:'#c98a00',bad:'#c0392b',k1:'#3b6fe0',k2:'#1f9d6b',k3:'#7c4ddb',k4:'#f08c2e',k5:'#e0457b'};
function stc(v){ return PC[B.status(v)]; }
function sgc(v){ return v==null?PC.mute:v>=0?PC.ok:PC.bad; }

function buildReport_v1(){ var i=info(), t=total(), rs=tshRows(), st=DD('stores'), dt=dailyTab(), ch=chData()||[];
if(!i||!t||!rs||st.status!=='ok'||!dt) return null; var stores=st.data;
var P=PdfDoc_v1(), W=P.W, M=28, CW=W-2*M; var bulan=(BULAN[i.month]||i.month)+' '+i.cutoff.slice(0,4); var pageNo=0;
function header(title){ P.page(); pageNo++; P.rect(0,0,W,50,PC.navy);
P.text(M,24,'bolttech Performance Dashboard',{size:16,bold:true,color:'#ffffff'});
P.text(M,40,'TecPro Erajaya Bali Nusra | '+bulan+' | Data s/d '+dfmt(i.cutoff)+' | Hari ke-'+i.day+'/'+i.days_in_month+' | Sisa '+i.days_left+' hari',{size:8.5,color:'#cfd6e8'});
P.text(W-M,30,title,{size:12,bold:true,color:'#ffffff',align:'right'});
P.line(M,572,W-M,572,PC.line,0.5); P.text(M,584,'Sumber: '+(i.source_file||'file Excel harian')+'. Estimasi = MTD / hari berjalan x '+i.days_in_month+'. Status estimasi: >=100% on track, 85-99% waspada, <85% kritis.',{size:7,color:PC.mute});
P.text(W-M,584,'Halaman '+pageNo,{size:7,color:PC.mute,align:'right'}); }
function secTitle(x,y,s,sub){ P.text(x,y,s,{size:10.5,bold:true,color:PC.navy}); if(sub) P.text(x+P.width(s,10.5,true)+8,y,sub,{size:7.5,color:PC.mute}); }
function table(x,y,cols,rows,o){ o=o||{}; var rh=o.rh||17, hh=20, wsum=d3.sum(cols,c=>c.w);
P.rect(x,y,wsum,hh,'#e8ecf5'); var cx=x; cols.forEach(c=>{ P.text(c.align==='left'?cx+5:cx+c.w-5,y+13,c.h,{size:7.3,bold:true,color:PC.mute,align:c.align==='left'?null:'right',max:c.w-8}); cx+=c.w; });
var yy=y+hh; rows.forEach((r,ri)=>{ var tot=r.__tot; if(tot) P.rect(x,yy,wsum,rh,'#eef1f7'); else if(ri%2) P.rect(x,yy,wsum,rh,'#fafbfd');
cx=x; cols.forEach((c,ci)=>{ var v=r[ci]; if(v==null) v='-'; var cell=typeof v==='object'?v:{t:v};
P.text(c.align==='left'?cx+5:cx+c.w-5,yy+rh/2+3,cell.t,{size:o.size||8,bold:tot||cell.bold,color:cell.c||PC.fg,align:c.align==='left'?null:'right',max:c.w-8}); cx+=c.w; });
P.line(x,yy+rh,x+wsum,yy+rh,PC.line,0.4); yy+=rh; }); return yy; }

/* ---- Halaman 1: ringkasan ---- */
header('Ringkasan');
var a7=DD('avg7'), avg7=a7.status==='ok'?a7.data:null, aw=tshWow(TOTK);
var kp=[
{l:'PENCAPAIAN MTD',v:B.rp(t.mtd),s:B.pct(t.ach)+' dari target '+B.rp(t.target),c:PC.k1},
{l:'ESTIMASI AKHIR BULAN',v:B.rp(t.est),s:B.pct(t.est_pct)+' dari target | MoM '+(t.mom==null?'-':B.spct(t.mom)),c:PC.k2,vc:null,sc:stc(t.est_pct)},
{l:'KEBUTUHAN PER HARI',v:B.rp(t.need_daily),s:'Rata-rata 7 hari terakhir '+(avg7==null?'-':B.rp(avg7)),c:PC.k3,sc:avg7!=null&&avg7>=t.need_daily?PC.ok:PC.bad},
{l:'WEEK ON WEEK',v:B.spct(t.wow),vc:sgc(t.wow),s:i.week_cur+' '+B.rp(t.w_cur)+' ('+i.week_days+' hari; WoW pro-rata 7 hari) vs '+i.week_prev+' '+B.rp(t.w_prev),c:PC.k4},
{l:'ATTACH RATE',v:B.pct(t.ar,1),s:B.f0(t.tec)+' TecPro / '+B.f0(t.dev)+' device'+(aw?' | '+aw.week_cur+' '+B.pct(aw.ar_cur,1):''),c:PC.k5}];
var kw=(CW-4*10)/5; kp.forEach((k,ix)=>{ var x=M+ix*(kw+10), y=62; P.rect(x,y,kw,64,'#ffffff',PC.line,0.6); P.rect(x,y,4,64,k.c);
P.text(x+12,y+15,k.l,{size:7,bold:true,color:PC.mute}); P.text(x+12,y+37,k.v,{size:16,bold:true,color:k.vc||PC.fg,max:kw-18});
var sl=P.wrap(k.s,kw-18,7.3); sl.slice(0,2).forEach((ln,li)=>P.text(x+12,y+50+li*9,ln,{size:7.3,color:li===0&&k.sc?k.sc:PC.mute})); });

var LX=M, LW=455, RX=M+LW+18, RW=CW-LW-18;
secTitle(LX,148,'Pencapaian per TSH','bar = % ach MTD | garis = 100% | warna = status estimasi');
var by=158; rs.forEach(r=>{ P.text(LX,by+11,r.tsh,{size:8.5,bold:true}); var bx=LX+62, bw=250; P.rect(bx,by+3,bw,10,'#e8ecf5');
P.rect(bx,by+3,Math.min(1,Number(r.ach)/1.3)*bw,10,stc(r.est_pct)); P.line(bx+bw/1.3,by,bx+bw/1.3,by+16,PC.fg,0.8);
P.text(bx+bw+8,by+11.5,'Ach '+B.pct(r.ach),{size:8,bold:true}); P.text(bx+bw+62,by+11.5,'Est '+B.pct(r.est_pct),{size:8,bold:true,color:stc(r.est_pct)}); by+=20; });

secTitle(LX,by+22,'Tren penjualan harian','garis merah = target rata-rata '+B.rp(Number(t.target)/i.days_in_month)+'/hari');
var rows=dt.rows, cy=by+32, chH=572-cy-40, cx0=LX+34, cw=LW-40, need=Number(t.target)/i.days_in_month;
var mx=Math.max(d3.max(rows,r=>r.total),need)*1.12, bwid=cw/rows.length;
[0,0.5,1].forEach(f=>{ var yv=cy+chH-f*chH; P.line(cx0,yv,cx0+cw,yv,'#e6e9f0',0.4); P.text(cx0-4,yv+3,B.f0(mx*f/1e6)+'jt',{size:6.5,color:PC.mute,align:'right'}); });
rows.forEach((r,ix)=>{ var h=r.total/mx*chH, x=cx0+ix*bwid; P.rect(x+bwid*0.15,cy+chH-h,bwid*0.7,h,r.total>=need?PC.k1:'#9fb7ef'); P.text(x+bwid/2,cy+chH+10,String(+r.date.slice(8)),{size:6.3,color:PC.mute,align:'center'}); });
var ny=cy+chH-need/mx*chH; P.line(cx0,ny,cx0+cw,ny,PC.bad,0.9,'3 2');
var il=rows.length-1; P.text(cx0+il*bwid+bwid/2,cy+chH-rows[il].total/mx*chH-3,B.f0(rows[il].total/1e6),{size:6.5,bold:true,align:'center'});

secTitle(RX,148,'Key insights');
var ins=[]; var ev=Number(t.est_pct);
ins.push(['Estimasi akhir bulan '+B.pct(ev)+' dari target'+(ev>=1?' - on track.':' - perlu dorongan di sisa hari.'),stc(ev)]);
if(t.mom!=null) ins.push(['Estimasi bulan ini '+(t.mom>=0?'naik ':'turun ')+B.spct(t.mom)+' vs bulan lalu ('+B.rp(t.prev)+').',sgc(t.mom)]);
var srt=rs.slice().sort((a,b)=>b.est_pct-a.est_pct); ins.push([srt[0].tsh+' memimpin (est '+B.pct(srt[0].est_pct)+'); terendah '+srt[srt.length-1].tsh+' ('+B.pct(srt[srt.length-1].est_pct)+').',PC.k1]);
if(avg7!=null) ins.push(['Rata-rata 7 hari '+B.rp(avg7)+'/hari vs kebutuhan '+B.rp(t.need_daily)+'/hari.',avg7>=t.need_daily?PC.ok:PC.bad]);
var risk=stores.filter(s=>Number(s.target)>0&&Number(s.est_pct)<0.85).length; ins.push([risk+' store dengan estimasi di bawah 85% target.',PC.bad]);
var ns7=stores.filter(s=>Number(s.nosale_days)>=7).length; if(ns7) ins.push([ns7+' store belum jual TecPro 7 hari atau lebih.',PC.warn]);
if(ch.length){ var cb=ch.slice().sort((a,b)=>b.est_pct-a.est_pct); ins.push(['Channel: '+cb.map(c=>c.channel+' '+B.pct(c.est_pct)).join(', ')+' (estimasi).',PC.k3]); }
var iy=162; ins.forEach(x=>{ P.rect(RX,iy-6,5,5,x[1]); var ls=P.wrap(x[0],RW-14,8); ls.forEach((ln,li)=>P.text(RX+12,iy+li*10,ln,{size:8})); iy+=ls.length*10+5; });

secTitle(RX,iy+14,'Top 10 store by MTD'); var ty=iy+22;
var top=stores.slice().sort((a,b)=>b.mtd-a.mtd).slice(0,10), tmx=top.length?Number(top[0].mtd):1;
top.forEach((s,ix)=>{ var yy=ty+ix*15; P.text(RX,yy+9,(ix+1)+'.',{size:7.5,color:PC.mute}); P.text(RX+14,yy+9,s.store,{size:7.5,max:150});
P.rect(RX+168,yy+2,(RW-240)*Number(s.mtd)/tmx,8,PC.k1); P.text(RX+RW,yy+9,B.rp(s.mtd),{size:7.5,bold:true,align:'right'}); });

/* ---- Halaman 2: scorecard TSH & channel ---- */
header('Scorecard TSH & Channel');
var cols=[{h:'TSH',w:70,align:'left'},{h:'Store',w:36},{h:'Target',w:62},{h:'MTD',w:62},{h:'% Ach',w:44},{h:'Estimasi',w:62},{h:'% Est',w:44},{h:'Butuh/hari',w:58},{h:'WoW',w:44},{h:'MoM',w:44},{h:'AR MTD',w:44},{h:'AR mgg ini',w:96},{h:'24+36 bln',w:50},{h:'Est. insentif TSH',w:70}];
var sc=d3.sum(cols,c=>c.w); cols[0].w+=CW-sc;
function mixp(r){ var tt=Number(r.mix_total)||0; return tt?B.pct((Number(r.m24)+Number(r.m36))/tt):'-'; }
function arw(o,cur,delta){ return o?{t:o+' '+(cur==null?'-':B.pct(cur,1))+(delta==null?'':' ('+pp(delta)+')'),c:delta==null?PC.fg:sgc(delta)}:'-'; }
secTitle(M,72,'Scorecard per TSH','estimasi insentif = proyeksi akhir bulan (per unit + attach rate)');
var trs=d3.sort(DD('tsh').data,(a,b)=>(a.level==='total')-(b.level==='total')||B.ORDER.indexOf(a.tsh)-B.ORDER.indexOf(b.tsh)).map(r=>{ var o=tshWow(r.tsh), inc=incTsh(r);
var row=[r.level==='total'?'Total '+AREA():r.tsh,B.f0(r.stores),B.rp(r.target),B.rp(r.mtd),B.pct(r.ach),B.rp(r.est),{t:B.pct(r.est_pct),c:stc(r.est_pct),bold:true},B.rp(r.need_daily),{t:B.spct(r.wow),c:sgc(r.wow)},
r.mom==null?'baru':{t:B.spct(r.mom),c:sgc(r.mom)},B.pct(r.ar,1),o?arw(o.week_cur,o.ar_cur,o.delta):'-',mixp(r),inc?B.rp(inc.total):'-']; if(r.level==='total') row.__tot=1; return row; });
var y2=table(M,80,cols,trs,{rh:19});
secTitle(M,y2+28,'Pencapaian per channel','Samsung = SES/SEP/Samsung | Lainnya = Megastore, Huawei, XLC');
var ccols=cols.slice(0,13).concat([{h:'No-sale >=7 hr',w:70}]); ccols[0]={h:'Channel',w:cols[0].w,align:'left'};
var crs=ch.map(r=>[r.channel,B.f0(r.stores),B.rp(r.target),B.rp(r.mtd),B.pct(r.ach),B.rp(r.est),{t:B.pct(r.est_pct),c:stc(r.est_pct),bold:true},B.rp(r.need_daily),r.wow==null?'-':{t:B.spct(r.wow),c:sgc(r.wow)},
r.mom==null?'baru':{t:B.spct(r.mom),c:sgc(r.mom)},r.ar==null?'-':B.pct(r.ar,1),arw(r.week_cur,r.ar_week,r.ar_delta),mixp(r),r.nosale7?{t:r.nosale7+' store',c:PC.bad}:'-']);
var y3=table(M,y2+36,ccols,crs,{rh:19});
var slt=d3.sum(stores,s=>{ var o=incStore(s); return o?o.total:0; });
P.text(M,y3+22,'Estimasi insentif Store Leader seluruh Bali Nusra: '+B.rp(slt)+' (rincian per store ada di dashboard, tabel Per Store).',{size:8.5,bold:true,color:PC.navy});
P.text(M,y3+36,'Tier insentif per unit mengikuti % estimasi channel (Erafone / iBox) di TSH yang sama; unit 12/24/36 bln diproyeksikan ke akhir bulan; insentif AR memakai AR MTD.',{size:7.5,color:PC.mute});

/* ---- Halaman 3: sorotan ---- */
header('Sorotan Store');
var lists=[
{t:'Top 10 estimasi',rows:stores.filter(s=>s.target>0).sort((a,b)=>b.est_pct-a.est_pct).slice(0,10),v:s=>({t:B.pct(s.est_pct),c:stc(s.est_pct)})},
{t:'Perlu perhatian (MoM terendah)',rows:stores.filter(s=>s.mom!=null).sort((a,b)=>a.mom-b.mom).slice(0,10),v:s=>({t:B.spct(s.mom),c:sgc(s.mom)})},
{t:'Belum jual TecPro (hari)',rows:stores.filter(s=>Number(s.nosale_days)>=1).sort((a,b)=>b.nosale_days-a.nosale_days||String(a.store).localeCompare(String(b.store))),v:s=>({t:s.nosale_days+' hari',c:s.nosale_days>=7?PC.bad:s.nosale_days>=3?PC.warn:PC.fg})},
{t:'Belum ada 24/36 bulan',rows:stores.filter(s=>s.tec>0&&Number(s.m24)+Number(s.m36)===0).sort((a,b)=>b.tec-a.tec).slice(0,10),v:s=>({t:B.f0(s.tec)+' unit',c:PC.fg})}];
var lw=(CW-3*14)/4; lists.forEach((L,ix)=>{ var x=M+ix*(lw+14), y=66; P.rect(x,y,lw,500,'#ffffff',PC.line,0.6); P.text(x+10,y+17,L.t,{size:9,bold:true,color:PC.navy,max:lw-20});
var max=Math.floor((500-34)/13), rr=L.rows; if(!rr.length){ P.text(x+10,y+36,'Tidak ada - bagus!',{size:8,color:PC.mute}); return; }
var show=rr.length>max?rr.slice(0,max-1):rr;
show.forEach((s,k)=>{ var yy=y+34+k*13; var v=L.v(s); P.text(x+10,yy,String(k+1),{size:7,color:PC.mute}); P.text(x+24,yy,s.store,{size:6.9,max:lw-24-46});
P.text(x+lw-10,yy,v.t,{size:7.3,bold:true,color:v.c,align:'right'}); });
if(show.length<rr.length) P.text(x+10,y+34+show.length*13,'+'+(rr.length-show.length)+' store lainnya',{size:7.3,color:PC.mute}); });
return P.bytes(); }

/* ---------- PDF 6 halaman: 1 halaman per bagian dashboard ---------- */
function PdfDoc(){ var W=842, H=595, pages=[], cur=null;
function clean(s){ return String(s==null?'':s).replace(/[—–−]/g,'-').replace(/·/g,'|').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/→/g,'->').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/…/g,'...').replace(/[   ]/g,' ').replace(/[^\x20-\x7e]/g,''); }
function n(v){ return (Math.round(v*100)/100).toString(); }
function col(hex){ var h=String(hex||'#000').replace('#',''); return [0,2,4].map(i=>n(parseInt(h.substr(i,2),16)/255)).join(' '); }
function tw(s,size,bold){ s=clean(s); var t=bold?PDF_WB:PDF_WR, w=0; for(var i=0;i<s.length;i++) w+=t[s.charCodeAt(i)-32]||556; return w*size/1000; }
var api={W:W,width:tw,
page:function(h){ H=h||595; api.H=H; cur={h:H,c:[]}; pages.push(cur); },
rect:function(x,y,w,h,fill,stroke,lw){ var c=''; if(fill) c+=col(fill)+' rg '; if(stroke) c+=col(stroke)+' RG '+n(lw||0.6)+' w '; c+=n(x)+' '+n(H-y-h)+' '+n(w)+' '+n(h)+' re '+(fill&&stroke?'B':fill?'f':'S'); cur.c.push(c); },
line:function(x1,y1,x2,y2,color,lw,dash){ cur.c.push((dash?'['+dash+'] 0 d ':'')+col(color)+' RG '+n(lw||0.6)+' w '+n(x1)+' '+n(H-y1)+' m '+n(x2)+' '+n(H-y2)+' l S'+(dash?' [] 0 d':'')); },
path:function(pts,color,lw,dash){ if(pts.length<2) return; cur.c.push((dash?'['+dash+'] 0 d ':'')+'1 j '+col(color)+' RG '+n(lw||1)+' w '+pts.map((p,i)=>n(p[0])+' '+n(H-p[1])+(i?' l':' m')).join(' ')+' S'+(dash?' [] 0 d':'')); },
text:function(x,y,s,o){ o=o||{}; var size=o.size||9, b=!!o.bold; s=clean(s); if(o.max){ while(s.length>1&&tw(s,size,b)>o.max) s=s.slice(0,-2)+'.'; }
var w=tw(s,size,b); if(o.align==='right') x-=w; else if(o.align==='center') x-=w/2;
cur.c.push('BT /'+(b?'F2':'F1')+' '+n(size)+' Tf '+col(o.color||'#1b2333')+' rg '+n(x)+' '+n(H-y)+' Td ('+s.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')+') Tj ET'); return w; },
wrap:function(s,maxw,size,bold){ var words=clean(s).split(' '), lines=[], l=''; words.forEach(wd=>{ var t=l?l+' '+wd:wd; if(tw(t,size,bold)>maxw&&l){ lines.push(l); l=wd; } else l=t; }); if(l) lines.push(l); return lines; },
bytes:function(){ var objs=[]; objs[1]='<< /Type /Catalog /Pages 2 0 R >>';
objs[3]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'; objs[4]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
var kids=[]; pages.forEach((p,i)=>{ var po=5+i*2, co=po+1, body=p.c.join('\n'); kids.push(po+' 0 R');
objs[po]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+n(p.h)+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+co+' 0 R >>';
objs[co]='<< /Length '+body.length+' >>\nstream\n'+body+'\nendstream'; });
objs[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pages.length+' >>';
var out='%PDF-1.4\n', offs=[]; for(var k=1;k<objs.length;k++){ offs[k]=out.length; out+=k+' 0 obj\n'+objs[k]+'\nendobj\n'; }
var xr=out.length; out+='xref\n0 '+objs.length+'\n0000000000 65535 f \n'; for(k=1;k<objs.length;k++) out+=String(offs[k]).padStart(10,'0')+' 00000 n \n';
out+='trailer\n<< /Size '+objs.length+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF\n';
var u=new Uint8Array(out.length); for(k=0;k<out.length;k++) u[k]=out.charCodeAt(k)&255; return u; } };
return api; }

var PC={navy:'#14234b',fg:'#1b2333',mute:'#6b7385',line:'#d9deea',soft:'#f3f5fa',ok:'#1f9d6b',warn:'#c98a00',bad:'#c0392b',k1:'#3b6fe0',k2:'#1f9d6b',k3:'#7c4ddb',k4:'#f08c2e',k5:'#e0457b',grid:'#e8ecf5'};
var PSER=['#3b6fe0','#1f9d6b','#7c4ddb','#f08c2e','#e0457b','#0f9fb5'];

DW('pdfmenu',el=>{ el.replaceChildren(); var rs=tshRows(); el.append(B.mk('b',null,'Pilih area PDF:'));
var list=B.mk('div','bv-pdfopts'); var all=B.mk('button','bv-pdfopt main','Semua · '+AREA()); all.type='button'; all.setAttribute('data-scope',''); list.append(all);
(rs||[]).forEach(r=>{ var o=B.mk('button','bv-pdfopt','TSH '+r.tsh); o.type='button'; o.setAttribute('data-scope',r.tsh); list.append(o); });
el.append(list,B.mk('small',null,'Isi PDF (8 halaman) mengikuti area yang dipilih.')); });
function chCompute(stores,info,weekly){ var i=info[0]||{}; var dl=Number(i.days_left)||1, wd=Number(i.week_days)||7; var F=['target','mtd','est','prev','w_prev','w_cur','dev','tec','m12','m24','m36'];
var m={}; CH_ORDER.forEach(c=>{ m[c]={channel:c,stores:0,nosale7:0}; F.forEach(f=>m[c][f]=0); });
stores.forEach(s=>{ var o=m[chOf(s.store)]; o.stores++; if(Number(s.nosale_days)>=7) o.nosale7++; F.forEach(f=>o[f]+=Number(s[f])||0); });
var wk={}; weekly.forEach(x=>{ var k=chOf(x.store)+'|'+x.week; var o=wk[k]||(wk[k]={dev:0,tec:0}); o.dev+=Number(x.dev); o.tec+=Number(x.tec); });
var weeks=Array.from(new Set(weekly.map(x=>x.week))).sort(); var wc=weeks[weeks.length-1], wp=weeks[weeks.length-2];
return CH_ORDER.map(c=>m[c]).filter(o=>o.stores>0).map(o=>{ var a=wk[o.channel+'|'+wc], b=wk[o.channel+'|'+wp]; var ac=a&&a.dev?a.tec/a.dev:null, ap=b&&b.dev?b.tec/b.dev:null;
return Object.assign(o,{ach:o.target?o.mtd/o.target:null,est_pct:o.target?o.est/o.target:null,need_daily:(o.target-o.mtd)/dl,wow:o.w_prev?(o.w_cur*7/wd)/o.w_prev-1:null,mom:o.prev?o.est/o.prev-1:null,
ar:o.dev?o.tec/o.dev:null,mix_total:o.m12+o.m24+o.m36,week_cur:wc,ar_week:ac,ar_delta:(ac!=null&&ap!=null)?ac-ap:null}); }); }

function buildReport(scope){ var i=info(), t0=total(), rs0=tshRows(), st=DD('stores'), dt0=dailyTab(), ch0=chData()||[];
if(!i||!t0||!rs0||st.status!=='ok'||!dt0) return null;
var SC=scope||null, t=SC?rs0.find(r=>r.tsh===SC):t0; if(!t) return null; var rs=SC?[t]:rs0;
var stores=SC?st.data.filter(s=>s.tsh===SC):st.data;
var dt=SC?{names:[SC],rows:dt0.rows.map(r=>({date:r.date,total:Number(r[SC])||0}))}:dt0;
var wkd=DD('weekly'), wkr=wkd.status==='ok'&&wkd.data?wkd.data:[];
var ch=SC?chCompute(stores,[i],wkr.filter(w=>w.tsh===SC)):ch0;
var LBL=SC?'TSH '+SC:'seluruh '+AREA();
var P=PdfDoc(), W=P.W, M=28, CW=W-2*M; var bulan=(BULAN[i.month]||i.month)+' '+i.cutoff.slice(0,4); var pageNo=0, NP=8;
function header(title,h){ P.page(h); pageNo++; var H=P.H; P.rect(0,0,W,50,PC.navy);
P.text(M,24,'bolttech Performance Dashboard',{size:16,bold:true,color:'#ffffff'});
P.text(M,40,'TecPro Erajaya '+AREA()+(SC?' | TSH '+SC:'')+' | '+bulan+' | Data s/d '+dfmt(i.cutoff)+' | Hari ke-'+i.day+'/'+i.days_in_month+' | Sisa '+i.days_left+' hari',{size:8.5,color:'#cfd6e8'});
P.text(W-M,24,pageNo+'. '+title,{size:13,bold:true,color:'#ffffff',align:'right'}); if(SC) P.text(W-M,40,'Area: TSH '+SC,{size:8.5,bold:true,color:'#ffd27a',align:'right'});
P.line(M,H-23,W-M,H-23,PC.line,0.5); P.text(M,H-11,'Sumber: '+(i.source_file||'file Excel harian')+'. Estimasi = MTD / hari berjalan x '+i.days_in_month+'. Status estimasi: >=100% on track, 85-99% waspada, <85% kritis.',{size:7,color:PC.mute});
P.text(W-M,H-11,'Halaman '+pageNo+' / '+NP,{size:7,color:PC.mute,align:'right'}); }
function secTitle(x,y,s,sub){ P.text(x,y,s,{size:10.5,bold:true,color:PC.navy}); if(sub) P.text(x+P.width(s,10.5,true)+8,y,sub,{size:7.3,color:PC.mute}); }
function panel(x,y,w,h,title,sub){ P.rect(x,y,w,h,'#ffffff',PC.line,0.6); P.text(x+10,y+16,title,{size:9,bold:true,color:PC.navy,max:w-20}); if(sub) P.text(x+10,y+27,sub,{size:6.8,color:PC.mute,max:w-20}); }
function table(x,y,cols,rows,o){ o=o||{}; var rh=o.rh||17, hh=o.hh||20, wsum=d3.sum(cols,c=>c.w), fs=o.size||8;
P.rect(x,y,wsum,hh,'#e8ecf5'); var cx=x; cols.forEach(c=>{ P.text(c.align==='left'?cx+5:cx+c.w-5,y+hh/2+3,c.h,{size:o.hsize||7.3,bold:true,color:PC.mute,align:c.align==='left'?null:'right',max:c.w-6}); cx+=c.w; });
var yy=y+hh; rows.forEach((r,ri)=>{ if(r.__sep){ P.rect(x,yy,wsum,rh,'#dfe5f2'); P.text(x+5,yy+rh/2+3,r.__sep,{size:fs,bold:true,color:PC.navy}); yy+=rh; return; }
var tot=r.__tot; if(tot) P.rect(x,yy,wsum,rh,'#eef1f7'); else if(ri%2) P.rect(x,yy,wsum,rh,'#fafbfd');
cx=x; cols.forEach((c,ci)=>{ var v=r[ci]; if(v==null) v='-'; var cell=typeof v==='object'?v:{t:v};
P.text(c.align==='left'?cx+5:cx+c.w-5,yy+rh/2+3,cell.t,{size:fs,bold:tot||cell.bold,color:cell.c||PC.fg,align:c.align==='left'?null:'right',max:c.w-6}); cx+=c.w; });
P.line(x,yy+rh,x+wsum,yy+rh,PC.line,0.4); yy+=rh; }); return yy; }
function hlist(x,y,w,items,o){ o=o||{}; var rh=o.rh||12.5, lw=o.lw||Math.min(130,w*0.5), vw=o.vw||52, bx=x+lw+4, bw=Math.max(10,w-lw-vw-8), mx=o.max||d3.max(items,d=>d.v)||1;
items.forEach((d,k)=>{ var yy=y+k*rh; P.text(x,yy+8,d.l,{size:o.size||7,max:lw-2}); P.rect(bx,yy+2,bw,7,PC.grid); P.rect(bx,yy+2,Math.max(0,Math.min(1,d.v/mx))*bw,7,d.c||PC.k1);
if(o.mark!=null) P.line(bx+o.mark/mx*bw,yy,bx+o.mark/mx*bw,yy+11,PC.fg,0.7); P.text(x+w,yy+8,d.t,{size:o.size||7,bold:true,align:'right',color:d.tc||PC.fg}); }); }
function vbars(x,y,w,h,vals,labs,o){ o=o||{}; var mx=(o.max||d3.max(vals.concat(o.ref||0))||1)*1.12, bw=w/vals.length;
P.line(x,y+h,x+w,y+h,PC.line,0.5);
vals.forEach((v,k)=>{ var hh=v/mx*h; P.rect(x+k*bw+bw*0.18,y+h-hh,bw*0.64,hh,o.color?o.color(v,k):PC.k1); if(labs) P.text(x+k*bw+bw/2,y+h+9,labs[k],{size:o.ls||6.3,color:PC.mute,align:'center'});
if(o.vt) P.text(x+k*bw+bw/2,y+h-hh-3,o.vt(v,k),{size:6.3,bold:k===vals.length-1,align:'center'}); });
if(o.ref){ var ry=y+h-o.ref/mx*h; P.line(x,ry,x+w,ry,PC.bad,0.8,'3 2'); } }
function mixp(r){ var tt=Number(r.mix_total)||0; return tt?B.pct((Number(r.m24)+Number(r.m36))/tt):'-'; }
function arw(o,cur,delta){ return o?{t:o+' '+(cur==null?'-':B.pct(cur,1))+(delta==null?'':' ('+pp(delta)+')'),c:delta==null?PC.fg:sgc(delta)}:'-'; }
var a7=DD('avg7'), avg7=SC?(function(){ var l=dt.rows.slice(-7); return l.length?d3.mean(l,r=>r.total):null; })():(a7.status==='ok'?a7.data:null), aw=tshWow(SC||TOTK), need=Number(t.target)/i.days_in_month;
var awk=DD('ar_week'), arw_rows=awk.status==='ok'&&awk.data?awk.data:[];
var AWR=arw_rows, AWN=null;
if(SC){ var ws0=Array.from(new Set(wkr.map(x=>x.week))).sort(); var ssum={}; wkr.filter(x=>x.tsh===SC).forEach(x=>{ ssum[x.store]=(ssum[x.store]||0)+Number(x.dev); });
var topS7=Object.keys(ssum).sort((a,b)=>ssum[b]-ssum[a]).slice(0,7);
AWR=wkr.filter(x=>x.tsh===SC&&topS7.indexOf(x.store)>=0).map(x=>({tsh:x.store,week:x.week,dev:Number(x.dev),tec:Number(x.tec),ar:Number(x.dev)?Number(x.tec)/Number(x.dev):null}))
.concat(arw_rows.filter(r=>r.tsh===SC).map(r=>Object.assign({},r,{tsh:TOTK})));
AWN=topS7.concat([TOTK]); arw_rows=arw_rows.filter(r=>r.tsh===SC).map(r=>Object.assign({},r,{tsh:TOTK})); }

/* ---- 1. Dashboard ---- */
header('Dashboard');
var kp=[
{l:'PENCAPAIAN MTD',v:B.rp(t.mtd),s:B.pct(t.ach)+' dari target '+B.rp(t.target),c:PC.k1},
{l:'ESTIMASI AKHIR BULAN',v:B.rp(t.est),s:B.pct(t.est_pct)+' dari target | MoM '+(t.mom==null?'-':B.spct(t.mom)),c:PC.k2,sc:stc(t.est_pct)},
{l:'KEBUTUHAN PER HARI',v:B.rp(t.need_daily),s:'Rata-rata 7 hari terakhir '+(avg7==null?'-':B.rp(avg7)),c:PC.k3,sc:avg7!=null&&avg7>=t.need_daily?PC.ok:PC.bad},
{l:'WEEK ON WEEK',v:B.spct(t.wow),vc:sgc(t.wow),s:i.week_cur+' '+B.rp(t.w_cur)+' ('+i.week_days+' hari; WoW pro-rata 7 hari) vs '+i.week_prev+' '+B.rp(t.w_prev),c:PC.k4},
{l:'ATTACH RATE',v:B.pct(t.ar,1),s:B.f0(t.tec)+' TecPro / '+B.f0(t.dev)+' device'+(aw?' | AR '+aw.week_cur+' '+B.pct(aw.ar_cur,1)+(aw.delta==null?'':' ('+pp(aw.delta)+')'):''),c:PC.k5}];
var kw=(CW-4*10)/5, ky=62, kh=168;
var drow=dt.rows; var isow=s=>{ var d=new Date(s+'T00:00:00Z'); var day=d.getUTCDay()||7; d.setUTCDate(d.getUTCDate()+4-day); var y0=new Date(Date.UTC(d.getUTCFullYear(),0,1)); return Math.ceil(((d-y0)/864e5+1)/7); };
var wk={}; drow.forEach(r=>{ var w=isow(r.date); var o=wk[w]||(wk[w]={w:w,v:0,n:0}); o.v+=r.total; o.n++; }); var ws=Object.values(wk).sort((a,b)=>a.w-b.w).slice(-4);
var cum=[]; drow.reduce((a,r)=>{ a+=r.total; cum.push(a); return a; },0);
var arT=arw_rows.filter(r=>r.tsh===TOTK);
kp.forEach((k,ix)=>{ var x=M+ix*(kw+10), y=ky; P.rect(x,y,kw,kh,'#ffffff',PC.line,0.6); P.rect(x,y,kw,4,k.c);
P.text(x+12,y+20,k.l,{size:7,bold:true,color:PC.mute}); P.text(x+12,y+44,k.v,{size:17,bold:true,color:k.vc||PC.fg,max:kw-18});
var sl=P.wrap(k.s,kw-20,7.3); sl.slice(0,2).forEach((ln,li)=>P.text(x+12,y+58+li*9,ln,{size:7.3,color:li===0&&k.sc?k.sc:PC.mute}));
var gx=x+12, gy=y+86, gw=kw-24, gh=56;
if(ix===0) vbars(gx,gy,gw,gh,drow.map(r=>r.total),drow.map((r,j)=>j%4===0?String(+r.date.slice(8)):''),{color:()=>k.c});
if(ix===1){ var mxc=Math.max(Number(t.target),Number(t.est)); var px=j=>gx+j/(i.days_in_month-1)*gw, py=v=>gy+gh-v/mxc*gh;
P.line(gx,gy+gh,gx+gw,gy+gh,PC.line,0.5); P.path([[px(0),py(need)],[px(i.days_in_month-1),py(Number(t.target))]],PC.mute,0.8,'3 2');
P.path(cum.map((v,j)=>[px(j),py(v)]),k.c,1.6); P.path([[px(cum.length-1),py(cum[cum.length-1])],[px(i.days_in_month-1),py(Number(t.est))]],k.c,1.2,'2 2');
P.text(gx+gw,gy+gh+9,'kumulatif vs jalur target',{size:6.3,color:PC.mute,align:'right'}); }
if(ix===2){ var l7=drow.slice(-7); vbars(gx,gy,gw,gh,l7.map(r=>r.total),l7.map(r=>String(+r.date.slice(8))),{ref:Number(t.need_daily),color:v=>v>=Number(t.need_daily)?k.c:'#c5b3ef',vt:v=>B.f0(v/1e6)}); }
if(ix===3){ vbars(gx,gy,gw,gh,ws.map(o=>o.n<7?o.v*7/o.n:o.v),ws.map(o=>'W'+o.w),{color:(v,j)=>j===ws.length-1?k.c:'#f6c08e',vt:v=>B.f0(v/1e6)+'jt'}); }
if(ix===4&&arT.length){ vbars(gx,gy,gw,gh,arT.map(r=>Number(r.ar)||0),arT.map(r=>r.week),{color:(v,j)=>j===arT.length-1?k.c:'#f2a5c0',vt:v=>B.pct(v,1)}); } });
var ry=ky+kh+16, gw2=300;
panel(M,ry,gw2,566-ry,'Estimasi vs target','posisi hari ini dibanding target bulanan');
var ev=Number(t.est_pct), ac=Number(t.ach), ideal=i.day/i.days_in_month;
P.text(M+gw2/2,ry+78,B.pct(ev,1),{size:30,bold:true,color:stc(ev),align:'center'}); P.text(M+gw2/2,ry+92,'ESTIMASI AKHIR BULAN VS TARGET',{size:6.8,color:PC.mute,align:'center'});
var bx0=M+20, bw0=gw2-40; function scale(v){ return bx0+Math.min(1.5,Math.max(0,v))/1.5*bw0; }
[[0,0.85,PC.bad],[0.85,1,PC.warn],[1,1.5,PC.ok]].forEach(z=>P.rect(scale(z[0]),ry+110,scale(z[1])-scale(z[0]),4,z[2]));
P.rect(bx0,ry+118,bw0,10,PC.grid); P.rect(bx0,ry+118,scale(ev)-bx0,10,stc(ev)); P.rect(bx0,ry+131,bw0,6,PC.grid); P.rect(bx0,ry+131,scale(ac)-bx0,6,PC.k3);
P.line(scale(ideal),ry+128,scale(ideal),ry+140,PC.fg,1.2); [0,0.5,1,1.5].forEach(v=>P.text(scale(v),ry+150,Math.round(v*100)+'%',{size:6.5,color:PC.mute,align:'center',bold:v===1}));
var lg=[[stc(ev),'Estimasi '+B.pct(ev,1)],[PC.k3,'MTD '+B.pct(ac)],[PC.fg,'Ideal hari ini '+B.pct(ideal)]]; lg.forEach((g,j)=>{ P.rect(bx0,ry+162+j*12,8,6,g[0]); P.text(bx0+12,ry+168+j*12,g[1],{size:7.3}); });
P.text(M+gw2/2,ry+216,'Estimasi '+B.rp(t.est)+'  |  Target '+B.rp(t.target),{size:8,bold:true,align:'center'});
var ix0=M+gw2+14, iw=CW-gw2-14; panel(ix0,ry,iw,566-ry,'Key insights');
var ins=[];
ins.push(['Estimasi akhir bulan '+B.pct(ev)+' dari target'+(ev>=1?' - on track untuk tercapai.':' - perlu dorongan di sisa hari.'),stc(ev)]);
if(t.mom!=null) ins.push(['Dibanding bulan lalu ('+B.rp(t.prev)+'), estimasi bulan ini '+(t.mom>=0?'naik ':'turun ')+B.spct(t.mom)+'.',sgc(t.mom)]);
if(SC){ var sst=stores.filter(s=>s.target>0).sort((a,b)=>b.est_pct-a.est_pct); if(sst.length) ins.push([sst[0].store+' memimpin dengan estimasi '+B.pct(sst[0].est_pct)+'; terendah '+sst[sst.length-1].store+' di '+B.pct(sst[sst.length-1].est_pct)+'.',PC.k1]); }
else { var srt=rs.slice().sort((a,b)=>b.est_pct-a.est_pct); ins.push([srt[0].tsh+' memimpin dengan estimasi '+B.pct(srt[0].est_pct)+'; terendah '+srt[srt.length-1].tsh+' di '+B.pct(srt[srt.length-1].est_pct)+'.',PC.k1]); }
if(avg7!=null) ins.push(['Rata-rata 7 hari terakhir '+B.rp(avg7)+'/hari vs kebutuhan '+B.rp(t.need_daily)+'/hari.',avg7>=t.need_daily?PC.ok:PC.bad]);
var risk=stores.filter(s=>Number(s.target)>0&&Number(s.est_pct)<0.85).length; ins.push(['Ada '+risk+' store dengan estimasi di bawah 85% target.',PC.bad]);
var ns7=stores.filter(s=>Number(s.nosale_days)>=7).length; if(ns7) ins.push([ns7+' store belum jual TecPro 7 hari atau lebih.',PC.warn]);
var topS=stores.slice().sort((a,b)=>b.mtd-a.mtd)[0]; if(topS) ins.push(['Kontributor terbesar: '+topS.store+' dengan MTD '+B.rp(topS.mtd)+'.',PC.k2]);
if(ch.length){ var cb=ch.slice().sort((a,b)=>b.est_pct-a.est_pct); ins.push(['Estimasi per channel: '+cb.map(c=>c.channel+' '+B.pct(c.est_pct)).join(', ')+'.',PC.k3]); }
var iy=ry+36; ins.forEach(x=>{ P.rect(ix0+12,iy-6,6,6,x[1]); var ls=P.wrap(x[0],iw-40,8.3); ls.forEach((ln,li)=>P.text(ix0+26,iy+li*11,ln,{size:8.3})); iy+=ls.length*11+7; });

/* ---- 2. Analisis ---- */
header('Analisis');
var gw=(CW-2*12)/3, gh=(566-60-2*10)/3, G=(c,r)=>[M+c*(gw+12),60+r*(gh+10)];
var p;
p=G(0,0); panel(p[0],p[1],gw,gh,'Tren penjualan harian','garis merah = target rata-rata '+B.rp(need)+'/hari');
vbars(p[0]+12,p[1]+34,gw-24,gh-50,drow.map(r=>r.total),drow.map((r,j)=>j%2===0?String(+r.date.slice(8)):''),{ref:need,color:v=>v>=need?PC.k1:'#9fb7ef'});
var kitems=SC?ch.map(c=>({l:c.channel,v:Number(c.mtd)})):(!B.state.ter?(function(){ var raw=_dd('tsh'), i0=_dd('info'), lab={}; TERS().forEach(x=>lab[x.ter]=x.label); return (raw.data||[]).filter(x=>x.level==='total'&&x.ter!=='R4').map(r=>({l:lab[r.ter]||r.ter,v:Number(r.mtd)})); })():rs.map(r=>({l:r.tsh,v:Number(r.mtd)})));
if(kitems.length>6) kitems=kitems.slice().sort((a,b)=>b.v-a.v).slice(0,6);
p=G(1,0); var smtd=d3.sum(kitems,r=>r.v)||1; panel(p[0],p[1],gw,gh,'Kontribusi MTD per '+(SC?'channel':'TSH'),'MTD '+B.rp(t.mtd));
hlist(p[0]+10,p[1]+38,gw-20,kitems.map((r,j)=>({l:r.l,v:r.v,c:PSER[j%PSER.length],t:B.rp(r.v)+'  '+B.pct(r.v/smtd)})),{rh:16,lw:60,vw:80,size:7.5});
p=G(2,0); panel(p[0],p[1],gw,gh,'Top 10 store by MTD');
var t10=stores.slice().sort((a,b)=>b.mtd-a.mtd).slice(0,10); hlist(p[0]+10,p[1]+28,gw-20,t10.map(s=>({l:s.store,v:Number(s.mtd),t:B.rp(s.mtd)})),{rh:12.3,lw:118,vw:50,size:6.6});
if(SC){ p=G(0,1); panel(p[0],p[1],gw,gh,'Store estimasi terendah','bar = % ach | garis = 100% | kanan = estimasi');
hlist(p[0]+10,p[1]+36,gw-20,stores.filter(s=>s.target>0).sort((a,b)=>a.est_pct-b.est_pct).slice(0,9).map(s=>({l:s.store,v:Number(s.ach),c:stc(s.est_pct),t:B.pct(s.ach)+' | est '+B.pct(s.est_pct),tc:stc(s.est_pct)})),{rh:12.6,lw:112,vw:74,max:1.3,mark:1,size:6.6}); }
else { p=G(0,1); panel(p[0],p[1],gw,gh,'Pencapaian per TSH','bar = % ach | garis = 100% | kanan = estimasi');
var rsP=rs.length>9?rs.slice().sort((a,b)=>a.est_pct-b.est_pct).slice(0,9):rs, big=rsP.length>6;
hlist(p[0]+10,p[1]+38,gw-20,rsP.map(r=>({l:r.tsh,v:Number(r.ach),c:stc(r.est_pct),t:B.pct(r.ach)+' | est '+B.pct(r.est_pct),tc:stc(r.est_pct)})),{rh:big?12.4:16,lw:big?112:52,vw:78,max:1.3,mark:1,size:big?6.6:7.5}); }
p=G(1,1); panel(p[0],p[1],gw,gh,'Kumulatif vs jalur target','abu putus-putus = jalur target '+B.rp(t.target)+' | titik-titik = proyeksi');
(function(){ var x=p[0]+34, y=p[1]+36, w=gw-46, h=gh-56, mxc=Math.max(Number(t.target),Number(t.est))*1.05, dim=i.days_in_month; var px=d=>x+(d-1)/(dim-1)*w, py=v=>y+h-v/mxc*h;
[0,0.5,1].forEach(f=>{ P.line(x,py(mxc*f),x+w,py(mxc*f),'#eef0f5',0.4); P.text(x-3,py(mxc*f)+3,mxc*f>=1e9?String(Math.round(mxc*f/1e8)/10).replace('.',',')+'M':B.f0(mxc*f/1e6)+'jt',{size:6,color:PC.mute,align:'right'}); });
P.path([[px(1),py(need)],[px(dim),py(Number(t.target))]],PC.mute,0.8,'3 2'); P.path(cum.map((v,j)=>[px(j+1),py(v)]),PC.k2,1.6);
P.path([[px(cum.length),py(cum[cum.length-1])],[px(dim),py(Number(t.est))]],PC.k2,1.2,'2 2');
P.text(px(dim),py(Number(t.est))-4,'Est '+B.rp(t.est),{size:6.8,bold:true,align:'right'});
[1,10,20,dim].forEach(d=>P.text(px(d),y+h+9,String(d),{size:6.3,color:PC.mute,align:'center'})); })();
p=G(2,1); panel(p[0],p[1],gw,gh,'Product mix TecPro','unit per durasi ('+(SC?'TSH '+SC:'total '+AREA())+')');
var mt=Number(t.mix_total)||1; hlist(p[0]+10,p[1]+40,gw-20,[['12 bulan','m12',PC.k1],['24 bulan','m24',PC.k2],['36 bulan','m36',PC.k4]].map(q=>({l:q[0],v:Number(t[q[1]]),c:q[2],t:B.f0(t[q[1]])+' unit  '+B.pct(Number(t[q[1]])/mt)})),{rh:18,lw:52,vw:78,max:mt,size:7.5});
P.text(p[0]+10,p[1]+gh-12,'24 + 36 bulan: '+B.pct((Number(t.m24)+Number(t.m36))/mt)+' dari '+B.f0(mt)+' unit',{size:7.5,bold:true});
p=G(0,2); panel(p[0],p[1],gw,gh,'Top 10 attach rate','store dengan minimal 20 device');
var ta=stores.filter(s=>s.dev>=20).sort((a,b)=>b.ar-a.ar).slice(0,10); hlist(p[0]+10,p[1]+36,gw-20,ta.map(s=>({l:s.store,v:Number(s.ar),c:PC.k5,t:B.pct(s.ar,1)})),{rh:11.6,lw:118,vw:38,max:0.6,size:6.6});
p=G(1,2); panel(p[0],p[1],gw,gh,'Attach rate per minggu per '+(SC?'store':'TSH'),SC?'7 store dengan device terbanyak | minggu terakhir masih berjalan':'minggu terakhir masih berjalan');
(function(arw_rows){ var weeks=Array.from(new Set(arw_rows.map(r=>r.week))).sort(); if(!weeks.length) return; var names=AWN||B.ORDER.filter(nm=>arw_rows.some(r=>r.tsh===nm)).slice(0,7).concat([TOTK]);
var FW=SC?112:62; weeks=weeks.slice(-Math.max(3,Math.floor((gw-20-FW)/22))); var CWk=(gw-20-FW)/weeks.length, DEC=CWk>=30?1:0; var cols=[{h:SC?'Store':'TSH',w:FW,align:'left'}].concat(weeks.map(w=>({h:w,w:CWk})));
var rows2=names.map(nm=>{ var row=[nm===TOTK?(SC?'Total '+SC:'Total'):nm].concat(weeks.map((w,k)=>{ var r=arw_rows.find(q=>q.tsh===nm&&q.week===w); if(!r||r.ar==null) return '-'; var pr=k?arw_rows.find(q=>q.tsh===nm&&q.week===weeks[k-1]):null; return {t:B.pct(r.ar,DEC),c:pr&&pr.ar!=null?sgc(r.ar-pr.ar):PC.fg}; })); if(nm===TOTK) row.__tot=1; return row; });
table(p[0]+10,p[1]+34,cols,rows2,{rh:SC?13:14,hh:15,size:SC?6.6:7,hsize:6.8}); })(AWR);
p=G(2,2); panel(p[0],p[1],gw,gh,'Ringkasan channel','estimasi vs target per channel');
hlist(p[0]+10,p[1]+40,gw-20,ch.map(c=>({l:c.channel,v:Number(c.est_pct),c:stc(c.est_pct),t:B.pct(c.est_pct)+' | AR '+(c.ar==null?'-':B.pct(c.ar,1)),tc:stc(c.est_pct)})),{rh:18,lw:52,vw:84,max:1.3,mark:1,size:7.5});

/* ---- 3. Scorecard TSH ---- */
header('Scorecard TSH',Math.max(595,140+(rs.length+1+(SC?0:(terSplit(rs)||[]).length))*26));
var cols=[{h:'TSH',w:70,align:'left'},{h:'Store',w:36},{h:'Target',w:62},{h:'MTD',w:62},{h:'% Ach',w:44},{h:'Estimasi',w:62},{h:'% Est',w:44},{h:'Butuh/hari',w:58},{h:'WoW',w:44},{h:'MoM',w:44},{h:'AR MTD',w:44},{h:'AR mgg ini',w:96},{h:'24+36 bln',w:50}];
var sc=d3.sum(cols,c=>c.w); cols[0].w+=CW-sc;
secTitle(M,72,'Scorecard per TSH','warna % Est: hijau >=100%, kuning 85-99%, merah <85%');
var tsorted=d3.sort(DD('tsh').data.filter(r=>!SC||r.tsh===SC),(a,b)=>(a.level==='total')-(b.level==='total')||B.ORDER.indexOf(a.tsh)-B.ORDER.indexOf(b.tsh));
if(!SC) tsorted=terGroup(tsorted);
var trs=tsorted.map(r=>{ var o=r._sub?terWow(r.ter):tshWow(r.tsh), inc=incTsh(r);
var row=[tLbl(r),B.f0(r.stores),B.rp(r.target),B.rp(r.mtd),B.pct(r.ach),B.rp(r.est),{t:B.pct(r.est_pct),c:stc(r.est_pct),bold:true},B.rp(r.need_daily),{t:B.spct(r.wow),c:sgc(r.wow)},
r.mom==null?'baru':{t:B.spct(r.mom),c:sgc(r.mom)},B.pct(r.ar,1),o?arw(o.week_cur,o.ar_cur,o.delta):'-',mixp(r)]; if(r.level!=='tsh') row.__tot=1; return row; });
var y2=table(M,80,cols,trs,{rh:24,size:8.5});
/* insentif TSH & SL tidak ditampilkan di PDF (permintaan user 26/11) */
if(false){ secTitle(M,y2+30,'Rincian estimasi insentif TSH','proyeksi akhir bulan = MTD x '+i.days_in_month+'/'+i.day);
var icols=[{h:'TSH',w:90,align:'left'},{h:'Tier revenue per channel',w:300,align:'left'},{h:'Per unit MTD',w:80},{h:'Per unit estimasi',w:86},{h:'AR TSH',w:56},{h:'Insentif AR',w:74},{h:'Total estimasi',w:100}];
icols[1].w+=CW-d3.sum(icols,c=>c.w);
var irs=tsorted.map(r=>{ var o=incTsh(r)||{}; var row=[r.level==='total'?'Total':r.tsh,r.level==='total'?'':(o.tiers&&o.tiers.length?o.tiers.join(' | '):'-'),B.rp(o.unit_mtd||0),B.rp(o.unit||0),B.pct(r.ar,1),B.rp(o.ar||0),{t:B.rp(o.total||0),bold:true}]; if(r.level==='total') row.__tot=1; return row; });
var y3=table(M,y2+38,icols,irs,{rh:20});
var slt=d3.sum(stores,s=>{ var o=incStore(s); return o?o.total:0; });
P.text(M,y3+20,'Estimasi insentif Store Leader '+LBL+': '+B.rp(slt)+' (rincian per store di halaman 5).',{size:8.5,bold:true,color:PC.navy});
P.text(M,y3+33,'Tier per unit mengikuti % estimasi revenue TSH (berlaku untuk TSH dan semua Store Leader-nya); AR TSH = AR gabungan store Erafone, iBox & Xiaomi.',{size:7.3,color:PC.mute});
if(SC){ secTitle(M,y3+62,'Rincian estimasi insentif Store Leader - TSH '+SC,'tier per unit = % estimasi revenue TSH | AR = AR MTD store');
var lcols=[{h:'Store',w:200,align:'left'},{h:'Channel',w:60,align:'left'},{h:'% Est store',w:60},{h:'AR store',w:56},{h:'Tier per unit',w:90},{h:'Per unit est.',w:80},{h:'Tier AR',w:60},{h:'Insentif AR',w:70},{h:'Total SL',w:80}]; lcols[0].w+=CW-d3.sum(lcols,c=>c.w);
var lrows=stores.slice().sort((a,b)=>{ var x=incStore(a), y=incStore(b); return (y?y.total:-1)-(x?x.total:-1); }).map(s=>{ var o=incStore(s);
return [s.store,chOf(s.store),{t:B.pct(s.est_pct),c:stc(s.est_pct)},B.pct(s.ar,1),o&&o.tier!=null?TIERS[o.tier]:'-',o?B.rp(o.unit):'-',o&&o.artier!=null?ARTIERS[o.artier]:'-',o?B.rp(o.ar):'-',o?{t:B.rp(o.total),bold:true}:{t:'tidak termasuk',c:PC.mute}]; });
var lr=lrows.length?Math.min(18,(P.H-30-(y3+70)-20)/lrows.length):18; table(M,y3+70,lcols,lrows,{rh:lr,hh:18,size:lr<14?7:8}); } }

/* ---- 4. By Channel ---- */
header('By Channel',Math.max(595,82+Math.ceil(Math.max(1,ch.length)/4)*212+80+(ch.length+2)*24+40));
secTitle(M,72,'Pencapaian per channel','Erafone = Erafone + Megastore | Samsung = SES/SEP/Samsung | iBox | Huawei | XL');
var ncard=Math.max(1,Math.min(4,ch.length)), cw4=(CW-(ncard-1)*12)/ncard, totM=d3.sum(ch,c=>c.mtd)||1;
ch.forEach((c,ix)=>{ var x=M+(ix%ncard)*(cw4+12), y=82+Math.floor(ix/ncard)*212, h=200, cc=PSER[ix%PSER.length]; P.rect(x,y,cw4,h,'#ffffff',PC.line,0.6); P.rect(x,y,cw4,4,cc);
P.text(x+12,y+22,c.channel,{size:13,bold:true}); P.text(x+cw4-12,y+22,c.stores+' store | '+B.pct(c.mtd/totM)+' MTD',{size:7.3,color:PC.mute,align:'right'});
P.text(x+12,y+48,B.rp(c.mtd),{size:18,bold:true}); P.text(x+12,y+62,B.pct(c.ach)+' dari target '+B.rp(c.target),{size:7.5,color:PC.mute});
P.rect(x+12,y+70,cw4-24,7,PC.grid); P.rect(x+12,y+70,Math.min(1,c.ach||0)*(cw4-24),7,cc); P.line(x+12+(i.day/i.days_in_month)*(cw4-24),y+67,x+12+(i.day/i.days_in_month)*(cw4-24),y+80,PC.fg,1);
var kv=[['Estimasi',B.pct(c.est_pct),stc(c.est_pct)],['MoM',c.mom==null?'baru':B.spct(c.mom),sgc(c.mom)],['WoW',c.wow==null?'-':B.spct(c.wow),sgc(c.wow)],['Butuh/hari',c.need_daily<=0?'tercapai':B.rp(c.need_daily),PC.fg],
['Attach rate',c.ar==null?'-':B.pct(c.ar,1),PC.fg],['AR '+(c.week_cur||'minggu ini'),c.ar_week==null?'-':B.pct(c.ar_week,1)+(c.ar_delta==null?'':' ('+pp(c.ar_delta)+')'),c.ar_delta==null?PC.fg:sgc(c.ar_delta)],
['Mix 24+36 bln',mixp(c),PC.fg],['Belum jual >=7 hr',c.nosale7?c.nosale7+' store':'-',c.nosale7?PC.bad:PC.fg]];
kv.forEach((q,j)=>{ var cx=x+12+(j%2)*((cw4-24)/2), cy=y+98+Math.floor(j/2)*24; P.text(cx,cy,q[0],{size:6.8,color:PC.mute}); P.text(cx,cy+11,q[1],{size:8.5,bold:true,color:q[2],max:(cw4-24)/2-4}); }); });
var ccols=[{h:'Channel',w:70,align:'left'}].concat(cols.slice(1,13)).concat([{h:'No-sale >=7 hr',w:70}]); ccols[0].w+=CW-d3.sum(ccols,c=>c.w);
var crs=ch.map(r=>[r.channel,B.f0(r.stores),B.rp(r.target),B.rp(r.mtd),B.pct(r.ach),B.rp(r.est),{t:B.pct(r.est_pct),c:stc(r.est_pct),bold:true},B.rp(r.need_daily),r.wow==null?'-':{t:B.spct(r.wow),c:sgc(r.wow)},
r.mom==null?'baru':{t:B.spct(r.mom),c:sgc(r.mom)},r.ar==null?'-':B.pct(r.ar,1),arw(r.week_cur,r.ar_week,r.ar_delta),mixp(r),r.nosale7?{t:r.nosale7+' store',c:PC.bad}:'-']);
var CT={}; ['target','mtd','est','stores'].forEach(f=>CT[f]=d3.sum(ch,r=>r[f]));
var ctr=['Total',B.f0(CT.stores),B.rp(CT.target),B.rp(CT.mtd),B.pct(CT.mtd/CT.target),B.rp(CT.est),{t:B.pct(CT.est/CT.target),c:stc(CT.est/CT.target)},'','','','','','','']; ctr.__tot=1; crs.push(ctr);
var cy0=82+Math.ceil(Math.max(1,ch.length)/ncard)*212+18;
secTitle(M,cy0,'Scorecard per channel');
table(M,cy0+8,ccols,crs,{rh:24,size:8.5});

/* ---- 5. By Store ---- */
var srows=[]; B.ORDER.forEach(nm=>{ var g=stores.filter(s=>s.tsh===nm).sort((a,b)=>b.est_pct-a.est_pct); if(!g.length) return; srows.push({__sep:nm+'  ('+g.length+' store)'}); g.forEach(s=>srows.push(s)); });
stores.filter(s=>B.ORDER.indexOf(s.tsh)<0).forEach(s=>srows.push(s));
var srh=11.2, sh=Math.max(595,60+30+18+srows.length*srh+40);
header('By Store',sh);
var scol=[{h:'Store',w:190,align:'left'},{h:'Channel',w:50,align:'left'},{h:'Target',w:56},{h:'MTD',w:56},{h:'% Ach',w:38},{h:'% Est',w:38},{h:'Butuh/hari',w:52},{h:'WoW',w:38},{h:'MoM',w:38},{h:'TEC',w:30},{h:'AR MTD',w:38},{h:'AR mgg ini',w:82},{h:'24+36',w:36},{h:'No-sale',w:38}];
scol[0].w+=CW-d3.sum(scol,c=>c.w);
secTitle(M,72,'Pencapaian per store','dikelompokkan per TSH, urut % estimasi');
table(M,80,scol,srows.map(s=>{ if(s.__sep) return s; var o=storeWow(s.store), inc=incStore(s), ns=Number(s.nosale_days)||0;
return [s.store,chOf(s.store),B.rp(s.target),B.rp(s.mtd),B.pct(s.ach),{t:B.pct(s.est_pct),c:stc(s.est_pct),bold:true},B.rp(s.need_daily),(s.w_prev||s.w_cur)?{t:B.spct(s.wow),c:sgc(s.wow)}:'-',s.mom==null?'baru':{t:B.spct(s.mom),c:sgc(s.mom)},
B.f0(s.tec),B.pct(s.ar,1),o&&o.ar_cur!=null?arw(o.week_cur,o.ar_cur,o.delta):'-',mixp(s),ns?{t:ns+' hr',c:ns>=7?PC.bad:ns>=3?PC.warn:PC.fg}:'-']; }),{rh:srh,hh:16,size:6.8,hsize:6.6});

/* ---- 6. Produktivitas ERO ---- */
var ed=DD('ero'), eros=ed.status==='ok'?ed.data.filter(e=>!SC||e.tsh===SC):[];
var ES=(function(){ var n=eros.length, sold=eros.filter(e=>Number(e.tec)>0).length, tec=d3.sum(eros,e=>Number(e.tec));
return {ero:n,sold:sold,nosold:n-sold,avg_tec:tec?d3.sum(eros,e=>Number(e.tec_amt))/tec:null,idle7:eros.filter(e=>Number(e.tec)>0&&Number(e.days_since)>=7).length,inc:d3.sum(eros,e=>{ var o=eroIncOf(e); return o?o.est:0; })}; })();
var eroSum=k=>ES[k];
var smap={}; stores.forEach(s=>smap[s.store]=s);
var groups=[]; B.ORDER.forEach(nm=>{ stores.filter(s=>s.tsh===nm).sort((a,b)=>b.mtd-a.mtd).forEach(s=>{ var es=eros.filter(e=>e.store===s.store).sort((a,b)=>b.tec_amt-a.tec_amt); if(es.length) groups.push({s:s,es:es}); }); });
var totalRows=d3.sum(groups,g=>g.es.length+1), half=totalRows/2, left=[], right=[], acc=0;
groups.forEach(g=>{ (acc<half?left:right).push(g); acc+=g.es.length+1; });
var erh=10.4, colRows=Math.max(d3.sum(left,g=>g.es.length+1),d3.sum(right,g=>g.es.length+1));
var eh=Math.max(595,60+80+16+colRows*erh+40);
header('Produktivitas ERO',eh);
secTitle(M,72,'Produktivitas ERO per store','TecPro per ERO | insentif = pengali x nilai TecPro (proyeksi akhir bulan); pengali dari % est store: >=120% 8%, 100-120% 5%, 80-100% 3%, <80% 1,5%');
var ek=[['ERO bertransaksi',eroSum('ero'),B.f0,PC.fg],['Sudah jual TecPro',eroSum('sold'),B.f0,PC.ok],['Belum jual TecPro',eroSum('nosold'),B.f0,PC.bad],['ASP area (nilai / qty TecPro)',eroSum('avg_tec'),B.rp,PC.fg],['Sudah jual, >=7 hari diam',eroSum('idle7'),B.f0,PC.warn],['Est. insentif ERO (total)',eroSum('inc'),B.rp,PC.navy]];
var ekw=(CW-5*10)/6; ek.forEach((q,j)=>{ var x=M+j*(ekw+10); P.rect(x,82,ekw,44,'#ffffff',PC.line,0.6); P.text(x+10,96,q[0],{size:7,bold:true,color:PC.mute}); P.text(x+10,118,q[1]==null?'-':q[2](q[1]),{size:15,bold:true,color:q[3]}); });
var ecw=(CW-14)/2;
var ecol=[{h:'ERO',w:104,align:'left'},{h:'Device',w:26},{h:'TecPro',w:28},{h:'AR',w:32},{h:'Nilai TecPro',w:50},{h:'24+36 bln',w:40},{h:'Hari',w:20},{h:'Tidak jual',w:52},{h:'Est. insentif',w:46}]; ecol[0].w+=ecw-d3.sum(ecol,c=>c.w);
function erows(gs){ var out=[]; gs.forEach(g=>{ var rt=eroRate(g.s.est_pct); out.push({__sep:g.s.store+'  |  '+g.s.tsh+'  |  '+g.es.length+' ERO  |  est '+B.pct(g.s.est_pct)+' -> pengali '+(rt==null?'-':String(rt*100).replace('.',',')+'%')}); g.es.forEach(e=>{ var tec=Number(e.tec), ds=e.days_since, ic=eroIncOf(e);
out.push([e.ero,B.f0(e.dev),tec>0?{t:B.f0(tec),bold:true}:{t:'0',c:PC.bad,bold:true},e.ar==null?'-':B.pct(e.ar,1),B.rp(e.tec_amt),Number(e.mix_total)?{t:mixp(e)+' ('+B.f0(Number(e.m24)+Number(e.m36))+')',c:(Number(e.m24)+Number(e.m36))/Number(e.mix_total)>=0.5?PC.ok:PC.fg}:'-',B.f0(e.days_sold),tec>0&&e.last_sale?{t:ds+' hari',c:ds>=7?PC.bad:ds>=3?PC.warn:PC.fg}:{t:'belum jual',c:PC.bad},ic?{t:B.rp(ic.est),bold:true}:'-']); }); }); return out; }
if(eros.length){ table(M,136,ecol,erows(left),{rh:erh,hh:15,size:6.6,hsize:6.5}); table(M+ecw+14,136,ecol,erows(right),{rh:erh,hh:15,size:6.6,hsize:6.5}); }
else P.text(M,150,'Data ERO belum tersedia.',{size:9,color:PC.mute});

/* ---- 7. ERO belum jual >= 3 hari ---- */
var dayN=+i.day, nrows=eros.map(e=>{ var sold=+e.tec>0&&e.last_sale; return {e:e,ds:sold?+e.days_since:dayN,never:!sold}; }).filter(x=>x.ds>=3)
.sort((a,b)=>b.ds-a.ds||String(a.e.store).localeCompare(String(b.e.store))||String(a.e.ero).localeCompare(String(b.e.ero)));
header('ERO Belum Jual',Math.max(595,134+15+Math.ceil(nrows.length/2)*12+50));
secTitle(M,72,'ERO belum jual TecPro >= 3 hari','urut dari yang paling lama | 1-2 hari masih wajar (off/libur) | data s/d '+dfmt(i.cutoff));
var nNever=nrows.filter(x=>x.never).length, n7b=nrows.filter(x=>x.ds>=7&&!x.never).length, n3b=nrows.filter(x=>x.ds<7).length;
[['Belum jual sama sekali bulan ini',nNever,PC.bad],['Tidak jual >= 7 hari',n7b,PC.bad],['Tidak jual 3-6 hari',n3b,PC.warn]].forEach((q,j)=>{ var x=M+j*196; P.rect(x,82,186,40,'#ffffff',PC.line,0.6); P.text(x+10,96,q[0],{size:7,bold:true,color:PC.mute}); P.text(x+10,115,q[1]+' ERO',{size:14,bold:true,color:q[2]}); });
if(!nrows.length) P.text(M,150,'Tidak ada ERO yang 3 hari atau lebih belum jual TecPro.',{size:9,color:PC.mute});
else { var ncw=(CW-14)/2, ncol=[{h:'ERO',w:112,align:'left'},{h:'Store',w:140,align:'left'},{h:'TSH',w:62,align:'left'},{h:'Tidak jual',w:46},{h:'Terakhir jual',w:58}]; ncol[1].w+=ncw-d3.sum(ncol,c=>c.w);
var nr=nrows.map(x=>[x.e.ero,x.e.store,x.e.tsh,{t:x.ds+' hari',c:x.ds>=7?PC.bad:PC.warn,bold:true},x.never?{t:'belum jual',c:PC.bad}:dfmt(x.e.last_sale)]);
var nhalf=Math.ceil(nr.length/2); table(M,134,ncol,nr.slice(0,nhalf),{rh:12,hh:15,size:6.8,hsize:6.6}); if(nr.length>nhalf) table(M+ncw+14,134,ncol,nr.slice(nhalf),{rh:12,hh:15,size:6.8,hsize:6.6}); }

/* ---- 8. Sorotan ---- */
header('Sorotan',Math.max(595,62+34+13*Math.max(stores.filter(s=>Number(s.nosale_days)>=1).length,stores.filter(s=>s.tec>0&&Number(s.m24)+Number(s.m36)===0).length)+60));
var lists=[
{t:'Top 10 estimasi',rows:stores.filter(s=>s.target>0).sort((a,b)=>b.est_pct-a.est_pct).slice(0,10),v:s=>({t:B.pct(s.est_pct),c:stc(s.est_pct)})},
{t:'Perlu perhatian (MoM terendah)',rows:stores.filter(s=>s.mom!=null).sort((a,b)=>a.mom-b.mom).slice(0,10),v:s=>({t:B.spct(s.mom),c:sgc(s.mom)})},
{t:'Belum jual TecPro (hari)',rows:stores.filter(s=>Number(s.nosale_days)>=1).sort((a,b)=>b.nosale_days-a.nosale_days||String(a.store).localeCompare(String(b.store))),v:s=>({t:s.nosale_days+' hari',c:s.nosale_days>=7?PC.bad:s.nosale_days>=3?PC.warn:PC.fg})},
{t:'Belum ada 24/36 bulan',rows:stores.filter(s=>s.tec>0&&Number(s.m24)+Number(s.m36)===0).sort((a,b)=>b.tec-a.tec),v:s=>({t:B.f0(s.tec)+' unit',c:PC.fg})}];
var lw=(CW-3*14)/4; lists.forEach((L,ix)=>{ var x=M+ix*(lw+14), y=62, h=Math.max(504,P.H-62-34); P.rect(x,y,lw,h,'#ffffff',PC.line,0.6); P.text(x+10,y+17,L.t,{size:9,bold:true,color:PC.navy,max:lw-20});
var max=Math.floor((h-34)/13), rr=L.rows; if(!rr.length){ P.text(x+10,y+36,'Tidak ada - bagus!',{size:8,color:PC.mute}); return; }
var show=rr.length>max?rr.slice(0,max-1):rr;
show.forEach((s,k)=>{ var yy=y+34+k*13; var v=L.v(s); P.text(x+10,yy,String(k+1),{size:7,color:PC.mute}); P.text(x+24,yy,s.store,{size:6.9,max:lw-24-46});
P.text(x+lw-10,yy,v.t,{size:7.3,bold:true,color:v.c,align:'right'}); });
if(show.length<rr.length) P.text(x+10,y+34+show.length*13,'+'+(rr.length-show.length)+' store lainnya',{size:7.3,color:PC.mute}); });
return P.bytes(); }

(function(){ var b=document.getElementById('bv-pdf'), tip=document.getElementById('bv-pdftip'), fb=document.getElementById('bv-pdf-fb'), er=document.getElementById('bv-pdf-err'), wt=document.getElementById('bv-pdf-wait'); if(!b||!tip) return;
var dl=null; try{ if(window.claude&&window.claude.use) window.claude.use('downloads').then(x=>{ dl=x; }).catch(()=>{}); }catch(e){}
var mn=document.getElementById('bv-pdf-menu');
function show(which){ tip.hidden=!which; if(mn) mn.hidden=which!=='menu'; if(fb) fb.hidden=which!=='fb'; if(er) er.hidden=which!=='err'; if(wt) wt.hidden=which!=='wait'; b.setAttribute('aria-expanded',which?'true':'false'); }
b.addEventListener('click',ev=>{ ev.stopPropagation(); if(b.classList.contains('busy')) return; show(!tip.hidden&&mn&&!mn.hidden?null:'menu'); });
tip.addEventListener('click',async ev=>{ var opt=ev.target.closest&&ev.target.closest('[data-scope]'); if(!opt||b.classList.contains('busy')) return; ev.stopPropagation(); var scope=opt.getAttribute('data-scope')||null;
var bytes=null; try{ bytes=buildReport(scope); }catch(e){ console.error(e); show('err'); return; }
if(!bytes){ show('wait'); return; }
if(!dl){ var opened=null; try{ var url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})); opened=window.open(url,'_blank'); setTimeout(()=>URL.revokeObjectURL(url),60000); }catch(e){}
if(!opened) show('fb'); return; }
var i=info(); b.classList.add('busy'); show(null);
try{ await dl.save({filename:'bolttech_'+(scope?'TSH_'+scope.replace(/\s+/g,'_'):AREA().replace(/\s+/g,''))+'_'+(i?i.cutoff:'report')+'.pdf',data:bytes}); }
catch(e){ var c=e&&e.code; if(c==='declined'){} else if(c==='rate_limited'){} else show(c==='unavailable'||c==='not_granted'||c==='capability_disabled'||c==='capability_removed'?'fb':'err'); }
finally{ b.classList.remove('busy'); } });
document.addEventListener('click',ev=>{ if(!tip.hidden&&!tip.contains(ev.target)) show(null); });
document.addEventListener('keydown',ev=>{ if(ev.key==='Escape') show(null); });
window.addEventListener('beforeprint',()=>show(null)); })();
/* animasi masuk: kartu & grafik muncul saat terlihat di layar (sekali per elemen) */
(function(){ if(!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: no-preference)').matches)||!('IntersectionObserver' in window)) return;
var sel='.bv-kpis > .bv-card, .bv-row > .bv-card, .bv-sec, .bv-scroll, .bv-chgrid, .bv-grid4 > .bv-card, .bv-esearch';
var els=Array.from(document.querySelectorAll(sel)); if(!els.length) return;
var vh=window.innerHeight||800;
els.forEach(el=>{ var p=el.parentElement, sib=p?Array.from(p.children).filter(c=>c.matches(sel)):[el]; var k=Math.max(0,sib.indexOf(el));
el.classList.add('bv-anim'); el.style.transitionDelay=Math.min(k,6)*70+'ms'; });
function reveal(el){ if(el.classList.contains('in')) return; clearTimeout(el.__bvT); el.classList.remove('done'); el.classList.add('in'); el.__bvT=setTimeout(()=>{ el.classList.add('done'); },2600); }
function reset(el){ if(!el.classList.contains('in')) return; clearTimeout(el.__bvT); el.classList.remove('in','done'); }
var io=new IntersectionObserver(ents=>{ ents.forEach(en=>{ if(en.isIntersecting) reveal(en.target); else { var r=en.boundingClientRect, h=window.innerHeight||vh; if(r.bottom<0||r.top>h) reset(en.target); } }); },{root:document,threshold:0.12,rootMargin:'0px 0px -6% 0px'});
els.forEach(el=>io.observe(el));
/* masuk layar = animasi jalan; keluar layar penuh = di-reset, jadi saat scroll naik/turun lagi animasinya diputar ulang */
function check(){ var h=window.innerHeight||vh; els.forEach(el=>{ var r=el.getBoundingClientRect(); if(r.top<h*0.96&&r.bottom>0) reveal(el); else if(r.bottom<0||r.top>h) reset(el); }); }
var raf2=0; document.addEventListener('scroll',()=>{ if(!raf2) raf2=requestAnimationFrame(()=>{ raf2=0; check(); }); },true);
setTimeout(check,60); setTimeout(check,1200);
window.addEventListener('beforeprint',()=>els.forEach(el=>{ el.classList.add('in','done'); })); })();
document.querySelectorAll('#bv-f-st').forEach(s=>s.addEventListener('change',()=>{ B.state.status=s.value; DW('storerows'); DW('storecount'); }));
document.querySelectorAll('#bv-stbl th button[data-sort]').forEach(b=>b.addEventListener('click',()=>{ var k=b.getAttribute('data-sort');
if(B.state.sort===k) B.state.dir*=-1; else { B.state.sort=k; B.state.dir=k==='store'?1:-1; }
document.querySelectorAll('#bv-stbl th').forEach(th=>th.classList.remove('sorted')); b.parentElement.classList.add('sorted'); DW('storerows'); }));

(function(){
var side=document.querySelector('.bv-side'), shell=document.querySelector('.bv-shell'); if(!side||!shell) return;
var links=Array.from(document.querySelectorAll('.bv-nav a')); var ids=links.map(a=>(a.getAttribute('href')||'').slice(1));
function scroller(el){ for(var p=el.parentElement;p;p=p.parentElement){ var o=getComputedStyle(p).overflowY; if((o==='auto'||o==='scroll')&&p.scrollHeight>p.clientHeight) return p; } return null; }
var raf=0;
function update(){ raf=0; var sc=scroller(shell); var top=sc?sc.getBoundingClientRect().top:0; var viewH=sc?sc.clientHeight:window.innerHeight;
var hd=document.querySelector('.bv-top'), hh=0;
/* header & sidebar dibekukan dengan CSS sticky (tidak bergerak/bergetar); transform hanya cadangan bila sticky tidak didukung */
var stk=side.offsetWidth>shell.offsetWidth*0.6, scrolled=shell.getBoundingClientRect().top<top-40;
if(update._sticky==null&&scrolled&&hd){ hd.style.transform=''; side.style.transform=''; var tr=hd.getBoundingClientRect().top, srt=side.getBoundingClientRect().top;
update._sticky=stk?(srt>=top-2):(tr>=top-2); }
if(update._sticky!==false){
if(hd){ hd.style.transform=''; hd.classList.toggle('float',!stk&&scrolled); if(!stk) hh=hd.offsetHeight; }
side.style.transform=''; if(stk){ side.classList.toggle('float',scrolled); hh=Math.max(hh,side.offsetHeight); }
hd=null; }
if(hd&&shell.offsetWidth<=860){ hd.style.transform=''; hd.classList.remove('float'); hd.__off=0; hd=null; }
if(update._sticky===false&&hd){ var mn=hd.parentElement; var cur0=hd.__off||0; var nat=hd.getBoundingClientRect().top-cur0;
var maxOff=Math.max(0,mn.getBoundingClientRect().bottom-nat-hd.offsetHeight);
var hoff=Math.min(Math.max(0,top+6-nat),maxOff); hd.__off=hoff;
hd.style.transform=hoff?'translateY('+Math.round(hoff)+'px)':''; hd.classList.toggle('float',hoff>0); hh=hd.offsetHeight; }
var stacked=side.offsetWidth>shell.offsetWidth*0.6;
if(update._sticky!==false){} else if(stacked){ var sn=side.getBoundingClientRect().top-(side.__off||0); var so=Math.max(0,Math.min(top+4-sn, shell.offsetHeight-side.offsetHeight)); side.__off=so;
side.style.transform=so?'translateY('+Math.round(so)+'px)':''; side.classList.toggle('float',so>0); hh=Math.max(hh,side.offsetHeight); }
else { var sr=shell.getBoundingClientRect(); var off=Math.max(0,Math.min(top+12-sr.top, shell.offsetHeight-side.offsetHeight)); side.style.transform=off?'translateY('+Math.round(off)+'px)':''; }
/* urutan menu tidak sama dengan urutan bagian di halaman: pilih bagian yang paling dekat di bawah garis atas (bukan yang terakhir di daftar menu) */
var thr=Math.min(160,viewH*0.3), best=-1e9, cur=null, lowest=ids[0], lowT=-1e9, first=ids[0], firstT=1e9;
ids.forEach(id=>{ var el=id==='ringkasan'?shell:document.getElementById(id); if(!el) return; var t=el.getBoundingClientRect().top-top-hh; if(t>lowT){ lowT=t; lowest=id; } if(t<firstT){ firstT=t; first=id; } if(t<=thr&&t>best){ best=t; cur=id; } });
if(!cur) cur=first;
if(sc&&sc.scrollTop+sc.clientHeight>=sc.scrollHeight-4) cur=lowest;
if(!sc&&window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4) cur=lowest;
links.forEach((a,i)=>a.classList.toggle('on',ids[i]===cur));
if(stacked&&cur!==update._last){ update._last=cur; var la=links[ids.indexOf(cur)], nv=la&&la.parentElement; if(nv&&nv.scrollWidth>nv.clientWidth) nv.scrollTo({left:Math.max(0,la.offsetLeft-nv.offsetLeft-12),behavior:'smooth'}); } }
function req(){ if(!raf) raf=requestAnimationFrame(update); }
document.addEventListener('scroll',req,true); window.addEventListener('resize',req); req();
})();

/* ---------- Layar penuh + zoom untuk tabel/daftar yang ber-scroll ---------- */
(function(){ var root=document.querySelector('.bv'), cur=null;
function content(w){ return w.querySelector('.bv-scroll>table')||w.querySelector('ol.bv-list'); }
function setZ(w,z){ z=Math.max(0.3,Math.min(2,z)); w.__z=z; var c=content(w); if(c) c.style.zoom=String(Math.round(z*100)/100); }
function fit(w,all){ var c=content(w); if(!c) return; c.style.zoom='1';
var box=w.querySelector('.bv-scroll'), availW, availH;
if(box){ availW=box.clientWidth-2; availH=box.clientHeight-2; }
else { var wr=w.getBoundingClientRect(), cr=c.getBoundingClientRect(); availW=w.clientWidth-28; availH=wr.bottom-cr.top-14; }
var zw=availW/Math.max(1,c.scrollWidth), zh=availH/Math.max(1,c.scrollHeight);
setZ(w,Math.min(1.25,all?Math.min(zw,zh):zw)); if(box){ box.scrollTop=0; box.scrollLeft=0; } }
function open(w){ if(cur&&cur!==w) close(cur); cur=w; w.classList.add('bv-full'); try{ w.querySelectorAll('table').forEach(t=>{ var hr=t.tHead&&t.tHead.rows[0], br=t.tBodies[0]&&t.tBodies[0].rows[0]; if(!hr||!br||hr.cells.length!==br.cells.length) return; for(var i=0;i<hr.cells.length;i++){ var a=getComputedStyle(br.cells[i]).textAlign; hr.cells[i].style.textAlign=a==='start'?'left':a==='end'?'right':a; } }); }catch(e){} if(root) root.classList.add('bv-hasfull');
w.__fs=false; try{ if(w.requestFullscreen){ var p=w.requestFullscreen({navigationUI:'hide'}); w.__fs=true; if(p&&p.catch) p.catch(()=>{ w.__fs=false; }); } }catch(e){ w.__fs=false; }
var fa=w.getAttribute('data-fsfit')==='all'; setTimeout(()=>fit(w,fa),60); setTimeout(()=>{ if(cur===w) fit(w,fa); },420); }
function close(w){ if(!w) return; w.classList.remove('bv-full'); var c=content(w); if(c) c.style.zoom=''; w.__z=1;
if(cur===w) cur=null; if(root&&!document.querySelector('.bv-fswrap.bv-full')) root.classList.remove('bv-hasfull');
try{ if(document.fullscreenElement===w&&document.exitFullscreen) document.exitFullscreen(); }catch(e){}
try{ w.scrollIntoView({block:'nearest'}); }catch(e){} }
document.addEventListener('click',ev=>{ var b=ev.target.closest&&ev.target.closest('[data-fs]'); if(!b) return; var w=b.closest('.bv-fswrap'); if(!w) return; ev.preventDefault();
var a=b.getAttribute('data-fs');
if(a==='open') open(w); else if(a==='close') close(w); else if(a==='fitw') fit(w,false); else if(a==='fit') fit(w,true);
else if(a==='in') setZ(w,(w.__z||1)*1.15); else if(a==='out') setZ(w,(w.__z||1)/1.15); });
document.addEventListener('keydown',ev=>{ if(ev.key==='Escape'&&cur) close(cur); });
document.addEventListener('fullscreenchange',()=>{ if(cur&&cur.__fs&&document.fullscreenElement!==cur) close(cur); else if(cur) setTimeout(()=>{ if(cur) fit(cur,cur.getAttribute('data-fsfit')==='all'); },80); });
B.fsRefit=w=>{ if(cur===w) fit(w,w.getAttribute('data-fsfit')==='all'); };
})();

/* ===== Analisis tambahan (15/12): review harian, estimasi tertimbang hari, peluang insentif, diagnosis store, potensi AR ERO, kualitas data ===== */
var HARI=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'], BENCH_AR=0.25, TIER_THR=[0.60,0.85,1.0], AR_THR=[0.15,0.20,0.25,0.30,0.35];
function wdOf(s){ return (new Date(s+'T00:00:00Z').getUTCDay()+6)%7; }
function estDow(mtd){ var i=info(); return i&&Number(i.w_el)?mtd+mtd/Number(i.w_el)*Number(i.w_rm):null; }
function dl2(a,b){ a=Number(a); b=Number(b); return b>0?a/b-1:null; }
function dEl(v){ return v==null?B.mk('span',null,'—'):B.mk('span',v>=0?'ok':'bad',B.spct(v)); }
function expToday(a7){ var i=info(), w=i&&i.dow_w; return w?Number(a7)*Number(w[wdOf(i.cutoff)]):null; }
function ordTsh(a,b){ return (a.level==='total')-(b.level==='total')||B.ORDER.indexOf(a.tsh)-B.ORDER.indexOf(b.tsh); }
function tierSL(s,k){ var c=chOf(s.store); return INC.unit[c]?unitPay(INC.unit[c].sl[k],s):0; }
function mkTbl(heads,leftN){ var wrap=B.mk('div','bv-scroll bv-eronos-scroll'), tb=B.mk('table','bv-tbl'), th=B.mk('thead'), hr=B.mk('tr'); heads.forEach((h,k)=>{ var c=B.mk('th',null,h); if(k<leftN) c.style.textAlign='left'; hr.append(c); }); th.append(hr); tb.append(th); var body=B.mk('tbody'); tb.append(body); wrap.append(tb); return {wrap:wrap,body:body}; }
function stCell(s,sub){ var nm=B.mk('div'); var sn=B.mk('span','bv-store',s.store); sn.title=s.store; nm.append(sn,B.mk('span','bv-tag',sub)); return nm; }

DW('hrrows',el=>{ var d=DD('tsh'), i=info(); el.replaceChildren(); if(d.status!=='ok'||!i) return;
/* 1 TSH dipilih: baris TSH sama dengan kartu KPI, jadi tabel ini dipecah per store (+ baris total TSH) */
var solo=soloTsh(), sd=DD('stores'), th0=el.closest('table')&&el.closest('table').querySelector('thead th'); if(th0) th0.textContent=solo?'Store':'TSH';
var src=solo&&sd.status==='ok'?sd.data.slice().sort((a,b)=>Number(b.mtd)-Number(a.mtd)).map(x=>Object.assign({},x,{_store:1})).concat(d.data.filter(x=>x.level==='tsh').map(x=>Object.assign({},x,{level:'total',_soloTot:1}))):terGroup(d.data.slice().sort(ordTsh));
src.forEach(r=>{ var ex=expToday(r.a7), ed=estDow(Number(r.mtd)), edp=Number(r.target)&&ed!=null?ed/Number(r.target):null;
el.append(row([[r._store?r.store:r._soloTot?'Total TSH '+r.tsh:tLbl(r)],[B.rp(r.d0)],[dEl(dl2(r.d0,r.d7))],[ex==null?'—':B.rp(ex),'opt'],[dEl(ex?dl2(r.d0,ex):null)],[B.rp(r.mtd)],[B.rp(r.prev_same),'opt'],[dEl(dl2(r.mtd,r.prev_same))],[B.rp(r.est),'opt'],[ed==null?'—':B.rp(ed),'opt'],[edp==null?'—':B.mk('span','bv-chip '+B.status(edp),B.pct(edp))]],tCls(r))); }); });

DW('tglsales',el=>{ var i=info(); el.textContent=i?HARI[wdOf(i.cutoff)]+' '+dfmt(i.cutoff):'—'; });

/* AR% per store per hari: qty bolttech (AR%) = TecPro ÷ device pada tanggal itu */
/* Peta harian gabungan: nilai TecPro (juta) + AR%, warna = tinggi AR% (menggantikan AR% harian + heatmap) */
DW('hrar',el=>{ var sd=DD('stores'), i=info(); el.replaceChildren(); if(sd.status!=='ok'||!i) return; var rows=sd.data.filter(s=>typeof s.dd==='string'&&s.dd);
if(!rows.length){ el.append(B.mk('div','bv-empty','Data harian per store belum tersedia.')); return; }
var n=Number(i.day), pre=i.cutoff.slice(0,8), ABB=['Sen','Sel','Rab','Kam','Jum','Sab','Min'], days=[]; for(var d=1;d<=n;d++) days.push(d);
var hasV=rows.some(s=>typeof s.dv==='string'&&s.dv);
var P=rows.map(s=>{ var vv=(typeof s.dv==='string'&&s.dv)?s.dv.split(';').map(Number):[]; return {s:s,v:s.dd.split(';').map((x,k)=>{ var a=x.split('/'); return [Number(a[0])||0,Number(a[1])||0,vv[k]||0]; })}; });
P.forEach(o=>{ o.tec=d3.sum(o.v,x=>x[1]); o.val=d3.sum(o.v,x=>x[2]); });
P.sort((a,b)=>(B.ORDER.indexOf(a.s.tsh)-B.ORDER.indexOf(b.s.tsh))||(hasV?b.val-a.val:b.tec-a.tec));
function jt(v){ return (v/1e6).toLocaleString('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1}); }
function paint(td,dev,tec,val,bold,ttl){ td.style.textAlign='center'; td.style.minWidth='46px'; td.style.padding='5px 4px';
if(!dev&&!tec&&!val){ td.replaceChildren(document.createTextNode('·')); td.style.background='rgba(255,255,255,.03)'; td.style.opacity='.6'; return; }
var ar=dev?tec/dev:null, w=B.mk('div'); w.style.lineHeight='1.15'; var a=B.mk(bold?'b':'span',null,hasV?jt(val):String(tec)); if(bold) a.style.fontWeight='700'; var b=B.mk('div',null,ar==null?'—':Math.round(ar*100)+'%'); b.style.cssText='font-size:10px;opacity:.9'; w.append(a,b); td.replaceChildren(w);
td.style.boxShadow='inset 0 0 0 1px rgba(13,17,23,.85)'; td.style.color='#f4f0ee'; if(!bold) a.style.fontWeight='500'; b.style.opacity='.7';
td.style.background=ar==null?'rgba(255,255,255,.04)':ar<=0?'rgba(255,138,128,.10)':'rgba(255,140,66,'+(0.07+0.33*Math.min(1,ar/0.6)).toFixed(2)+')';
td.title=ttl+' · TecPro '+tec+' unit'+(hasV?' · Rp'+jt(val)+' jt':'')+' · device '+dev+' · AR '+(ar==null?'—':(ar*100).toFixed(1).replace('.',',')+'%'); }
var t=mkTbl(['Store'].concat(days.map(d=>ABB[wdOf(pre+(d<10?'0':'')+d)]+' '+d),['MTD']),1); t.wrap.style.maxHeight='620px';
function addRow(lab,arr,cls,ttl){ var tr=row([lab].concat(arr.map(()=>['']),['']),cls), sum=[0,0,0]; arr.forEach((x,k)=>{ paint(tr.children[k+1],x[0],x[1],x[2],!!cls,ttl+' · '+dfmt(pre+(days[k]<10?'0':'')+days[k])); sum[0]+=x[0]; sum[1]+=x[1]; sum[2]+=x[2]; }); paint(tr.children[arr.length+1],sum[0],sum[1],sum[2],true,ttl+' · MTD'); t.body.append(tr); }
function sumV(L){ return days.map((d,k)=>[d3.sum(L,o=>o.v[k]?o.v[k][0]:0),d3.sum(L,o=>o.v[k]?o.v[k][1]:0),d3.sum(L,o=>o.v[k]?o.v[k][2]:0)]); }
var gH=terSplit(P.map(o=>o.s));
if(gH){ gH.forEach(g=>{ var L=P.filter(o=>o.s.ter===g.ter); L.forEach(o=>addRow([stCell(o.s,o.s.tsh+' · '+chOf(o.s.store))],o.v,null,o.s.store)); addRow([g.label],sumV(L),'tot bv-subt',g.label); }); addRow(['Total '+AREA()],sumV(P),'tot','Total'); }
else { addRow(['Total '+AREA()],sumV(P),'tot','Total');
P.forEach(o=>addRow([stCell(o.s,o.s.tsh+' · '+chOf(o.s.store))],o.v,null,o.s.store)); }
el.append(B.mk('div','bv-tag',(hasV?'Isi sel: nilai TecPro (juta Rp, inc tax, neto refund) di atas, AR% di bawah. ':'Isi sel: qty TecPro di atas, AR% di bawah (nilai Rp muncul setelah update data berikutnya). ')+'Makin oranye makin tinggi AR% (penuh di 60%); merah muda samar = ada device tapi tanpa TecPro; abu = tidak ada penjualan. Arahkan kursor ke sel untuk detail. Urut per TSH, MTD terbesar di atas.'),t.wrap); });

DW('hrar_old',el=>{ var sd=DD('stores'), i=info(); el.replaceChildren(); if(sd.status!=='ok'||!i) return; var rows=sd.data.filter(s=>typeof s.dd==='string'&&s.dd);
if(!rows.length){ el.append(B.mk('div','bv-empty','Data harian per store belum tersedia.')); return; }
var n=Number(i.day), pre=i.cutoff.slice(0,8), ABB=['Sen','Sel','Rab','Kam','Jum','Sab','Min'], days=[]; for(var d=1;d<=n;d++) days.push(d);
var P=rows.map(s=>({s:s,v:s.dd.split(';').map(x=>{ var a=x.split('/'); return [Number(a[0])||0,Number(a[1])||0]; })}));
P.forEach(o=>{ o.tec=d3.sum(o.v,x=>x[1]); });
P.sort((a,b)=>(B.ORDER.indexOf(a.s.tsh)-B.ORDER.indexOf(b.s.tsh))||(b.tec-a.tec));
function cell(dev,tec,bold){ if(!dev&&!tec) return ['–']; var ar=dev?tec/dev:null; var sp=B.mk(bold?'b':'span',ar==null?null:ar<AR_THR[0]?'bad':ar<BENCH_AR?'warn':'ok',tec+' ('+(ar==null?'—':Math.round(ar*100)+'%')+')'); sp.title='TecPro '+tec+' · device '+dev; return [sp]; }
var heads=['Store'].concat(days.map(d=>ABB[wdOf(pre+(d<10?'0':'')+d)]+' '+d),['MTD']);
var t=mkTbl(heads,1); t.wrap.style.maxHeight='620px';
var tot=days.map((d,k)=>[d3.sum(P,o=>o.v[k]?o.v[k][0]:0),d3.sum(P,o=>o.v[k]?o.v[k][1]:0)]);
t.body.append(row([['Total '+AREA()]].concat(tot.map(x=>cell(x[0],x[1],true)),[cell(d3.sum(tot,x=>x[0]),d3.sum(tot,x=>x[1]),true)]),'tot'));
P.forEach(o=>{ var s=o.s; t.body.append(row([[stCell(s,s.tsh+' · '+chOf(s.store))]].concat(days.map((d,k)=>cell(o.v[k]?o.v[k][0]:0,o.v[k]?o.v[k][1]:0)),[cell(d3.sum(o.v,x=>x[0]),o.tec,true)]))); });
el.append(B.mk('div','bv-tag','Isi sel: qty bolttech (AR%). AR% = bolttech ÷ device pada hari itu. Merah di bawah 15%, kuning 15–25%, hijau 25% ke atas. Arahkan kursor ke sel untuk melihat jumlah device.'),t.wrap); });

DW('dowchart',el=>{ var i=info(), w=i&&i.dow_w; if(!w){ el.replaceChildren(); return; } var wd=wdOf(i.cutoff);
hbars(el,HARI.map((n,k)=>({n:n,v:Number(w[k]),k:k})),{val:r=>r.v,label:r=>r.n+(r.k===wd?' ('+dfmt(i.cutoff)+')':''),color:r=>r.k===wd?C[0]:C[3],text:r=>'×'+r.v.toFixed(2).replace('.',','),src:'info',field:'dow_w',where:()=>''}); });

DW('hralert',el=>{ el.replaceChildren(); var sd=DD('stores'), ed=DD('ero'), i=info(); if(sd.status!=='ok'||ed.status!=='ok'||!i) return;
function pick(arr,min){ return arr.map(x=>({x:x,ex:expToday(x.a7)})).filter(o=>o.ex>=min&&Number(o.x.d0)<0.5*o.ex).sort((a,b)=>(b.ex-b.x.d0)-(a.ex-a.x.d0)).slice(0,12); }
function block(title,list,name){ var c=B.mk('div','bv-hral'); c.style.marginBottom='12px'; c.append(B.mk('b',null,title));
if(!list.length){ c.append(B.mk('div','bv-empty','Tidak ada penurunan tajam.')); el.append(c); return; }
var ul=B.mk('ul','bv-list'); list.forEach(o=>{ var li=B.mk('li'); var s=B.mk('span','s',name(o.x)); s.title=name(o.x); li.append(s,B.mk('span','v bad',(Number(o.x.d0)===0?'tidak jual':B.rp(o.x.d0))+' (biasanya '+B.rp(o.ex)+')')); ul.append(li); }); c.append(ul); el.append(c); }
var tg=HARI[wdOf(i.cutoff)]+', '+dfmt(i.cutoff);
block('Store turun tajam pada '+tg+' (penjualan di bawah 50% dari biasanya di hari '+HARI[wdOf(i.cutoff)]+')',pick(sd.data,500000),x=>x.store+' · '+x.tsh);
block('ERO turun tajam pada '+tg+' (penjualan di bawah 50% dari biasanya di hari '+HARI[wdOf(i.cutoff)]+')',pick(ed.data,300000),x=>x.ero+' · '+x.store); });

DW('tgrows',el=>{ var d=DD('tsh'), sd=DD('stores'), i=info(); el.replaceChildren(); if(d.status!=='ok'||sd.status!=='ok'||!i) return; var dl=Number(i.days_left)||1, pf=projF();
var _tr=d.data.filter(r=>r.level==='tsh').sort(ordTsh), _gs=terSplit(_tr), _tb=el.closest('table'), _nc=_tb&&_tb.tHead&&_tb.tHead.rows[0]?_tb.tHead.rows[0].cells.length:11;
(_gs?[].concat.apply([],_gs.map(g=>[{_h:g.label}].concat(g.rows))):_tr).forEach(r=>{ if(r._h){ el.append(terHead(r._h,_nc)); return; } var te=tshEst(r.tsh); if(te==null) te=Number(r.est_pct); var k=revTier(te);
var cells=[[r.tsh],[B.mk('span','bv-chip '+B.status(te),B.pct(te))],[k==null?'—':TIERS[k]]];
if(k==null||k>=3){ cells.push(['Tier tertinggi','opt'],['—'],['—','opt'],['—'],['—']); }
else { var thr=TIER_THR[k], need=thr*Number(r.target)-Number(r.mtd), perD=need/dl, rr=Number(r.a7)||0, ratio=rr?perD/rr:null;
var fe=ratio==null?'—':ratio<=1.05?'Terjangkau':ratio<=1.3?'Perlu dorongan':'Berat', fc=ratio==null?null:ratio<=1.05?'ok':ratio<=1.3?'warn':'bad';
var up=0; ['Erafone','iBox'].forEach(c=>{ var g=grp(r.tsh,c); if(g) up+=unitPay(INC.unit[c].tsh[k+1],g)-unitPay(INC.unit[c].tsh[k],g); });
sd.data.filter(s=>s.tsh===r.tsh).forEach(s=>{ up+=tierSL(s,k+1)-tierSL(s,k); }); up*=pf;
cells.push(['> '+B.pct(thr),'opt'],[need<=0?'tercapai':B.rp(need)],[need<=0?'—':B.rp(perD)+'/hari','opt'],[B.mk('span',fc,fe+(ratio==null?'':' ('+B.f0(ratio*100)+'% dari rata-rata 7 hr)'))],[B.rp(up)]); }
var arS=sd.data.filter(s=>s.tsh===r.tsh&&['Erafone','iBox','Xiaomi'].indexOf(chOf(s.store))>=0), D=d3.sum(arS,s=>Number(s.dev)), T=d3.sum(arS,s=>Number(s.tec)), av=D?T/D:null, a=arTier(av), n=a==null?0:a+1;
if(av==null||n>4) cells.push([av==null?'—':B.pct(av,1)+' (tier AR tertinggi)'],['—'],['—']);
else cells.push([B.pct(av,1)+' → '+B.pct(AR_THR[n])],['+'+B.f0(Math.max(1,needU(AR_THR[n],D,T)))+' unit'],[B.rp(INC.arTSH[n]-(a==null?0:INC.arTSH[a]))]);
el.append(row(cells)); });
if(!el.children.length) failRow(el,'Tidak ada TSH untuk filter ini.'); });

DW('argrows',el=>{ var sd=DD('stores'); el.replaceChildren(); if(sd.status!=='ok') return; var rows=[];
sd.data.forEach(s=>{ var c=chOf(s.store); if(!INC.arSL[c]) return; var D=Number(s.dev), T=Number(s.tec); if(D<10) return; var a=arTier(T/D), n=a==null?0:a+1, pay=INC.arSL[c], cur=a==null?0:pay[a];
while(n<=4&&pay[n]-cur<=0) n++; if(n>4) return; rows.push({s:s,c:c,ar:T/D,n:n,need:Math.max(1,needU(AR_THR[n],D,T)),up:pay[n]-cur}); });
rows.sort((a,b)=>a.need-b.need||b.up-a.up).slice(0,25).forEach(o=>{ var s=o.s;
el.append(row([[stCell(s,s.tsh+' · '+o.c)],[B.f0(s.dev),'opt'],[B.f0(s.tec),'opt'],[B.pct(o.ar,1)],['→ '+B.pct(AR_THR[o.n])],[B.mk('b',null,'+'+B.f0(o.need)+' unit')],[B.rp(o.up)]])); });
if(!el.children.length) failRow(el,'Tidak ada store yang dekat tier AR berikutnya.'); });

DW('eropot_old',el=>{ var ed=DD('ero'); el.replaceChildren(); if(ed.status!=='ok'||!ed.data) return; var all=ed.data, asp=d3.sum(all,e=>Number(e.tec_amt))/(d3.sum(all,e=>Number(e.tec))||1);
var rows=all.filter(e=>Number(e.dev)>=8).map(e=>{ var need=Math.ceil(BENCH_AR*Number(e.dev)-Number(e.tec)-1e-9), u=Number(e.tec)>0?Number(e.tec_amt)/Number(e.tec):asp; return {e:e,need:need,pot:need*u}; }).filter(o=>o.need>0).sort((a,b)=>b.pot-a.pot);
var sm=B.mk('div','bv-eronos-sum'), sp=B.mk('span','warn'); sp.append(B.mk('b',null,B.rp(d3.sum(rows,o=>o.pot))),document.createTextNode(' potensi dari '+rows.length+' ERO dengan AR di bawah '+B.pct(BENCH_AR)+' (min. 8 device)')); sm.append(sp); el.append(sm);
if(!rows.length){ el.append(B.mk('div','bv-empty','Semua ERO sudah di atas patokan AR.')); return; }
var t=mkTbl(['ERO','Store','Device','TecPro','AR','+Unit ke '+B.pct(BENCH_AR),'Potensi (Rp)'],2);
rows.slice(0,20).forEach(o=>{ var e=o.e; var tr=row([[e.ero],[e.store+' · '+e.tsh],[B.f0(e.dev)],[B.f0(e.tec)],[B.pct(Number(e.tec)/Number(e.dev),1)],['+'+B.f0(o.need)],[B.mk('b',null,B.rp(o.pot))]]); tr.children[1].style.textAlign='left'; t.body.append(tr); });
el.append(t.wrap); });

DW('dgrows',el=>{ var sd=DD('stores'), raw=_dd('stores'), i=info(); el.replaceChildren(); if(sd.status!=='ok'||raw.status!=='ok'||!raw.data||!i) return; var pf=projF(), peers={};
raw.data.forEach(x=>{ if(Number(x.target)>0){ var k=x.ter+'|'+chOf(x.store); (peers[k]=peers[k]||[]).push(x); } }); Object.keys(peers).forEach(k=>peers[k].sort((a,b)=>Number(b.est_pct)-Number(a.est_pct)));
sd.data.filter(s=>Number(s.target)>0&&Number(s.est_pct)<0.85).sort((a,b)=>(Number(b.target)-Number(b.est))-(Number(a.target)-Number(a.est))).slice(0,30).forEach(s=>{
var dev=Number(s.dev), tec=Number(s.tec), pd=Number(s.prev_dev), pt=Number(s.prev_tec), pv=Number(s.prev), mtd=Number(s.mtd), tr_=null, ar_=null, asp_=null, cause='Tidak ada pembanding bulan lalu', cc=null;
if(tec===0&&dev>0){ cause='Belum ada TecPro'; cc='bad'; }
else if(dev>0&&tec>0&&pd>0&&pt>0&&pv>0&&mtd>0){ tr_=dev*pf/pd-1; ar_=tec/dev-pt/pd; asp_=(mtd/tec)/(pv/pt)-1;
var cp=[['Traffic device turun',Math.log(dev*pf/pd)],['AR turun',Math.log((tec/dev)/(pt/pd))],['ASP turun',Math.log((mtd/tec)/(pv/pt))]].sort((a,b)=>a[1]-b[1]);
if(cp[0][1]<-0.03){ cause=cp[0][0]; cc='bad'; } else { cause='Run-rate naik, tapi target lebih tinggi'; cc='warn'; } }
var pr=peers[s.ter+'|'+chOf(s.store)]||[], pk=pr.findIndex(x=>x.store===s.store)+1;
el.append(row([[stCell(s,s.tsh+' · '+chOf(s.store))],[B.mk('span','bv-chip '+B.status(s.est_pct),B.pct(s.est_pct))],[B.rp(Number(s.target)-Number(s.est))],[dEl(tr_)],[ar_==null?'—':B.mk('span',ar_>=0?'ok':'bad',pp(ar_))],[dEl(asp_)],[B.mk('span',cc,cause)],[pk?'#'+pk+' dari '+pr.length:'—','opt']])); });
if(!el.children.length) failRow(el,'Tidak ada store di bawah 85% untuk filter ini.'); });

DW('dq',el=>{ el.replaceChildren(); var sd=DD('stores'), i=info(); if(sd.status!=='ok'||!i) return; var s=sd.data;
var a=s.filter(x=>Number(x.target)<=0&&Number(x.mtd)>0), b=s.filter(x=>Number(x.target)>0&&Number(x.mtd)<=0), c=s.filter(x=>Number(x.target)>0&&Number(x.dev)>0&&Number(x.tec)<=0), ul=B.mk('ul','bv-ins');
function item(bad,txt,names){ if(bad===false) return; var li=B.mk('li'), dd=B.mk('span','d',bad===null?'i':bad?'!':'✓'); dd.style.background=bad===null?'var(--k4)':bad?'var(--color-warn)':'var(--color-ok)'; var p=B.mk('span',null,txt);
if(names&&names.length) p.append(B.mk('br'),B.mk('small','bv-tag',names.slice(0,6).join(', ')+(names.length>6?' +'+(names.length-6)+' lainnya':''))); li.append(dd,p); ul.append(li); }
item(a.length>0,a.length+' store ada penjualan tapi target 0 (tidak ikut hitungan % ach)',a.map(x=>x.store));
item(b.length>0,b.length+' store bertarget tapi belum ada TecPro bulan ini',b.map(x=>x.store));
item(c.length>0,c.length+' store menjual device tapi TecPro masih 0',c.map(x=>x.store));
item(null,'Sumber: '+(i.source_file||'-')+'. Transaksi yang diposting susulan bisa menambah angka hari-hari sebelumnya, jadi angka tanggal '+dfmt(i.cutoff)+' bisa naik saat file berikutnya masuk.');
item(null,'Pembanding tahun lalu (YoY) memakai ringkasan bulanan HISTORICAL SALES B2C REG 4 (s/d Nov 2026): dibandingkan dengan bulan penuh tahun lalu, bukan MTD yang sama.');
el.append(ul); });

/* ===== YoY & tren bulanan (sumber: HISTORICAL SALES B2C REG 4, kategori Repair Contract, inc tax) ===== */
var BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function mKeys(){ var i=info(); if(!i) return []; var d=new Date(i.cutoff+'T00:00:00Z'), y=d.getUTCFullYear(), m=d.getUTCMonth()+1, k=[]; for(var j=1;j<=3;j++){ var mm=m-j, yy=y; if(mm<1){ mm+=12; yy--; } var s=(mm<10?'0':'')+mm; k.push([yy+'-'+s,(yy-1)+'-'+s]); } return k; }
function trendFor(rows){ var i=info(); if(!i||!i.trend) return {}; var set={}; rows.forEach(r=>{ if(r.level==='tsh') set[r.ter+'|'+r.tsh]=1; }); var m={}; i.trend.forEach(t=>{ if(t.tsh&&set[t.ter+'|'+t.tsh]){ var o=m[t.m]||(m[t.m]={v:0,tec:0,dev:0}); o.v+=t.value; o.tec+=t.tec; o.dev+=Number(t.dev)||0; } }); return m; }
function yoyOf(tm,keys){ var c=0,l=0; keys.forEach(k=>{ if(tm[k[0]]&&tm[k[1]]){ c+=tm[k[0]].v; l+=tm[k[1]].v; } }); return l?c/l-1:null; }

DW('yoyrows',el=>{ var d=DD('tsh'), i=info(); el.replaceChildren(); if(d.status!=='ok'||!i||!i.trend) return; var ks=mKeys();
terGroup(d.data.slice().sort(ordTsh)).forEach(r=>{ var ly=Number(r.ly), est=Number(r.est), tm=trendFor(r._sub?r._members:r.level==='total'?d.data:[r]), tot=r.level!=='tsh';
el.append(row([[tLbl(r)],[ly?B.rp(ly):'—'],[B.rp(r.mtd),'opt'],[B.rp(est),'opt'],[ly?B.rp(est-ly):'—'],[dEl(ly?est/ly-1:null)],[dEl(yoyOf(tm,ks.slice(0,1)))],[dEl(yoyOf(tm,ks))],[r.ytd?B.rp(r.ytd):'—','opt'],[r.ytd_ly?B.rp(r.ytd_ly):'—','opt'],[dEl(dl2(r.ytd,r.ytd_ly))]],tCls(r))); }); });

DW('yoystores',el=>{ var sd=DD('stores'); el.replaceChildren(); if(sd.status!=='ok') return; var all=sd.data, lf=all.filter(s=>Number(s.ly)>0), up=lf.filter(s=>Number(s.est)>=Number(s.ly)).length, nw=all.filter(s=>!(Number(s.ly)>0)&&Number(s.est)>0).length;
var sm=B.mk('div','bv-eronos-sum'), sp=B.mk('span','warn'); sp.append(B.mk('b',null,up+' naik / '+(lf.length-up)+' turun'),document.createTextNode(' dari '+lf.length+' store yang punya pembanding tahun lalu'+(nw?' · '+nw+' store baru/tanpa pembanding':''))); sm.append(sp); el.append(sm);
var t=mkTbl(['Store','TSH','Tahun lalu','Estimasi','Selisih','YoY','YTD 2027','YTD 2026','YTD YoY'],2);
all.filter(s=>Number(s.ytd_ly)>0).map(s=>({s:s,dl:Number(s.est)-Number(s.ly),yy:Number(s.ytd)/Number(s.ytd_ly)-1})).sort((a,b)=>a.yy-b.yy).slice(0,20).forEach(o=>{ var s=o.s; var tr=row([[s.store],[s.tsh],[B.rp(s.ly),'opt'],[B.rp(s.est)],[B.rp(o.dl)],[dEl(Number(s.est)/Number(s.ly)-1)],[B.rp(s.ytd),'opt'],[Number(s.ytd_ly)?B.rp(s.ytd_ly):'—','opt'],[dEl(dl2(s.ytd,s.ytd_ly))]]); tr.children[0].style.textAlign='left'; tr.children[1].style.textAlign='left'; t.body.append(tr); });
el.append(t.wrap); });

/* grafik garis 12 bulan: tahun lalu (abu) vs tahun ini (oranye), titik bulan berjalan putus-putus */
function yyChart(el,A,Bv,curM,cy,o){ var vals=A.concat(Bv).filter(v=>v!=null), mx=Math.max.apply(null,vals)*1.1||1; if(o.nice) mx=o.nice(mx); var W=Math.max(320,el.clientWidth||720),H=230,L=54,R=46,T=22,Bt=28, x=m=>L+(W-L-R)*m/11, y=v=>T+(H-T-Bt)*(1-v/mx);
var NS_='http://www.w3.org/2000/svg', svg=document.createElementNS(NS_,'svg'); svg.setAttribute('viewBox','0 0 '+W+' '+H); svg.setAttribute('width',W); svg.setAttribute('height',H); svg.style.display='block';
function mk(n,at,tx){ var e=document.createElementNS(NS_,n); for(var k in at) e.setAttribute(k,at[k]); if(tx!=null) e.textContent=tx; svg.append(e); return e; }
for(var g=0;g<=4;g++){ var gv=mx*g/4; mk('line',{x1:L,x2:W-R,y1:y(gv),y2:y(gv),stroke:'rgba(255,255,255,.08)'}); mk('text',{x:L-6,y:y(gv)+4,'text-anchor':'end','font-size':11,fill:'#98a2b3'},o.ax(gv)); }
BLN.forEach((n,m)=>mk('text',{x:x(m),y:H-12,'text-anchor':'middle','font-size':11,fill:'#98a2b3'},n));
function line(a,col){ var p=''; a.forEach((v,m)=>{ if(v==null) return; p+=(p?'L':'M')+x(m)+' '+y(v); }); mk('path',{d:p,fill:'none',stroke:col,'stroke-width':2.4}); a.forEach((v,m)=>{ if(v!=null) mk('circle',{cx:x(m),cy:y(v),r:3,fill:col}); }); }
line(A,'#8b93a7'); line(Bv.map((v,m)=>m<=curM-2?v:null),'#ff8c42');
if(Bv[curM-1]!=null){ var pm=Bv[curM-2]; if(pm!=null) mk('line',{x1:x(curM-2),y1:y(pm),x2:x(curM-1),y2:y(Bv[curM-1]),stroke:'#ff8c42','stroke-width':2.4,'stroke-dasharray':'5 4'}); mk('circle',{cx:x(curM-1),cy:y(Bv[curM-1]),r:5,fill:'none',stroke:'#ff8c42','stroke-width':2}); mk('text',{x:x(curM-1),y:y(Bv[curM-1])-10,'text-anchor':'middle','font-size':11,fill:'#ff8c42'},o.cur+' '+o.lbl(Bv[curM-1])); }
mk('circle',{cx:L+8,cy:6,r:4,fill:'#8b93a7'}); mk('text',{x:L+16,y:10,'font-size':11,fill:'#98a2b3'},String(cy-1));
mk('circle',{cx:L+66,cy:6,r:4,fill:'#ff8c42'}); mk('text',{x:L+74,y:10,'font-size':11,fill:'#98a2b3'},cy+' ('+o.leg+')');
el.append(svg); el.append(B.mk('small','bv-tag',o.cap)); }
function curInfo(i){ return {cy:Number(i.cutoff.slice(0,4)),curM:Number(i.cutoff.slice(5,7))}; }

DW('trendyoy',el=>{ var d=DD('tsh'), i=info(); el.replaceChildren(); if(d.status!=='ok'||!i||!i.trend) return; var tm=trendFor(d.data), c=curInfo(i), tot=d.data.filter(r=>r.level==='total').slice(-1)[0], estCur=tot?Number(tot.est):null;
function ser(y){ var a=[]; for(var m=1;m<=12;m++){ var k=y+'-'+(m<10?'0':'')+m, o=tm[k]; a.push(o?o.v/1e6:null); } return a; }
var A=ser(c.cy-1), Bv=ser(c.cy); Bv[c.curM-1]=estCur!=null?estCur/1e6:null;
yyChart(el,A,Bv,c.curM,c.cy,{ax:B.f0,lbl:B.f0,cur:'est',leg:'bulan berjalan = estimasi',cap:'Nilai TecPro inc tax, jt Rp, toko Region 4 yang aktif sekarang. Sumber: HISTORICAL SALES B2C REG 4 + data harian berjalan.'}); });

/* ===== AR% YoY (22/12): AR = unit TecPro ÷ unit device; riwayat bulanan HISTORICAL SALES B2C REG 4, bulan berjalan = AR MTD harian ===== */
function arOf(o){ return o&&o.dev?o.tec/o.dev:null; }
function arSum(tm,ks){ var t=0,d=0; ks.forEach(k=>{ var o=tm[k]; if(o&&o.dev){ t+=o.tec; d+=o.dev; } }); return d?t/d:null; }
function arMtd(r){ return Number(r.dev)?Number(r.tec)/Number(r.dev):null; }
DW('trendar',el=>{ var d=DD('tsh'), i=info(); el.replaceChildren(); if(d.status!=='ok'||!i||!i.trend) return; var tm=trendFor(d.data), c=curInfo(i), tot=d.data.filter(r=>r.level==='total').slice(-1)[0];
function ser(y){ var a=[]; for(var m=1;m<=12;m++){ var v=arOf(tm[y+'-'+(m<10?'0':'')+m]); a.push(v==null?null:v*100); } return a; }
var A=ser(c.cy-1), Bv=ser(c.cy), mt=tot?arMtd(tot):null; Bv[c.curM-1]=mt==null?null:mt*100;
yyChart(el,A,Bv,c.curM,c.cy,{nice:m=>Math.ceil(m/8)*8,ax:v=>B.f0(v)+'%',lbl:v=>B.pct(v/100,1),cur:'MTD',leg:'bulan berjalan = AR MTD',cap:'AR% = unit TecPro ÷ unit device, toko Region 4 yang aktif sekarang. Riwayat: HISTORICAL SALES B2C REG 4 (device = HP/iPhone, tablet/iPad, laptop/MacBook, TV, Apple/Galaxy Watch); bulan berjalan: AR MTD harian.'}); });

DW('aryoy',el=>{ var d=DD('tsh'), i=info(); el.replaceChildren(); if(d.status!=='ok'||!i||!i.trend) return; var ks=mKeys(), c=curInfo(i), z=m=>(m<10?'0':'')+m, bl=m=>BLN[m-1];
var lyCur=(c.cy-1)+'-'+z(c.curM), pm=ks[0], p3=ks.map(k=>k[0]), p3l=ks.map(k=>k[1]), fr=Math.min(1,Number(i.day)/Number(i.days_in_month||30));
var yC=[],yL=[]; for(var m=1;m<c.curM;m++){ yC.push(c.cy+'-'+z(m)); yL.push((c.cy-1)+'-'+z(m)); }
var m3=bl(Number(p3[2].slice(5)))+'–'+bl(Number(p3[0].slice(5)));
var hd=[['TSH'],[bl(c.curM)+' '+(c.cy-1)],['MTD '+bl(c.curM)+' '+c.cy],['YoY bulan ini'],[bl(Number(pm[0].slice(5)))+' '+(c.cy-1),'opt'],[bl(Number(pm[0].slice(5)))+' '+c.cy,'opt'],['YoY bulan lalu'],[m3+' '+(c.cy-1),'opt'],[m3+' '+c.cy,'opt'],['YoY 3 bulan'],['YTD '+(c.cy-1),'opt'],['YTD '+c.cy,'opt'],['YoY YTD']];
var t=mkTbl(hd.map(h=>h[0]),1); Array.from(t.wrap.querySelectorAll('th')).forEach((th,k)=>{ if(hd[k][1]) th.className=hd[k][1]; });
function dpp(a,b){ return a==null||b==null?'—':B.mk('span',a-b>=0?'ok':'bad',pp(a-b)); }
function P(v){ return v==null?'—':B.pct(v,1); }
var data=d.data.slice().sort(ordTsh);
terGroup(data).forEach(r=>{ var tm=trendFor(r._sub?r._members:r.level==='total'?d.data:[r]);
var aL=arOf(tm[lyCur]), aC=arMtd(r), bL=arOf(tm[pm[1]]), bC=arOf(tm[pm[0]]), cL=arSum(tm,p3l), cC=arSum(tm,p3);
var lc=tm[lyCur]||{tec:0,dev:0}, yt=0,yd=0,lt=lc.tec*fr,ld=lc.dev*fr; yC.forEach(k=>{ var o=tm[k]; if(o){ yt+=o.tec; yd+=o.dev; } }); yL.forEach(k=>{ var o=tm[k]; if(o){ lt+=o.tec; ld+=o.dev; } });
yt+=Number(r.tec)||0; yd+=Number(r.dev)||0; var eC=yd?yt/yd:null, eL=ld?lt/ld:null;
t.body.append(row([[tLbl(r)],[P(aL)],[aC==null?'—':B.mk('b',null,B.pct(aC,1))],[dpp(aC,aL)],[P(bL),'opt'],[P(bC),'opt'],[dpp(bC,bL)],[P(cL),'opt'],[P(cC),'opt'],[dpp(cC,cL)],[P(eL),'opt'],[P(eC),'opt'],[dpp(eC,eL)]],tCls(r))); });
Array.from(t.body.querySelectorAll('tr')).forEach(tr=>{ tr.children[0].style.textAlign='left'; });
el.append(t.wrap); el.append(B.mk('small','bv-tag','YoY dalam pp (poin persen) = AR tahun ini − AR tahun lalu. Bulan ini: AR MTD s/d tanggal data vs AR '+bl(c.curM)+' '+(c.cy-1)+' sebulan penuh. 3 bulan = total TecPro ÷ total device '+m3+'. YTD '+c.cy+' = riwayat Jan–'+bl(c.curM-1)+' + MTD; YTD '+(c.cy-1)+' = Jan–'+bl(c.curM-1)+' + '+bl(c.curM)+' dipro-rata hari berjalan.')); });

/* ===== AR L3M (3 bulan penuh terakhir; TecPro ÷ device dari riwayat bulanan) ===== */
DW('arl3m',el=>{ var d=DD('tsh'), i=info(); el.replaceChildren(); if(d.status!=='ok'||!i||!i.trend) return; var ks=mKeys().map(k=>k[0]).reverse();
var t=mkTbl(['TSH'].concat(ks.map(k=>'AR '+BLN[Number(k.slice(5))-1]),['AR L3M','AR MTD bulan ini','MTD vs L3M','TecPro L3M','Device L3M']),1);
terGroup(d.data.slice().sort(ordTsh)).forEach(r=>{ var tm=trendFor(r._sub?r._members:r.level==='total'?d.data:[r]), tot=r.level!=='tsh', l3=Number(r.l3m_dev)?Number(r.l3m_tec)/Number(r.l3m_dev):null, mt=Number(r.dev)?Number(r.ar):null;
var cells=[[tLbl(r)]]; ks.forEach(k=>{ var o=tm[k]; cells.push([o&&o.dev?B.pct(o.tec/o.dev,1):'—']); });
cells.push([l3==null?'—':B.mk('b',null,B.pct(l3,1))],[mt==null?'—':B.pct(mt,1)],[l3==null||mt==null?'—':B.mk('span',mt-l3>=0?'ok':'bad',pp(mt-l3))],[B.f0(r.l3m_tec),'opt'],[B.f0(r.l3m_dev),'opt']);
t.body.append(row(cells,tCls(r))); });
el.append(t.wrap); });

/* ===== Refund, daftar aksi, heatmap, pareto, target realistis, ramp-up, konsistensi ERO (15/12) ===== */
function needU(q,D,T){ return Math.max(0,Math.ceil((q*D-T)/(1-q)-1e-9)); } /* tiap bolttech ikut 1 device baru: (T+x)/(D+x) >= q */
function subH(txt){ var d=B.mk('b',null,txt); d.style.cssText='display:block;margin:16px 0 6px'; return d; }
function pp1(v){ return String((Math.round(Math.abs(v)*1000)/10).toFixed(1)).replace('.',',')+' pp'; }
function rfCls(r){ return r==null?null:r>=0.05?'bad':r>=0.025?'warn':null; }

DW('rfsec',el=>{ var td=DD('tsh'), sd=DD('stores'), ed=DD('ero'), i=info(); el.replaceChildren(); if(td.status!=='ok'||sd.status!=='ok'||ed.status!=='ok'||!i) return;
var T=td.data.find(x=>x.tsh===TOTK); if(!T) return; var q=Number(T.rf_q)||0, a=Number(T.rf_a)||0, tec=Number(T.tec)||0, dev=Number(T.dev)||0, rate=q+tec>0?q/(q+tec):null, ar=dev?tec/dev:null, arNo=dev?(tec+q)/dev:null;
var sm=B.mk('div','bv-eronos-sum'); function chip(cls,b,t){ var s=B.mk('span',cls); s.append(B.mk('b',null,b),document.createTextNode(' '+t)); sm.append(s); }
chip(q?'bad':'ok',B.f0(q)+' unit','refund TecPro bulan ini ('+B.rp(a)+')');
chip(rfCls(rate)||'ok',rate==null?'—':B.pct(rate,1),'refund rate (dari '+B.f0(q+tec)+' unit TecPro kotor)');
if(ar!=null) chip('warn','−'+pp1(arNo-ar),'AR akibat refund: '+B.pct(ar,1)+' sekarang, '+B.pct(arNo,1)+' bila tanpa refund');
el.append(sm);
var t1=mkTbl(['TSH','Refund (unit)','Nilai refund','TecPro kotor (unit)','Refund rate','AR sekarang','AR tanpa refund'],1);
terGroup(td.data.slice().sort(ordTsh)).forEach(r=>{ var rq=Number(r.rf_q)||0, tc=Number(r.tec)||0, dv=Number(r.dev)||0, rt=rq+tc>0?rq/(rq+tc):null;
t1.body.append(row([[tLbl(r)],[B.f0(rq)],[B.rp(r.rf_a)],[B.f0(rq+tc),'opt'],[rt==null?'—':B.mk('span',rfCls(rt),B.pct(rt,1))],[dv?B.pct(tc/dv,1):'—'],[dv?B.pct((tc+rq)/dv,1):'—']],tCls(r))); });
el.append(t1.wrap);
var rs=sd.data.filter(s=>Number(s.rf_q)>0).sort((x,y)=>Number(y.rf_q)-Number(x.rf_q)||Number(y.rf_a)-Number(x.rf_a));
el.append(subH('Store dengan refund TecPro ('+rs.length+' store · 15 teratas)'));
if(!rs.length) el.append(B.mk('div','bv-empty','Tidak ada refund TecPro.')); else { var t2=mkTbl(['Store','Refund (unit)','Nilai refund','TecPro kotor','Refund rate','AR sekarang','AR tanpa refund'],1);
rs.slice(0,15).forEach(s=>{ var rq=Number(s.rf_q), tc=Number(s.tec), dv=Number(s.dev), rt=rq/(rq+tc||1);
t2.body.append(row([[stCell(s,s.tsh+' · '+chOf(s.store))],[B.f0(rq)],[B.rp(s.rf_a)],[B.f0(rq+tc),'opt'],[B.mk('span',rfCls(rt),B.pct(rt,1))],[dv?B.pct(tc/dv,1):'—'],[dv?B.pct((tc+rq)/dv,1):'—']])); }); el.append(t2.wrap); }
var re=ed.data.filter(e=>Number(e.rf_q)>0).sort((x,y)=>Number(y.rf_q)-Number(x.rf_q)||Number(y.rf_a)-Number(x.rf_a));
el.append(subH('ERO dengan refund TecPro ('+re.length+' ERO · 15 teratas)'));
if(!re.length) el.append(B.mk('div','bv-empty','Tidak ada refund TecPro.')); else { var t3=mkTbl(['ERO','Store','Refund (unit)','Nilai refund','TecPro kotor','Refund rate'],2);
re.slice(0,15).forEach(e=>{ var rq=Number(e.rf_q), tc=Number(e.tec), rt=rq/(rq+tc||1); var tr=row([[e.ero],[e.store+' · '+e.tsh],[B.f0(rq)],[B.rp(e.rf_a)],[B.f0(rq+tc),'opt'],[B.mk('span',rfCls(rt),B.pct(rt,1))]]); tr.children[1].style.textAlign='left'; t3.body.append(tr); }); el.append(t3.wrap); }
el.append(B.mk('div','bv-tag','Refund = nomor POS berawalan R (RX, RS, RE, RM, RF dan seterusnya) dengan qty TecPro negatif. Refund selalu mengembalikan seluruh nilai POS, lalu transaksi diposting ulang tanpa bolttech, jadi device tetap terhitung terjual dan AR turun. MTD dan AR di dashboard sudah net refund. Refund rate = unit refund ÷ (TecPro net + unit refund). Merah di atas 5%, kuning di atas 2,5%.')); });

/* ---- Daftar aksi per TSH: store turun tajam, store dekat tier AR, ERO diam; urut potensi Rp terbesar ---- */
DW('aksi',el=>{ var sd=DD('stores'), ed=DD('ero'), tr=tshRows(), i=info(); el.replaceChildren(); if(sd.status!=='ok'||ed.status!=='ok'||!tr||!i) return; var day=Number(i.day);
var tg=HARI[wdOf(i.cutoff)]+' '+dfmt(i.cutoff);
var grid=B.mk('div'); grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:var(--cds-gap-md)'; el.append(grid);
tr.forEach(t=>{ var it=[];
sd.data.filter(s=>s.tsh===t.tsh&&s.ter===t.ter).forEach(s=>{ var ex=expToday(s.a7); if(ex>=500000&&Number(s.d0)<0.5*ex) it.push({k:'Store turun',c:'bad',pot:ex-Number(s.d0),unit:'',txt:s.store+': '+(Number(s.d0)===0?'tidak jual':B.rp(s.d0))+' (biasanya '+B.rp(ex)+')'});
var c=chOf(s.store), D=Number(s.dev), T=Number(s.tec); if(INC.arSL[c]&&D>=10){ var a=arTier(T/D), n=a==null?0:a+1, pay=INC.arSL[c], cur=a==null?0:pay[a]; while(n<=4&&pay[n]-cur<=0) n++;
if(n<=4){ var need=Math.max(1,needU(AR_THR[n],D,T)); if(need<=5) it.push({k:'Tier AR',c:'warn',pot:pay[n]-cur,unit:' insentif',txt:s.store+': +'+need+' unit TecPro naik ke AR '+B.pct(AR_THR[n])+' (sekarang '+B.pct(T/D,1)+')'}); } } });
var never=0; ed.data.filter(e=>e.tsh===t.tsh&&e.ter===t.ter).forEach(e=>{ var sold=Number(e.tec)>0&&e.last_sale, ds=sold?Number(e.days_since):day, ex=expToday(e.a7);
if(ds>=3){ var perDay=Number(e.tec_amt)>0?Number(e.tec_amt)/day:0; if(!sold) never++; if(perDay>0) it.push({k:'ERO diam',c:'warn',pot:perDay*ds,unit:'',txt:e.ero+' ('+e.store+'): '+(sold?'belum jual '+ds+' hari':'belum jual sejak awal bulan')}); }
else if(ex>=300000&&Number(e.d0)<0.5*ex) it.push({k:'ERO turun',c:'bad',pot:ex-Number(e.d0),unit:'',txt:e.ero+' ('+e.store+'): '+(Number(e.d0)===0?'tidak jual':B.rp(e.d0))+' (biasanya '+B.rp(ex)+')'}); });
it.sort((x,y)=>y.pot-x.pot); var card=B.mk('div','bv-card'); var h=B.mk('h2',null,t.tsh); h.append(B.mk('small',null,it.length+' aksi · '+tg)); card.append(h);
if(!it.length) card.append(B.mk('div','bv-empty','Tidak ada aksi mendesak.')); else { var ul=B.mk('ul','bv-list');
it.slice(0,8).forEach(o=>{ var li=B.mk('li'), s=B.mk('span','s'); s.style.whiteSpace='normal'; s.append(B.mk('b',o.c,o.k+' '),document.createTextNode(o.txt)); s.title=o.txt; li.append(s,B.mk('span','v',B.rp(o.pot)+o.unit)); ul.append(li); }); card.append(ul);
if(it.length>8) card.append(B.mk('div','bv-tag','+'+(it.length-8)+' aksi lain dengan potensi lebih kecil')); }
if(never) card.append(B.mk('div','bv-tag',never+' ERO belum pernah jual TecPro bulan ini (tidak ada nilai untuk diperkirakan, lihat daftar ERO belum jual).')); grid.append(card); });
el.append(B.mk('div','bv-tag','Potensi: store/ERO turun = selisih dari penjualan biasa hari itu; ERO diam = rata-rata harian ERO bulan ini × hari diam; Tier AR = tambahan insentif Store Leader bila naik tier (bukan nilai penjualan).')); });

/* ---- Heatmap tanggal × store: qty TecPro per hari ---- */
DW('hrheat',el=>{ var sd=DD('stores'), i=info(); el.replaceChildren(); if(sd.status!=='ok'||!i) return; var rows=sd.data.filter(s=>typeof s.dd==='string'&&s.dd); if(!rows.length) return;
var n=Number(i.day), pre=i.cutoff.slice(0,8), ABB=['Sen','Sel','Rab','Kam','Jum','Sab','Min'], days=[]; for(var d=1;d<=n;d++) days.push(d);
var P=rows.map(s=>({s:s,v:s.dd.split(';').map(x=>Number(x.split('/')[1])||0)})); P.forEach(o=>{ o.tot=d3.sum(o.v); });
P.sort((a,b)=>(B.ORDER.indexOf(a.s.tsh)-B.ORDER.indexOf(b.s.tsh))||(b.tot-a.tot));
var all=[].concat(...P.map(o=>o.v)).filter(v=>v>0).sort(d3.ascending), mx=all.length?d3.quantile(all,0.95):1;
var t=mkTbl(['Store'].concat(days.map(d=>ABB[wdOf(pre+(d<10?'0':'')+d)]+' '+d),['MTD']),1); t.wrap.style.maxHeight='620px';
P.forEach(o=>{ var s=o.s, z=o.v.filter(v=>v<=0).length; var tr=row([[stCell(s,s.tsh+' · '+chOf(s.store)+(z?' · '+z+' hari kosong':''))]].concat(o.v.map(v=>[v>0?String(v):'·']),[[B.mk('b',null,String(o.tot))]]));
o.v.forEach((v,k)=>{ var td=tr.children[k+1]; td.style.textAlign='center'; td.style.background=v>0?'rgba(255,140,66,'+(0.1+0.8*Math.min(1,v/mx)).toFixed(2)+')':'rgba(255,138,128,.12)'; td.title='TecPro '+v+' · '+dfmt(pre+(days[k]<10?'0':'')+days[k]); }); t.body.append(tr); });
el.append(B.mk('div','bv-tag','Angka = qty TecPro per hari; makin pekat oranye makin banyak. Sel merah muda dengan titik = hari tanpa TecPro (bolong). Kolom Sab dan Min untuk melihat pola akhir pekan.'),t.wrap); });

/* ---- Pareto: konsentrasi MTD ---- */
function pareto(vals){ var a=vals.filter(v=>v>0).sort((x,y)=>y-x), tot=d3.sum(a); if(!tot) return null; var k=Math.max(1,Math.ceil(a.length*0.2)), sm=a.filter(v=>v/tot<0.02); return {n:a.length,k:k,share:d3.sum(a.slice(0,k))/tot,small:sm.length,smallShare:d3.sum(sm)/tot}; }
DW('pareto',el=>{ var sd=DD('stores'), ed=DD('ero'), tr=tshRows(); el.replaceChildren(); if(sd.status!=='ok'||ed.status!=='ok'||!tr) return;
var ps=pareto(sd.data.map(s=>Number(s.mtd))), pe=pareto(ed.data.map(e=>Number(e.tec_amt))); var sm=B.mk('div','bv-eronos-sum'); function chip(cls,b,t){ var s=B.mk('span',cls); s.append(B.mk('b',null,b),document.createTextNode(' '+t)); sm.append(s); }
if(ps){ chip('warn',B.pct(ps.share,0),'MTD datang dari 20% store teratas ('+ps.k+' dari '+ps.n+' store)'); chip(ps.small?'bad':'ok',String(ps.small),'store menyumbang <2% MTD masing-masing (total '+B.pct(ps.smallShare,1)+')'); }
if(pe){ chip('warn',B.pct(pe.share,0),'MTD datang dari 20% ERO teratas ('+pe.k+' dari '+pe.n+' ERO)'); chip(pe.small?'bad':'ok',String(pe.small),'ERO menyumbang <2% MTD masing-masing (total '+B.pct(pe.smallShare,1)+')'); }
el.append(sm);
var t=mkTbl(['TSH','Store (jual)','20% store teratas = % MTD','Store <2% MTD','ERO (jual)','20% ERO teratas = % MTD','ERO <2% MTD'],1);
tr.forEach(r=>{ var a=pareto(sd.data.filter(s=>s.tsh===r.tsh&&s.ter===r.ter).map(s=>Number(s.mtd))), b=pareto(ed.data.filter(e=>e.tsh===r.tsh&&e.ter===r.ter).map(e=>Number(e.tec_amt)));
t.body.append(row([[r.tsh],[a?String(a.n):'—'],[a?B.pct(a.share,0):'—'],[a?String(a.small):'—'],[b?String(b.n):'—'],[b?B.pct(b.share,0):'—'],[b?String(b.small):'—']])); });
el.append(t.wrap,B.mk('div','bv-tag','Ringkasan di atas dihitung untuk area terpilih; tabel dihitung per TSH terhadap MTD TSH itu sendiri. Semakin tinggi persentase 20% teratas, semakin bergantung pada sedikit store/ERO; pembinaan paling berdampak ada di store dan ERO yang menyumbang kecil tetapi punya device banyak.')); });

/* ---- Target realistis? ---- */
DW('tgreal',el=>{ var sd=DD('stores'), i=info(); el.replaceChildren(); if(sd.status!=='ok'||!i) return; var dl=Number(i.days_left)||0;
var rows=sd.data.filter(s=>Number(s.target)>0).map(s=>{ var rr=Number(s.mtd)+Number(s.a7)*dl, ly=Number(s.ly), cap=Math.max(rr,ly); return {s:s,rr:rr,ly:ly,cap:cap,r:cap>0?Number(s.target)/cap:null}; });
var hi=rows.filter(o=>o.r!=null&&o.r>1.25), red=rows.filter(o=>Number(o.s.est_pct)<0.85), redHi=red.filter(o=>o.r!=null&&o.r>1.25);
var sm=B.mk('div','bv-eronos-sum'); function chip(cls,b,t){ var s=B.mk('span',cls); s.append(B.mk('b',null,b),document.createTextNode(' '+t)); sm.append(s); }
chip('warn',String(hi.length),'dari '+rows.length+' store bertarget >25% di atas kemampuan (lebih tinggi dari run-rate 7 hari dan bulan sama tahun lalu)');
chip(redHi.length?'bad':'ok',String(redHi.length),'dari '+red.length+' store estimasi merah (<85%) memang karena targetnya terlalu tinggi'); el.append(sm);
var t=mkTbl(['Store','% Est','Target','Run-rate 7 hari (proyeksi akhir bulan)','Bulan sama thn lalu','Target ÷ kemampuan','Catatan'],1); t.wrap.style.maxHeight='460px';
hi.sort((a,b)=>(Number(b.s.target)-b.cap)-(Number(a.s.target)-a.cap)).slice(0,25).forEach(o=>{ var s=o.s, e=Number(s.est_pct);
t.body.append(row([[stCell(s,s.tsh+' · '+chOf(s.store))],[B.mk('span','bv-chip '+B.status(e),B.pct(e))],[B.rp(s.target)],[B.rp(o.rr)],[o.ly?B.rp(o.ly):'—','opt'],[B.mk('b',o.r>1.6?'bad':'warn','×'+o.r.toFixed(2).replace('.',','))],[e<0.85?B.mk('span','warn','Merah karena target tinggi'):'—']])); });
if(!hi.length) el.append(B.mk('div','bv-empty','Tidak ada store dengan target jauh di atas kemampuan.')); else el.append(t.wrap);
el.append(B.mk('div','bv-tag','Kemampuan = nilai terbesar antara proyeksi run-rate 7 hari (MTD + rata-rata 7 hari terakhir × sisa hari) dan penjualan bulan sama tahun lalu. Tanda ×1,60 berarti target 60% di atas kemampuan itu. Gunakan sebagai bahan diskusi target, bukan pembenaran.')); });

/* ---- Ramp-up store baru (tanpa riwayat tahun lalu / bulan lalu) ---- */
DW('rampup',el=>{ var sd=DD('stores'), raw=_dd('stores'), i=info(); el.replaceChildren(); if(sd.status!=='ok'||raw.status!=='ok'||!raw.data||!i) return; var day=Number(i.day);
var isNew=s=>!(Number(s.ly)>0)&&!(Number(s.prev)>0)&&(Number(s.mtd)>0||Number(s.target)>0), peer={};
raw.data.filter(s=>!isNew(s)&&Number(s.dev)>=20).forEach(s=>{ var c=chOf(s.store), o=peer[c]||(peer[c]={mtd:0,dev:0,tec:0,n:0}); o.mtd+=Number(s.mtd); o.dev+=Number(s.dev); o.tec+=Number(s.tec); o.n++; });
var nw=sd.data.filter(isNew).sort((a,b)=>Number(b.mtd)-Number(a.mtd));
if(!nw.length){ el.append(B.mk('div','bv-empty','Tidak ada store baru pada filter ini.')); return; }
var t=mkTbl(['Store','Hari ada TecPro','MTD','MTD vs rata-rata store sejenis','AR','AR sejenis','Selisih AR','Tren (7 hari vs rata-rata MTD)'],1);
nw.forEach(s=>{ var c=chOf(s.store), p=peer[c], v=(s.dd||'').split(';').map(x=>Number(x.split('/')[1])||0), act=v.filter(x=>x>0).length, avg=Number(s.mtd)/day, tr_=avg>0?Number(s.a7)/avg-1:null, ar=Number(s.dev)?Number(s.tec)/Number(s.dev):null, pa=p&&p.dev?p.tec/p.dev:null, pm=p&&p.n?p.mtd/p.n:null;
t.body.append(row([[stCell(s,s.tsh+' · '+c)],[act+' dari '+day],[B.rp(s.mtd)],[pm?B.mk('span',Number(s.mtd)>=pm?'ok':'warn',B.pct(Number(s.mtd)/pm,0)):'—'],[ar==null?'—':B.pct(ar,1)],[pa==null?'—':B.pct(pa,1)],[ar==null||pa==null?'—':B.mk('span',ar-pa>=0?'ok':'bad',(ar-pa>=0?'+':'−')+pp1(ar-pa))],[dEl(tr_)]])); });
el.append(B.mk('div','bv-tag',nw.length+' store tanpa riwayat tahun lalu maupun bulan lalu. Pembanding = rata-rata MTD dan AR store lama dengan channel sama (device minimal 20). Tren = rata-rata harian 7 hari terakhir dibanding rata-rata harian sejak tanggal 1.'),t.wrap); });

/* ---- Konsistensi ERO ---- */
var ecSel='Stabil';
DW('eroconsist',function ec(el){ var ed=DD('ero'), i=info(); el.replaceChildren(); if(ed.status!=='ok'||!i) return; var day=Number(i.day), BL='▁▂▃▄▅▆▇█';
var rows=ed.data.filter(e=>Number(e.tec)>=3&&typeof e.dd==='string'&&e.dd).map(e=>{ var v=e.dd.split(';').map(x=>Math.max(0,Number(x)||0)), pos=d3.sum(v), act=v.filter(x=>x>0).length, mxd=d3.max(v)||0, ms=pos?mxd/pos:0, mxv=mxd||1;
var pat=act/day>=0.4&&ms<=0.4?'Stabil':(ms>=0.5&&Number(e.tec)>=4?'Sekali meledak':'Biasa'); return {e:e,v:v,act:act,ms:ms,pat:pat,stab:act/day*(1-ms),spark:v.map(x=>x>0?BL[Math.min(7,Math.ceil(x/mxv*8)-1)]:'·').join('')}; });
var cnt={Stabil:0,'Sekali meledak':0,Biasa:0}; rows.forEach(o=>cnt[o.pat]++);
var sm=B.mk('div','bv-eronos-sum'); function chip(cls,b,t){ var s=B.mk('span',cls); s.append(B.mk('b',null,b),document.createTextNode(' '+t)); sm.append(s); }
chip('ok',String(cnt.Stabil),'ERO stabil (jual di ≥40% hari, tidak ada hari yang >40% total)'); chip('bad',String(cnt['Sekali meledak']),'ERO sekali meledak (satu hari ≥50% total TecPro)'); chip('warn',String(cnt.Biasa),'ERO pola biasa'); el.append(sm);
['Stabil','Sekali meledak','Biasa'].forEach((k,n)=>{ var c=sm.children[n]; c.style.cursor='pointer'; c.title='Klik untuk menampilkan ERO pola '+k; if(k===ecSel){ c.style.outline='2px solid currentColor'; c.style.outlineOffset='2px'; } c.onclick=()=>{ ecSel=k; ec(el); }; });
var top=rows.filter(o=>o.pat===ecSel).sort((a,b)=>b.stab-a.stab||Number(b.e.tec)-Number(a.e.tec));
var t=mkTbl(['ERO','Store','AR','TecPro','Hari jual','Hari terbaik = % total','Pola harian (tgl 1 → terakhir)','Pola'],2); t.wrap.style.maxHeight='460px';
top.forEach(o=>{ var e=o.e, tr=row([[e.ero],[e.store+' · '+e.tsh],[B.pct(Number(e.ar),1)],[B.f0(e.tec)],[o.act+' dari '+day+' ('+B.pct(o.act/day,0)+')'],[B.pct(o.ms,0)],[B.mk('span',null,o.spark)],[B.mk('b',o.pat==='Stabil'?'ok':o.pat==='Biasa'?'warn':'bad',o.pat)]]); tr.children[1].style.textAlign='left'; tr.children[6].style.fontFamily='monospace'; tr.children[6].style.letterSpacing='1px'; t.body.append(tr); });
el.append(subH('ERO pola '+ecSel+': '+top.length+' ERO, urut paling stabil (hari jual terbanyak, tanpa satu hari yang dominan)'),t.wrap,B.mk('div','bv-tag','Tinggi batang = qty TecPro hari itu, relatif terhadap hari terbaik ERO sendiri; titik = tidak ada penjualan. ERO sekali meledak AR-nya tinggi karena satu hari saja, jadi perlu dilihat apakah bisa diulang. Dihitung untuk ERO dengan minimal 3 unit TecPro.')); });

/* ---- Potensi AR per ERO: tiap bolttech baru ikut 1 device baru; harga pakai ASP store (bukan 1-3 unit ERO sendiri) ---- */
DW('eropot',el=>{ var ed=DD('ero'), sd=DD('stores'); el.replaceChildren(); if(ed.status!=='ok'||!ed.data||sd.status!=='ok') return; var all=ed.data, asp=d3.sum(all,e=>Number(e.tec_amt))/(d3.sum(all,e=>Number(e.tec))||1), sa={};
sd.data.forEach(s=>{ sa[s.store]=Number(s.tec)>=5?Number(s.mtd)/Number(s.tec):asp; });
var rows=all.filter(e=>Number(e.dev)>=8).map(e=>{ var need=needU(BENCH_AR,Number(e.dev),Number(e.tec)), u=sa[e.store]||asp; return {e:e,need:need,u:u,pot:need*u}; }).filter(o=>o.need>0&&o.need<=Math.max(8,0.5*Number(o.e.dev))).sort((a,b)=>b.pot-a.pot);
var sm=B.mk('div','bv-eronos-sum'), sp=B.mk('span','warn'); sp.append(B.mk('b',null,B.rp(d3.sum(rows,o=>o.pot))),document.createTextNode(' nilai TecPro bila semua ERO ini mencapai AR '+B.pct(BENCH_AR)+' ('+rows.length+' ERO, min. 8 device) · bukan insentif ERO')); sm.append(sp); el.append(sm);
if(!rows.length){ el.append(B.mk('div','bv-empty','Semua ERO sudah di atas patokan AR.')); return; }
var t=mkTbl(['ERO','Store','Device','TecPro','AR','+Unit ke '+B.pct(BENCH_AR),'Harga rata-rata store','Potensi nilai TecPro'],2);
rows.slice(0,20).forEach(o=>{ var e=o.e; var tr=row([[e.ero],[e.store+' · '+e.tsh],[B.f0(e.dev)],[B.f0(e.tec)],[B.pct(Number(e.tec)/Number(e.dev),1)],['+'+B.f0(o.need)],[B.rp(o.u),'opt'],[B.mk('b',null,B.rp(o.pot))]]); tr.children[1].style.textAlign='left'; t.body.append(tr); });
el.append(t.wrap,B.mk('div','bv-tag','Unit tambahan memperhitungkan bahwa setiap bolttech baru ikut membawa 1 device: unit = (25% × device − TecPro) ÷ 0,75. Harga = rata-rata nilai TecPro per unit di store itu (area jika store <5 unit), bukan harga ERO dari 1–3 unit. ERO yang butuh lebih dari 8 unit (atau >50% dari device-nya) tidak ditampilkan karena tidak realistis dikejar sebulan.')); });

/* ===== Analisis 1-8 (15/12 malam): proyeksi insentif, simulator, AR per hari, mix & ASP, kuadran, kategori device, ERO baru/hilang, daftar refund ===== */
function pj(v){ if(typeof v==='string'){ try{ return JSON.parse(v); }catch(e){ return []; } } return v||[]; }
var UI={iBox:{sl:[[3150,13000,0],[5600,17900,0],[6700,26900,0],[9000,35900,0]],tsh:[[2700,11500,0],[4800,15400,0],[5700,23000,0],[7700,30800,0]]},
Erafone:{sl:[[3000,6150,10500],[3800,7200,13500],[6000,11200,17600],[6400,12000,19500]],tsh:[[2600,5200,9000],[3200,6100,11700],[5200,9600,15000],[5400,10313,16700]]}};
var ARSL2={Erafone:[500000,750000,1000000,1250000,1500000],iBox:[0,750000,1000000,1250000,1500000]}, ARTSH2=[1000000,1200000,1500000,2200000,3000000], TIERL=['1–60%','60–85%','85–100%','>100%'], TIERT=[0.6,0.85,1];
function tierOf(a){ return a<0.01?null:a<=0.6?0:a<=0.85?1:a<=1?2:3; }
function arT2(a){ return a<0.15?null:a<0.2?0:a<0.25?1:a<0.3?2:a<0.35?3:4; }
function payU(r,o){ return (Number(o.m12)||0)*r[0]+(Number(o.m24)||0)*r[1]+(Number(o.m36)||0)*r[2]; }
function sumF(a,k){ return d3.sum(a,x=>Number(x[k])||0); }
function chipRow(el){ var sm=B.mk('div','bv-eronos-sum'); el.append(sm); return function(cls,b,t){ var s=B.mk('span',cls); s.append(B.mk('b',null,b),document.createTextNode(' '+t)); sm.append(s); return s; }; }

/* 1. Proyeksi insentif akhir bulan + syarat naik tier */
DW('insproj_old',el=>{ var sd=DD('stores'), td=DD('tsh'), i=info(); el.replaceChildren(); if(sd.status!=='ok'||td.status!=='ok'||!i) return; var f=Number(i.days_in_month)/Number(i.day), dl=Math.max(1,Number(i.days_left));
var tr=td.data.filter(r=>r.level==='tsh').sort(ordTsh), t1=mkTbl(['TSH · channel','Est %','Tier','Unit TSH (est)','Unit SL (est)','Naik ke tier','Tambahan penjualan/hari','Tambahan insentif (TSH+SL)'],1), t2=mkTbl(['TSH','Unit TSH','AR TSH','Total TSH (est)','Unit SL','AR SL','Total SL (est)'],1), gT=0,gS=0;
tr.forEach(t=>{ var ss=sd.data.filter(s=>s.tsh===t.tsh&&s.ter===t.ter), unitT=0, unitS=0, arS=0;
['Erafone','iBox'].forEach(c=>{ var g=ss.filter(s=>chOf(s.store)===c), tg=sumF(g,'target'); if(!g.length||!tg) return; var est=sumF(g,'est'), ep=est/tg, tI=tierOf(ep), mt={m12:sumF(g,'m12'),m24:sumF(g,'m24'),m36:sumF(g,'m36')};
var uT=tI==null?0:payU(UI[c].tsh[tI],mt)*f, uS=tI==null?0:d3.sum(g,s=>payU(UI[c].sl[tI],s))*f; unitT+=uT; unitS+=uS;
g.forEach(s=>{ var a=arT2(Number(s.ar)); if(a!=null) arS+=ARSL2[c][a]; });
var nx='—', need='—', gain='—'; if(tI==null||tI<3){ var n=tI==null?0:tI+1, thr=tI==null?0.01:TIERT[tI]; var nT=n; nx=TIERL[nT]; need=B.rp(Math.max(0,thr*tg-est)/dl); var uT2=payU(UI[c].tsh[nT],mt)*f, uS2=d3.sum(g,s=>payU(UI[c].sl[nT],s))*f; gain='+'+B.rp(uT2+uS2-uT-uS); }
t1.body.append(row([[t.tsh+' · '+c],[B.pct(ep,1)],[tI==null?'< 1%':TIERL[tI]],[B.rp(uT)],[B.rp(uS)],[nx,'opt'],[need],[gain]])); });
var aT=arT2(Number(t.ar)), arTs=aT==null?0:ARTSH2[aT]; gT+=unitT+arTs; gS+=unitS+arS;
t2.body.append(row([[t.tsh],[B.rp(unitT)],[B.rp(arTs)+(aT==null?' (AR <15%)':'')],[B.mk('b',null,B.rp(unitT+arTs))],[B.rp(unitS)],[B.rp(arS)],[B.mk('b',null,B.rp(unitS+arS))]])); });
var cr=chipRow(el); cr('ok',B.rp(gT),'proyeksi insentif seluruh TSH'); cr('ok',B.rp(gS),'proyeksi insentif seluruh Store Leader');
el.append(t2.wrap,subH('Syarat naik tier per TSH dan channel'),t1.wrap,B.mk('div','bv-tag','Proyeksi memakai estimasi akhir bulan (MTD ÷ hari berjalan × hari sebulan) dan skema insentif Januari yang diasumsikan sama dengan Desember. Insentif unit = unit TecPro MTD per durasi × tarif tier, dikali faktor proyeksi. Tambahan penjualan/hari = nilai yang harus ditambah di atas run-rate sekarang agar estimasi menyentuh batas tier berikutnya. Insentif ERO tidak ikut karena skemanya belum ada di dashboard. Untuk dicek manual.')); });

/* 2. Simulator what-if */
DW('sim_old',el=>{ var td=DD('tsh'), i=info(); el.replaceChildren(); if(td.status!=='ok'||!i) return; var dl=Math.max(1,Number(i.days_left)), tr=td.data.filter(r=>r.level==='tsh').sort(ordTsh); if(!tr.length) return;
var ctr=B.mk('div'); ctr.style.cssText='display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-bottom:10px'; var sel=document.createElement('select'); tr.forEach(t=>{ var o=document.createElement('option'); o.value=t.tsh+'|'+t.ter; o.textContent=t.tsh; sel.append(o); });
var sl=document.createElement('input'); sl.type='range'; sl.min='0'; sl.max='30'; sl.value='5'; sl.step='1'; var lab=B.mk('b',null,''); var md=document.createElement('select'); [['attach','TecPro tambahan dari device yang sudah terjual (AR naik)'],['baru','Penjualan baru: tiap TecPro ikut 1 device baru']].forEach(x=>{ var o=document.createElement('option'); o.value=x[0]; o.textContent=x[1]; md.append(o); });
var l1=B.mk('span',null,'TSH '), l2=B.mk('span',null,'TecPro tambahan per hari '); ctr.append(l1,sel,l2,sl,lab,md); var out=B.mk('div'); el.append(ctr,out);
function calc(){ var p=sel.value.split('|'), t=tr.find(r=>r.tsh===p[0]&&r.ter===p[1]); if(!t) return; var x=Number(sl.value), add=x*dl, asp=Number(t.tec)>0?Number(t.mtd)/Number(t.tec):0, nest=Number(t.est)+add*asp, nt=Number(t.tec)+add, nd=Number(t.dev)+(md.value==='baru'?add:0), ar0=Number(t.ar), ar1=nd?nt/nd:0, e0=Number(t.est_pct), e1=Number(t.target)?nest/Number(t.target):0;
lab.textContent=' '+x+' unit/hari × '+dl+' hari = +'+B.f0(add)+' unit'; out.replaceChildren(); var tb=mkTbl(['','Sekarang','Dengan skenario','Selisih'],1);
function rw(n,a,b,d){ tb.body.append(row([[n],[a],[b],[d]])); } var t0=tierOf(e0), t1=tierOf(e1), a0=arT2(ar0), a1=arT2(ar1);
rw('Estimasi akhir bulan',B.rp(t.est),B.rp(nest),'+'+B.rp(nest-Number(t.est))); rw('Estimasi % target',B.pct(e0,1),B.pct(e1,1),'+'+pp1(e1-e0)); rw('Tier pencapaian',t0==null?'< 1%':TIERL[t0],t1==null?'< 1%':TIERL[t1],t0===t1?'tetap':'naik'); rw('AR akhir bulan',B.pct(ar0,1),B.pct(ar1,1),(ar1>=ar0?'+':'−')+pp1(ar1-ar0)); rw('Insentif AR TSH',B.rp(a0==null?0:ARTSH2[a0]),B.rp(a1==null?0:ARTSH2[a1]),'+'+B.rp((a1==null?0:ARTSH2[a1])-(a0==null?0:ARTSH2[a0])));
out.append(tb.wrap,B.mk('div','bv-tag','Harga per unit = rata-rata TecPro TSH bulan ini. Mode "device yang sudah terjual" cocok untuk menawarkan ulang ke pelanggan yang sudah beli device; mode "penjualan baru" membuat AR naik lebih lambat karena penyebut ikut bertambah. AR dihitung dengan device dan TecPro bulan ini sampai akhir bulan; tier AR dan pencapaian memakai batas yang sama dengan Peluang Insentif.')); }
sel.onchange=md.onchange=calc; sl.oninput=calc; calc(); });

/* 3. AR per hari dalam seminggu */
DW('arwd',el=>{ var sd=DD('stores'), i=info(); el.replaceChildren(); if(sd.status!=='ok'||!i) return; var n=Number(i.day), pre=i.cutoff.slice(0,8), ABB=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'], G={}, TT=[0,0,0,0,0,0,0].map(()=>[0,0]), cnt=[0,0,0,0,0,0,0];
var GT={}, gTer={}; sd.data.filter(s=>typeof s.dd==='string'&&s.dd).forEach(s=>{ var g=G[s.tsh]||(G[s.tsh]=[0,0,0,0,0,0,0].map(()=>[0,0])), gt=GT[s.ter]||(GT[s.ter]=[0,0,0,0,0,0,0].map(()=>[0,0])); gTer[s.tsh]=s.ter; s.dd.split(';').forEach((x,k)=>{ var p=x.split('/'), w=wdOf(pre+(k+1<10?'0':'')+(k+1)); g[w][0]+=Number(p[0])||0; g[w][1]+=Number(p[1])||0; gt[w][0]+=Number(p[0])||0; gt[w][1]+=Number(p[1])||0; TT[w][0]+=Number(p[0])||0; TT[w][1]+=Number(p[1])||0; }); });
for(var k=1;k<=n;k++) cnt[wdOf(pre+(k<10?'0':'')+k)]++;
var t=mkTbl(['TSH'].concat(ABB.map((h,w)=>h+' ('+cnt[w]+'×)')),1); function line(name,g,tot){ var ars=g.map(x=>x[0]?x[1]/x[0]:null), ok=ars.filter((v,w)=>v!=null&&g[w][0]>=15), mn=d3.min(ok), mx=d3.max(ok);
var tr=row([[name]].concat(g.map((x,w)=>[x[0]?B.pct(x[1]/x[0],1)+' ('+B.f0(x[1])+'/'+B.f0(x[0])+')':'—'])),tot===2?'tot bv-subt':tot?'tot':null); g.forEach((x,w)=>{ var v=ars[w], td=tr.children[w+1]; td.style.textAlign='center'; if(v!=null&&x[0]>=15){ if(v===mn) td.style.background='rgba(255,138,128,.25)'; if(v===mx) td.style.background='rgba(95,224,184,.22)'; } }); t.body.append(tr); }
var kW=Object.keys(G).sort((a,b)=>B.ORDER.indexOf(a)-B.ORDER.indexOf(b)), gD=terSplit(kW.map(k=>({ter:gTer[k],tsh:k})));
if(gD) gD.forEach(g=>{ g.rows.forEach(o=>line(o.tsh,G[o.tsh],false)); line(g.label,GT[g.ter],2); }); else kW.forEach(k=>line(k,G[k],false)); line('Total '+AREA(),TT,true);
var best=TT.map((x,w)=>({w:w,v:x[0]?x[1]/x[0]:null,d:x[0]})).filter(o=>o.v!=null&&o.d>=15).sort((a,b)=>a.v-b.v); var cr=chipRow(el); if(best.length>1){ cr('bad',ABB[best[0].w],'AR terendah ('+B.pct(best[0].v,1)+')'); cr('ok',ABB[best[best.length-1].w],'AR tertinggi ('+B.pct(best[best.length-1].v,1)+')'); }
el.append(t.wrap,B.mk('div','bv-tag','AR = TecPro ÷ device per hari dalam minggu, dari tanggal 1 sampai Senin terakhir yang ada datanya; angka kecil = TecPro/device. Merah muda = hari terendah, hijau = tertinggi (hanya hari dengan device ≥15). Jumlah hari sampel dalam kurung di judul kolom: satu hari sampel membuat angkanya mudah bergeser.')); });

/* 4. Mix durasi dan harga rata-rata */
DW('mixdur',el=>{ var td=DD('tsh'), i=info(); el.replaceChildren(); if(td.status!=='ok'||!i) return; var f=Number(i.days_in_month)/Number(i.day);
var t=mkTbl(['TSH','12 bln','24 bln','36 bln','Harga rata-rata','Bulan lalu','Δ harga','Unit est','Unit bln lalu','Δ unit','Δ nilai est'],1);
terGroup(td.data.slice().sort(ordTsh)).forEach(r=>{ var m=Number(r.mix_total)||0, asp=Number(r.tec)>0?Number(r.mtd)/Number(r.tec):null, ap=Number(r.prev_tec)>0?Number(r.prev)/Number(r.prev_tec):null, ue=Number(r.tec)*f, dU=Number(r.prev_tec)>0?ue/Number(r.prev_tec)-1:null, dA=asp!=null&&ap?asp/ap-1:null, dV=Number(r.prev)>0?Number(r.est)/Number(r.prev)-1:null;
function pc(v){ return v==null?'—':B.mk('span',v>=0?'ok':'bad',(v>=0?'+':'−')+Math.abs(v*100).toFixed(1).replace('.',',')+'%'); }
t.body.append(row([[r._sub?r.tsh:r.level==='total'?'Total '+(r.ter==='R4'?'Region 4':r.ter):r.tsh],[m?B.pct(Number(r.m12)/m,0):'—'],[m?B.pct(Number(r.m24)/m,0):'—'],[m?B.pct(Number(r.m36)/m,0):'—'],[asp==null?'—':B.rp(asp)],[ap==null?'—':B.rp(ap),'opt'],[pc(dA)],[B.f0(ue)],[B.f0(r.prev_tec),'opt'],[pc(dU)],[pc(dV)]],tCls(r))); });
el.append(t.wrap,B.mk('div','bv-tag','Δ nilai est ≈ (1 + Δ unit) × (1 + Δ harga) − 1. Kalau unit turun tetapi harga naik (mix bergeser ke 24/36 bulan), penurunan nilai tidak sebesar penurunan unit; kalau dua-duanya turun, perlu dibenahi di jumlah transaksi sekaligus pilihan durasi. Mix dihitung dari unit TecPro MTD per durasi.')); });

/* 5. Kuadran store: traffic device vs AR */
DW('quad',el=>{ var sd=DD('stores'); el.replaceChildren(); if(sd.status!=='ok') return; var S=sd.data.filter(s=>Number(s.dev)>=20); if(S.length<4) return; var md=d3.median(S,s=>Number(s.dev)), ma=d3.median(S,s=>Number(s.ar));
var Q=[['Traffic tinggi · AR rendah','bad','Peluang terbesar: banyak device, TecPro kurang',s=>s.dev>=md&&s.ar<ma],['Traffic tinggi · AR tinggi','ok','Pertahankan',s=>s.dev>=md&&s.ar>=ma],['Traffic rendah · AR tinggi','warn','Efisien, volume kecil: cari tambahan traffic',s=>s.dev<md&&s.ar>=ma],['Traffic rendah · AR rendah','bad','Perlu pembinaan dasar',s=>s.dev<md&&s.ar<ma]];
var cr=chipRow(el); cr('warn',B.f0(md),'median device per store (batas traffic)'); cr('warn',B.pct(ma,1),'median AR per store (batas AR)'); var grid=B.mk('div'); grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:var(--cds-gap-md)'; el.append(grid);
Q.forEach(q=>{ var low=q[0].indexOf('AR rendah')>-1, g=S.filter(s=>q[3]({dev:Number(s.dev),ar:Number(s.ar)})).sort((a,b)=>low?(Number(b.dev)*(ma-Number(b.ar)))-(Number(a.dev)*(ma-Number(a.ar))):Number(b.dev)-Number(a.dev)), c=B.mk('div','bv-card'), h=B.mk('h2',null,q[0]); h.append(B.mk('small',null,g.length+' store · '+q[2])); c.append(h); var ul=B.mk('ul','bv-list');
g.slice(0,8).forEach(s=>{ var li=B.mk('li'), sp=B.mk('span','s',s.store); sp.title=s.store+' · '+s.tsh; li.append(sp,B.mk('span','v',B.f0(s.dev)+' dev · '+B.pct(Number(s.ar),1)+(low?' · +'+B.f0(Math.max(1,needU(ma,Number(s.dev),Number(s.tec))))+' unit':''))); ul.append(li); }); if(!g.length) c.append(B.mk('div','bv-empty','Tidak ada.')); else c.append(ul); grid.append(c); });
el.append(B.mk('div','bv-tag','Hanya store dengan device ≥20 bulan ini. Batas = median store pada filter terpilih. Di dua kelompok AR rendah, angka +unit = TecPro tambahan agar mencapai median AR (tiap TecPro ikut menambah 1 device). Urutan di kelompok AR rendah = device × selisih AR terbesar.')); });

/* 6. AR per kategori device */
DW('catar',el=>{ var td=DD('tsh'), i=info(); el.replaceChildren(); if(td.status!=='ok'||!i) return; var ok={}; td.data.filter(r=>r.level==='tsh').forEach(r=>{ ok[r.ter+'|'+r.tsh]=1; }); var rows=pj(i.catar).filter(x=>ok[x.ter+'|'+x.tsh]);
if(!rows.length){ el.append(B.mk('div','bv-empty','Data kategori device tidak tersedia.')); return; } var CATS=['iPhone','Android','iPad','Tablet lain','Mac','Laptop lain','Watch','TV/CE'], by={}, byT={};
rows.forEach(x=>{ var a=by[x.cat]||(by[x.cat]=[0,0]); a[0]+=x.dev; a[1]+=x.tec; var g=byT[x.tsh]||(byT[x.tsh]={}), b=g[x.cat]||(g[x.cat]=[0,0]); b[0]+=x.dev; b[1]+=x.tec; });
var dT=d3.sum(CATS,c=>(by[c]||[0])[0]), tT=d3.sum(CATS,c=>(by[c]||[0,0])[1]), avg=dT?tT/dT:0, sa=by['Tanpa device']?by['Tanpa device'][1]:0;
var t=mkTbl(['Kategori','Device','TecPro (satu POS)','AR','vs rata-rata','Tambahan unit ke rata-rata','Porsi device'],1);
CATS.filter(c=>by[c]&&by[c][0]>0).sort((a,b)=>by[b][0]-by[a][0]).forEach(c=>{ var v=by[c], ar=v[1]/v[0], gap=Math.max(0,needU(avg,v[0],v[1])); t.body.append(row([[c],[B.f0(v[0])],[B.f0(v[1])],[B.pct(ar,1)],[B.mk('span',ar>=avg?'ok':'bad',(ar>=avg?'+':'−')+pp1(ar-avg))],[gap?'+'+B.f0(gap):'—'],[B.pct(v[0]/dT,0),'opt']])); });
var cr=chipRow(el); cr('warn',B.pct(avg,1),'AR rata-rata (TecPro satu POS dengan device)'); if(sa) cr('warn',B.f0(sa)+' unit','TecPro tanpa device di POS yang sama (tidak masuk tabel)');
var t2=mkTbl(['TSH'].concat(CATS),1); function cl(k,g,cls){ var tr=row([[k]].concat(CATS.map(c=>{ var v=g[c]; return [v&&v[0]>=10?B.pct(v[1]/v[0],0):'—']; })),cls); for(var n=1;n<=CATS.length;n++) tr.children[n].style.textAlign='center'; t2.body.append(tr); }
var kT=Object.keys(byT).sort((a,b)=>B.ORDER.indexOf(a)-B.ORDER.indexOf(b)), gC=terSplit(rows);
if(gC){ gC.forEach(g=>{ var sg={}; g.rows.forEach(x=>{ var b=sg[x.cat]||(sg[x.cat]=[0,0]); b[0]+=x.dev; b[1]+=x.tec; }); kT.filter(k=>g.rows.some(x=>x.tsh===k)).forEach(k=>cl(k,byT[k])); cl(g.label,sg,'tot bv-subt'); }); cl('Total '+AREA(),by,'tot'); }
else kT.forEach(k=>cl(k,byT[k]));
el.append(t.wrap,subH('AR per kategori × TSH (device ≥10)'),t2.wrap,B.mk('div','bv-tag','TecPro dikaitkan ke kategori device lewat nomor POS yang sama; bila satu POS memuat beberapa kategori, TecPro dibagi sesuai jumlah device. Kategori: iPhone/iPad/Mac = merek Apple, Android = smartphone non-Apple, Watch = smart watch, TV/CE = televisi dan elektronik besar. Ini perkiraan; TecPro yang diposting terpisah dari device masuk "tanpa device".')); });

/* 7. ERO baru, hilang, naik, turun */
var efSel='turun';
DW('eroflow',function ef(el){ var ed=DD('ero'), td=DD('tsh'), i=info(); el.replaceChildren(); if(ed.status!=='ok'||td.status!=='ok'||!i) return; var f=Number(i.days_in_month)/Number(i.day), ok={}; td.data.filter(r=>r.level==='tsh').forEach(r=>{ ok[r.ter+'|'+r.tsh]=1; });
var A=ed.data.map(e=>({e:e,tec:Number(e.tec)||0,p:Number(e.ptec)||0,est:(Number(e.tec)||0)*f,nw:!(Number(e.ptec)>0)&&!(Number(e.pdev)>0)})), baru=A.filter(o=>o.nw&&o.tec>0), lost=pj(i.ero_lost).filter(x=>ok[x.ter+'|'+x.tsh]).sort((a,b)=>b.ptec-a.ptec),
turun=A.filter(o=>o.p>=5&&o.est<=0.5*o.p).sort((a,b)=>(b.p-b.est)-(a.p-a.est)), naik=A.filter(o=>o.p>=3&&o.est>=1.5*o.p&&o.tec>=5).sort((a,b)=>(b.est-b.p)-(a.est-a.p));
var cr=chipRow(el), defs=[['baru','ok',baru.length,'ERO baru bulan ini ('+B.f0(d3.sum(baru,o=>o.tec))+' unit TecPro)'],['hilang','bad',lost.length,'ERO hilang (jual ≥3 unit bulan lalu, tidak ada transaksi bulan ini)'],['turun','bad',turun.length,'ERO turun >50% (estimasi vs bulan lalu, bulan lalu ≥5 unit)'],['naik','ok',naik.length,'ERO naik >50% (estimasi vs bulan lalu)']];
defs.forEach((d,n)=>{ var c=cr(d[1],String(d[2]),d[3]); c.style.cursor='pointer'; c.title='Klik untuk menampilkan'; if(d[0]===efSel){ c.style.outline='2px solid currentColor'; c.style.outlineOffset='2px'; } c.onclick=()=>{ efSel=d[0]; ef(el); }; });
var t, label; if(efSel==='hilang'){ label='ERO hilang: urut TecPro bulan lalu'; t=mkTbl(['ERO','Store','TecPro bulan lalu','Device bulan lalu'],2); lost.slice(0,30).forEach(x=>{ var tr=row([[x.ero],[x.store+' · '+x.tsh],[B.f0(x.ptec)],[B.f0(x.pdev),'opt']]); tr.children[1].style.textAlign='left'; t.body.append(tr); }); }
else { var L=efSel==='baru'?baru.sort((a,b)=>b.tec-a.tec):efSel==='naik'?naik:turun; label=({baru:'ERO baru: urut TecPro bulan ini',turun:'ERO turun: urut selisih terbesar',naik:'ERO naik: urut selisih terbesar'})[efSel]; t=mkTbl(['ERO','Store','TecPro MTD','Estimasi unit','Unit bulan lalu','Selisih'],2);
L.slice(0,30).forEach(o=>{ var e=o.e, d=o.est-o.p, tr=row([[e.ero],[e.store+' · '+e.tsh],[B.f0(o.tec)],[B.f0(o.est)],[B.f0(o.p),'opt'],[B.mk('span',d>=0?'ok':'bad',(d>=0?'+':'−')+B.f0(Math.abs(d)))]]); tr.children[1].style.textAlign='left'; t.body.append(tr); }); }
t.wrap.style.maxHeight='460px'; el.append(subH(label+' (30 teratas)'),t.wrap,B.mk('div','bv-tag','Estimasi unit = TecPro MTD ÷ hari berjalan × hari sebulan. ERO baru = tidak ada device maupun TecPro bulan lalu di store itu. ERO hilang bisa juga pindah store atau cuti: cek manual sebelum disimpulkan. Perbandingan hanya untuk ERO yang namanya persis sama di data.')); });

/* 8. Daftar refund TecPro */
DW('rflist',el=>{ var td=DD('tsh'), i=info(); el.replaceChildren(); if(td.status!=='ok'||!i) return; var ok={}; td.data.filter(r=>r.level==='tsh').forEach(r=>{ ok[r.ter+'|'+r.tsh]=1; }); var L=pj(i.rf_list).filter(x=>ok[x.ter+'|'+x.tsh]); if(!L.length) return; var pr=L.filter(x=>x.lag!=null);
el.append(subH('Daftar refund TecPro ('+L.length+' transaksi)')); var t=mkTbl(['Tanggal','Store','ERO','Unit','Nilai','Selang dari penjualan'],2); t.wrap.style.maxHeight='420px';
L.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.a-a.a).forEach(x=>{ var tr=row([[HARI[wdOf(x.date)]+' '+dfmt(x.date)],[x.store+' · '+x.tsh],[x.ero],[B.f0(x.q)],[B.rp(x.a)],[x.lag==null?'tidak ada pasangan':x.lag+' hari','opt']]); tr.children[1].style.textAlign='left'; tr.children[2].style.textAlign='left'; t.body.append(tr); });
el.append(t.wrap,B.mk('div','bv-tag','Selang hari = tanggal refund dikurangi tanggal penjualan asli (POS SX... dipasangkan dengan RX...). Hanya '+pr.length+' dari '+L.length+' refund yang penjualan aslinya ada di data (mulai 26 November), sisanya diposting sebelum itu, jadi selang hari belum bisa dipakai sebagai kesimpulan.')); });

/* ===== Simulator AR → insentif (TSH / Store / ERO) dan proyeksi insentif sesuai aturan 26/11 (16/12) ===== */
ARSL2.Xiaomi=ARSL2.Erafone; var INCCH={Erafone:1,iBox:1,Xiaomi:1};
function eroRate(sp){ return sp>=1.2?0.08:sp>=1?0.05:sp>=0.8?0.03:0.015; }
function tierTxt(k){ return k==null?'< 1%':TIERL[k]; }
/* insentif satu TSH. Tier = % estimasi seluruh TSH (bukan per channel). sc = {namaStore: faktor skala TecPro}; fk = paksa tier */
function incCalc(RS,i,ter,tsh,sc,fk){ var F=Number(i.days_in_month)/Number(i.day), ss=RS.filter(s=>s.tsh===tsh&&s.ter===ter), est=0, tg=0, dv=0, tc=0, grp={Erafone:{m12:0,m24:0,m36:0},iBox:{m12:0,m24:0,m36:0}}, per=[]; sc=sc||{};
ss.forEach(s=>{ var g=sc[s.store]!=null?sc[s.store]:1, c=chOf(s.store); est+=Number(s.est)*g; tg+=Number(s.target)||0; if(INCCH[c]){ dv+=Number(s.dev)||0; tc+=(Number(s.tec)||0)*g; } if(grp[c]){ grp[c].m12+=(Number(s.m12)||0)*g; grp[c].m24+=(Number(s.m24)||0)*g; grp[c].m36+=(Number(s.m36)||0)*g; } per.push({s:s,g:g,c:c}); });
var ep=tg?est/tg:0, k=fk!=null?fk:tierOf(ep), unitT=0; if(k!=null) ['Erafone','iBox'].forEach(c=>{ unitT+=payU(UI[c].tsh[k],grp[c])*F; });
var a=dv?tc/dv:null, at=a==null?null:arT2(a), arT=at==null?0:ARTSH2[at], slU=0, slA=0, sls={};
per.forEach(o=>{ var s=o.s, c=o.c; if(!INCCH[c]) return; var ms={m12:(Number(s.m12)||0)*o.g,m24:(Number(s.m24)||0)*o.g,m36:(Number(s.m36)||0)*o.g}, u=(k!=null&&UI[c])?payU(UI[c].sl[k],ms)*F:0, ar=Number(s.dev)?(Number(s.tec)||0)*o.g/Number(s.dev):null, aa=ar==null?null:arT2(ar), ab=aa==null?0:ARSL2[c][aa]; slU+=u; slA+=ab; sls[s.store]={u:u,a:ab,ar:ar}; });
return {est:est,tg:tg,ep:ep,k:k,unitT:unitT,arT:arT,ar:a,totT:unitT+arT,slU:slU,slA:slA,totS:slU+slA,sls:sls,F:F}; }
function eroCalc(RS,i,e,g){ var F=Number(i.days_in_month)/Number(i.day), s=RS.find(x=>x.store===e.store&&x.tsh===e.tsh), tg=s?Number(s.target)||0:0, ev=Math.max(0,Number(e.tec_amt))*F, est=(s?Number(s.est):0)+(g-1)*ev, sp=tg?est/tg:0, r=eroRate(sp); return {sp:sp,r:r,val:ev*g,ins:ev*g*r,F:F}; }

/* 1 (diperbaiki). Proyeksi insentif akhir bulan */
DW('insproj',el=>{ var td=DD('tsh'), rs=_dd('stores'), re=_dd('ero'), i=info(); el.replaceChildren(); if(td.status!=='ok'||rs.status!=='ok'||re.status!=='ok'||!i) return; var RS=rs.data, RE=re.data, dl=Math.max(1,Number(i.days_left)), F=Number(i.days_in_month)/Number(i.day);
var tr=td.data.filter(r=>r.level==='tsh').sort(ordTsh), t1=mkTbl(['TSH','Est %','Tier','Unit TSH','AR TSH','Total TSH (est)','Unit SL','AR SL','Total SL (est)','ERO (est)'],1), t2=mkTbl(['TSH','Naik ke tier','Tambahan penjualan/hari','Tambahan insentif (TSH+SL)'],1), gT=0,gS=0,gE=0;
var gsI=terSplit(tr), AC=()=>({unitT:0,arT:0,totT:0,slU:0,slA:0,totS:0,eo:0,est:0,tg:0}), acc=null, GA=AC();
function subI(name,a,cls){ t1.body.append(row([[name],[B.pct(a.tg?a.est/a.tg:0,1)],['—'],[B.rp(a.unitT)],[B.rp(a.arT)],[B.mk('b',null,B.rp(a.totT))],[B.rp(a.slU)],[B.rp(a.slA)],[B.mk('b',null,B.rp(a.totS))],[B.rp(a.eo)]],cls)); }
(gsI?[].concat.apply([],gsI.map(g=>[{_h:g.label}].concat(g.rows,[{_s:g.label}]))):tr).forEach(t=>{ if(t._h){ acc=AC(); t2.body.append(terHead(t._h,4)); return; } if(t._s){ subI(t._s,acc,'tot bv-subt'); return; }
var c=incCalc(RS,i,t.ter,t.tsh), eo=0; RE.filter(e=>e.tsh===t.tsh&&e.ter===t.ter).forEach(e=>{ eo+=eroCalc(RS,i,e,1).ins; }); gT+=c.totT; gS+=c.totS; gE+=eo;
[acc,GA].forEach(a=>{ if(!a) return; ['unitT','arT','totT','slU','slA','totS','est','tg'].forEach(f=>{ a[f]+=Number(c[f])||0; }); a.eo+=eo; });
t1.body.append(row([[t.tsh],[B.pct(c.ep,1)],[tierTxt(c.k)],[B.rp(c.unitT)],[B.rp(c.arT)+(c.arT?'':' (AR <15%)')],[B.mk('b',null,B.rp(c.totT))],[B.rp(c.slU)],[B.rp(c.slA)],[B.mk('b',null,B.rp(c.totS))],[B.rp(eo)]]));
if(c.k==null||c.k<3){ var n=c.k==null?0:c.k+1, thr=c.k==null?0.01:TIERT[c.k], up=incCalc(RS,i,t.ter,t.tsh,null,n); t2.body.append(row([[t.tsh],[TIERL[n]+' (mulai >'+Math.round(thr*100)+'%)'],[B.rp(Math.max(0,thr*c.tg-c.est)/dl)],['+'+B.rp(up.totT+up.totS-c.totT-c.totS)]])); }
else t2.body.append(row([[t.tsh],['sudah tier tertinggi'],['—'],['—']])); });
if(gsI) subI('Total '+AREA(),GA,'tot');
var cr=chipRow(el); cr('ok',B.rp(gT),'proyeksi insentif TSH'); cr('ok',B.rp(gS),'proyeksi insentif Store Leader'); cr('ok',B.rp(gE),'proyeksi insentif ERO');
el.append(t1.wrap,subH('Syarat naik tier'),t2.wrap,B.mk('div','bv-tag','Aturan (disepakati 26/11): tier = % estimasi pencapaian seluruh TSH (bukan per channel), dipakai untuk tarif unit TSH dan Store Leader. AR TSH dari gabungan store Erafone, iBox, Xiaomi. Insentif unit = unit TecPro MTD per durasi 12/24/36 × tarif × faktor proyeksi ×'+F.toFixed(3).replace('.',',')+'. Bonus AR Store Leader per store. ERO = nilai TecPro × faktor proyeksi × persentase menurut estimasi store (1,5% / 3% / 5% / 8%). Skema Januari diasumsikan sama dengan Desember. Untuk dicek manual.')); });

/* 2 (baru). Simulator: AR% → insentif, per TSH, store, atau ERO */
function incCalcT(R,i_,tsh,ter,sc,fk){ return incCalc(R,i_,ter,tsh,sc,fk); }
DW('sim',function sm(el){ var incCalc=incCalcT, td=DD('tsh'), rs=_dd('stores'), re=_dd('ero'), i=info(); el.replaceChildren(); if(td.status!=='ok'||rs.status!=='ok'||re.status!=='ok'||!i) return; var RS=rs.data, RE=re.data, tr=td.data.filter(r=>r.level==='tsh').sort(ordTsh); if(!tr.length) return;
function mkSel(opts){ var s=document.createElement('select'); opts.forEach(o=>{ var x=document.createElement('option'); x.value=o[0]; x.textContent=o[1]; s.append(x); }); return s; }
var ctr=B.mk('div'); ctr.style.cssText='display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin-bottom:10px';
var sScope=mkSel([['tsh','Per TSH'],['store','Per store'],['ero','Per ERO']]), sTsh=mkSel(tr.map(t=>[t.tsh+'|'+t.ter,t.tsh])), sSt=document.createElement('select'), sEro=document.createElement('select');
var sl=document.createElement('input'); sl.type='range'; sl.min='0'; sl.max='60'; sl.step='0.5'; sl.value='25'; sl.style.minWidth='180px'; var lab=B.mk('b',null,''), btns=B.mk('span'); [15,20,25,30,35,40,50].forEach(v=>{ var b=document.createElement('button'); b.textContent=v+'%'; b.style.cssText='margin-right:4px;padding:2px 8px;border-radius:10px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer'; b.onclick=()=>{ sl.value=String(v); calc(false); }; btns.append(b); });
sScope.style.display='none'; var sb=B.mk('span'), sbs=[]; [['tsh','Per TSH'],['store','Per store'],['ero','Per ERO']].forEach(o=>{ var b=document.createElement('button'); b.textContent=o[1]; b.style.cssText='margin-right:6px;padding:6px 14px;border-radius:14px;border:1px solid #ff8c42;cursor:pointer;font-weight:600'; b.onclick=()=>{ sScope.value=o[0]; paintSb(); calc(true); }; b._k=o[0]; sbs.push(b); sb.append(b); });
function paintSb(){ sbs.forEach(b=>{ var on=b._k===sScope.value; b.style.background=on?'#ff8c42':'transparent'; b.style.color=on?'#1a1208':'inherit'; }); } paintSb();
ctr.append(sb,sScope,sTsh,sSt,sEro); var ctr2=B.mk('div'); ctr2.style.cssText='display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin-bottom:10px'; ctr2.append(B.mk('span',null,'AR yang disimulasikan '),sl,lab,btns); var out=B.mk('div'); el.append(ctr,ctr2,out);
function fill(){ var p=sTsh.value.split('|'), ssl=RS.filter(s=>s.tsh===p[0]&&s.ter===p[1]&&Number(s.dev)>0).sort((a,b)=>a.store.localeCompare(b.store)); var keep=sSt.value; sSt.replaceChildren(); ssl.forEach(s=>{ var x=document.createElement('option'); x.value=s.store; x.textContent=s.store; sSt.append(x); }); if(keep&&ssl.some(s=>s.store===keep)) sSt.value=keep; fillEro(); }
function fillEro(){ var p=sTsh.value.split('|'), el_=RE.filter(e=>e.tsh===p[0]&&e.ter===p[1]&&e.store===sSt.value&&Number(e.dev)>0).sort((a,b)=>Number(b.tec_amt)-Number(a.tec_amt)); sEro.replaceChildren(); el_.forEach(e=>{ var x=document.createElement('option'); x.value=e.ero; x.textContent=e.ero+' ('+B.f0(e.tec)+' unit · AR '+B.pct(Number(e.tec)/Number(e.dev),0)+')'; sEro.append(x); }); }
function cur(){ var p=sTsh.value.split('|'), sc=sScope.value; if(sc==='tsh'){ return incCalc(RS,i,p[0],p[1]).ar; } if(sc==='store'){ var s=RS.find(x=>x.store===sSt.value&&x.tsh===p[0]); return s&&Number(s.dev)?Number(s.tec)/Number(s.dev):null; } var e=RE.find(x=>x.store===sSt.value&&x.ero===sEro.value&&x.tsh===p[0]); return e&&Number(e.dev)?Number(e.tec)/Number(e.dev):null; }
function row3(tb,n,a,b,d,bold){ var tr_=row([[n],[a],[b],[d]],bold?'tot':null); tb.body.append(tr_); }
function dR(v){ return (v>=0?'+':'−')+B.rp(Math.abs(v)); }
function calc(reset){ var sc=sScope.value; sSt.style.display=sc==='tsh'?'none':''; sEro.style.display=sc==='ero'?'':'none'; var p=sTsh.value.split('|'), a0=cur(); out.replaceChildren(); if(reset&&a0!=null) sl.value=String(Math.min(60,Math.round((a0*100+5)*2)/2)); var q=Number(sl.value)/100; lab.textContent=' '+B.pct(q,1)+(a0!=null?' (sekarang '+B.pct(a0,1)+')':'');
if(a0==null||a0<=0){ out.append(B.mk('div','bv-empty',a0===0?'Belum ada TecPro di pilihan ini, jadi belum ada dasar untuk disimulasikan.':'Pilihan ini belum punya device.')); return; } var g=q/a0, F=Number(i.days_in_month)/Number(i.day), tb=mkTbl(['','Sekarang','Skenario AR '+B.pct(q,1),'Selisih'],1), lad=null, note='';
if(sc==='tsh'){ var c0=incCalc(RS,i,p[0],p[1]), ss=RS.filter(s=>s.tsh===p[0]&&s.ter===p[1]), scm={}; ss.forEach(s=>{ scm[s.store]=g; }); var c1=incCalc(RS,i,p[0],p[1],scm), tecE=d3.sum(ss,s=>Number(s.tec))*F;
row3(tb,'AR TSH (Erafone, iBox, Xiaomi)',B.pct(c0.ar,1),B.pct(c1.ar,1),(c1.ar>=c0.ar?'+':'−')+pp1(c1.ar-c0.ar)); row3(tb,'TecPro estimasi (unit)',B.f0(tecE),B.f0(tecE*g),'+'+B.f0(tecE*(g-1))); row3(tb,'Estimasi nilai TecPro',B.rp(c0.est),B.rp(c1.est),dR(c1.est-c0.est)); row3(tb,'Estimasi % target',B.pct(c0.ep,1),B.pct(c1.ep,1),(c1.ep>=c0.ep?'+':'−')+pp1(c1.ep-c0.ep)); row3(tb,'Tier pencapaian',tierTxt(c0.k),tierTxt(c1.k),c0.k===c1.k?'tetap':'naik tier');
row3(tb,'Insentif unit TSH',B.rp(c0.unitT),B.rp(c1.unitT),dR(c1.unitT-c0.unitT)); row3(tb,'Tier bonus AR TSH',c0.ar>=0.15?'AR ≥ '+[15,20,25,30,35].filter(x=>c0.ar*100>=x).pop()+'%':'di bawah 15%',c1.ar>=0.15?'AR ≥ '+[15,20,25,30,35].filter(x=>c1.ar*100>=x).pop()+'%':'di bawah 15%',c0.arT===c1.arT?'tetap':'naik'); row3(tb,'Tambahan insentif AR TSH (maks Rp3 jt di AR ≥35%)',B.rp(c0.arT),B.rp(c1.arT),dR(c1.arT-c0.arT)); row3(tb,'Total insentif TSH',B.rp(c0.totT),B.rp(c1.totT),dR(c1.totT-c0.totT),true); row3(tb,'Total Store Leader (unit + bonus AR)',B.rp(c0.totS),B.rp(c1.totS),dR(c1.totS-c0.totS),true);
lad=mkTbl(['AR TSH','Tier','Unit TSH','Bonus AR TSH','Total TSH','Selisih TSH','Bonus AR SL','Total Store Leader'],1); [null,0.15,0.2,0.25,0.3,0.35,0.4,0.45,0.5].forEach(v=>{ var gg=v==null?1:v/a0, m_={}; ss.forEach(s=>{ m_[s.store]=gg; }); var cc=incCalc(RS,i,p[0],p[1],m_); lad.body.append(row([[v==null?'Sekarang ('+B.pct(a0,1)+')':B.pct(v,0)],[tierTxt(cc.k)],[B.rp(cc.unitT)],[B.rp(cc.arT)],[B.mk('b',null,B.rp(cc.totT))],[v==null?'—':dR(cc.totT-c0.totT)],[B.rp(cc.slA)],[B.rp(cc.totS)]],v==null?'tot':null)); });
note='Semua store TSH diskalakan sama sampai AR TSH mencapai angka skenario; device tetap. Tambahan TecPro menambah nilai dan unit, sehingga tier pencapaian bisa ikut naik.'; }
else if(sc==='store'){ var s=RS.find(x=>x.store===sSt.value&&x.tsh===p[0]), c0b=incCalc(RS,i,p[0],p[1]), m1={}; m1[s.store]=g; var c1b=incCalc(RS,i,p[0],p[1],m1), a=c0b.sls[s.store], b=c1b.sls[s.store], tecS=(Number(s.tec)||0)*F;
row3(tb,'AR store',B.pct(a.ar,1),B.pct(b.ar,1),(b.ar>=a.ar?'+':'−')+pp1(b.ar-a.ar)); row3(tb,'TecPro estimasi (unit)',B.f0(tecS),B.f0(tecS*g),'+'+B.f0(tecS*(g-1))); row3(tb,'Estimasi nilai TecPro store',B.rp(s.est),B.rp(Number(s.est)*g),dR(Number(s.est)*(g-1)));
row3(tb,'Insentif unit Store Leader',B.rp(a.u),B.rp(b.u),dR(b.u-a.u)); row3(tb,'Tambahan insentif AR Store Leader',B.rp(a.a),B.rp(b.a),dR(b.a-a.a)); row3(tb,'Total insentif Store Leader store ini',B.rp(a.u+a.a),B.rp(b.u+b.a),dR(b.u+b.a-a.u-a.a),true);
row3(tb,'Tier pencapaian TSH',tierTxt(c0b.k),tierTxt(c1b.k),c0b.k===c1b.k?'tetap':'naik tier'); row3(tb,'AR TSH (gabungan semua store)',B.pct(c0b.ar,1),B.pct(c1b.ar,1),(c1b.ar>=c0b.ar?'+':'−')+pp1(c1b.ar-c0b.ar)); row3(tb,'Insentif unit TSH (efek dari store ini)',B.rp(c0b.unitT),B.rp(c1b.unitT),dR(c1b.unitT-c0b.unitT)); row3(tb,'Tambahan insentif AR TSH (efek dari store ini)',B.rp(c0b.arT),B.rp(c1b.arT),dR(c1b.arT-c0b.arT)); row3(tb,'Total insentif TSH (efek dari store ini)',B.rp(c0b.totT),B.rp(c1b.totT),dR(c1b.totT-c0b.totT),true);
lad=mkTbl(['AR store','Unit SL','Bonus AR SL','Total SL store','Selisih','AR TSH','Bonus AR TSH','Total TSH','Efek ke total TSH'],1); [null,0.15,0.2,0.25,0.3,0.35,0.4,0.45,0.5].forEach(v=>{ var gg=v==null?1:v/a0, mm={}; mm[s.store]=gg; var cc=incCalc(RS,i,p[0],p[1],mm), x=cc.sls[s.store]; lad.body.append(row([[v==null?'Sekarang ('+B.pct(a0,1)+')':B.pct(v,0)],[B.rp(x.u)],[B.rp(x.a)],[B.mk('b',null,B.rp(x.u+x.a))],[v==null?'—':dR(x.u+x.a-a.u-a.a)],[B.pct(cc.ar,1)],[B.rp(cc.arT)],[B.rp(cc.totT)],[v==null?'—':dR(cc.totT-c0b.totT)]],v==null?'tot':null)); });
note='Store Leader = unit TecPro × tarif tier (tier mengikuti pencapaian TSH) + tambahan insentif AR per store (Erafone dan Xiaomi mulai AR 15%, iBox mulai 20%). Perubahan hanya di store ini; kolom terakhir menunjukkan efeknya ke insentif TSH.'; }
else { var e=RE.find(x=>x.store===sSt.value&&x.ero===sEro.value&&x.tsh===p[0]); if(!e){ out.append(B.mk('div','bv-empty','Pilih ERO.')); return; } var r0=eroCalc(RS,i,e,1), r1=eroCalc(RS,i,e,g), tecE2=(Number(e.tec)||0)*F;
row3(tb,'AR ERO',B.pct(a0,1),B.pct(q,1),(q>=a0?'+':'−')+pp1(q-a0)); row3(tb,'TecPro estimasi (unit)',B.f0(tecE2),B.f0(tecE2*g),'+'+B.f0(tecE2*(g-1))); row3(tb,'Estimasi nilai TecPro ERO',B.rp(r0.val),B.rp(r1.val),dR(r1.val-r0.val)); row3(tb,'Estimasi % target store',B.pct(r0.sp,1),B.pct(r1.sp,1),(r1.sp>=r0.sp?'+':'−')+pp1(r1.sp-r0.sp)); row3(tb,'Persentase insentif ERO',B.pct(r0.r,1),B.pct(r1.r,1),r0.r===r1.r?'tetap':'naik'); row3(tb,'Insentif ERO (est)',B.rp(r0.ins),B.rp(r1.ins),dR(r1.ins-r0.ins),true);
lad=mkTbl(['AR ERO','TecPro (unit)','Nilai TecPro','Persentase','Insentif ERO','Selisih'],1); [null,0.15,0.2,0.25,0.3,0.35,0.4,0.45,0.5].forEach(v=>{ var gg=v==null?1:v/a0, cc=eroCalc(RS,i,e,gg); lad.body.append(row([[v==null?'Sekarang ('+B.pct(a0,1)+')':B.pct(v,0)],[B.f0(tecE2*gg)],[B.rp(cc.val)],[B.pct(cc.r,1)],[B.mk('b',null,B.rp(cc.ins))],[v==null?'—':dR(cc.ins-r0.ins)]],v==null?'tot':null)); });
note='Insentif ERO = nilai TecPro × persentase menurut estimasi pencapaian store (di bawah 80% = 1,5%, 80–100% = 3%, 100–120% = 5%, di atas 120% = 8%). Skema ERO tidak punya bonus AR tersendiri; AR yang bagus menambah insentif lewat jumlah TecPro (dan bisa menaikkan persentase bila estimasi store ikut naik).'; }
out.append(tb.wrap,subH('Tangga AR → insentif'),lad.wrap,B.mk('div','bv-tag',note+' Proyeksi = MTD × faktor '+F.toFixed(3).replace('.',',')+' (hari berjalan ke akhir bulan), device dianggap tetap. Skema Januari diasumsikan sama dengan Desember. Untuk dicek manual.')); }
sScope.onchange=()=>{ calc(true); }; sTsh.onchange=()=>{ fill(); calc(true); }; sSt.onchange=()=>{ fillEro(); calc(true); }; sEro.onchange=()=>{ calc(true); }; sl.oninput=()=>{ calc(false); }; fill(); calc(true); });

DW('arstores',el=>{ var sd=DD('stores'); el.replaceChildren(); if(sd.status!=='ok') return;
var all=sd.data.filter(s=>Number(s.l3m_dev)>=30).map(s=>({s:s,l3:Number(s.l3m_tec)/Number(s.l3m_dev),mt:Number(s.dev)?Number(s.tec)/Number(s.dev):null,gap:Math.max(0,Math.ceil((BENCH_AR*Number(s.l3m_dev)-Number(s.l3m_tec))/3))}));
var low=all.filter(o=>o.l3<AR_THR[0]).length, sm=B.mk('div','bv-eronos-sum'), sp=B.mk('span',low?'bad':'ok'); sp.append(B.mk('b',null,String(low)),document.createTextNode(' dari '+all.length+' store dengan AR L3M di bawah 15% (belum dapat insentif AR) · urut MTD vs L3M paling minus')); sm.append(sp); el.append(sm);
var t=mkTbl(['Store','Device L3M','TecPro L3M','AR L3M','AR MTD','MTD vs L3M','Gap ke AR '+B.pct(BENCH_AR)+' (unit/bulan)'],1);
all.sort((a,b)=>(a.mt==null)-(b.mt==null)||(a.mt==null?0:(a.mt-a.l3)-(b.mt-b.l3))).slice(0,25).forEach(o=>{ var s=o.s;
t.body.append(row([[stCell(s,s.tsh+' · '+chOf(s.store))],[B.f0(s.l3m_dev),'opt'],[B.f0(s.l3m_tec),'opt'],[B.mk('b',o.l3<AR_THR[0]?'bad':null,B.pct(o.l3,1))],[o.mt==null?'—':B.pct(o.mt,1)],[o.mt==null?'—':B.mk('span',o.mt-o.l3>=0?'ok':'bad',pp(o.mt-o.l3))],[o.gap?'+'+B.f0(o.gap):'tercapai']])); });
if(!all.length) el.append(B.mk('div','bv-empty','Belum ada store dengan riwayat device cukup.')); else el.append(t.wrap); });/* ===== AR Bolttech 3 bulan per store & per ERO (30/12, permintaan Ade; bergulir sejak 2/1/2027): data arhist.json m1/m2 bulan penuh, m3 MTD, label di meta.months. Status (seperti Operator): IMPROVE = AR bulan ini MTD > AR bulan lalu ===== */
function arhM(){ var r=DD('arhist'); return (r.meta&&r.meta.months)||['Okt','Nov','Des']; }
function arhRows(lvl){ var r=DD('arhist'); if(r.status!=='ok'||!Array.isArray(r.data)) return null; return r.data.filter(x=>x.lvl===lvl&&passF(x)); }
function arhAR(v){ return v&&v[0]?v[1]/v[0]:null; }
function arhCell(v,b){ var a=arhAR(v), td=B.mk('div'); if(a==null){ td.textContent='—'; td.className='mute'; return td; } td.append(B.mk(b?'b':'span',a<AR_THR[0]?'bad':null,B.pct(a,1))); td.title=B.f0(v[1])+' TecPro / '+B.f0(v[0])+' device'; return td; }
function arhSt(x){ var c=arhAR(x.m3), p=arhAR(x.m2); if(c==null||p==null) return ['—','mute']; return c>p?['IMPROVE','bv-st-up']:['GAGAL','bv-st-dn']; } /* warna di td supaya ikut Capture HD (30/12) */
function arhDelta(x){ var c=arhAR(x.m3), p=arhAR(x.m2); return c==null||p==null?['—','mute']:[B.mk('span',c-p>=0?'ok':'bad',pp(c-p))]; }
function arhEmpty(el,d){ if(d==null){ el.append(B.mk('div','bv-empty','Data AR 3 bulan belum termuat.')); return true; }
if(!d.length){ el.append(B.mk('div','bv-empty','Riwayat AR 3 bulan baru ada untuk TSH Ade (11 store iBox Bali). Pilih Semua Region 4, Bali Nusra atau TSH Ade.')); return true; } return false; }
function arhSum(g){ var o={}; ['m1','m2','m3'].forEach(k=>{ o[k]=[d3.sum(g,x=>x[k][0]),d3.sum(g,x=>x[k][1])]; }); return o; }
function arhH(){ var m=arhM(); return ['AR '+m[0],'AR '+m[1],'AR '+m[2]+' MTD','vs '+m[1],'Status']; }
function arhLine(t,x,first,cls){ t.body.append(row([[first],[arhCell(x.m1)],[arhCell(x.m2)],[arhCell(x.m3,1)],arhDelta(x),arhSt(x),[B.f0(x.m3[1]),'opt'],[B.f0(x.m3[0]),'opt']],cls)); }
DW('arhstore',el=>{ el.replaceChildren(); var d=arhRows('store'); if(arhEmpty(el,d)) return;
var M=arhM(), t=mkTbl(['Store'].concat(arhH(),['TecPro '+M[2],'Device '+M[2]]),1), k=d.slice().sort((a,b)=>(arhAR(b.m3)||0)-(arhAR(a.m3)||0));
k.forEach(x=>arhLine(t,x,stCell(x,M[2]+' '+B.f0(x.m3[1])+' TecPro / '+B.f0(x.m3[0])+' device')));
if(k.length>1) arhLine(t,arhSum(k),'Total TSH Ade ('+k.length+' store)','tot');
var up=k.filter(x=>arhAR(x.m3)>arhAR(x.m2)).length, sm=B.mk('div','bv-eronos-sum'), sp=B.mk('span',up*2>=k.length?'ok':'bad');
sp.append(B.mk('b',null,String(up)),document.createTextNode(' dari '+k.length+' store AR '+M[2]+' MTD di atas '+M[1]+' · urut AR '+M[2]+' MTD'));
sm.append(sp); el.append(sm,t.wrap); });
DW('arhero',el=>{ el.replaceChildren(); var d=arhRows('ero'), s=arhRows('store'); if(arhEmpty(el,d)) return;
var act=d.filter(x=>x.m3[0]||x.m3[1]), gone=d.filter(x=>!(x.m3[0]||x.m3[1]));
act.sort((a,b)=>b.m3[1]-a.m3[1]||(arhAR(b.m3)||0)-(arhAR(a.m3)||0)||a.ero.localeCompare(b.ero));
gone.sort((a,b)=>b.m2[1]-a.m2[1]||b.m1[1]-a.m1[1]);
var rk=new Map(act.filter(x=>x.m3[1]>=10).sort((a,b)=>arhAR(b.m3)-arhAR(a.m3)||b.m3[1]-a.m3[1]).slice(0,3).map((x,n)=>[x,n+1]));
var M=arhM(), t=mkTbl(['ERO'].concat(arhH(),['TecPro '+M[2],'Device '+M[2]]),1);
function nm(x){ var c=B.mk('div'), a=B.mk('span','bv-store',x.ero); a.title=x.ero; c.append(a,B.mk('span','bv-tag',x.store)); return c; }
act.forEach(x=>{ arhLine(t,x,nm(x)); var n=rk.get(x); if(n){ var c=t.body.lastChild.cells[3]; rkIn(c,n); } });
if(gone.length){ var g=B.mk('tr','bv-arh-gap'), gc=B.mk('td','mute','Tidak ada transaksi di '+M[2]+' (pindah/keluar) · '+gone.length+' ERO'); gc.colSpan=8; g.append(gc); t.body.append(g); gone.forEach(x=>arhLine(t,x,nm(x))); }
if(s&&s.length) arhLine(t,arhSum(s),'Total TSH Ade ('+act.length+' ERO aktif '+M[2]+')','tot');
var up=act.filter(x=>arhAR(x.m2)!=null&&arhAR(x.m3)>arhAR(x.m2)).length, sm=B.mk('div','bv-eronos-sum'), sp=B.mk('span',null);
sp.append(B.mk('b',null,String(up)),document.createTextNode(' dari '+act.length+' ERO aktif '+M[2]+': AR '+M[2]+' MTD di atas '+M[1]+' · urut TecPro '+M[2]+' · #1–#3 = AR '+M[2]+' tertinggi (min. 10 TecPro)'));
sm.append(sp); el.append(sm,t.wrap); });
})();
/* ===== Capture HD (19/12): tiap tabel & daftar bisa dijadikan PNG tajam (maks 3x), semua baris dan kolom, dengan judul + filter + tanggal data, untuk dibagikan ke WhatsApp ===== */
(function(){
var B=window.BV||{}, root=document.querySelector('.bv')||document.body;
var css=".bv-capbtn{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:5px;border:1px solid #ff8c42;background:color-mix(in srgb,#ff8c42 14%,transparent);color:var(--color-fg);border-radius:8px;padding:5px 9px;font:600 11.5px/1 var(--bv-head);white-space:nowrap}"+
".bv-capbtn::before{content:'';width:13px;height:13px;background:currentColor;-webkit-mask:var(--bv-capico) center/contain no-repeat;mask:var(--bv-capico) center/contain no-repeat}"+
".bv-capbtn{--bv-capico:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 8h3l2-3h6l2 3h3v11H4z'/%3E%3Ccircle cx='12' cy='13' r='3.5'/%3E%3C/svg%3E\")}"+
".bv-capbtn:hover{background:color-mix(in srgb,#ff8c42 26%,transparent)}.bv-capbtn:focus-visible{outline:2px solid #ff8c42;outline-offset:2px}"+
".bv-capbtn[aria-busy='true']{opacity:.6;cursor:progress}.bv-capbtn[hidden]{display:none}"+
".bv-capbar{position:absolute;top:8px;right:8px;z-index:2;display:flex;gap:6px;align-items:center}"+
".bv-capbar.flow{position:static;justify-content:flex-end;margin:0 0 8px}"+
".bv-card.bv-hascap>h2{padding-right:118px}.bv-card.bv-fswrap.bv-hascap>h2{padding-right:150px}"+
".bv-fswrap.bv-full.bv-hascap>h2{padding-right:0}"+
".bv-capwrap{position:fixed;inset:0;width:auto;height:auto;max-width:none;max-height:none;margin:0;border:0;padding:14px;z-index:10050;background:rgba(5,8,14,.62);display:flex;align-items:center;justify-content:center;color:var(--color-fg)}"+
".bv-capwrap[hidden]{display:none}.bv-capwrap::backdrop{background:transparent}"+
".bv-capcard{box-sizing:border-box;width:100%;max-width:620px;max-height:100%;overflow:auto;background:#161a24;border:1px solid var(--color-border-line);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,.5);font-family:var(--bv-sans)}"+
".bv-caphd{display:flex;align-items:center;justify-content:space-between;gap:10px;font:700 15px var(--bv-head)}"+
".bv-capx{all:unset;cursor:pointer;width:30px;height:30px;display:grid;place-items:center;border-radius:8px;border:1px solid var(--color-border-line)}"+
".bv-capimg{min-height:60px;display:grid;place-items:center;color:var(--color-fg-muted);background:#0d1117;border-radius:10px;overflow:auto;max-height:55vh}"+
".bv-capimg img{display:block;width:100%;height:auto}"+
".bv-capmsg{margin:0;font-size:12.5px;color:var(--color-fg-muted)}.bv-capmsg.bad{color:var(--color-bad)}.bv-capmsg[hidden]{display:none}"+
".bv-capacts{display:flex;flex-wrap:wrap;gap:8px}"+
".bv-capb{all:unset;box-sizing:border-box;cursor:pointer;padding:9px 14px;border-radius:10px;border:1px solid var(--color-border-line);font:600 13px var(--bv-head);background:rgba(255,255,255,.05);color:var(--color-fg);text-align:center;flex:1 1 140px}"+
".bv-capb.main{background:#ff8c42;border-color:#ff8c42;color:#220e02}.bv-capb[hidden]{display:none}"+
"@media print{.bv-capbtn,.bv-capbar,.bv-capwrap{display:none!important}}";
var st=document.createElement('style'); st.textContent=css; document.head.append(st);

/* ---------- kotak hasil ---------- */
var MSG={busy:'Membuat gambar HD…',ready:'Gambar siap: semua baris dan kolom, resolusi tinggi.',hold:'Tekan lama gambar di atas untuk menyimpan atau membagikannya.',
shared:'Gambar sudah dikirim ke menu bagikan.',copied:'Gambar tersalin. Tempel (paste) di chat WhatsApp.',saved:'Gambar tersimpan. Buka WhatsApp, lalu lampirkan dari galeri atau file.',
wait:'Masih ada jendela simpan yang terbuka. Coba lagi sebentar.',noshare:'Menu bagikan tidak tersedia di tampilan ini. Pakai Simpan PNG atau Salin gambar.',
nocopy:'Salin gambar tidak didukung di tampilan ini. Pakai Simpan PNG.',nosave:'Simpan tidak tersedia di tampilan ini. Tekan lama gambar di atas untuk menyimpannya.',
err:'Gambar gagal dibuat. Tutup lalu tekan Capture HD lagi.',empty:'Tabel ini belum berisi data untuk dibuat gambar.'};
var BAD={noshare:1,nocopy:1,nosave:1,err:1,empty:1};
var box=document.createElement('div'); box.className='bv-capwrap'; box.id='bv-cap'; box.hidden=true; box.setAttribute('role','dialog'); box.setAttribute('aria-label','Capture HD');
try{ box.setAttribute('popover','manual'); }catch(e){}
var card=document.createElement('div'); card.className='bv-capcard'; box.append(card);
var hd=document.createElement('div'); hd.className='bv-caphd'; var ht=document.createElement('b'); ht.textContent='Capture HD'; var hx=document.createElement('button'); hx.type='button'; hx.className='bv-capx'; hx.setAttribute('data-capact','close'); hx.setAttribute('aria-label','Tutup'); hx.textContent='✕'; hd.append(ht,hx); card.append(hd);
var view=document.createElement('div'); view.className='bv-capimg'; view.textContent='—'; card.append(view);
Object.keys(MSG).forEach(function(k){ var p=document.createElement('p'); p.className='bv-capmsg'+(BAD[k]?' bad':''); p.setAttribute('data-capmsg',k); p.textContent=MSG[k]; p.hidden=true; card.append(p); });
var acts=document.createElement('div'); acts.className='bv-capacts';
[['share','main','Bagikan ke WhatsApp'],['save','main','Simpan PNG'],['copy','','Salin gambar']].forEach(function(a){ var b=document.createElement('button'); b.type='button'; b.className='bv-capb'+(a[1]?' '+a[1]:''); b.setAttribute('data-capact',a[0]); b.textContent=a[2]; b.hidden=true; acts.append(b); });
card.append(acts); root.append(box);

var cap={blob:null,url:'',name:'',file:null}, dl=null;
try{ if(window.claude&&window.claude.use) window.claude.use('downloads').then(function(x){ dl=x; }).catch(function(){}); }catch(e){}
function msg(k){ box.querySelectorAll('[data-capmsg]').forEach(function(m){ m.hidden=m.getAttribute('data-capmsg')!==k; }); }
function setActs(on){ var f=cap.file, can={share:false,copy:false,save:false};
if(on){ try{ can.share=!!(f&&navigator.canShare&&navigator.canShare({files:cap.files&&cap.files.length?cap.files:[f]})); }catch(e){ can.share=false; }
can.copy=!!(!(cap.parts&&cap.parts.length>1)&&window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write); can.save=!!(dl||!(window.claude&&window.claude.use)); }
box.querySelectorAll('.bv-capacts [data-capact]').forEach(function(x){ x.hidden=!can[x.getAttribute('data-capact')]; }); return can; }
function openBox(){ box.hidden=false; if(typeof box.showPopover==='function'&&box.hasAttribute('popover')){ try{ if(!box.matches(':popover-open')) box.showPopover(); }catch(e){} } }
function closeBox(){ try{ if(box.matches(':popover-open')) box.hidePopover(); }catch(e){} box.hidden=true; }

/* ---------- warna & teks ---------- */
function rgba(c){ if(!c) return null; var m=c.match(/^rgba?\(([^)]+)\)$/);
if(m){ var p=m[1].split(/[\s,\/]+/).filter(Boolean).map(Number), a=p.length>3?p[3]:1; return a<=0?null:'rgba('+p[0]+','+p[1]+','+p[2]+','+a+')'; }
m=c.match(/^color\(srgb\s+([^)]+)\)$/);
if(m){ var q=m[1].split(/[\s\/]+/).filter(Boolean).map(Number), b=q.length>3?q[3]:1; return b<=0?null:'rgba('+Math.round(q[0]*255)+','+Math.round(q[1]*255)+','+Math.round(q[2]*255)+','+b+')'; }
return c==='transparent'?null:c; }
function opaque(c){ return c&&!/,\s*0?\.\d+\)$/.test(c)&&!/,\s*0\)$/.test(c); }
function solidBg(el){ for(var p=el;p;p=p.parentElement){ var b=rgba(getComputedStyle(p).backgroundColor); if(opaque(b)) return b; } return '#0d1117'; }
function fontOf(cs){ return (cs.fontStyle==='italic'?'italic ':'')+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily; }
var mctx=document.createElement('canvas').getContext('2d'); function measure(font,s){ mctx.font=font; return mctx.measureText(s).width; }
function isBlock(cs){ return /^(block|flex|grid|list-item|table)$/.test(cs.display); }
function colFlex(cs){ return /flex/.test(cs.display)&&/column/.test(cs.flexDirection); }
/* isi satu sel -> baris-baris teks (run) dengan gaya masing-masing, mengikuti susunan di layar */
function cellLines(cell){ var lines=[[]];
function nl(){ if(lines[lines.length-1].length) lines.push([]); }
function walk(el,colParent){ el.childNodes.forEach(function(n){
if(n.nodeType===3){ var t=n.textContent.replace(/\s+/g,' '); if(!t.trim()&&!lines[lines.length-1].length) return; if(!t) return; var cs=getComputedStyle(n.parentElement), op=parseFloat(cs.opacity); var tt=cs.textTransform; if(tt==='uppercase') t=t.toUpperCase(); else if(tt==='lowercase') t=t.toLowerCase();
lines[lines.length-1].push({t:t,font:fontOf(cs),color:rgba(cs.color)||'#f4f0ee',alpha:isNaN(op)?1:op,size:parseFloat(cs.fontSize)||13}); return; }
if(n.nodeType!==1) return; var cs2=getComputedStyle(n); if(cs2.display==='none'||n.hidden||/^(SCRIPT|STYLE|SVG)$/i.test(n.tagName)) return;
if(n.tagName==='BR'){ nl(); return; }
var brk=isBlock(cs2)||colParent; if(brk) nl(); walk(n,colFlex(cs2)); if(brk) nl(); }); }
walk(cell,colFlex(getComputedStyle(cell)));
return lines.map(function(l){ if(l.length){ l[0].t=l[0].t.replace(/^\s+/,''); l[l.length-1].t=l[l.length-1].t.replace(/\s+$/,''); } return l.filter(function(r){ return r.t; }); }).filter(function(l){ return l.length; }); }
function bd(cs,side){ var w=parseFloat(cs['border'+side+'Width']), c=rgba(cs['border'+side+'Color']); return w>0&&c&&cs['border'+side+'Style']!=='none'?{w:Math.min(w,2),c:c,d:cs['border'+side+'Style']==='dashed'}:null; }
function mkCell(el,align,cs,span){ cs=cs||getComputedStyle(el); var lines=cellLines(el); lines.forEach(function(l){ l.forEach(function(r){ r.w=measure(r.font,r.t); }); });
var a=align||(cs.textAlign==='center'?'center':(cs.textAlign==='left'||cs.textAlign==='start')?'left':'right');
return {lines:lines,span:span||1,align:a,bg:rgba(cs.backgroundColor),pl:Math.max(6,parseFloat(cs.paddingLeft)||8),pr:Math.max(6,parseFloat(cs.paddingRight)||8),pt:Math.max(4,parseFloat(cs.paddingTop)||6),pb:Math.max(4,parseFloat(cs.paddingBottom)||6),
lh:Math.max.apply(null,[12].concat(lines.map(function(l){ return Math.max.apply(null,[12].concat(l.map(function(r){ return r.size; }))); })))*1.32,bt:bd(cs,'Top'),bb:bd(cs,'Bottom'),bl:bd(cs,'Left'),br:bd(cs,'Right')}; }
function readTable(t){ var rows=[]; Array.from(t.rows).forEach(function(tr){ var cells=[]; Array.from(tr.cells).forEach(function(td){ if(td.style.display==='none'||td.hasAttribute('data-nocap')) return; cells.push(mkCell(td,null,null,td.colSpan||1)); });
if(cells.length) rows.push({cells:cells,bg:rgba(getComputedStyle(tr).backgroundColor)}); }); return rows; }
function readList(ol){ var rows=[]; Array.from(ol.children).forEach(function(li){ if(li.tagName!=='LI') return; var lcs=getComputedStyle(li); if(lcs.display==='none') return;
var kids=Array.from(li.children).filter(function(k){ return getComputedStyle(k).display!=='none'; }), cells=[];
if(!kids.length) cells.push(mkCell(li,'left',lcs));
kids.forEach(function(k,j){ var c=mkCell(k,j===kids.length-1&&kids.length>1?'right':(k.classList.contains('n')?'center':'left')); c.pt=c.pb=7; c.bt=c.bb=c.bl=c.br=null; c.bg=null; cells.push(c); });
var b=bd(lcs,'Bottom'); if(b) cells.forEach(function(c){ c.bb=b; }); rows.push({cells:cells,bg:rgba(lcs.backgroundColor)}); }); return rows; }
function layout(rows){ var n=Math.max.apply(null,rows.map(function(r){ return r.cells.reduce(function(a,c){ return a+c.span; },0); })), cw=new Array(n).fill(0);
function need(c){ return Math.ceil(c.pl+c.pr+Math.max.apply(null,[0].concat(c.lines.map(function(l){ return l.reduce(function(a,r){ return a+r.w; },0); }))))+2; }
rows.forEach(function(r){ var k=0; r.cells.forEach(function(c){ c.col=k; if(c.span===1) cw[k]=Math.max(cw[k],need(c)); k+=c.span; }); });
rows.forEach(function(r){ r.cells.forEach(function(c){ if(c.span>1){ var have=cw.slice(c.col,c.col+c.span).reduce(function(a,b){ return a+b; },0), ex=need(c)-have; if(ex>0) for(var j=0;j<c.span;j++) cw[c.col+j]+=Math.ceil(ex/c.span); } }); });
rows.forEach(function(r){ r.h=Math.ceil(Math.max.apply(null,r.cells.map(function(c){ return c.pt+c.pb+Math.max(1,c.lines.length)*c.lh; }))); });
return cw; }

/* ---------- unit capture: kartu / wrapper tabel ---------- */
function txt(el){ return el?String(el.textContent||'').replace(/\s+/g,' ').trim():''; }
function capTxt(el){ if(!el) return ''; var c=el.cloneNode(true); c.querySelectorAll('[data-nocap]').forEach(function(n){ n.remove(); }); return txt(c); } /* [data-nocap] tidak ikut gambar Capture HD (insentif, 26/12) */
function h2Title(h){ if(!h) return {t:'',s:''}; var t=''; h.childNodes.forEach(function(n){ if(n.nodeType===3) t+=n.textContent; else if(n.nodeType===1&&n.tagName!=='SMALL'&&!n.classList.contains('bv-capbar')&&!n.classList.contains('bv-fsbar')) t+=n.textContent; });
return {t:t.replace(/\s+/g,' ').trim(),s:txt(h.querySelector('small'))}; }
function secBefore(el){ var best=null; document.querySelectorAll('.bv-sec').forEach(function(s){ if(s.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING) best=s; }); return best; }
function unitTitle(u){ var h=u.querySelector(':scope>h2'); if(h) return h2Title(h); var s=secBefore(u); if(s){ var r=h2Title(s.querySelector('h2')); r.s=r.s||capTxt(s.querySelector('p')); return r; } return {t:'Tabel',s:''}; }
function visible(el,u){ for(var p=el;p&&p!==u;p=p.parentElement){ if(p.hidden||getComputedStyle(p).display==='none'&&!p.classList.contains('opt')) return false; } return true; }
function parts(u){ return Array.from(u.querySelectorAll('table, ol.bv-list, ul.bv-list')).filter(function(t){ return !t.closest('.bv-capwrap')&&visible(t,u)&&(t.tagName==='TABLE'?t.rows.length>1:t.querySelector('li .s, li span')); }); }
function partTitle(t){ var w=t.closest('.bv-scroll')||t, p=w.previousElementSibling; if(p&&/^(B|H3|H4)$/.test(p.tagName)) return txt(p);
var c=t.closest('.bv-card'); if(c&&!c.classList.contains('bv-capunit')){ var h=c.querySelector(':scope>h2'); if(h) return h2Title(h).t; } return ''; }

var units=[], seq=0;
function addBtn(u){ if(u.__cap) return; u.__cap=1; u.classList.add('bv-capunit'); if(!u.id) u.id='bvcap-'+(++seq); var b=document.createElement('button'); b.type='button'; b.className='bv-capbtn'; b.textContent='Capture HD';
b.setAttribute('data-capunit',u.id); b.title='Simpan atau bagikan tabel ini sebagai gambar HD (semua baris dan kolom)'; b.setAttribute('aria-label','Capture HD '+(unitTitle(u).t||'tabel')+' untuk dibagikan ke WhatsApp'); b.hidden=true;
var isCard=u.classList.contains('bv-card'), fb=u.querySelector(':scope>.bv-fsbar');
if(fb) fb.prepend(b);
else if(isCard){ var bar=document.createElement('div'); bar.className='bv-capbar bv-noprint'; bar.append(b); u.prepend(bar); }
else { var bar2=document.createElement('div'); bar2.className='bv-capbar flow bv-noprint'; bar2.append(b); u.parentElement.insertBefore(bar2,u); }
if(u.querySelector('[data-draw="hrar"]')){ var b2=b.cloneNode(true); b2.textContent='Ringkas'; b2.setAttribute('data-capslim','7'); b2.title='Gambar ringkas: store, 7 hari terakhir dan MTD, supaya terbaca di WhatsApp'; b2.setAttribute('aria-label','Capture ringkas 7 hari terakhir untuk dibagikan ke WhatsApp'); b.after(b2); u.__capbtn2=b2; }
if(isCard) u.classList.add('bv-hascap'); u.__capbtn=b; units.push(u); }
var cand=Array.from(document.querySelectorAll('.bv-card, .bv-fswrap, [data-draw="cmp"]')).filter(function(e){ return !e.matches('.bv-kpi, .bv-ek, .bv-edetail, .bv-capwrap *'); });
cand.filter(function(e){ return !cand.some(function(o){ return o!==e&&o.contains(e); }); }).forEach(addBtn);
var rq=0; function refresh(){ rq=0; units.forEach(function(u){ var b=u.__capbtn; if(b) b.hidden=!parts(u).length; if(u.__capbtn2) u.__capbtn2.hidden=!parts(u).length; }); }
function req(){ if(!rq) rq=requestAnimationFrame(refresh); }
try{ new MutationObserver(function(ms){ if(ms.some(function(m){ return !box.contains(m.target); })) req(); }).observe(root,{childList:true,subtree:true}); }catch(e){}
setTimeout(refresh,300); setTimeout(refresh,2000); req();

/* ---------- gambar ---------- */
function dmy(s){ var p=String(s||'').split('-'); return p.length===3?(+p[2])+' '+['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'][+p[1]-1]+' '+p[0]:String(s||''); }
/* tabel panjang dipecah per 25 baris jadi beberapa gambar, supaya tetap terbaca di WhatsApp */
var CAP_ROWS=25, CAPPART='', CAPSUF='';
async function render(u){
var tabs=parts(u).filter(function(t){ return t.tagName==='TABLE'; }), body=[];
tabs.forEach(function(t){ Array.from(t.tBodies).forEach(function(tb){ Array.from(tb.rows).forEach(function(tr){ if(!tr.hidden&&getComputedStyle(tr).display!=='none') body.push(tr); }); }); });
if(body.length<=CAP_ROWS+5){ var r1=await render1(u); if(r1) r1.parts=[r1]; return r1; }
var N=Math.ceil(body.length/CAP_ROWS), keepR=body.map(function(tr){ return tr.style.display; }), keepT=tabs.map(function(t){ return t.style.display; }), out=[];
try{
for(var k=0;k<N;k++){
var on=new Set(body.slice(k*CAP_ROWS,(k+1)*CAP_ROWS));
body.forEach(function(tr,i){ tr.style.display=on.has(tr)?keepR[i]:'none'; });
tabs.forEach(function(t,i){ var any=Array.from(t.tBodies).some(function(tb){ return Array.from(tb.rows).some(function(tr){ return on.has(tr); }); }); t.style.display=any?keepT[i]:'none'; });
CAPPART='  ('+(k+1)+'/'+N+')';
var r=await render1(u); if(!r) continue;
r.name=r.name.replace(/\.png$/,'_'+(k+1)+'dari'+N+'.png'); r.rows=on.size; out.push(r);
}
} finally {
CAPPART=''; body.forEach(function(tr,i){ tr.style.display=keepR[i]; }); tabs.forEach(function(t,i){ t.style.display=keepT[i]; });
}
if(!out.length) return null;
return Object.assign({},out[0],{parts:out});
}
async function render1(u){
try{ if(document.fonts&&document.fonts.ready) await document.fonts.ready; }catch(e){}
var ut=unitTitle(u), ps=parts(u); if(!ps.length) return null;
var secs=ps.map(function(t,k){ var rows=t.tagName==='TABLE'?readTable(t):readList(t), cw=layout(rows), pt=partTitle(t);
return {t:t,rows:rows,cw:cw,tw:cw.reduce(function(a,b){ return a+b; },0),th:rows.reduce(function(a,r){ return a+r.h; },0),title:ps.length>1?(pt||(k===0?ut.t:'')):(pt&&pt!==ut.t?pt:''),sub:k===0?ut.s:''}; }).filter(function(s){ return s.rows.length; });
if(!secs.length) return null;
var rcs=getComputedStyle(root), bg=solidBg(secs[0].t.parentElement||secs[0].t), fg=rgba(rcs.getPropertyValue('--color-fg').trim())||'#f4f0ee',
muted=rgba(rcs.getPropertyValue('--color-fg-muted').trim())||fg, line=rgba(rcs.getPropertyValue('--color-border-line').trim())||'rgba(128,128,128,.3)',
head=rcs.getPropertyValue('--bv-head').trim()||rcs.fontFamily, body=rcs.getPropertyValue('--bv-sans').trim()||rcs.fontFamily;
var iv=null; try{ var di=window.dash&&dash.data('info'); iv=di&&di.status==='ok'&&di.data&&di.data[0]; }catch(e){}
var area=B.AREA?B.AREA():'Region 4', tf=(B.state&&B.state.tsh)?'Filter tabel: TSH '+B.state.tsh:'';
var filt=[area,tf,iv?'Data s/d '+dmy(iv.cutoff)+(iv.day?' (hari ke-'+iv.day+'/'+iv.days_in_month+')':''):''].filter(Boolean).join('  ·  ');
var now=new Date(), stamp='bolttech Performance Dashboard  ·  dibuat '+now.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})+' '+now.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
var PAD=24, HH=80, GAP=26;
secs.forEach(function(s){ s.sh=(s.title?24:0)+(s.sub?20:0)+(s.title||s.sub?8:0); });
mctx.font='700 20px '+head; var tw0=measure(mctx.font,ut.t)+PAD*2+20; mctx.font='600 13px '+body; var tw1=measure(mctx.font,filt)+PAD*2; var tw2=Math.max.apply(null,[0].concat(secs.map(function(q){ return measure('700 15px '+head,q.title||''); })))+PAD*2;
var W=Math.ceil(Math.max(tw0,tw1,tw2,420,Math.max.apply(null,secs.map(function(s){ return s.tw+PAD*2; })))), H=Math.ceil(HH+secs.reduce(function(a,s){ return a+s.sh+s.th+GAP; },0)-GAP+PAD+30);
function wrap(t,font,mw){ var out=[], cur=''; String(t||'').split(' ').forEach(function(w){ var nx=cur?cur+' '+w:w; if(cur&&measure(font,nx)>mw){ out.push(cur); cur=w; } else cur=nx; }); if(cur) out.push(cur); return out; }
secs.forEach(function(q){ q.subl=q.sub?wrap(q.sub,'400 12px '+body,Math.max(380,W-PAD*2)):[]; q.sh=(q.title?24:0)+q.subl.length*17+(q.subl.length?3:0)+(q.title||q.sub?8:0); });
H=Math.ceil(HH+secs.reduce(function(a,q){ return a+q.sh+q.th+GAP; },0)-GAP+PAD+30);
var S=Math.max(1,Math.min(3,Math.sqrt(30e6/(W*H)),16000/W,16000/H));
var cv=document.createElement('canvas'); cv.width=Math.round(W*S); cv.height=Math.round(H*S);
var g=cv.getContext('2d'); g.scale(S,S); g.textBaseline='middle';
g.fillStyle=bg; g.fillRect(0,0,W,H);
g.fillStyle='#ff8c42'; g.fillRect(PAD,22,4,26);
g.fillStyle=fg; g.font='700 20px '+head; g.fillText(ut.t+CAPSUF+CAPPART,PAD+14,36);
g.fillStyle=fg; g.font='600 13px '+body; g.fillText(filt,PAD,64);
function ln(b,x1,y1,x2,y2){ if(!b) return; g.strokeStyle=b.c; g.lineWidth=b.w; g.setLineDash(b.d?[3,3]:[]); g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); g.setLineDash([]); }
var y=HH;
secs.forEach(function(s){
if(s.title){ g.fillStyle=fg; g.font='700 15px '+head; g.fillText(s.title,PAD,y+12); y+=24; }
if(s.subl.length){ g.fillStyle=muted; g.font='400 12px '+body; s.subl.forEach(function(t){ g.fillText(t,PAD,y+8); y+=17; }); y+=3; }
if(s.title||s.sub) y+=8;
var x0=PAD, top=y; g.save(); g.beginPath(); g.rect(x0,top,s.tw,s.th); g.clip();
s.rows.forEach(function(r){
if(r.bg){ g.fillStyle=r.bg; g.fillRect(x0,y,s.tw,r.h); }
r.cells.forEach(function(c){ var cx=x0+s.cw.slice(0,c.col).reduce(function(a,b){ return a+b; },0), w2=s.cw.slice(c.col,c.col+c.span).reduce(function(a,b){ return a+b; },0);
if(c.bg){ g.fillStyle=c.bg; g.fillRect(cx,y,w2,r.h); }
if(c.bt) ln(c.bt,cx,y+c.bt.w/2,cx+w2,y+c.bt.w/2);
if(c.bb) ln(c.bb,cx,y+r.h-c.bb.w/2,cx+w2,y+r.h-c.bb.w/2);
if(c.bl) ln(c.bl,cx+c.bl.w/2,y,cx+c.bl.w/2,y+r.h);
if(c.br) ln(c.br,cx+w2-c.br.w/2,y,cx+w2-c.br.w/2,y+r.h);
var tot=c.lines.length*c.lh, ly=y+(r.h-tot)/2+c.lh/2;
c.lines.forEach(function(l){ var lw=l.reduce(function(a,q){ return a+q.w; },0), lx=c.align==='left'?cx+c.pl:c.align==='center'?cx+(w2-lw)/2:cx+w2-c.pr-lw;
l.forEach(function(q){ g.globalAlpha=q.alpha; g.fillStyle=q.color; g.font=q.font; g.fillText(q.t,lx,ly); lx+=q.w; }); g.globalAlpha=1; ly+=c.lh; }); });
y+=r.h; });
g.restore();
g.strokeStyle=line; g.lineWidth=1; g.beginPath(); if(g.roundRect) g.roundRect(x0+.5,top+.5,s.tw-1,s.th-1,10); else g.rect(x0+.5,top+.5,s.tw-1,s.th-1); g.stroke();
y+=GAP; });
g.fillStyle=muted; g.font='400 11px '+body; g.fillText(stamp,PAD,y-GAP+22);
var blob=await new Promise(function(res){ cv.toBlob(res,'image/png'); }), url=cv.toDataURL('image/png');
var clean=function(x){ return String(x||'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,''); };
var name=['bolttech',clean(ut.t).slice(0,60),clean(area).slice(0,40),iv?clean(iv.cutoff):''].filter(Boolean).join('_')+'.png';
return {blob:blob,url:url,name:name}; }

var busy=false;
document.addEventListener('click',async function(ev){ var btn=ev.target.closest&&ev.target.closest('.bv-capbtn'); if(!btn||busy) return; ev.preventDefault(); ev.stopPropagation();
var u=document.getElementById(btn.getAttribute('data-capunit')); if(!u) return;
busy=true; btn.setAttribute('aria-busy','true'); cap.url=''; cap.blob=null; cap.file=null; cap.parts=null; cap.files=[]; cap.next=0; { var sv0=box.querySelector('[data-capact="save"]'); if(sv0) sv0.textContent='Simpan PNG'; } view.replaceChildren(document.createTextNode('—')); openBox(); setActs(false); msg('busy');
var slim=+btn.getAttribute('data-capslim')||0, hid=[];
if(slim){ parts(u).filter(function(t){ return t.tagName==='TABLE'&&t.tHead; }).forEach(function(t){ var nc=t.tHead.rows[0].cells.length;
Array.from(t.rows).forEach(function(tr){ if(tr.cells.length!==nc) return; Array.from(tr.cells).forEach(function(td,i){ if(i>0&&i<nc-1-slim&&td.style.display!=='none'){ hid.push(td); td.style.display='none'; } }); }); }); CAPSUF=' · '+slim+' hari terakhir'; }
try{ var r=await render(u); if(!r){ msg('empty'); return; } if(!r.blob) throw new Error('kosong');
if(slim){ var rn=function(n){ return n.replace(/(_\d+dari\d+)?\.png$/,'_ringkas$1.png'); }; (r.parts||[]).forEach(function(p){ if(p!==r) p.name=rn(p.name); }); r.name=rn(r.name); }
cap.blob=r.blob; cap.url=r.url; cap.name=r.name; cap.parts=r.parts||[r]; try{ cap.file=new File([r.blob],r.name,{type:'image/png'}); }catch(e){ cap.file=null; }
cap.files=cap.parts.map(function(p){ try{ return new File([p.blob],p.name,{type:'image/png'}); }catch(e){ return null; } }).filter(Boolean);
view.replaceChildren(); cap.parts.forEach(function(p,i){ var img=document.createElement('img'); img.src=p.url; img.alt='Pratinjau '+p.name; view.append(img);
if(cap.parts.length>1){ var c=document.createElement('div'); c.style.cssText='font-size:12px;opacity:.75;margin:4px 0 10px'; c.textContent='Gambar '+(i+1)+' dari '+cap.parts.length+(p.rows?' · '+p.rows+' baris':'')+(i===0?' · Bagikan mengirim semua gambar, Simpan PNG satu gambar per ketukan':''); view.append(c); } });
var can=setActs(true); msg(can.share||can.copy||can.save?'ready':'hold'); }
catch(e){ console.error(e); msg('err'); }
finally{ hid.forEach(function(td){ td.style.display=''; }); CAPSUF=''; busy=false; btn.removeAttribute('aria-busy'); } },true);
box.addEventListener('click',async function(ev){ var a=ev.target.closest&&ev.target.closest('[data-capact]'); if(!a){ if(ev.target===box) closeBox(); return; } var k=a.getAttribute('data-capact');
if(k==='close'){ closeBox(); return; } if(!cap.blob) return;
if(k==='share'){ try{ await navigator.share({files:cap.files&&cap.files.length?cap.files:[cap.file],title:cap.name.replace(/\.png$/,'')}); msg('shared'); }catch(e){ if(e&&e.name==='AbortError') return; msg('noshare'); a.hidden=true; } return; }
if(k==='copy'){ try{ await navigator.clipboard.write([new ClipboardItem({'image/png':cap.blob})]); msg('copied'); }catch(e){ msg('nocopy'); a.hidden=true; } return; }
if(k==='save'&&cap.parts&&cap.parts.length>1){ try{ var ok=0; for(var pi=0;pi<cap.parts.length;pi++){ var pp=cap.parts[pi]; if(dl){ var rs=await dl.save({filename:pp.name,data:pp.blob}); if(!rs||rs===true||rs.status==='saved') ok++; } else { /* 2/1/2027: satu ketukan = satu file, Chrome Android membuang unduhan kedua dst. yang tidak lahir dari ketukan */ var n=cap.next||0; pp=cap.parts[n]; var pu=URL.createObjectURL(pp.blob), px=document.createElement('a'); px.href=pu; px.download=pp.name; document.body.append(px); px.click(); px.remove(); setTimeout(function(){ URL.revokeObjectURL(pu); },60000); cap.next=n+1; if(cap.next<cap.parts.length){ a.textContent='Simpan gambar '+(cap.next+1)+' dari '+cap.parts.length; return; } cap.next=0; a.textContent='Simpan PNG'; ok=1; break; } } if(ok) msg('saved'); }
catch(e){ var c2=e&&e.code; if(c2==='declined') return; if(c2==='rate_limited'){ msg('wait'); return; } msg('nosave'); a.hidden=true; } return; }
if(k==='save'&&!dl){ try{ var ou=URL.createObjectURL(cap.blob), x=document.createElement('a'); x.href=ou; x.download=cap.name; document.body.append(x); x.click(); x.remove(); setTimeout(function(){ URL.revokeObjectURL(ou); },60000); msg('saved'); }catch(e){ msg('nosave'); a.hidden=true; } return; }
if(k==='save'&&dl){ try{ var rr=await dl.save({filename:cap.name,data:cap.blob}); if(!rr||rr.status==='saved'||rr===true) msg('saved'); }
catch(e){ var c=e&&e.code; if(c==='declined') return; if(c==='rate_limited'){ msg('wait'); return; } msg('nosave'); a.hidden=true; } } });
document.addEventListener('keydown',function(ev){ if(ev.key==='Escape'&&!box.hidden){ ev.stopPropagation(); closeBox(); } },true);
})();

/* 1 TSH dipilih: sembunyikan panel per TSH dan baris Total yang isinya sama persis dengan baris TSH */
(function(){
var root=document.querySelector('.bv')||document.body, q=0;
function run(){ q=0; var B=window.BV||{}; document.documentElement.classList.toggle('bv-onetsh',!!(B.state&&B.state.tshG));
root.querySelectorAll('table').forEach(function(t){ var rows=[]; Array.from(t.tBodies).forEach(function(tb){ Array.from(tb.rows).forEach(function(tr){ if(!tr.hidden) rows.push(tr); }); });
rows.forEach(function(tr){ tr.classList.remove('bv-duptot'); });
if(rows.length!==2) return; var tot=rows.find(function(tr){ return tr.classList.contains('tot')||/^Total\b/.test((tr.cells[0]&&tr.cells[0].textContent||'').trim()); }), oth=rows.find(function(tr){ return tr!==tot; });
if(!tot||!oth) return; var a=Array.from(tot.cells).slice(1).map(function(c){ return c.textContent.trim(); }).join('|'), b=Array.from(oth.cells).slice(1).map(function(c){ return c.textContent.trim(); }).join('|');
if(a===b) tot.classList.add('bv-duptot'); }); }
try{ new MutationObserver(function(ms){ if(ms.some(function(m){ return !(m.target.closest&&m.target.closest('.bv-capwrap')); }) && !q) q=requestAnimationFrame(run); }).observe(root,{childList:true,subtree:true}); }catch(e){}
setTimeout(run,500);
})();
