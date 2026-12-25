// Shell and step engine for all the labs. A lab is data: LABS[n]={t,sub,cases,why,init,steps,sheet,qs,end}.
// Every text is a pair [arabic, english]; T() picks the language.
const $=(q,e=document)=>e.querySelector(q),LABS={},P={},Z={};
let EN=0,S=null,NOW=0,held=null,raf=0;
const T=a=>Array.isArray(a)?a[EN]:a,L=(a,e)=>EN?e:a;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*clamp(t,0,1);
const B=(id,t,go)=>`<button id="${id}" class="${go?'go':''}">${t}</button>`;
const say=(t,k='')=>{const m=$('#msg');m.textContent=T(t)||'';m.className=k};
const lab=()=>LABS[NOW],steps=()=>{const s=lab().steps;return typeof s=='function'?s(S):s},cs=()=>lab().cases?.[S.c]||{};
const val=(f,...a)=>typeof f=='function'?f(S,...a):f;
// ---------- drawing helpers. The bench is 1000x560; walls and table reach further for wide screens
const tx=(x,y,t,s=17,f='#16243a',a='middle',w=700)=>{const v=T(t),r=/[\u0600-\u06ff]/.test(v);return `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="${r?({start:'end',end:'start'}[a]||a):a}" font-weight="${w}" direction="${r?'rtl':'ltr'}">${v}</text>`},lt=tx;   // the Arabic labels run right to left, the English ones left to right
const pos=id=>S.drag&&S.drag.id==id?[S.drag.x,S.drag.y]:P[id];
const it=(id,x,y,g)=>{P[id]=[x,y];const[a,b]=pos(id);return`<g data-id="${id}" class="h" transform="translate(${a} ${b})">${g}</g>`};   // something to click or drag
const zn=(id,x,y,w,h,g='')=>{Z[id]=[x,y,w,h];return`<g data-id="${id}" class="h">${g}<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" fill="transparent"/></g>`};   // a place to drop on
const DEF=`<defs><linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".35" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#7d92ad" stop-opacity=".35"/></linearGradient>
<linearGradient id="bl" x1="0" x2="1"><stop offset="0" stop-color="#b3202a"/><stop offset="1" stop-color="#6d0c14"/></linearGradient><linearGradient id="mt" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f7f9fc"/><stop offset="1" stop-color="#b9c5d5"/></linearGradient>
<linearGradient id="nv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2f4c78"/><stop offset="1" stop-color="#1a2d4b"/></linearGradient><radialGradient id="fur" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#d9b48a"/><stop offset="1" stop-color="#b0834f"/></radialGradient></defs>`;
const wall=(h=440)=>`<rect x="-125" width="1250" height="${h}" fill="#d5dfec"/><path d="M-125 0H1125V22H-125Z" fill="#1f3557"/>`;
const bench=(y=440)=>wall(y)+`<rect x="-125" y="${y}" width="1250" height="${560-y}" fill="#f3f5f8"/><rect x="-125" y="${y}" width="1250" height="7" fill="#fff"/><rect x="-125" y="538" width="1250" height="22" fill="#1f3557"/>`;
const plain=(f='#e6ecf4')=>`<rect x="-125" width="1250" height="560" fill="${f}"/>`;
const sh=(x,y,r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r/7}" fill="#b9c5d5"/>`;
// a blood tube: origin at the middle of its base; layers = [[colour, height], ...] from the bottom up
const tube=(cap,layers,h=190,w=38,lab='')=>{let y=0,g='';for(const[c,k]of layers){g+=`<rect x="${-w/2}" y="${y-k}" width="${w}" height="${k+.6}" fill="${c}"/>`;y-=k}const id='c'+w+'_'+h;return`<clipPath id="${id}"><path d="M${-w/2} ${-h}H${w/2}V${-w/2}A${w/2} ${w/2} 0 0 1 ${-w/2} ${-w/2}Z"/></clipPath><path d="M${-w/2} ${-h}H${w/2}V${-w/2}A${w/2} ${w/2} 0 0 1 ${-w/2} ${-w/2}Z" fill="#fff" opacity=".65"/><g clip-path="url(#${id})">${g}</g><path d="M${-w/2} ${-h}H${w/2}V${-w/2}A${w/2} ${w/2} 0 0 1 ${-w/2} ${-w/2}Z" fill="url(#gl)" stroke="#8fa2bd"/>${lab?`<rect x="${-w/2}" y="${-h*.62}" width="${w}" height="34" fill="#fff"/>`+tx(0,-h*.62+22,lab,12):''}${cap?`<rect x="${-w/2-5}" y="${-h-22}" width="${w+10}" height="30" rx="5" fill="${cap}"/>`:''}`};
const rack=(x,w,y=440)=>`<path d="M${x} ${y-62}H${x+w}V${y-50}H${x}ZM${x} ${y-10}H${x+w}V${y+4}H${x}Z" fill="#5a6d88"/><path d="M${x+4} ${y-60}V${y}M${x+w-4} ${y-60}V${y}" stroke="#5a6d88" stroke-width="8"/>`;
const bottle=(c,name,sub='')=>`<path d="M-24 -190H24V-164Q50 -152 50 -128V0H-50V-128Q-50 -152 -24 -164Z" fill="#fff" opacity=".55"/><path d="M-49 -120H49V-1H-49Z" fill="${c}"/><path d="M-24 -190H24V-164Q50 -152 50 -128V0H-50V-128Q-50 -152 -24 -164Z" fill="url(#gl)" stroke="#8fa2bd"/><rect x="-28" y="-200" width="56" height="14" rx="4" fill="#1f3557"/><rect x="-45" y="-92" width="90" height="54" rx="3" fill="#fff" stroke="#1f3557" stroke-width="2"/>${tx(0,-68,name,16)}${sub?tx(0,-48,sub,12,'#a3221b'):''}`;
const beaker=(c,h=50)=>`<path d="M-40 -84H40L34 0H-34Z" fill="#fff" opacity=".6"/><path d="M${-34-h/84*6} ${-h}H${34+h/84*6}L34 0H-34Z" fill="${c}"/><path d="M-40 -84H40L34 0H-34Z" fill="url(#gl)" stroke="#8fa2bd" stroke-width="2"/>`;
const slideg=(g='')=>`<path d="M-120 -16H120V16H-120Z" fill="#eef6fd" stroke="#8fa2bd" stroke-width="2"/><rect x="-120" y="-16" width="44" height="32" fill="#cfd9e8"/>${g}`;
const drop=(c='#a5131e',s=1)=>`<path transform="scale(${s})" d="M0 -16Q12 2 0 9Q-12 2 0 -16Z" fill="${c}"/>`;
const clock=(x,y,p,t)=>`<g transform="translate(${x} ${y})"><circle r="56" fill="#fff" stroke="#1f3557" stroke-width="7"/><path d="M0 0L0 -46A46 46 0 ${p>.5?1:0} 1 ${(46*Math.sin(p*6.2831)).toFixed(1)} ${(-46*Math.cos(p*6.2831)).toFixed(1)}Z" fill="#c9a227"/><path d="M0 0L${40*Math.sin(p*6.2831)} ${-40*Math.cos(p*6.2831)}" stroke="#1f3557" stroke-width="5" stroke-linecap="round"/>${tx(0,86,t,20)}</g>`;
const scope=(name,o={})=>{const r=o.r||240,x=o.x||500,y=o.y||282,k=o.k||1,w=r*2*k*1.25,bl=o.blur||0;return`<circle cx="${x}" cy="${y}" r="${r+16}" fill="#0b111c"/><clipPath id="eye"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><g clip-path="url(#eye)"><rect x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}" fill="#e9e6e0"/>${name&&k<.79?[-1,0,1].map(i=>[-1,0,1].map(j=>`<image href="img/${name}.jpg" transform="translate(${x+i*w} ${y+j*w}) scale(${i?-1:1} ${j?-1:1})" x="${-w/2}" y="${-w/2}" width="${w+1}" height="${w+1}" preserveAspectRatio="xMidYMid slice" style="filter:blur(${bl.toFixed(1)}px)"/>`).join('')).join(''):name?`<image href="img/${name}.jpg" x="${x-w/2+(o.dx||0)}" y="${y-w/2+(o.dy||0)}" width="${w}" height="${w}" preserveAspectRatio="xMidYMid slice" style="filter:blur(${bl.toFixed(1)}px)"/>`:''}${o.g||''}</g>`};
const credit=t=>`<text x="500" y="553" font-size="13" text-anchor="middle" fill="#33486a" direction="ltr">${t}</text>`;
const wrap=(s,n)=>{const o=[''];for(const w of s.split(' ')){if((o[o.length-1]+' '+w).trim().length>n)o.push(w);else o[o.length-1]=(o[o.length-1]+' '+w).trim()}return o};
const para=(x,y,t,n,s=18,f='#16243a',a='middle',lh=1.5)=>wrap(T(t),n).map((l,i)=>tx(x,y+i*s*lh,l,s,f,a,600)).join('');
const card=(x,y,w,h,t,lines=[],hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#fff" stroke="${hot?'#c9a227':'#1f3557'}" stroke-width="${hot?5:2}"/><path d="M${x} ${y+38}V${y+8}Q${x} ${y} ${x+8} ${y}H${x+w-8}Q${x+w} ${y} ${x+w} ${y+8}V${y+38}Z" fill="#1f3557"/>${tx(x+w/2,y+26,t,17,'#fff')}${lines.map((l,i)=>tx(x+w/2,y+66+i*28,l,16)).join('')}`;
const spin=(x,y,p,lid=1,a=0)=>{const q=p>0&&p<1?p*2600:a;return`<g transform="translate(${x} ${y})"><path d="M-150 -40H150L170 90H-170Z" fill="url(#nv)"/><ellipse cy="-40" rx="150" ry="52" fill="#dfe7f1" stroke="#1f3557" stroke-width="6"/><g transform="scale(1 .35) translate(0 -114) rotate(${q})"><circle r="120" fill="#aebccf"/>${[0,60,120,180,240,300].map(d=>`<rect x="-9" y="-112" width="18" height="50" rx="8" transform="rotate(${d})" fill="#5a6d88"/>`).join('')}<circle r="22" fill="#1f3557"/></g>${p>0&&p<1?`<ellipse cy="-40" rx="120" ry="38" fill="#fff" opacity=".45"/>`:''}<rect x="-60" y="22" width="120" height="42" rx="5" fill="#0b1726"/>${lt(0,51,p>0&&p<1?'▶ RUN':'READY',20,p>0&&p<1?'#7fd6a0':'#f3d673')}</g>`};
const ring=(x,y,r)=>`<circle class="pulse" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#c9a227" stroke-width="6" pointer-events="none"/>`;
// ---------- engine
const fresh=c=>({c,step:0,k:0,p:0,seed:1+Math.floor(Math.random()*1e6),ans:{},...(lab().init?lab().init(c):{})});
function draw(){
 const s=steps(),st=s[Math.min(S.step,s.length-1)],g=$('#sc');if(!g)return;
 let h=st.v(S,st);
 if(!S.film&&!S.drag&&S.step<s.length){const id=st.k=='drag'||st.k=='rub'?st.it:st.k=='tap'?val(st.on):0,q=id&&(P[id]||Z[id]);if(q&&!(st.k=='tap'&&S.k))h+=ring(q[0]+(st.hx||0),q[1]+(st.hy||0),st.hr||46);if(S.near&&st.k=='drag'&&Z[val(st.to)]);}
 if(S.drag&&st.k=='drag'){const z=Z[val(st.to)];if(z)h+=`<rect class="pulse" x="${z[0]-z[2]/2-6}" y="${z[1]-z[3]/2-6}" width="${z[2]+12}" height="${z[3]+12}" rx="14" fill="none" stroke="#c9a227" stroke-width="6" pointer-events="none"/>`}
 g.innerHTML=h;
}
function stage(){$('#stage').innerHTML=`<svg id="sv" viewBox="0 0 1000 560" direction="${L('rtl','ltr')}" role="img" aria-label="${T(lab().t)}" font-family="Cairo,Arial">${DEF}<g id="sc"></g></svg>`;wire()}
const last=(st,y)=>{if(st.fx)st.fx(S);S.step++;S.k=0;S.p=0;S.x=null;S.drag=null;S.got=0;say(y||st.ok||'', y||st.ok?'ok':'');render()};
function later(f,ms){const me=S,q=S.step;S.busy=1;setTimeout(()=>{if(S===me&&S.step==q){S.busy=0;f()}else me.busy=0},ms)}
function glide(id,to,f){const a=pos(id).slice(),t0=performance.now(),me=S,q=S.step;S.busy=1;const k=n=>{if(S!==me||S.step!=q)return;const p=Math.min(1,(n-t0)/420),e=p*p*(3-2*p);S.drag={id,x:lerp(a[0],to[0],e),y:lerp(a[1],to[1],e)-40*Math.sin(Math.PI*e)};draw();if(p<1)requestAnimationFrame(k);else{S.busy=0;f()}};requestAnimationFrame(k)}
function tap(id){
 const st=steps()[S.step];if(!st||S.busy)return;
 if(st.k=='tap'){if(id==val(st.on)){S.k++;draw();if(st.m>1)say(`${S.k} / ${st.m}`);if(S.k>=(st.m||1))later(()=>last(st),st.ms||450)}else if(st.bad&&T(st.bad[id]||st.bad['*']))say(st.bad[id]||st.bad['*'],'bad')}
 else if(st.k=='drag'){const to=val(st.to);if(id==st.it||id==to){P[st.it]&&Z[to]&&glide(st.it,Z[to],()=>last(st))}else if(st.bad&&(st.bad[id]||st.bad['*']))say(st.bad[id]||st.bad['*'],'bad')}
 else if(st.k=='sort'){const n=st.items.findIndex((x,i)=>'i'+i==id);if(n>=0){S.sel=n;say(L('اختار وين بتنحط.','Now choose where it goes.'));draw()}else if(S.sel!=null&&Z[id])put(st,S.sel,id)}
 else if(st.k=='multi'&&id)pickM(st,id);
}
function put(st,n,id){const b=st.items[n];if(b.bin==id){S.sorted[n]=1;S.sel=null;say(b.ok,'ok');draw();if(st.items.every((_,i)=>S.sorted[i]))later(()=>last(st),900)}else say(b.no||st.no,'bad');S.drag=null;draw()}
function pickM(st,id){S.got=S.got||{};if(S.got[id])return;const w=val(st.want);if(w.includes(id)){S.got={...S.got,[id]:1};say(st.msg?.[id]||'','ok');draw();if(w.every(x=>S.got[x]))later(()=>last(st),900)}else if(Z[id])say(st.bad?.[id]||st.no,'bad')}
function wire(){
 const sv=$('#sv');let g=null;const pt=e=>{const r=sv.getBoundingClientRect(),k=1000/r.width;return[(e.clientX-r.left)*k,(e.clientY-r.top)*k]};
 sv.onpointerdown=e=>{const id=e.target.closest?.('[data-id]')?.dataset.id;if(!id||S.busy)return;const st=steps()[S.step];if(!st)return;const a=pt(e);
  const d=(st.k=='drag'||st.k=='rub')&&id==st.it||st.k=='sort'&&/^i\d+$/.test(id)&&!S.sorted[+id.slice(1)];
  g={id,a,m:0,o:d?[a[0]-pos(id)[0],a[1]-pos(id)[1]]:0,l:a[0]};if(d)sv.setPointerCapture(e.pointerId)};
 sv.onpointermove=e=>{if(!g||!g.o)return;const a=pt(e);if(!g.m&&Math.hypot(a[0]-g.a[0],a[1]-g.a[1])<5)return;g.m=1;const st=steps()[S.step];
  if(st.k=='rub'){S.p=Math.min(1,S.p+Math.abs(a[0]-g.l)/(st.len||1800));g.l=a[0];S.x=clamp(a[0]-g.a[0],-(st.w||60),st.w||60);if(S.p>=1){g=null;S.x=null;return last(st)}}else S.drag={id:g.id,x:clamp(a[0]-g.o[0],0,1000),y:clamp(a[1]-g.o[1],20,545)};draw()};
 sv.onpointerup=sv.onpointercancel=()=>{if(!g)return;const q=g,st=steps()[S.step];g=null;if(!q.m)return tap(q.id);if(!q.o||st.k=='rub'){S.x=null;return draw()}
  const c=S.drag;S.drag=null;if(!c)return;const hit=Object.keys(Z).find(z=>z!=q.id&&Math.abs(c.x-Z[z][0])<Z[z][2]/2+34&&Math.abs(c.y-Z[z][1])<Z[z][3]/2+44&&(st.k=='sort'||z==val(st.to)))||Object.keys(Z).find(z=>z!=q.id&&Math.abs(c.x-Z[z][0])<Z[z][2]/2&&Math.abs(c.y-Z[z][1])<Z[z][3]/2);
  if(st.k=='sort'){if(hit)put(st,+q.id.slice(1),hit);else draw()}else if(hit==val(st.to))last(st);else{if(hit&&st.bad)say(st.bad[hit]||st.bad['*']||'','bad');draw()}};
}
function hold(id,f){const b=$(id);if(!b)return;const on=e=>{e.preventDefault();held=f;let t=performance.now();cancelAnimationFrame(raf);const k=n=>{if(!held)return;held(Math.min(.05,(n-t)/1000));t=n;draw();raf=requestAnimationFrame(k)};raf=requestAnimationFrame(k)},off=()=>{if(!held)return;held=null;cancelAnimationFrame(raf)};b.onpointerdown=on;b.onpointerup=b.onpointerleave=b.onpointercancel=off;b.onkeydown=e=>{if((e.key==' '||e.key=='Enter')&&!e.repeat)on(e)};b.onkeyup=off;b.onblur=off;b.oncontextmenu=e=>e.preventDefault()}
function ctl(){
 const c=$('#ctl'),st=steps()[S.step];c.innerHTML='';if(!st)return;
 if(st.k=='tap'||st.k=='drag'){c.innerHTML=B('do',T(st.b)||L('اعملها','Do it'));$('#do').onclick=()=>tap(st.k=='tap'?val(st.on):st.it)}
 if(st.k=='rub'){c.innerHTML=B('do',T(st.b)||L('اخلط','Mix'));$('#do').onclick=()=>{if(S.busy)return;anim(st,900)}}
 if(st.k=='wait'){c.innerHTML=B('do',T(st.b),1);$('#do').onclick=()=>{if(S.busy)return;$('#do').disabled=true;anim(st,st.ms||2000)}}
 if(st.k=='look'){c.innerHTML=B('do',T(st.b)||L('كمّل','Continue'),1);$('#do').onclick=()=>last(st)}
 if(st.k=='hold'){const goal=val(st.goal),tol=st.tol,f=st.key;c.innerHTML=B('dr',T(st.b),1)+B('mi',L('نزّل شوي','A little less'))+B('pl',L('زيد شوي','A little more'))+B('ok',T(st.d)||L('وقفت عند العلامة','I stopped at the mark'));
  const mx=st.max||goal*1.3,q=st.nud||tol/2;hold('#dr',d=>{S[f]=Math.min(mx,S[f]+d*st.rate*(S[f]>goal*.9?.45:1))});$('#mi').onclick=()=>{S[f]=Math.max(0,S[f]-q);draw()};$('#pl').onclick=()=>{S[f]=Math.min(mx,S[f]+q);draw()};
  $('#ok').onclick=()=>{const e=S[f]-goal;if(Math.abs(e)>tol*1.001)return say(e<0?st.lo||L('لسا ما وصلت العلامة، كمّل.','Not at the mark yet. Keep going.'):st.hi||L('زاد عن العلامة. نزّل شوي.','It is above the mark. Take a little out.'),'bad');S[f]=goal;last(st)}}
 if(st.k=='slide'){const f=st.key;c.innerHTML=`<label for="sl">${T(st.l)}</label><input id="sl" type="range" min="${st.min}" max="${st.max}" step="${st.st||1}" value="${S[f]}">${st.show?`<output id="so" dir="ltr">${st.show(S[f])}</output>`:''}`+B('ok',T(st.d)||L('تمام','Done'),1);
  $('#sl').oninput=e=>{S[f]=+e.target.value;if(st.show)$('#so').textContent=st.show(S[f]);draw()};$('#ok').onclick=()=>{const g=val(st.goal);if(Math.abs(S[f]-g)>st.tol*1.001)return say(typeof st.no=='function'?st.no(S,S[f]-g):st.no,'bad');S[f]=g;last(st)}}
 if(st.k=='pick'){const o=val(st.o);c.innerHTML=`<b class="q">${T(val(st.q))}</b>`+o.map((x,i)=>B('o'+i,T(x))).join('');o.forEach((x,i)=>$('#o'+i).onclick=e=>{if(S.busy)return;if(i==val(st.a)){e.target.classList.add('yes');say(val(st.yes)||L('صح.','Correct.'),'ok');later(()=>last(st,val(st.yes)),650)}else{e.target.classList.add('nope');const n=val(st.no);say(Array.isArray(n)&&Array.isArray(n[i])?n[i]:n||L('مش هاي. فكّر مرة ثانية.','Not this one. Think again.'),'bad')}})}
 if(st.k=='sort')c.innerHTML=`<span>${L('جرّ القطعة، أو اكبس عليها وبعدها على المكان.','Drag an item, or click it and then click its place.')}</span>`;
 if(st.k=='multi')c.innerHTML=`<span>${T(st.h)||L('اكبس على كل الأشياء الصح.','Click all the correct ones.')}</span>`;
 if(st.extra)c.insertAdjacentHTML('beforeend',st.extra(S));
}
function anim(st,ms){const t0=performance.now(),me=S,q=S.step,a=S.p;S.busy=1;if(matchMedia('(prefers-reduced-motion:reduce)').matches)ms=60;const k=n=>{if(S!==me||S.step!=q)return;S.p=Math.min(1,a+(n-t0)/ms*(1-a));if(st.k=='rub')S.x=50*Math.sin((n-t0)/70);draw();if(S.p<1)requestAnimationFrame(k);else{S.busy=0;S.x=null;last(st)}};requestAnimationFrame(k)}
// ---------- record sheet: my answer beside the correct answer
function sheet(){
 const l=lab(),K=l.sheet(S),a=S.ans,hd=l.head?l.head(S):'';
 const inp=(r,i)=>r.o?`<select id="a${i}" aria-label="${T(r.l)}"><option value=""></option>${r.o.map(o=>`<option>${o}</option>`).join('')}</select>`:`<input id="a${i}" inputmode="decimal" autocomplete="off" aria-label="${T(r.l)}">`;
 $('#stage').innerHTML=`<div class="sheet"><h2><em>A</em> ${l.st||'Results'}</h2>${hd}<table class="v"><tr><th></th><th>My answer</th><th>Correct answer</th></tr>${K.map((r,i)=>`<tr><td>${r.l}</td><td>${inp(r,i)}</td><td class="key">${S.show?(r.w||r.a):''}</td></tr>`).join('')}</table>
 <h2><em>10</em> Questions</h2><table class="v q">${l.qs.map((q,i)=>`<tr><td colspan="2">Q${i+1}. ${q[0]}</td></tr><tr><td><textarea id="q${i}" rows="3" placeholder="My answer" aria-label="Answer to question ${i+1}"></textarea></td><td class="key">${S.show?q[1]:''}</td></tr>`).join('')}</table><div class="end" id="end" ${S.fin?'':'hidden'}>${S.fin?fin():''}</div></div>`;
 const bind=id=>{const e=$('#'+id);e.value=a[id]||'';e.oninput=v=>{a[id]=v.target.value;if(id[0]=='a')e.className=''}};K.forEach((_,i)=>bind('a'+i));l.qs.forEach((_,i)=>bind('q'+i));
 $('#ctl').innerHTML=B('chk',L('صحّح إجاباتي','Check my answers'),1)+B('key',S.show?L('خبّي الإجابة الصحيحة','Hide the correct answer'):L('ورجيني الإجابة الصحيحة','Show me the correct answer'));
 $('#key').onclick=()=>{S.show=!S.show;sheet();if(S.show)say(L('قارن إجابتك مع الخانة الثانية.','Compare your answer with the second column.'))};
 $('#chk').onclick=()=>{let ok=1;K.forEach((r,i)=>{const e=$('#a'+i),g=r.o?a['a'+i]===r.a:Math.abs(num(a['a'+i])-r.a)<=(r.tol??1e-9)+1e-9;e.className=g?'y':'n';if(!g)ok=0});if(!ok){S.fin=0;$('#end').hidden=true;return say(L('الخانات الحمراء بدها مراجعة.','Look again at the red boxes.'),'bad')}S.fin=1;const e=$('#end');e.hidden=false;e.innerHTML=fin();side();say(L(`كل الخانات صح. انقلهم على صفحة ${l.pg} من المانيوال.`,`All the boxes are correct. Copy them to page ${l.pg} of the manual.`),'ok')};
}
const fin=()=>{const f=val(lab().end);return f?`<p>${T(f)}</p>`:''};
const num=v=>{const s=String(v||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,\s٬]/g,'').replace('٫','.');return s===''?NaN:+s};
function side(){const s=steps();$('#steps').innerHTML=[...s.map(x=>T(x.n)),L('صفحة المانيوال','Manual page')].map((x,i)=>`<li class="${i<S.step||S.fin?'d':i==S.step?'c':''}">${x}</li>`).join('')}
function why(){
 const l=lab(),W=l.why;$('#say b').textContent=T(l.ask);$('#say span').textContent=L('اقرأها أول، حتى تفهم ليش بتعمل كل خطوة.','Read this first, so you understand why you do each step.');$('#ctl').style.display='none';say('');
 $('#stage').innerHTML=`<div class="why">${W.map(w=>`<section><h2>${T(w[0])}</h2><p>${T(w[1])}</p></section>`).join('')}<div class="goo">${B('go',S.step||S.k?L('ارجع للتجربة','Back to the experiment'):L('يلا نبلّش التجربة','Start the experiment'),1)}</div></div>`;
 $('#go').onclick=()=>{S.intro=0;render();scrollTo(0,0)};
}
function render(){
 held=null;const l=lab(),s=steps(),st=s[S.step];side();$('#ctl').style.display='';
 if(S.intro)return why();
 if(!st){$('#say b').textContent=L(`عبّي نفس خانات صفحة ${l.pg} من المانيوال.`,`Fill in the same boxes as page ${l.pg} of the manual.`);$('#say span').textContent=T(l.tip)||L('جرّب لحالك، وبعدها اكبس «ورجيني الإجابة الصحيحة».','Try it yourself, then click “Show me the correct answer”.');return sheet()}
 $('#say b').textContent=T(val(st.d1));$('#say span').textContent=T(val(st.w));
 for(const k in Z)delete Z[k];for(const k in P)delete P[k];
 if(st.init&&S.did!==S.step){st.init(S);S.did=S.step}
 if(!$('#sv'))stage();draw();ctl();
}
// ---------- shell: list of labs, language, routing on #lab4
const KEEP={};
function head(){
 const d=document.documentElement;d.lang=L('ar','en');d.dir=L('rtl','ltr');const l=LABS[NOW];
 $('h1').textContent=l?T(l.t):L('مختبر الأوليات التفاعلي','Virtual protozoology laboratory');$('#by').textContent=L('إعداد الدكتورة هبة أبو عمر','Prepared by Dr. Hebah Abu Omar');
 $('#sub').textContent=l?L(`لاب ${NOW}، Protozoology VHC254. الحالات للتدريب.`,`Lab ${NOW}, Protozoology VHC254. The cases are for practice.`):L('11 لاب، Protozoology VHC254. جامعة جرش، الكلية التقنية، Veterinary Healthcare.','11 labs, Protozoology VHC254. Jerash University, Technical College, Veterinary Healthcare.');
 $('#cl').textContent=L('العينة','Sample');$('#why').textContent=L('ليش بنعمل هالفحص؟','Why do this test?');$('#again').textContent=L('من الأول','Start over');$('#all').textContent=L('كل اللابات','All labs');$('aside h2').textContent=L('خطوات التجربة','Steps');$('#lang').textContent=L('English','العربية');$('#lang').lang=L('en','ar');
 for(const q of['#why','#again','#all'])$(q).hidden=!l;$('#cw').hidden=!l||!l.cases||l.cases.length<2;$('main').hidden=!l;$('#say').hidden=!l;$('#home').hidden=!!l;
 if(typeof vid=='function')vid();if(typeof ex=='function')ex();if(typeof dl=='function')dl();
 if(l?.cases)$('#case').innerHTML=l.cases.map((c,i)=>`<option value="${i}">${T(c.n)}</option>`).join('');
}
function home(){$('#home').innerHTML=`<p>${L('اختار اللاب. كل واحد بيبلّش بشرح من الصفر، وبعدها بتعمل التجربة بإيدك خطوة خطوة، وبالآخر بتعبّي صفحة المانيوال وبتشوف الإجابة الصحيحة.','Choose a lab. Each one starts with an explanation from zero, then you do the experiment yourself step by step, and at the end you fill in the manual page and see the correct answer.')}</p><nav>${Object.keys(LABS).map(n=>`<a href="#lab${n}"><svg viewBox="0 0 120 84" aria-hidden="true">${LABS[n].ic}</svg><b>${L('لاب','Lab')} ${n}</b><span>${T(LABS[n].t)}</span></a>`).join('')}</nav>`}
function open(n,keep){
 if(S&&NOW)KEEP[NOW]=S;NOW=LABS[n]?+n:0;held=null;$('#stage').innerHTML='';$('#msg').textContent='';
 if(!NOW){S=null;head();return home()}
 S=keep||KEEP[NOW]||{...fresh(0),intro:1};S.busy=0;head();if(LABS[NOW].open)return LABS[NOW].open(S);if($('#case').options.length)$('#case').value=S.c;render();
}
function restart(c){held=null;S=fresh(c);$('#stage').innerHTML='';say('');render()}
// ---------- filming: state of step i at time t (0..1), nothing random and no real time
function at(i,t){
 const seed=S.seed,c=S.c;S={...fresh(c),seed:77,film:1};const s=()=>steps();
 for(let j=0;j<=i;j++){const st=s()[j];S.step=j;S.k=0;S.p=0;S.drag=null;for(const k in Z)delete Z[k];if(st.init)st.init(S);if(!$('#sv'))stage();if(j<i){if(st.key)S[st.key]=val(st.goal);if(st.k=='sort')S.sorted=st.items.map(()=>1);if(st.fx)st.fx(S);continue}
  S.a0??=st.key?S[st.key]:0;draw();const e=t*t*(3-2*t);let cur=null;
  if(st.k=='tap'){S.k=Math.min(st.m||1,Math.floor(t*(st.m||1)*1.15));cur=(Z[val(st.on)]||P[val(st.on)]).slice(0,2)}
  if(st.k=='drag'){const a=P[st.it].slice(),z=Z[val(st.to)];S.drag={id:st.it,x:lerp(a[0],z[0],e),y:lerp(a[1],z[1],e)-40*Math.sin(Math.PI*e)};cur=[S.drag.x,S.drag.y];if(t>=1){S.drag=null;if(st.fx)st.fx(S)}}
  if(st.k=='hold'||st.k=='slide')S[st.key]=lerp(S.a0,val(st.goal),st.k=='slide'?e:t);
  if(st.k=='pick')S.p4=t>.3;if(st.k=='wait')S.p=t;if(st.k=='rub'){S.p=t;S.x=50*Math.sin(t*24);cur=P[st.it].slice();cur[0]+=S.x}
  if(st.k=='sort'){const n=Math.min(st.items.length-1,Math.floor(t*st.items.length)),f=t>=1?1:t*st.items.length-n;S.sorted=st.items.map((_,q)=>q<n||t>=1?1:0);draw();if(t<1){const a=P['i'+n],z=Z[st.items[n].bin],g=clamp(f*1.3,0,1);S.drag={id:'i'+n,x:lerp(a[0],z[0],g),y:lerp(a[1],z[1],g)};cur=[S.drag.x,S.drag.y]}}
  if(st.k=='multi'){const w=val(st.want),n=Math.floor(t*w.length*1.15);S.got={};w.slice(0,n).forEach(x=>S.got[x]=1);draw();cur=Z[w[Math.min(w.length-1,n)]].slice(0,2)}
  draw();return cur}
}
function boot(d){
 if(d&&d.k)Object.assign(KEEP,d.k);EN=d?.en||0;
 $('#lang').onclick=()=>{EN=EN?0:1;$('#stage').innerHTML='';say('');const s=S;S=null;open(NOW,s)};$('#case').onchange=e=>LABS[NOW].restart?LABS[NOW].restart(+e.target.value):restart(+e.target.value);$('#again').onclick=()=>LABS[NOW].restart?LABS[NOW].restart(S.c):restart(S.c);
 $('#why').onclick=()=>{if(LABS[NOW].why0)return LABS[NOW].why0();S.busy=0;S.intro=1;S.drag=null;if($('#sv'))$('#stage').innerHTML='';render();scrollTo(0,0)};$('#all').onclick=()=>{location.hash='labs'};
 const go=()=>{const m=/^#lab(\d+)$/.exec(location.hash);open(m?+m[1]:0);scrollTo(0,0)};addEventListener('hashchange',go);go();
}
window.vlab={at,all:KEEP,keep(){if(NOW)KEEP[NOW]=S},open,restart,get S(){return S},get steps(){return steps()},LABS,P,Z,val:(f)=>val(f),draw,render};
