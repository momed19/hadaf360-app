// Mona Studio — Arabic news-card designer (HTML canvas in a WebView, offline). Exports Instagram-ready images.
// RN bridge:  RN→page: {type:'bg'|'logo', uri}  ·  page→RN: {type:'ready'|'pickBg'|'pickLogo'|'export', ...}
// Cairo fonts are referenced from ./fonts next to this file (copied by the RN host).
export function editorHtml() {
  return String.raw`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
@font-face{font-family:Cairo;src:url('./fonts/Cairo-Regular.ttf');font-weight:400}
@font-face{font-family:Cairo;src:url('./fonts/Cairo-SemiBold.ttf');font-weight:600}
@font-face{font-family:Cairo;src:url('./fonts/Cairo-Bold.ttf');font-weight:700}
@font-face{font-family:Cairo;src:url('./fonts/Cairo-Black.ttf');font-weight:900}
:root{--bg:#0C0A12;--pan:#17121F;--line:#2A2235;--ink:#F3EEF8;--mut:#9A8FB0;--p1:#C9305E;--p2:#7A1F6B;--gold:#F5C14E}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;font-family:Cairo,sans-serif}
html,body{margin:0;height:100%;background:var(--bg);color:var(--ink);overflow:hidden;user-select:none}
#stage{position:absolute;top:0;left:0;right:0;bottom:214px;display:flex;align-items:center;justify-content:center;padding:10px}
#wrap{position:relative;box-shadow:0 10px 40px #000a;border-radius:6px;overflow:hidden}
#cv{display:block;touch-action:none}
#panel{position:absolute;left:0;right:0;bottom:0;height:214px;background:linear-gradient(180deg,#17121FEE,#0C0A12);border-top:1px solid var(--line);backdrop-filter:blur(8px)}
#tabs{display:flex;overflow-x:auto;border-bottom:1px solid var(--line);scrollbar-width:none}#tabs::-webkit-scrollbar{display:none}
#tabs button{flex:0 0 auto;background:none;border:0;color:var(--mut);padding:10px 14px;font-size:13px;font-weight:700}
#tabs button.on{color:var(--gold);border-bottom:2px solid var(--gold)}
#body{padding:10px 12px;overflow-y:auto;height:168px}
.row{display:flex;gap:8px;align-items:center;margin-bottom:9px;flex-wrap:wrap}
.lbl{color:var(--mut);font-size:12px;min-width:52px}
input[type=text],textarea{flex:1;background:#0C0A12;border:1px solid var(--line);border-radius:10px;color:var(--ink);padding:9px 10px;font-size:15px;text-align:right}
textarea{min-height:52px;resize:none}
input[type=range]{flex:1;accent-color:var(--p1)}
.chip{background:#0C0A12;border:1px solid var(--line);border-radius:999px;color:var(--mut);padding:6px 12px;font-size:12.5px;font-weight:700}
.chip.on{border-color:var(--gold);color:var(--gold);background:#1b1420}
.sw{width:30px;height:30px;border-radius:50%;border:2px solid #0006}
.btn{background:linear-gradient(135deg,var(--p1),var(--p2));color:#fff;border:0;border-radius:12px;padding:12px;font-weight:900;font-size:15px;width:100%}
.btn2{background:#0C0A12;border:1px solid var(--line);color:var(--ink);border-radius:12px;padding:10px 12px;font-weight:700}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.toggle{display:flex;align-items:center;gap:6px}
.sizebtns{display:flex;gap:6px}
#top{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:8px 12px;z-index:5;pointer-events:none}
#top .pill{background:#0008;border-radius:999px;padding:4px 10px;font-size:12px;color:#fff;pointer-events:auto}
</style></head><body>
<div id="top"><span class="pill" id="sizePill">1:1</span><span class="pill" id="hint">اسحب العناصر لتحريكها</span></div>
<div id="stage"><div id="wrap"><canvas id="cv"></canvas></div></div>
<div id="panel"><div id="tabs"></div><div id="body"></div></div>
<script>
var D = {
  size:'1x1', ratio:1, bgType:'gradient', bgImg:null, bg1:'#7A1F6B', bg2:'#C9305E', overlay:0.35, imgZoom:1, imgX:0.5, imgY:0.5,
  cat:'عاجل', catOn:true, catColor:'#E11D48',
  title:'اكتب العنوان هنا', titleSize:0.085, titleColor:'#FFFFFF', titleW:900, titleX:0.5, titleY:0.80, titleAlign:'center', panelOn:true, panelBlur:true,
  body:'', bodySize:0.04, bodyColor:'#F3EEF8', bodyX:0.5, bodyY:0.93,
  logoImg:null, logoSize:0.16, logoX:0.12, logoY:0.08,
  dateOn:true, dateX:0.88, dateY:0.08, dateColor:'#FFFFFF',
  tags:'#مولات_البوز #أخبار', tagsOn:true
};
var SIZES={ '1x1':[1080,1080], '4x5':[1080,1350], '9x16':[1080,1920] };
var CATS=[['عاجل','#E11D48'],['رياضة','#16A34A'],['مشاهير','#9333EA'],['تيك توك','#0EA5E9'],['دولي','#2563EB'],['ترفيه','#DB2777'],['فن','#F59E0B'],['اقتصاد','#0D9488']];
var cv=document.getElementById('cv'), ctx=cv.getContext('2d'), W=1080, H=1080, scale=1, bgCache={}, logoCache={};
function post(o){try{window.ReactNativeWebView.postMessage(JSON.stringify(o));}catch(e){}}

function fitCanvas(){
  var sw=innerWidth-20, sh=innerHeight-214-20, d=SIZES[D.size]; W=d[0]; H=d[1]; D.ratio=W/H;
  var s=Math.min(sw/W, sh/H); scale=s; cv.width=W; cv.height=H;
  var wrap=document.getElementById('wrap'); wrap.style.width=(W*s)+'px'; wrap.style.height=(H*s)+'px';
  cv.style.width=(W*s)+'px'; cv.style.height=(H*s)+'px';
  document.getElementById('sizePill').textContent=D.size.replace('x',':');
  draw();
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function wrapText(text,maxW,font){ctx.font=font;var words=(text||'').split(/\s+/),lines=[],cur='';for(var i=0;i<words.length;i++){var t=cur?cur+' '+words[i]:words[i];if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=words[i];}else{cur=t;}}if(cur){lines.push(cur);}return lines;}

function draw(){
  ctx.clearRect(0,0,W,H);
  // background
  if(D.bgType==='image'&&bgCache.img){
    var im=bgCache.img, ir=im.width/im.height, cr=W/H, dw,dh; if(ir>cr){dh=H*D.imgZoom;dw=dh*ir;}else{dw=W*D.imgZoom;dh=dw/ir;}
    ctx.drawImage(im, (W-dw)*D.imgX, (H-dh)*D.imgY, dw, dh);
  } else if(D.bgType==='gradient'){ var g=ctx.createLinearGradient(0,0,W,H); g.addColorStop(0,D.bg1); g.addColorStop(1,D.bg2); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
  else { ctx.fillStyle=D.bg1; ctx.fillRect(0,0,W,H); }
  // dark overlay for readability (stronger at bottom)
  if(D.overlay>0){ var og=ctx.createLinearGradient(0,0,0,H); og.addColorStop(0,'rgba(0,0,0,'+(D.overlay*0.4)+')'); og.addColorStop(0.55,'rgba(0,0,0,'+(D.overlay*0.5)+')'); og.addColorStop(1,'rgba(0,0,0,'+Math.min(0.92,D.overlay*1.7)+')'); ctx.fillStyle=og; ctx.fillRect(0,0,W,H); }
  // category badge
  if(D.catOn){ var ff='900 '+(W*0.034)+'px Cairo'; ctx.font=ff; var tw=ctx.measureText(D.cat).width, bw=tw+W*0.06, bh=W*0.072, bx=W-W*0.05-bw, by=H*D.titleY-H*0.11-bh;
    if(by<W*0.05){by=W*0.05;} ctx.fillStyle=D.catColor; roundRect(bx,by,bw,bh,bh*0.28); ctx.fill(); ctx.fillStyle='#fff'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(D.cat,bx+bw/2,by+bh/2+2); }
  // title (with glass/blur panel)
  var tFont=D.titleW+' '+(W*D.titleSize)+'px Cairo', maxW=W*0.88;
  var lines=wrapText(D.title,maxW,tFont), lh=W*D.titleSize*1.28, blockH=lines.length*lh;
  var cx=W*D.titleX, by2=H*D.titleY;
  if(D.panelOn){ var pad=W*0.04, pw=maxW+pad*2, px=cx-pw/2, py=by2-blockH-pad*0.6, ph=blockH+pad*1.2;
    if(D.panelBlur&&D.bgType==='image'&&bgCache.img){ try{ ctx.save(); roundRect(px,py,pw,ph,W*0.03); ctx.clip(); ctx.filter='blur('+(W*0.02)+'px)'; var im2=bgCache.img, ir2=im2.width/im2.height, cr2=W/H, dw2,dh2; if(ir2>cr2){dh2=H*D.imgZoom;dw2=dh2*ir2;}else{dw2=W*D.imgZoom;dh2=dw2/ir2;} ctx.drawImage(im2,(W-dw2)*D.imgX,(H-dh2)*D.imgY,dw2,dh2); ctx.filter='none'; ctx.restore(); }catch(e){} }
    ctx.fillStyle='rgba(10,8,16,0.38)'; roundRect(px,py,pw,ph,W*0.03); ctx.fill(); }
  ctx.font=tFont; ctx.fillStyle=D.titleColor; ctx.textAlign=D.titleAlign; ctx.textBaseline='alphabetic';
  ctx.shadowColor='rgba(0,0,0,0.5)'; ctx.shadowBlur=W*0.012; ctx.shadowOffsetY=2;
  var ax=D.titleAlign==='center'?cx:(D.titleAlign==='right'?cx+maxW/2:cx-maxW/2);
  for(var i=0;i<lines.length;i++){ ctx.fillText(lines[i], ax, by2-(lines.length-1-i)*lh); }
  ctx.shadowColor='transparent';
  // body
  if(D.body){ var bFont='600 '+(W*D.bodySize)+'px Cairo', bl=wrapText(D.body,W*0.84,bFont), blh=W*D.bodySize*1.4; ctx.font=bFont; ctx.fillStyle=D.bodyColor; ctx.textAlign='center'; var byy=H*D.bodyY;
    for(var j=0;j<bl.length;j++){ ctx.fillText(bl[j], W*D.bodyX, byy+j*blh); } }
  // hashtags
  if(D.tagsOn&&D.tags){ ctx.font='700 '+(W*0.028)+'px Cairo'; ctx.fillStyle='rgba(255,255,255,0.82)'; ctx.textAlign='center'; ctx.fillText(D.tags, W/2, H-H*0.03); }
  // logo
  if(logoCache.img){ var lw=W*D.logoSize, lh2=lw*(logoCache.img.height/logoCache.img.width); ctx.drawImage(logoCache.img, W*D.logoX-lw/2, H*D.logoY-lh2/2, lw, lh2); }
  // date
  if(D.dateOn){ var dt=new Intl.DateTimeFormat('ar-MA',{day:'2-digit',month:'long',year:'numeric'}).format(new Date()); ctx.font='700 '+(W*0.026)+'px Cairo'; ctx.fillStyle=D.dateColor; ctx.textAlign='center'; ctx.textBaseline='middle';
    var dw3=ctx.measureText(dt).width+W*0.04; ctx.fillStyle='rgba(0,0,0,0.35)'; roundRect(W*D.dateX-dw3/2,H*D.dateY-W*0.028,dw3,W*0.056,W*0.028); ctx.fill(); ctx.fillStyle=D.dateColor; ctx.fillText(dt,W*D.dateX,H*D.dateY+1); }
}

// ---------- drag elements ----------
var dragging=null;
function hit(nx,ny){ // return draggable key at normalized point
  if(logoCache.img){ if(Math.abs(nx-D.logoX)<0.12&&Math.abs(ny-D.logoY)<0.08) return 'logo'; }
  if(D.dateOn&&Math.abs(nx-D.dateX)<0.12&&Math.abs(ny-D.dateY)<0.05) return 'date';
  if(D.body&&Math.abs(ny-D.bodyY)<0.06) return 'body';
  if(Math.abs(ny-D.titleY)<0.1) return 'title';
  return null;
}
cv.addEventListener('touchstart',function(e){ var r=cv.getBoundingClientRect(),t=e.touches[0],nx=(t.clientX-r.left)/r.width,ny=(t.clientY-r.top)/r.height; dragging=hit(nx,ny); },{passive:true});
cv.addEventListener('touchmove',function(e){ if(!dragging)return; var r=cv.getBoundingClientRect(),t=e.touches[0],nx=(t.clientX-r.left)/r.width,ny=(t.clientY-r.top)/r.height;
  if(dragging==='title'){D.titleX=Math.max(0.1,Math.min(0.9,nx));D.titleY=Math.max(0.15,Math.min(0.97,ny));}
  else if(dragging==='body'){D.bodyX=nx;D.bodyY=ny;} else if(dragging==='logo'){D.logoX=nx;D.logoY=ny;} else if(dragging==='date'){D.dateX=nx;D.dateY=ny;}
  draw(); },{passive:true});
cv.addEventListener('touchend',function(){dragging=null;});

// ---------- panel UI ----------
var TABS=[['bg','الخلفية'],['title','العنوان'],['body','النص'],['cat','التصنيف'],['logo','الشعار'],['extra','تاريخ/وسوم'],['export','تصدير']];
var tab='bg';
function el(h){var d=document.createElement('div');d.innerHTML=h;return d.firstElementChild;}
function colorRow(label,key){ var COLORS=['#FFFFFF','#111111','#F5C14E','#E11D48','#16A34A','#0EA5E9','#9333EA','#F59E0B'];
  return '<div class="row"><span class="lbl">'+label+'</span>'+COLORS.map(function(c){return '<button class="sw" style="background:'+c+'" data-col="'+key+'|'+c+'"></button>';}).join('')+'</div>'; }
function renderTabs(){ document.getElementById('tabs').innerHTML=TABS.map(function(t){return '<button data-tab="'+t[0]+'" class="'+(tab===t[0]?'on':'')+'">'+t[1]+'</button>';}).join(''); }
function renderBody(){ var b=document.getElementById('body'), h='';
  if(tab==='bg'){ h+='<div class="row"><span class="lbl">النوع</span><button class="chip" data-bg="gradient">تدرّج</button><button class="chip" data-bg="color">لون</button><button class="chip" data-pick="bg">📷 صورة</button></div>';
    h+='<div class="row"><span class="lbl">ألوان</span>'+['#7A1F6B,#C9305E','#1E3A8A,#0EA5E9','#166534,#16A34A','#7C2D12,#F59E0B','#111827,#374151','#831843,#DB2777'].map(function(p){var a=p.split(',');return '<button class="sw" style="background:linear-gradient(135deg,'+a[0]+','+a[1]+');width:40px" data-grad="'+p+'"></button>';}).join('')+'</div>';
    h+='<div class="row"><span class="lbl">تعتيم</span><input type="range" min="0" max="1" step="0.05" value="'+D.overlay+'" data-k="overlay"></div>';
    h+='<div class="row"><span class="lbl">تكبير الصورة</span><input type="range" min="1" max="2.2" step="0.05" value="'+D.imgZoom+'" data-k="imgZoom"></div>'; }
  if(tab==='title'){ h+='<div class="row"><textarea data-t="title" placeholder="العنوان">'+D.title+'</textarea></div>';
    h+='<div class="row"><span class="lbl">الحجم</span><input type="range" min="0.05" max="0.14" step="0.005" value="'+D.titleSize+'" data-k="titleSize"></div>';
    h+='<div class="row"><span class="lbl">الوزن</span><button class="chip" data-tw="700">عريض</button><button class="chip" data-tw="900">أسود</button><button class="chip" data-tw="600">عادي</button></div>';
    h+='<div class="row"><span class="lbl">محاذاة</span><button class="chip" data-ta="right">يمين</button><button class="chip" data-ta="center">وسط</button><button class="chip" data-ta="left">يسار</button></div>';
    h+=colorRow('اللون','titleColor');
    h+='<div class="row"><label class="toggle"><input type="checkbox" data-c="panelOn" '+(D.panelOn?'checked':'')+'> لوح خلف النص</label><label class="toggle"><input type="checkbox" data-c="panelBlur" '+(D.panelBlur?'checked':'')+'> تضبيب</label></div>'; }
  if(tab==='body'){ h+='<div class="row"><textarea data-t="body" placeholder="نص فرعي / تفاصيل (اختياري)">'+D.body+'</textarea></div>'; h+='<div class="row"><span class="lbl">الحجم</span><input type="range" min="0.025" max="0.06" step="0.003" value="'+D.bodySize+'" data-k="bodySize"></div>'+colorRow('اللون','bodyColor'); }
  if(tab==='cat'){ h+='<div class="row"><label class="toggle"><input type="checkbox" data-c="catOn" '+(D.catOn?'checked':'')+'> إظهار التصنيف</label></div><div class="row">'+CATS.map(function(c){return '<button class="chip '+(D.cat===c[0]?'on':'')+'" data-cat="'+c[0]+'|'+c[1]+'">'+c[0]+'</button>';}).join('')+'</div>'; }
  if(tab==='logo'){ h+='<div class="row"><button class="chip" data-pick="logo">📷 اختر الشعار</button>'+(logoCache.img?'<button class="chip" data-rmlogo="1">حذف</button>':'')+'</div>'; h+='<div class="row"><span class="lbl">الحجم</span><input type="range" min="0.08" max="0.32" step="0.01" value="'+D.logoSize+'" data-k="logoSize"></div><div class="row"><span class="lbl" style="font-size:11px">اسحب الشعار فوق الصورة لتحريكه</span></div>'; }
  if(tab==='extra'){ h+='<div class="row"><label class="toggle"><input type="checkbox" data-c="dateOn" '+(D.dateOn?'checked':'')+'> التاريخ</label><label class="toggle"><input type="checkbox" data-c="tagsOn" '+(D.tagsOn?'checked':'')+'> الوسوم</label></div><div class="row"><input type="text" data-t="tags" value="'+D.tags+'" placeholder="#وسوم"></div>'+colorRow('لون التاريخ','dateColor'); }
  if(tab==='export'){ h+='<div class="row"><span class="lbl">المقاس</span><button class="chip" data-sz="1x1">مربع 1:1</button><button class="chip" data-sz="4x5">عمودي 4:5</button><button class="chip" data-sz="9x16">ستوري 9:16</button></div>';
    h+='<div class="row"><button class="btn" data-exp="save">💾 حفظ في المعرض</button></div><div class="row"><button class="btn2" data-exp="share" style="flex:1">📤 مشاركة إلى إنستغرام</button></div>'; }
  b.innerHTML=h;
}
function refresh(){ renderTabs(); renderBody(); }

document.addEventListener('input',function(e){ var t=e.target;
  if(t.dataset.k){ D[t.dataset.k]=parseFloat(t.value); draw(); }
  if(t.dataset.t){ D[t.dataset.t]=t.value; draw(); }
  if(t.dataset.c!=null){ D[t.dataset.c]=t.checked; draw(); }
});
document.addEventListener('click',function(e){ var t=e.target.closest('[data-tab],[data-bg],[data-grad],[data-col],[data-tw],[data-ta],[data-cat],[data-pick],[data-rmlogo],[data-sz],[data-exp]'); if(!t)return; var d=t.dataset;
  if(d.tab){tab=d.tab;refresh();return;}
  if(d.bg){D.bgType=d.bg;draw();}
  if(d.grad){var a=d.grad.split(',');D.bg1=a[0];D.bg2=a[1];D.bgType='gradient';draw();}
  if(d.col){var a2=d.col.split('|');D[a2[0]]=a2[1];draw();}
  if(d.tw){D.titleW=d.tw;draw();}
  if(d.ta){D.titleAlign=d.ta;draw();}
  if(d.cat){var a3=d.cat.split('|');D.cat=a3[0];D.catColor=a3[1];D.catOn=true;refresh();draw();}
  if(d.pick){post({type:d.pick==='bg'?'pickBg':'pickLogo'});}
  if(d.rmlogo){logoCache.img=null;D.logoImg=null;refresh();draw();}
  if(d.sz){D.size=d.sz;fitCanvas();refresh();}
  if(d.exp){ doExport(d.exp); }
});
function loadImg(uri,cb){var im=new Image();im.onload=function(){cb(im);};im.onerror=function(){cb(null);};im.src=uri;}
window.addEventListener('message',onRN); document.addEventListener('message',onRN);
function onRN(ev){ var m; try{m=JSON.parse(ev.data);}catch(e){return;}
  if(m.type==='bg'){ loadImg(m.uri,function(im){ if(im){bgCache.img=im;D.bgType='image';draw();} }); }
  if(m.type==='logo'){ loadImg(m.uri,function(im){ if(im){logoCache.img=im;refresh();draw();} }); }
}
function doExport(kind){ draw(); var data=cv.toDataURL('image/jpeg',0.95); post({type:'export',mode:kind,data:data,size:D.size}); }

document.fonts.load('900 40px Cairo').then(function(){return document.fonts.ready;}).then(function(){ fitCanvas(); refresh(); post({type:'ready'}); });
window.addEventListener('resize',fitCanvas);
setTimeout(function(){ if(!W){fitCanvas();refresh();} },800);
</script></body></html>`;
}
