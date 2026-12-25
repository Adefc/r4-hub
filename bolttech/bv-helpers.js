(function(){
  var L=d3.formatLocale({decimal:',',thousands:'.',grouping:[3],currency:['Rp','']});
  var f0=L.format(',.0f'),f1=L.format(',.1f'),f2=L.format(',.2f');
  function rp(v){ if(v==null||isNaN(v)) return '—'; var a=Math.abs(v),s=v<0?'−':'';
    if(a>=1e9) return s+'Rp '+f2(a/1e9)+' M'; if(a>=1e6) return s+'Rp '+f1(a/1e6)+' jt'; if(a>=1e3) return s+'Rp '+f0(a/1e3)+' rb'; return s+'Rp '+f0(a); }
  function pct(v,d){ return (v==null||isNaN(v))?'—':L.format(',.'+(d||0)+'f')(v*100)+'%'; }
  function spct(v){ return (v==null||isNaN(v))?'—':(v>0?'+':v<0?'−':'')+f0(Math.abs(v)*100)+'%'; }
  function status(e){ return e>=1?'ok':e>=0.85?'warn':'bad'; }
  function enc(s){ return String(s).replace(/%/g,'%25').replace(/&/g,'%26').replace(/=/g,'%3D'); }
  window.BV={rp:rp,pct:pct,spct:spct,f0:f0,status:status,enc:enc,ORDER:['Ade','Hartanto','Imron','Luh De','Citra'],
    state:{tsh:'',status:'',sort:'est_pct',dir:-1},
    fmt:function(v,k){ return k==='rp'?rp(v):k==='pct'?pct(v):k==='pct1'?pct(v,1):k==='spct'?spct(v):k==='int'?f0(v):String(v); },
    mk:function(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; },
    mark:function(e,s,f,w){ e.setAttribute('data-source',s); e.setAttribute('data-field',f); if(w) e.setAttribute('data-where',w); return e; }
  };
})();
