'use strict';
{
/* ---------- 1. TABELAS: mude aqui para criar outro planeta ---------- */
const $=i=>document.getElementById(i),RAD=Math.PI/180,KM=6371,{sin,cos,sqrt,abs,min,max,PI,floor,round,random}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* zonas de Köppen 1..32: [grupo, cor natural, soma na temperatura, amplitude das estações, umidade] */
const Z=[0,[0,'#2f6b3a',0,.3,1],[0,'#3b7540',0,.3,.9],[1,'#8f9a4e',.5,.4,.5],[1,'#8a9a4c',.5,.5,.55],[2,'#c2ab6a',2.5,1,.25],[2,'#b3a56f',-1,1.2,.25],[3,'#dcc08a',4,1.1,.03],[3,'#c9b48a',0,1.4,.05],[4,'#6b9150',0,1,.6],[5,'#5f8c52',2,.6,.7],[5,'#6f8f62',6,.5,.7],[6,'#a3a05c',1,.9,.4],[6,'#8a9a58',1.5,.6,.45],[6,'#8a9468',0,.6,.4],[4,'#7f9850',1,.9,.5],[5,'#7d9455',0,.5,.5],[5,'#8d9468',-1,.5,.5],[7,'#8a9f56',0,1.35,.5],[7,'#6a8c50',0,1.3,.55],[8,'#4f7350',-1,1.4,.5],[8,'#587159',-8,2,.3],[7,'#a09c68',0,1.2,.35],[7,'#869060',0,1.2,.4],[8,'#66795a',-1,1.4,.4],[8,'#66795a',-8,2,.3],[7,'#90a05c',0,1.5,.45],[7,'#74905a',-1,1.5,.45],[8,'#5a7554',-3,1.7,.4],[8,'#5e735c',-9,2.1,.3],[9,'#f2f6f8',-12,1,.2],[9,'#a3a58c',2,.9,.4],[10,'#1f5f7a',0,.4,.6]];
const G=[
 ['Equatorial','#1b7a3d','Chove o ano todo, quase sempre à tarde. Temporal corta 30% do trânsito.'],
 ['Tropical com seca','#8bbf4d','Verão chuvoso e inverno seco: a chance de chuva dobra no verão e some no inverno.'],
 ['Semiárido','#e0b04c','Pouca chuva. Acima de 38 °C a atividade na rua cai para 60%.'],
 ['Desértico','#e07b39','Tempestade de areia fecha aeroportos e deixa as estradas a 40%.'],
 ['Subtropical úmido','#3fa796','Verão quente com temporais, inverno ameno.'],
 ['Oceânico ou de altitude','#4c8fd6','Estações suaves e chuva fina frequente, estradas a 85%.'],
 ['Mediterrâneo','#d9577a','Chove no inverno. O verão é seco.'],
 ['Continental','#8a63c9','Inverno com neve: estradas a 60%, e nevasca fecha aeroportos.'],
 ['Subártico','#5b6fb0','Inverno muito longo. Abaixo de −25 °C só metade das pessoas sai.'],
 ['Polar','#a9c3cf','Gelo quase o ano todo. A noite e o dia podem durar meses.']];
const WX={sol:['Céu limpo',1,1,1],nub:['Nublado',1,1,1],chuva:['Chuva',.9,.85,1],temp:['Temporal',.7,.7,1],neve:['Neve',.8,.6,1],nevasca:['Nevasca',.4,.4,0],areia:['Tempestade de areia',.5,.4,0],calor:['Calor extremo',.6,1,1],frio:['Frio extremo',.5,.8,1],furacao:['Ciclone tropical',.1,.15,0],cinza:['Cinzas vulcânicas',.5,.6,0]}; /* nome, atividade, estrada, aeroporto */
const VOLC=[['Vesúvio',40.82,14.43],['Krakatoa',-6.1,105.42],['Fuji',35.36,138.73],['Etna',37.75,15],['Popocatépetl',19.02,-98.62],['Cotopaxi',-.68,-78.44],['Eyjafjallajökull',63.63,-19.6],['Pinatubo',15.14,120.35],['Santa Helena',46.2,-122.18],['Tambora',-8.25,118]];
const SPEED=[[0,'Pausa'],[1/6,'10 min/s'],[1,'1 h/s'],[6,'6 h/s'],[24,'1 dia/s'],[720,'1 mês/s']];
const DEF={f:1,j:8,v:100,e:30,m:40};                       /* regras iniciais de todo país */
const W={warm:0,tilt:23.4,cyc:1,des:1,aci:1,vio:1,suez:true,pan:true,f:-1};  /* regras do planeta */
/* ---------- VERSÕES: leve roda em qualquer aparelho; completa usa mais detalhe, mais gente e mapa mais fino ---------- */
const VERS={leve:{n:'Leve',chao:m=>m<30?3:4,fino:0,pele:1.5,dpr:2,avioes:260,navios:150,ag:130,gente:1,carros:1,rua:1.05,det:0,arv:1,oc:3,carrosR:350,mapa:'mapa_leve',ex:2000},
 completa:{n:'Completa',chao:()=>2,fino:1,pele:2,dpr:2,avioes:900,navios:420,ag:420,gente:2.1,carros:1.5,rua:1.7,det:1,arv:.74,oc:7,carrosR:1500,mapa:'mapa_completo',ex:10000}};
let ver=location.hash==='#completa'?'completa':location.hash==='#leve'?'leve':(()=>{try{return localStorage.mundinhoVer}catch{}})();if(!VERS[ver])ver='leve';let Q=VERS[ver];
const PF={chao:0,rural:0,mar:0,ruas:0};
/* ---------- NÚCLEO em WebAssembly (nucleo.c). Se o navegador não aceitar, tudo continua em JavaScript ---------- */
let NU=null;const u8=()=>new Uint8Array(NU.memory.buffer);
const infla=async u=>{const q=await fetch(u);if(!q.ok)throw Error(u);if(self.DecompressionStream)return new Uint8Array(await new Response(q.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
 if(!self.fflate)await new Promise((k,n)=>{const t=document.createElement('script');t.src='https://cdn.jsdelivr.net/npm/fflate@0.8.2/umd/index.js';t.onload=k;t.onerror=n;document.head.append(t)});return fflate.inflateSync(new Uint8Array(await q.arrayBuffer()));};
async function ligaNucleo(){if(/semwasm/.test(location.hash))return;try{const b=await(await fetch('nucleo.wasm')).arrayBuffer();NU=(await WebAssembly.instantiate(b,{})).instance.exports;const M_=NU.memory;NU.marca();
  new Float32Array(M_.buffer,NU.pNZ(),65536).set(NZ);u8().set(kg,NU.pKG());u8().set(el,NU.pEL());const z=new Float32Array(M_.buffer,NU.pZ(),99);for(let k=1;k<33;k++)z.set([min(9,Z[k][0]),Z[k][2],Z[k][3]],k*3);const B_=new Float32Array(M_.buffer,NU.pB(),230);BIO.forEach((b,i)=>B_.set([mataT(b),lavT(b),b[7],...b.slice(2,7).flat()],i*23));}
 catch(e){NU=null;console.warn('Sem WebAssembly, usando JavaScript:',e.message);}}
/* ---------- 2. PREPARO ---------- */
const V=(la,lo)=>[cos(la*RAD)*cos(lo*RAD),cos(la*RAD)*sin(lo*RAD),sin(la*RAD)],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const LL=p=>[Math.asin(clamp(p[2],-1,1))/RAD,Math.atan2(p[1],p[0])/RAD],ang=(a,b)=>Math.acos(clamp(dot(a,b),-1,1));
const slerp=(a,b,u,o=ang(a,b))=>{if(o<1e-6)return a;const s=sin(o),p=sin((1-u)*o)/s,q=sin(u*o)/s;return[a[0]*p+b[0]*q,a[1]*p+b[1]*q,a[2]*p+b[2]*q]};
const C=D.C.map((c,i)=>({...c,i,P:V(c.y,c.x),bem:60,eco:100,mig:0,pop:c.p,cities:[],r:{...DEF,f:c.a==='PRK'?2:1}}));
const T=D.T.map((t,i)=>({i,n:t[0],la:t[1],lo:t[2],p:t[3],c:C[t[4]],cap:t[5],P:V(t[1],t[2])}));
for(const t of T)t.c.cities.push(t);for(const c of C)c.cap=c.cities.find(t=>t.cap)||c.cities[0];
const arcs=D.A.map(a=>{const n=a.length/2,o=new Float32Array(n*3);let x=0,y=0;for(let i=0;i<n;i++){x+=a[2*i];y+=a[2*i+1];o.set(V(y/50,x/50),i*3);}
 const m=(n>>1)*3,c=[o[m],o[m+1],o[m+2]];let r=0;for(let i=0;i<n;i++)r=max(r,ang(c,[o[i*3],o[i*3+1],o[i*3+2]]));return{o,n,c,r};});
const use=new Uint8Array(arcs.length);for(const c of C)for(const s of c.s)use[s]++;
let toastT;const toast=m=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,4200)};
try{const s=JSON.parse(localStorage.mundinho||'{}');Object.assign(W,s.W);for(const c of C)Object.assign(c.r,s.R?.[c.a]);}catch{}
const save=()=>{try{const R={};for(const c of C){const d={};for(const k in DEF)if(c.r[k]!==(k==='f'&&c.a==='PRK'?2:DEF[k]))d[k]=c.r[k];if(Object.keys(d).length)R[c.a]=d;}localStorage.mundinho=JSON.stringify({W:{...W,warm:round(W.warm*100)/100},R})}catch{}};
/* tempo: h = horas simuladas; vh = horas visuais, limitadas para o globo não piscar */
const START=Date.now();let h=0,vh=0,speed=1,cam={la:-12,lo:-42,z:1},layer=0,sel=null,follow=false,view='';
const date=()=>new Date(START+h*36e5),utc0=(START/36e5)%24;
const doy=()=>{const d=date();return(d-Date.UTC(d.getUTCFullYear(),0,1))/864e5};
const season=()=>sin(2*PI*(doy()-110)/365)*W.tilt/23.4;    /* atraso de um mês em relação ao Sol */
const decl=()=>W.tilt*sin(2*PI*(doy()-80)/365);
const hour=(lo,H=utc0+h)=>((H+lo/15)%24+24)%24;
/* ---------- 3. CLIMA ---------- */
let kg,el,idm;const waves=[],cyc=[];let ash=0;
const kAt=(la,lo)=>kg[min(1439,floor((90-la)*8))*2880+floor(((lo+540)%360)*8)%2880];
const eAt=(la,lo)=>el[min(1023,floor((90-la)/180*1024))*2048+floor(((lo+540)%360)/360*2048)%2048]*.025;
const sst=la=>max(-2,28-.0062*la*la+.12*la*season()+W.warm*.8-ash);
function temp(la,lo,k=kAt(la,lo),P){if(k===32)return sst(la);let t=27.5-.0072*la*la+Z[k][2]+.2*la*Z[k][3]*season()-5*eAt(la,lo)+W.warm-ash;
 P=P||V(la,lo);for(const w of waves)t+=w.d*clamp(1.4-ang(P,w.P)/w.r,0,1);return t;}
const hash=(a,b,c)=>{let x=sin(a*127.1+b*311.7+c*74.7)*43758.5453;return x-floor(x)};
/* zona em terra do local (cidades na costa podem cair no mar) */
const landK=t=>{if(t.k)return t.k;for(let r=0;r<12;r++)for(let a=0;a<8;a++){const k=kAt(clamp(t.la+r*.12*sin(a*PI/4),-89,89),t.lo+r*.12*cos(a*PI/4));if(k<32)return t.k=k;}return t.k=t.c.c[0][0]};
function wx(t){const k=landK(t),g=Z[k][0],s=season()*clamp(t.la/12,-1,1),T_=temp(t.la,t.lo,k,t.P),r=hash(floor(t.la/6),floor(t.lo/6),floor(h/24)%9973);
 let w='sol',p=Z[k][4]*(g===1||k===15||k===16?1+s:g===6?1-s:1)*.65;
 if(cyc.some(c=>c.v>1&&ang(c.P,t.P)<c.R))w='furacao';else if(waves.some(a=>a.ash&&ang(a.P,t.P)<a.r))w='cinza';
 else if(g===3&&r>.96)w='areia';else if(r<p)w=T_<.5?(r<p*.22?'nevasca':'neve'):(g<2||g===4&&s>.2)&&r<p*.4?'temp':'chuva';
 else if(T_>36)w='calor';else if(T_<-25)w='frio';else if(r<p+.2)w='nub';
 return{T:T_,w,n:WX[w][0],f:WX[w][1],road:WX[w][2],air:WX[w][3],k};}
/* ---------- 4. REGRAS ENTRE PAÍSES ---------- */
const bord=c=>W.f>=0?W.f:c.r.f;
const pass=(a,b)=>a===b?1:bord(a)===2||bord(b)===2?0:a.f&&a.f===b.f||!bord(a)&&!bord(b)?1:.35;
const isoDow=lo=>(new Date(+date()+lo/15*36e5).getUTCDay()+6)%7;
function status(c){const t=c.cap;if(!t)return null;const H=hour(t.lo),x=wx(t),off=c.w.includes(isoDow(t.lo)),end=9+c.r.j;
 const awake=clamp(min((H-5)/2.5,(23.5-H)/2),.04,1),work=!off&&H>=8.5&&H<end?.46*x.f:.05*awake;return{H,x,off,awake,work};}
function day(dt){let em=0,gs=0;                           /* dt em dias */
 for(const c of C){if(!c.p)continue;const r=c.r,f=bord(c),y=dt/365;
  const alvo=clamp(60-(r.j-8)*6+(r.e-30)*.12+(r.m-40)*.12+(f===2?-8:f===0?3:0)+(c.eco-100)*.12-max(0,W.warm)*4,3,98);
  c.bem+=(alvo-c.bem)*(1-Math.exp(-dt/120));
  c.eco*=1+(1.5+(r.j-8)*.5+(f===0?1:f===2?-3:0)+(r.v-100)*.012-(r.m-40)*.02-(r.e-30)*.008-max(0,W.warm)*.5)/100*y;
  em+=c.g*(1-r.e/100)*(1-r.m/400)*c.r.j/8;gs+=c.g;}
 W.warm=clamp(W.warm+.045*(em/gs-.18)*dt/365,-10,10);ash*=Math.exp(-dt/300);
 for(let n=0;n<200;n++){const a=C[random()*C.length|0],b=random()<.6&&a.b.length?C[a.b[random()*a.b.length|0]]:C[random()*C.length|0],d=b.bem-a.bem;
  if(d>1&&a.pop>1000){const q=min(a.pop*.02,a.pop*2.5e-6*d*dt*pass(a,b));a.pop-=q;b.pop+=q;a.mig-=q;b.mig+=q;}}}
/* ---------- 5. OCORRÊNCIAS ---------- */
const log=[];const note=(m,la,lo)=>{log.unshift({m,la,lo,d0:date()});if(log.length>60)log.pop();if(speed<20)toast(m);if(view==='log')showLog();};
const basin=(la,lo)=>lo>-100&&lo<0||lo<=-100&&la>0?'Furacão':la>0&&lo>100?'Tufão':'Ciclone';let nc=0;const NC=['Aruã','Brisa','Coral','Duna','Estela','Flávio','Garoa','Hélio','Iara','Jorge','Kaila','Lagoa','Marola','Nilo','Onda','Poti','Raio','Sereia','Tainá','Ubá','Vento','Ximena','Yara','Zéfiro'];
const seaOK=(la,lo)=>kAt(la,lo)===32&&sst(la)>=26.5&&abs(la)>5&&!(la<0&&(lo<30&&lo>-140)); /* água ≥ 26,5 °C, longe do equador; Atlântico Sul e Pacífico Sudeste têm vento demais */
function cyclone(force){for(let i=0;i<(force?900:1);i++){const la=(5+random()*17)*(random()<.5?-1:1),lo=random()*360-180;if(!seaOK(la,lo))continue;
  const c={n:basin(la,lo)+' '+NC[nc++%NC.length],la,lo,v:force?2.4:1,max:1.5+random()*3.6,age:0,hit:new Set(),R:.07,P:V(la,lo)};cyc.push(c);note(c.n+' se formou sobre água a '+sst(la).toFixed(0)+' °C',la,lo);return c;}
 return null;}
function stepCyc(dt){                                      /* dt em horas */
 if(cyc.length<9&&random()<dt*.04*W.cyc)cyclone();
 for(let i=cyc.length-1;i>=0;i--){const c=cyc[i];c.age+=dt;const s=Math.sign(c.la)||1,turn=clamp((abs(c.la)-18)/14,0,1.3);
  c.lo+=dt*(-.17+turn*.36);c.la+=s*dt*(.035+turn*.09);if(c.lo<-180)c.lo+=360;if(c.lo>180)c.lo-=360;c.P=V(clamp(c.la,-85,85),c.lo);if(c.age-(c.tl??-9)>=6){c.tl=c.age;(c.tr??=[]).push({P:c.P,la:c.la,lo:c.lo,k:cat(c)});if(c.tr.length>60)c.tr.shift();}
  const land=kAt(c.la,c.lo)<32,hot=sst(c.la);c.v+=dt*(land?-.06:hot>26.5?(c.max-c.v)*.02:-(26.5-hot)*.006);c.R=.035+.012*c.v;
  if(c.v>1)for(const t of T)if(!c.hit.has(t.c)&&ang(t.P,c.P)<c.R){c.hit.add(t.c);t.c.eco*=1-.004*c.v;t.c.bem=max(3,t.c.bem-c.v*1.5);note(c.n+' (categoria '+clamp(cat(c),1,5)+') atinge '+t.n+', '+t.c.n,t.la,t.lo);}
  if(c.v<.3||c.age>700||abs(c.la)>62){note(c.n+' se dissipou',c.la,c.lo);cyc.splice(i,1);}}
 for(let i=waves.length-1;i>=0;i--)if((waves[i].left-=dt)<0){note(waves[i].n+' terminou',waves[i].la,waves[i].lo);waves.splice(i,1);}}
function wave(n,la,lo,r,d,left,a){if(waves.length>5)waves.shift();waves.push({n,la,lo,r,d,left,ash:a,P:V(la,lo)});note(n+' começou',la,lo);}
const EV={cic:['Ciclone tropical',()=>{const c=cyclone(true);if(!c)toast('Nenhum mar acima de 26,5 °C agora');return c}],
 vul:['Erupção vulcânica',()=>{const v=VOLC[random()*VOLC.length|0];ash+=.4;wave('Erupção: '+v[0],v[1],v[2],.17,-3,120,true);return{la:v[1],lo:v[2]}}],
 cal:['Onda de calor',()=>{const c=evC();wave('Onda de calor: '+c.n,c.y,c.x,.2,11,168);return{la:c.y,lo:c.x}}],
 fri:['Onda de frio',()=>{const c=evC();wave('Onda de frio: '+c.n,c.y,c.x,.2,-15,168);return{la:c.y,lo:c.x}}]};
const evC=()=>sel?.t==='c'?sel.o:C[random()*60|0];
/* ---------- 6. AVIÕES, NAVIOS, ESTRADAS ---------- */
const cum=[];let cs=0;for(const t of T){cs+=sqrt(t.p)*(.4+min(1.6,sqrt(t.c.g*1e6/max(1,t.c.p)/2e4)));cum.push(cs);}
const rc=()=>{const x=random()*cs;let a=0,b=cum.length-1;while(a<b){const m=(a+b)>>1;cum[m]<x?a=m+1:b=m;}return T[a]};
const planes=[],ships=[];let nv=100;
function fly(u){for(let k=0;k<12;k++){const a=rc(),b=rc(),d=ang(a.P,b.P)*KM;if(a===b||d<350||random()>Math.exp(-d/5200)*1.3||random()>pass(a.c,b.c))continue;
  const H=hour(a.lo);if(!u&&(H<5||H>23)&&random()<.8)continue;if(!wx(a).air||!wx(b).air)continue;planes.push({t:'p',n:'Voo MD'+(nv++),a,b,d,u:u?random():0,pax:80+random()*240|0});return;}}
const SN=D.S.n,adj={};for(const[a,b,p]of D.S.e){const q=[];for(let i=0;i<p.length;i+=2)q.push(V(p[i],p[i+1]));let L=0;for(let i=1;i<q.length;i++)L+=ang(q[i-1],q[i]);const k=a+'-'+b;(adj[a]??=[]).push({to:b,q,L,k});(adj[b]??=[]).push({to:a,q:q.slice().reverse(),L,k});}
const shut=k=>k==='PCA-PCP'&&!W.pan||k==='SUN-SUS'&&!W.suez;
function searoute(a,b){const g={[a]:0},f={},op=new Set([a]);while(op.size){let u=null;for(const n of op)if(u===null||g[n]<g[u])u=n;op.delete(u);if(u===b)break;for(const e of adj[u])if(!shut(e.k)&&g[u]+e.L<(g[e.to]??1e9)){g[e.to]=g[u]+e.L;f[e.to]=[u,e];op.add(e.to);}}
 const o=[];let u=b;while(f[u]){o.unshift(f[u][1]);u=f[u][0];if(u===a)break;}return o;}
const PORT=D.S.p.map(([n,s])=>({t:T.filter(t=>t.n===n).sort((a,b)=>b.p-a.p)[0],s})).filter(p=>p.t);
const CARGO=['Contêineres','Grãos','Minério de ferro','Petróleo','Carros','Gás','Café e açúcar','Eletrônicos'];
const chain=(legs,from,to)=>{const q=from?[from]:[];for(const l of legs)q.push(...(q.length?l.q.slice(from&&q.length===1?0:1):l.q));if(to)q.push(to);return q};
function sail(u){const a=PORT[random()*PORT.length|0],b=PORT[random()*PORT.length|0];if(a.s===b.s||!pass(a.t.c,b.t.c))return;const l=searoute(a.s,b.s);if(!l.length)return;
 const s={t:'s',n:'Navio '+(nv++),a:a.t,b:b.t,bs:b.s,legs:l,q:chain(l,a.t.P,b.t.P),i:0,d:0,load:CARGO[random()*CARGO.length|0]};s.L=len(s);if(u){let g=random()*s.L;walk(s,g);}ships.push(s);}
const len=s=>{let L=0;for(let i=1;i<s.q.length;i++)L+=ang(s.q[i-1],s.q[i]);return L};
function walk(s,g){while(s.i<s.q.length-1){const l=ang(s.q[s.i],s.q[s.i+1]);if(s.d+g<l){s.d+=g;return true;}g-=l-s.d;s.d=0;s.i++;}return false;}
function canals(){for(const s of ships){const k=s.legs.findIndex(l=>shut(l.k));if(k<0)continue;/* desvia a partir do próximo nó, se ainda não passou */
  const P=pos(s);let bestN=null,bd=9;for(let j=0;j<=k;j++){const e=s.legs[j].q[0];const i=s.q.findIndex((v,m)=>m>s.i&&dot(v,e)>.99999999);if(i>0&&i-s.i<bd*9){bestN=j;bd=1;break;}}
  if(bestN===null)continue;const l=s.legs[bestN],from=adj[l.to].find(e=>e.k===l.k).to,nl=searoute(from,s.bs);if(!nl.length)continue;const pre=s.q.slice(s.i+1,s.q.findIndex((v,m)=>m>s.i&&dot(v,l.q[0])>.99999999));
  s.legs=nl;s.q=[P,...pre,...chain(nl,null,s.b.P)];s.i=0;s.d=0;s.L=len(s);s.dev=true;}}
const pos=o=>o.t==='p'?slerp(o.a.P,o.b.P,o.u):(o.i>=o.q.length-1?o.q[o.q.length-1]:slerp(o.q[o.i],o.q[o.i+1],o.d/(ang(o.q[o.i],o.q[o.i+1])||1)));
const roads=[];function mkRoads(){const S=new Set();for(const a of T){const L=T.filter(b=>b!==a&&abs(b.la-a.la)<14).map(b=>[ang(a.P,b.P),b]).filter(x=>x[0]<.2).sort((x,y)=>x[0]-y[0]).slice(0,4);
  for(const[d,b]of L){const k=min(a.i,b.i)+'-'+max(a.i,b.i);if(S.has(k))continue;S.add(k);let bad=0;const n=max(8,round(d*400));for(let i=1;i<n;i++){const q=LL(slerp(a.P,b.P,i/n));if(kAt(q[0],q[1])===32)bad++;}
   if(bad/n<.06)roads.push({a,b,d,ph:random(),n:clamp(round(d*60),2,8),x:0});}}}
function move(dv){for(const p of planes)p.u+=dv*900/p.d;for(let i=planes.length-1;i>=0;i--)if(planes[i].u>=1){if(sel?.o===planes[i])close();planes.splice(i,1);}
 for(let i=0;i<8&&planes.length<Q.avioes;i++)fly();while(planes.length>Q.avioes+20)planes.pop();
 for(let i=ships.length-1;i>=0;i--)if(!walk(ships[i],dv*38/KM)){if(sel?.o===ships[i])close();ships.splice(i,1);}
 for(let i=0;i<3&&ships.length<Q.navios;i++)sail();while(ships.length>Q.navios+20)ships.pop();
 }
/* ---------- 7. DESENHO DO GLOBO (WebGL) ---------- */
const gl=$('gl').getContext('webgl',{antialias:false,alpha:false})||null,cv=$('c');let g=cv.getContext('2d'),cw=0,ch=0,dpr=1,U={},cpT;
const FS=`precision highp float;uniform vec2 ce;uniform float M,c0,m0,lo0,rdy,R,s,warm,layer,tm,sel,ash,ti;uniform vec3 F,X,Y,sun;uniform sampler2D kg,el,nt,id,pal,cp;uniform vec4 an[6];uniform float ar[6];
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec4 P(float k,float r){return texture2D(pal,vec2((k+.5)/33.,(r+.5)/3.));}
float K(vec2 t){return floor(texture2D(kg,vec2(fract(t.x/2880.),t.y/1440.)).r*255.+.5);}
vec3 ramp(float t){vec3 a=vec3(.42,.32,.66),b=vec3(.25,.52,.80),c=vec3(.62,.84,.86),d=vec3(.98,.93,.66),e=vec3(.93,.55,.27),f=vec3(.70,.13,.17);
 return t<-20.?mix(a,b,clamp((t+45.)/25.,0.,1.)):t<0.?mix(b,c,(t+20.)/20.):t<18.?mix(c,d,t/18.):t<28.?mix(d,e,(t-18.)/10.):mix(e,f,clamp((t-28.)/10.,0.,1.));}
void main(){vec2 q=(gl_FragCoord.xy-ce)/R;float r2=dot(q,q);vec3 sp=vec3(.035,.066,.082);
 if(r2>1.&&M<=0.){float d=sqrt(r2)-1.;vec2 c=floor(gl_FragCoord.xy/3.);float st=hs(vec3(c,3.));sp+=step(.9985,st)*.6*hs(vec3(c,9.));float l=clamp(dot(normalize(q),vec2(dot(sun,X),dot(sun,Y)))*.6+.55,.1,1.);gl_FragColor=vec4(sp+vec3(.28,.58,.72)*l*exp(-d*22.)*.7,1);return;}
 float z=sqrt(max(0.,1.-r2));vec3 p=q.x*X+q.y*Y+z*F;if(M>0.){float a1=asin(clamp(p.z,-1.,1.)),o1=mod(atan(p.y,p.x)-lo0+9.42477796,6.2831853)-3.14159265;if(r2>1.)o1=q.x/c0;float a2=2.*atan(exp(m0+q.y/c0))-1.5707963;a1=mix(a1,a2,M);o1=mix(o1,q.x/c0,M)+lo0;p=vec3(cos(a1)*cos(o1),cos(a1)*sin(o1),sin(a1));z=mix(z,1.,M);}float la=degrees(asin(clamp(p.z,-1.,1.)));vec2 uv=vec2(atan(p.y,p.x)/6.2831853+.5,.5-la/180.);
 vec2 t=uv*vec2(2880.,1440.)-.5,i=floor(t)+.5,f=fract(t);vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);
 float k0=K(i),k1=K(i+vec2(1,0)),k2=K(i+vec2(0,1)),k3=K(i+vec2(1,1));
 float row=layer==2.?1.:0.;vec4 A=P(k0,2.)*w.x+P(k1,2.)*w.y+P(k2,2.)*w.z+P(k3,2.)*w.w;vec3 c=P(k0,row).rgb*w.x+P(k1,row).rgb*w.y+P(k2,row).rgb*w.z+P(k3,row).rgb*w.w;
 float land=dot(vec4(lessThan(vec4(k0,k1,k2,k3),vec4(31.5))),w),L=smoothstep(.35,.65,land);
 float e=texture2D(el,uv).r;float To=28.-.0062*la*la+.12*la*s+warm*.8-ash,Tl=27.5-.0072*la*la+(A.r*255.-120.)/3.+.2*la*A.g*2.55*s-128.*e*.0+warm-ash-e*255.*.125;
 for(int n=0;n<6;n++)if(ar[n]>0.)Tl+=an[n].w*clamp(1.4-acos(clamp(dot(p,an[n].xyz),-1.,1.))/ar[n],0.,1.);
 float T=mix(To,Tl,L);vec2 dx=vec2(.0006,0),dy=vec2(0,.0012);float sh=(texture2D(el,uv+dx+dy).r-texture2D(el,uv-dx-dy).r)*2.2;
 float cid=floor(texture2D(id,uv).r*255.+.5);vec3 cc=texture2D(cp,vec2((cid+.5)/256.,.5)).rgb;float has=step(cid,254.5);
 if(layer==0.){c=mix(c,c*vec3(1.05,1.,.92),e);c*=1.+clamp(sh,-.35,.35);c=mix(c,vec3(.93,.96,.98),smoothstep(1.5,-6.,Tl)*L*.93);
  vec3 oc=mix(vec3(.07,.27,.37),vec3(.10,.43,.52),cos(radians(la))*.6+ns(p*4.)*.4);c=mix(oc,c,L);c=mix(c,vec3(.86,.92,.95),smoothstep(-3.,-7.,28.-.0062*la*la+.12*la*s+warm*2.)*(1.-L)*.9);}
 else{vec3 oc=vec3(.10,.24,.30);vec3 v=layer==2.?c:layer==3.?ramp(T):cc;c=layer==3.?v*mix(.8,1.,L):layer==2.?mix(oc,c,L):mix(oc,v,max(has,0.));c*=1.+clamp(sh,-.2,.2)*L;}
 vec3 sea=vec3(.639,.827,.918);if(M>0.){vec3 pal=vec3(.962,.953,.928);vec3 fl=layer==0.?mix(P(k0,0.).rgb*w.x+P(k1,0.).rgb*w.y+P(k2,0.).rgb*w.z+P(k3,0.).rgb*w.w,pal,.70)*(1.+clamp(sh,-.25,.25)*.55):c;fl=mix(fl,vec3(.97,.98,.99),layer==0.?smoothstep(1.,-7.,Tl)*L*.55:0.);fl=mix(mix(sea,layer==0.?pal:vec3(.9),rdy),fl,L);c=mix(c,fl,M);}
 if(cid==sel&&has>.5&&M<.9)c=mix(c,vec3(1.),.16);
 float d=dot(p,sun),li=mix(smoothstep(-.13,.22,d),1.,M);
 if(layer==0.){vec3 qv=p*3.2+vec3(tm*.02,-tm*.013,0);float n=ns(qv)*.5+ns(qv*2.3+4.)*.28+ns(qv*5.1)*.15+ns(qv*11.)*.07;float wet=mix(.62,A.b,L);float cl=smoothstep(.66-.2*wet,.86-.16*wet,n)*.8;c=mix(c,vec3(.97),(1.-M)*cl*clamp(1.6-R/ti*.12,.0,.85));
  float nl=texture2D(nt,uv).r;c=c*mix(vec3(.25,.30,.42),vec3(1.),li)+(1.-li)*vec3(1.,.80,.52)*pow(nl,1.5)*1.5*(1.-cl*.6);}
 else c*=mix(.66,1.,li);
 c*=mix(.72,1.,pow(z,.45));c+=vec3(.25,.5,.6)*pow(1.-z,4.)*.45*(li*.8+.2);
 float aa=smoothstep(1.,1.-2.5/R,sqrt(r2));aa=mix(aa,1.,step(.001,M));gl_FragColor=vec4(mix(sp+vec3(.2,.4,.5)*.6,c,aa),1);}`;
function initGL(im){const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
 const p=gl.createProgram();gl.attachShader(p,sh(35633,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));gl.attachShader(p,sh(35632,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
 gl.bindBuffer(34962,gl.createBuffer());gl.bufferData(34962,new Float32Array([-1,-1,3,-1,-1,3]),35044);gl.enableVertexAttribArray(0);gl.bindAttribLocation(p,0,'a');gl.vertexAttribPointer(gl.getAttribLocation(p,'a'),2,5126,false,0,0);
 U=new Proxy({},{get:(o,k)=>o[k]??=gl.getUniformLocation(p,k)});gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,0);
 const tex=(n,name,lin,up)=>{const t=gl.createTexture();gl.activeTexture(33984+n);gl.bindTexture(3553,t);for(const[a,b]of[[10242,33071],[10243,33071],[10240,lin?9729:9728],[10241,lin?9729:9728]])gl.texParameteri(3553,a,b);up();gl.uniform1i(U[name],n)};
 const ti=i=>()=>gl.texImage2D(3553,0,6409,6409,5121,i),hx=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
 tex(0,'kg',0,ti(im.kg));tex(1,'el',1,ti(im.el));tex(2,'nt',1,ti(im.nt));tex(3,'id',0,ti(im.id));
 const b=new Uint8Array(33*3*4);for(let k=1;k<33;k++){b.set([...hx(Z[k][1]),255],k*4);b.set([...hx(k===32?'#1a3d4d':G[Z[k][0]][1]),255],(33+k)*4);b.set([Z[k][2]*3+120,Z[k][3]*100,Z[k][4]*255,255],(66+k)*4);}
 tex(4,'pal',0,()=>gl.texImage2D(3553,0,6408,33,3,0,6408,5121,b));tex(5,'cp',0,()=>{});cpT=5;}
const PAL=['#7fb7a4','#e8c06b','#d98a78','#8fb3d9','#b9a0cf','#a9c46c','#e3a3b5'];
const hx=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),mix3=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
const bemC=v=>{const u=clamp(v/100,0,1);return u<.6?mix3(hx('#a4303f'),hx('#ecd9a0'),u/.6):mix3(hx('#ecd9a0'),hx('#1b7f79'),(u-.6)/.4)},FC=['#2a9d8f','#e9c46a','#b23a48'],FN=['Aberta','Com visto','Fechada'];
function paint(){if(!gl)return;const b=new Uint8Array(1024);for(const c of C)b.set([...(layer===4?bemC(c.bem):layer===5?hx(FC[bord(c)]):hx(PAL[(c.k-1)%7])),255],c.i*4);gl.activeTexture(33984+cpT);gl.texImage2D(3553,0,6408,256,1,0,6408,5121,b);}
function size(){dpr=min(devicePixelRatio||1,Q.dpr);cw=$('wrap').clientWidth;ch=$('wrap').clientHeight;cv.width=cw*dpr;cv.height=ch*dpr;const q=min(dpr,Q.pele);$('gl').width=cw*q;$('gl').height=ch*q;}
let R=300,F,X,Y;const base=()=>min(cw,ch-90)*.44,mid=()=>[cw/2+(cw>1000&&!$('side').hidden?-150:0),(ch-(cw<760&&!$('side').hidden?ch*.42:60))/2+(cw<760?20:10)];let mx=0,my=0,M=0,c0=1,m0=0;
function basis(){R=base()*cam.z;M=clamp((cam.z-4.5)/2.5,0,1);M=M*M*(3-2*M);c0=cos(cam.la*RAD);m0=mY(cam.la);[mx,my]=mid();const a=cam.la*RAD,o=cam.lo*RAD;F=[cos(a)*cos(o),cos(a)*sin(o),sin(a)];X=[-sin(o),cos(o),0];Y=[-sin(a)*cos(o),-sin(a)*sin(o),cos(a)];}
const pr=p=>{const a=mx+R*dot(p,X),b=my-R*dot(p,Y),z=dot(p,F);if(!M)return[a,b,z];const d=wr(Math.atan2(p[1],p[0])-cam.lo*RAD),u=mx+R*c0*d,v=my-R*c0*(mY(Math.asin(clamp(p[2],-1,1))/RAD)-m0);return[a+(u-a)*M,b+(v-b)*M,z+((abs(d)<1.4?1:-1)-z)*M]};
function invLL(x,y){const a=(x-mx)/R,b=(my-y)/R,q=a*a+b*b;let G_=null;if(M<1&&q<=1){const z=sqrt(1-q);G_=LL([0,1,2].map(i=>a*X[i]+b*Y[i]+z*F[i]));}if(!M)return G_;const f=[iY(m0+b/c0),cam.lo+a/c0/RAD];return M===1||!G_?f:[G_[0]+(f[0]-G_[0])*M,cam.lo+(((G_[1]-cam.lo+540)%360)-180)*(1-M)+(f[1]-cam.lo)*M]}
const inv=(x,y)=>{const q=invLL(x,y);return q&&V(...q)};
const seen=(s,m=20)=>s[2]>.02&&s[0]>-m&&s[0]<cw+m&&s[1]>-m&&s[1]<ch+m;
function strokeArcs(list){const hor=0;for(const i of list){const a=arcs[i],s=pr(a.c),rr=a.r*R+4;if(s[2]<-sin(min(a.r,1.5))||s[0]+rr<0||s[0]-rr>cw||s[1]+rr<0||s[1]-rr>ch)continue;
  let on=false,lx=-9e9,ly=0;const o=a.o;if(M&&!a.L){a.L=new Float64Array(a.n);a.Y=new Float64Array(a.n);for(let j=0;j<a.n;j++){a.L[j]=Math.atan2(o[j*3+1],o[j*3]);a.Y[j]=mY(Math.asin(clamp(o[j*3+2],-1,1))/RAD);}}for(let j=0;j<a.n;j++){const x=o[j*3],y=o[j*3+1],z=o[j*3+2];if(x*F[0]+y*F[1]+z*F[2]<hor){on=false;continue;}
   let u=mx+R*(x*X[0]+y*X[1]),v=my-R*(x*Y[0]+y*Y[1]+z*Y[2]);if(M){u+=(mx+R*c0*wr(a.L[j]-cam.lo*RAD)-u)*M;v+=(my-R*c0*(a.Y[j]-m0)-v)*M;}if(on){if(j<a.n-1&&abs(u-lx)+abs(v-ly)<1.1)continue;g.lineTo(u,v);}else g.moveTo(u,v);on=true;lx=u;ly=v;}}}
const inner=[],coast=[];use.forEach((u,i)=>u>1?inner.push(i):u&&coast.push(i));
function pathG(q){g.beginPath();let on=false;for(const p of q){const s=pr(p);if(s[2]<.01){on=false;continue;}on?g.lineTo(s[0],s[1]):g.moveTo(s[0],s[1]);on=true;}g.stroke();}
const gc=(a,b,n=40)=>Array.from({length:n+1},(_,i)=>slerp(a,b,i/n));
/* ciclones: nuvem gerada como foto de satélite, com bandas em espiral, parede do olho e olho limpo */

function cycSprite(q){if(CS[q])return CS[q];const N=640,k=document.createElement('canvas');k.width=k.height=N;const x=k.getContext('2d');if(NU){const k0=NU.marca(),p=NU.aloca(N*N*4),D=NU.aloca(N*N*12);NU.ciclone(p,D,N,q);x.putImageData(new ImageData(new Uint8ClampedArray(NU.memory.buffer,p,N*N*4),N,N),0,0);NU.volta(k0);return CS[q]=k;}const im=x.createImageData(N,N),d_=im.data,cat=q/5,sd=q*31;
 const er=.062-.022*cat,den=(px,py)=>{const d=Math.hypot(px,py)+1e-4,an=Math.atan2(py,px),ld=Math.log(d+.1),a=an-1.55*ld,b=an-.75*ld,wx_=fb(px*3+sd,py*3+5,3)-.5,n=fb(d*cos(a)*4.2+sd+9+wx_,d*sin(a)*4.2+9,5),f=fb(d*cos(b)*15+sd+40+wx_*3,d*sin(b)*15+40,4);
  const dd=d*(1+.16*cos(an+sd)+.5*wx_),core=1-ss(.16+.12*cat,.36+.2*cat,dd),arm=ss(.52,.95,.5+.5*cos(2*a+n*2.6+sd))*ss(1,.45,dd),arm2=ss(.6,.98,.5+.5*cos(5*a+n*5))*ss(.95,.5,dd)*.55;return[core*1.15+arm*(.75+f*.7)+arm2*(f*1.1)+(n-.5)*.9+(f-.5)*(.9-core*.7)-.18-.25*ss(.5,1,d),d,f,core];};
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const px=i/N*2-1,py=j/N*2-1;if(px*px+py*py>1)continue;const[D_,d,f,co]=den(px,py),D2=den(px-.01,py-.012)[0];let al=ss(.12,.62,D_)*ss(1,.8,d)*(.72+.28*ss(.4,.9,D_)),li=clamp(.86+(D_-D2)*(1.3-co*.75)+(f-.5)*.22+co*.09,.52,1);
  if(q>=2){const e=er*(1+.06*sin(Math.atan2(py,px)*3+sd)),lit=(px*.6+py*.8)/d;al*=ss(e*.7,e*1.02,d);if(d<e*1.7)li*=.80+.2*ss(e*.9,e*1.7,d)+.10*lit;}
  const o=(j*N+i)*4;d_[o]=255*li*.985;d_[o+1]=255*li*.993;d_[o+2]=255*min(1,li*1.02);d_[o+3]=255*al*.97;}
 x.putImageData(im,0,0);return CS[q]=k;}
const cat=c=>clamp(floor(c.v+.15),0,5),vento=c=>round(c.v<.85?45+c.v*85:90+c.v*34),CC=['#5aa9e6','#7fc8a9','#ffd43b','#ff9f43','#f0604d','#c2255c'];
function drawCyc(c,s){const r=c.R*R*2.1,S=c.la<0,z=M<1?max(.18,s[2]+(1-s[2])*M):1,la=Math.atan2(s[1]-my,s[0]-mx),t=vh*(.10+.035*c.v),f=ss(.25,.9,c.v)*ss(9000,6200,r);
 if(c.tr?.length>1){g.lineWidth=2;for(let i=1;i<c.tr.length;i++){const a=pr(c.tr[i-1].P),b=pr(c.tr[i].P);if(a[2]<.05||b[2]<.05||abs(a[0]-b[0])>300)continue;g.strokeStyle=CC[c.tr[i].k]+'bb';g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}}
 g.save();g.translate(s[0],s[1]);if(z<.99){g.rotate(la);g.scale(z,1);g.rotate(-la);}g.scale(1,S?-1:1);
 g.globalAlpha=.30*f;g.fillStyle='#0b1a20';g.beginPath();g.ellipse(r*.04,r*.05,r*.62,r*.62,0,0,7);g.filter='none';if(M>.5){const G_=g.createRadialGradient(0,0,0,0,0,r*.95);G_.addColorStop(0,'#24424f');G_.addColorStop(.5,'#24424faa');G_.addColorStop(1,'#24424f00');g.fillStyle=G_;g.fillRect(-r,-r,2*r,2*r);}
 g.imageSmoothingQuality='high';g.globalAlpha=.3*f;g.save();g.rotate(-t*.5+1);g.drawImage(cycSprite(1),-r*1.15,-r*1.15,r*2.3,r*2.3);g.restore();g.globalAlpha=f;g.rotate(-t);g.drawImage(cycSprite(clamp(cat(c),1,5)),-r,-r,2*r,2*r);g.restore();g.globalAlpha=1;
 hitC.push([s[0],s[1],max(16,r*.5),c]);const k=cat(c);txt(c.n,s[0],s[1]+r*.72+12,13,'#fff',700);txt((k?'categoria '+k:'tempestade tropical')+', '+vento(c)+' km/h',s[0],s[1]+r*.72+27,12,'#fff');}
let hitC=[];
const RUMO=['leste','nordeste','norte','noroeste','oeste','sudoeste','sul','sudeste'];
function showCy(c){sel={t:'y',o:c};follow=false;open('y'+c.n,`<h2>${esc(c.n)}</h2><div id="live">${liveCy(c)}</div><p class="m">Ventos giram no sentido ${c.la<0?'horário, como em todo ciclone do hemisfério sul':'anti-horário, como em todo ciclone do hemisfério norte'}. Ganha força em água com 26,5 °C ou mais e enfraquece em terra ou água fria.</p>`);}
const liveCy=c=>{const k=cat(c),w=vento(c),t=c.tr,a=t?.length>1?t[t.length-2]:null,sea_=kAt(c.la,c.lo)===32,an=a?(Math.atan2(c.la-a.la,(((c.lo-a.lo+540)%360)-180)*cos(c.la*RAD))/(PI/4)+8.5)%8|0:0;return cyc.includes(c)?`<p style="font-size:17px"><i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${CC[k]};margin-right:6px"></i><b>${k?'Categoria '+k:'Tempestade tropical'}</b></p><dl><dt>Vento máximo</dt><dd>${w} km/h</dd><dt>Pressão no centro</dt><dd>${round(1012-(w-40)*.43)} hPa</dd><dt>Embaixo</dt><dd>${sea_?'mar a '+sst(c.la).toFixed(1).replace('.',',')+' °C':'terra firme'}</dd><dt>Indo para</dt><dd>${RUMO[an]}</dd><dt>Idade</dt><dd>${(c.age/24).toFixed(1).replace('.',',')} dias</dd><dt>Já atingiu</dt><dd>${esc([...c.hit].map(x=>x.n).slice(0,6).join(', '))||'nenhum país'}</dd></dl>`:'<p>Já se dissipou.</p>'};
/* aviões e navios: ícone de longe, tamanho real de perto */
const ss2=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const LIV=[['#f7f9fb','#1c4fa0'],['#ffffff','#d6322c'],['#f4f6f8','#0b7a55'],['#fdfdfd','#f08c00'],['#eef2f6','#5f3dc4'],['#ffffff','#0c8599']];
function aviaoD(o,s,an,m){const real=19/m,k=max(clamp(2.6+cam.z*.8,3.4,11),real),det=ss2(13,26,k),li=LIV[floor(hash(o.d,o.a.i,1)*6)],alt=clamp(min(o.u,1-o.u)*o.d/130,0,1);
 /* rastro */
 if(alt>.6){g.save();g.translate(s[0],s[1]);g.rotate(an);const L=k*(det?16:3.4);for(const y of det?[-.32,.32]:[0]){const G_=g.createLinearGradient(-k,0,-L,0);G_.addColorStop(0,M>.5&&!det?'#3c404355':'#ffffffb0');G_.addColorStop(1,'#ffffff00');g.fillStyle=G_;g.beginPath();g.moveTo(-k*.6,y*k-k*.02);g.lineTo(-L,y*k-k*(det?.13:.05));g.lineTo(-L,y*k+k*(det?.13:.05));g.lineTo(-k*.6,y*k+k*.02);g.fill();}g.restore();}
 const corpo=()=>{g.beginPath();g.moveTo(k,0);g.bezierCurveTo(k*.97,-k*.075,k*.86,-k*.1,k*.7,-k*.1);g.lineTo(k*.24,-k*.1);g.lineTo(-k*.28,-k*.98);g.lineTo(-k*.44,-k*.98);g.lineTo(-k*.16,-k*.1);g.lineTo(-k*.68,-k*.07);g.lineTo(-k*.92,-k*.37);g.lineTo(-k*1.03,-k*.37);g.lineTo(-k*.9,0);g.lineTo(-k*1.03,k*.37);g.lineTo(-k*.92,k*.37);g.lineTo(-k*.68,k*.07);g.lineTo(-k*.16,k*.1);g.lineTo(-k*.44,k*.98);g.lineTo(-k*.28,k*.98);g.lineTo(k*.24,k*.1);g.lineTo(k*.7,k*.1);g.bezierCurveTo(k*.86,k*.1,k*.97,k*.075,k,0);g.closePath();};
 if(det>0){g.save();const q=k*(.25+alt*1.5);g.translate(s[0]+q*.8,s[1]+q);g.rotate(an);g.fillStyle=`rgba(15,25,35,${.24*det})`;corpo();g.fill();g.restore();}
 g.save();g.translate(s[0],s[1]);g.rotate(an);if(det<.2){g.fillStyle=M>.5?'#3c4043':'#fff';corpo();g.fill();g.restore();return;}
 /* motores sob a asa */
 for(const y of[-1,1])for(const w of k>150||o.d>6000?[.34,.6]:[.36]){const x=k*(.24-(w-.1)*.59)-k*.05;g.fillStyle='#8d99a5';g.beginPath();g.roundRect(x-k*.09,y*w*k-k*.045,k*.2,k*.09,k*.035);g.fill();g.fillStyle='#39434d';g.fillRect(x+k*.09,y*w*k-k*.038,k*.018,k*.076);}
 const G_=g.createLinearGradient(0,-k*.1,0,k*.1);corpo();g.fillStyle='#d5dce3';g.fill();g.lineWidth=max(.6,k*.008);g.strokeStyle='#8794a1';g.stroke();
 /* fuselagem */
 G_.addColorStop(0,'#c3ccd5');G_.addColorStop(.35,li[0]);G_.addColorStop(.75,li[0]);G_.addColorStop(1,'#aab5c0');g.fillStyle=G_;g.beginPath();g.moveTo(k,0);g.bezierCurveTo(k*.97,-k*.075,k*.86,-k*.1,k*.7,-k*.1);g.lineTo(-k*.4,-k*.1);g.quadraticCurveTo(-k*.8,-k*.06,-k*1.0,0);g.quadraticCurveTo(-k*.8,k*.06,-k*.4,k*.1);g.lineTo(k*.7,k*.1);g.bezierCurveTo(k*.86,k*.1,k*.97,k*.075,k,0);g.fill();
 g.fillStyle=li[1];g.beginPath();g.moveTo(-k*.5,-k*.092);g.lineTo(-k*.66,-k*.072);g.quadraticCurveTo(-k*.86,-k*.04,-k,0);g.quadraticCurveTo(-k*.86,k*.04,-k*.66,k*.072);g.lineTo(-k*.5,k*.092);g.closePath();g.fill();g.fillStyle=li[0];g.fillRect(-k*1.0,-k*.012,k*.32,k*.024);
 for(const y of[-1,1]){g.fillStyle=li[1];g.beginPath();g.moveTo(-k*.28,y*k*.98);g.lineTo(-k*.44,y*k*.98);g.lineTo(-k*.42,y*k*.92);g.lineTo(-k*.25,y*k*.92);g.fill();}
 g.fillStyle='#22303c';g.beginPath();g.moveTo(k*.9,-k*.05);g.lineTo(k*.83,-k*.068);g.lineTo(k*.82,k*.068);g.lineTo(k*.9,k*.05);g.closePath();g.fill();
 if(k>42)for(const y of[-1,1])for(let i=0;i<24;i++)g.fillRect(k*(.70-i*.052),y*k*.079-k*.006,k*.018,k*.012);
 if(k>42){g.strokeStyle='#9aa7b3';g.lineWidth=max(.6,k*.006);g.beginPath();for(const y of[-1,1]){g.moveTo(-k*.11,y*k*.2);g.lineTo(-k*.36,y*k*.82);}g.stroke();g.save();if(cos(an)<0)g.rotate(PI);g.fillStyle=li[1];g.font=`800 ${k*.085}px Figtree,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('MUNDINHO',0,0);g.textBaseline='alphabetic';g.restore();}
 /* luzes */
 const t=performance.now();for(const[y,c_]of[[-1,'#ff3030'],[1,'#20e060']]){g.fillStyle=c_;g.beginPath();g.arc(-k*.33,y*k*.98,max(1.4,k*.016),0,7);g.fill();}if(t%1100<110){g.fillStyle='#fff';g.beginPath();g.arc(-k*.05,0,max(2.4,k*.04),0,7);g.fill();}g.restore();
 if(k>26)txt(o.n+', '+o.a.n+' → '+o.b.n,s[0],s[1]+k*1.15+16,13,'#fff',700);}
function navioD(o,s,an,m){const real=140/m,k=max(clamp(3+cam.z*.7,3.6,9),real),w=k*(real>8?.17:.36);g.save();g.translate(s[0],s[1]);g.rotate(an);
 if(k<14){g.fillStyle=o.dev?'#ffb199':'#fff';g.strokeStyle='#0b1a20';g.lineWidth=.8;g.beginPath();g.moveTo(k,0);g.lineTo(k*.4,-w);g.lineTo(-k,-w);g.lineTo(-k,w);g.lineTo(k*.4,w);g.closePath();g.fill();g.stroke();g.restore();return;}
 const t=performance.now()/1000;g.strokeStyle='#ffffffa0';for(let i=0;i<3;i++){g.globalAlpha=.6-i*.18;g.lineWidth=max(1,w*.12);g.beginPath();for(const y of[-1,1]){g.moveTo(k*(.95-i*.12),y*w*.5);g.quadraticCurveTo(-k*.2,y*w*(1.7+i*.7),-k*(1.7+i*.5),y*w*(3+i*1.3));}g.stroke();}g.globalAlpha=.35;g.fillStyle='#fff';g.beginPath();g.moveTo(-k,-w*.7);g.lineTo(-k*3.4,-w*1.3+sin(t*2)*w*.1);g.lineTo(-k*3.4,w*1.3);g.lineTo(-k,w*.7);g.fill();g.globalAlpha=1;
 const casco=(q,c_)=>{g.fillStyle=c_;g.beginPath();g.moveTo(k*q,0);g.quadraticCurveTo(k*.86*q,-w*.9*q,k*.62,-w*q);g.lineTo(-k*.96*q,-w*q);g.lineTo(-k*q,-w*.7*q);g.lineTo(-k*q,w*.7*q);g.lineTo(-k*.96*q,w*q);g.lineTo(k*.62,w*q);g.quadraticCurveTo(k*.86*q,w*.9*q,k*q,0);g.fill();};casco(1,o.dev?'#b5502f':'#7c2f28');casco(.965,'#6a7680');
 const gr=['Contêineres','Eletrônicos','Carros'].includes(o.load),n=13;if(gr){for(let i=0;i<n;i++)for(let j=0;j<5;j++){if(hash(i,j,o.L)<.08)continue;g.fillStyle=['#c0392b','#2471a3','#239b56','#d68910','#cfd4d8','#6c3483'][floor(hash(i,j,o.L+1)*6)];g.fillRect(k*(-.60+i*.093),w*(-.84+j*.34),k*.084,w*.31);}}
 else if(['Petróleo','Gás'].includes(o.load)){for(let i=0;i<4;i++){g.fillStyle='#d9dee2';g.beginPath();g.arc(k*(-.42+i*.3),0,w*.68,0,7);g.fill();g.strokeStyle='#97a2ab';g.lineWidth=1;g.stroke();}g.fillStyle='#b03a2e';g.fillRect(-k*.6,-w*.05,k*1.2,w*.1);}
 else for(let i=0;i<5;i++){g.fillStyle='#4e5a63';g.fillRect(k*(-.6+i*.24),-w*.66,k*.2,w*1.32);g.fillStyle={'Grãos':'#d8b45a','Minério de ferro':'#7b3f2a','Café e açúcar':'#8a6a45'}[o.load]||'#c2a878';g.fillRect(k*(-.585+i*.24),-w*.56,k*.17,w*1.12);}
 g.fillStyle='#f1f3f5';g.fillRect(-k*.88,-w*.9,k*.18,w*1.8);g.fillStyle='#22303c';g.fillRect(-k*.72,-w*.9,k*.018,w*1.8);g.fillStyle='#c0392b';g.fillRect(-k*.86,-w*.22,k*.07,w*.44);g.restore();if(k>30)txt(o.n+', '+o.load.toLowerCase(),s[0],s[1]+max(22,abs(sin(an))*k+18),13,'#fff',700);}
function draw(){hitC=[];if(follow&&!anim&&sel&&(sel.t==='p'||sel.t==='s')){const q=LL(pos(sel.o));cam.la=clamp(q[0],-85,85);cam.lo=q[1];}
 {const q=tremer(mpp());if(q){cam.la+=(random()-.5)*q*mpp()/111000*(1);cam.lo+=(random()-.5)*q*mpp()/111000;}}
 basis();const de=decl(),sun=V(de,-15*(utc0+vh-12));
 if(gl){const q=$('gl').width/cw;gl.viewport(0,0,$('gl').width,$('gl').height);gl.uniform2f(U.ce,mx*q,(ch-my)*q);gl.uniform1f(U.R,R*q);for(const[k,v]of[['M',M],['c0',c0],['m0',m0],['lo0',cam.lo*RAD],['rdy',snap?.rdy?1:0]])gl.uniform1f(U[k],v);gl.uniform1f(U.ti,base()*q);
  for(const[k,v]of[['F',F],['X',X],['Y',Y],['sun',sun]])gl.uniform3fv(U[k],v);for(const[k,v]of[['s',season()],['warm',W.warm],['ash',ash],['layer',layer],['tm',vh*.35],['sel',sel?.t==='c'?sel.o.i:-1]])gl.uniform1f(U[k],v);
  const an=new Float32Array(24),ar=new Float32Array(6);waves.forEach((w,i)=>{an.set([...w.P,w.d],i*4);ar[i]=w.r;});gl.uniform4fv(U['an'],an);gl.uniform1fv(U['ar'],ar);gl.drawArrays(4,0,3);}
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cw,ch);g.lineJoin='round';
 if(M<1){g.globalAlpha=1-M;g.strokeStyle='#0b1a2088';g.lineWidth=.8;g.beginPath();strokeArcs(coast);g.stroke();
 g.strokeStyle=layer?'#0b1a20cc':'#ffffffa8';g.lineWidth=layer?1:.8;g.beginPath();strokeArcs(inner);g.stroke();
 g.globalAlpha=1;}
 flat();
 if(sel?.t==='c'&&cam.z<10){g.strokeStyle=M>.5?'#ea4335':'#fff';g.lineWidth=2.2;g.beginPath();strokeArcs(sel.o.s);g.stroke();}
 /* rota do veículo escolhido */
 const veh=sel&&(sel.t==='p'||sel.t==='s');if(veh){g.strokeStyle=M>.5?'#3c4043b0':'#ffffffb0';g.lineWidth=1.5;g.setLineDash([5,5]);const nq=mpp()<200?2600:60;if(sel.t==='p')pathG(gc(sel.o.a.P,sel.o.b.P,nq));else pathG(sel.o.q.flatMap((p,i,q)=>i?gc(q[i-1],p,nq>99&&abs(i-1-sel.o.i)<2?900:6):[p]));g.setLineDash([]);}
 for(const o of ships){const p=pos(o),s=pr(p);if(!seen(s,140/mpp()*3+20))continue;const l=o.i<o.q.length-1?pr(o.q[o.i+1]):s;if(l!==s)o.an=Math.atan2(l[1]-s[1],l[0]-s[0]);navioD(o,s,o.an||0,mpp());}
 for(const c of cyc){const s=pr(c.P);if(!seen(s,300)||c.R*R*2.1>9000)continue;drawCyc(c,s);}
 for(const w of waves){const s=pr(w.P);if(!seen(s,60)||w.r*R>4000)continue;const r=w.r*R;g.fillStyle=w.ash?'#3a3532aa':w.d>0?'#e0563040':'#7fb8ff45';g.beginPath();g.arc(s[0],s[1],w.ash?r*(.6+.4*sin(performance.now()/2600)**2):r,0,7);g.fill();txt(w.n,s[0],s[1]-6,12,'#fff');}
 const avs=()=>{for(const o of planes){const p=pos(o),s=pr(p);if(!seen(s,19/mpp()*16+20))continue;if(o.u<.999){const q=pr(slerp(o.a.P,o.b.P,min(1,o.u+min(.01,60/o.d))));o.an=Math.atan2(q[1]-s[1],q[0]-s[0]);}aviaoD(o,s,o.an||0,mpp());}};if(M<.55)avs();
 M<.55?labels():labFlat(vw(),mpp());
 if(M>=.55)avs();desD(vw(),mpp());
 if(veh){const s=pr(pos(sel.o));if(s[2]>0&&mpp()>2){g.strokeStyle='#ffb199';g.lineWidth=2.5;g.beginPath();g.arc(s[0],s[1],15,0,7);g.stroke();}}}
function txt(t,x,y,z,c,b=600){g.font=`${b} ${z}px Figtree,sans-serif`;g.textAlign='center';g.lineWidth=3;g.strokeStyle='#0b1a20c8';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y);}
let hit=[];function labels(){const B=[];hit=[];const free=(x,y,w,H)=>{if(B.some(b=>abs(b[0]-x)<(b[2]+w)/2&&abs(b[1]-y)<(b[3]+H)/2))return false;B.push([x,y,w,H]);return true};
 for(const c of byA){const w=sqrt(max(c.ar,300))/KM*R;if(w<c.n.length*4.2&&sel?.o!==c)continue;const s=pr(c.P);if(s[2]<.25&&sel?.o!==c||!seen(s,0))continue;const z=clamp(9+w/30,12,20);if(free(s[0],s[1],c.n.length*z*.56,z+4))txt(c.n,s[0],s[1],z,'#fff',700);}
 if(cam.z>5.5)return;const lim=cam.z<1.6?1e9:22000/cam.z**2.1;for(const t of byP){const S=sel?.t==='c'&&sel.o===t.c;if(t.p<lim&&!(t.cap&&cam.z>4)&&!(S&&cam.z>2.4))continue;const s=pr(t.P);if(s[2]<.2||!seen(s,0))continue;const r=clamp(1.2+sqrt(t.p)/60*min(1.4,cam.z/4),1.8,7);const big=cam.z>5.5;if(!big){g.fillStyle=t.cap?'#ffe08a':'#fff';g.strokeStyle='#0b1a20';g.lineWidth=1;g.beginPath();g.arc(s[0],s[1],r,0,7);g.fill();g.stroke();}const up=big?sqrt(clamp(5+sqrt(t.p)*.75,7,90))*clamp(cam.z*.3,2.2,11)*.8+(t.p>700?clamp(cam.z*.3,2.2,11)*2:4):0;hit.push([s[0],s[1],t]);if(free(s[0],s[1]-r-up-7,t.n.length*7,14))txt(t.n,s[0],s[1]-r-up-4,12.5,'#eef5f6');}}
const byA=[...C].sort((a,b)=>b.ar-a.ar),byP=[...T].sort((a,b)=>b.p-a.p);
/*MAPA*/
/* ---------- 8. PAINÉIS ---------- */
const nf=n=>round(n).toLocaleString('pt-BR'),hm=H=>String(floor(H)).padStart(2,'0')+':'+String(floor(H%1*60)).padStart(2,'0');
const DW=['segunda','terça','quarta','quinta','sexta','sábado','domingo'],res=c=>max(1,round(c.pop/1e5));
const side=$('side');function open(v,html){const same=view===v,y=side.scrollTop;view=v;side.hidden=false;side.innerHTML='<button class="x" data-x aria-label="Fechar">×</button>'+html;side.scrollTop=same?y:0;}
function close(){sel=null;follow=false;view='';side.hidden=true;}
const RULE=[['j','Jornada de trabalho',4,14,1,v=>v+' h por dia'],['v','Limite nas estradas',40,140,10,v=>v+' km/h'],['e','Energia limpa',0,100,5,v=>v+'%'],['m','Natureza protegida',0,100,5,v=>v+'%']];
const slider=(p,[k,n,a,b,s,f],v)=>`<label class="f"><span>${n}<output id="o_${p}${k}">${f(v)}</output></span><input type="range" id="${p}${k}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`;
function live(c){const s=status(c);return`<div class="k"><div><b>${nf(res(c))}</b><span>moradores</span></div><div><b>${round(c.bem)}</b><span>bem-estar</span></div><div><b>${round(c.eco)}</b><span>economia</span></div></div>`+(s?`<p><b>${esc(c.cap.n)}</b>, ${hm(s.H)} (hora solar): ${round(s.x.T-3.5*cos((s.H-3)/12*PI))} °C, ${s.x.n.toLowerCase()}</p><p class="m">${s.off?'Fim de semana. ':''}${round(s.awake*100)}% acordados, ${round(s.work*100)}% trabalhando${s.x.air?'':'. <b style="color:var(--bad)">Aeroporto fechado</b>'}</p>`:'')+`<p class="m">Migração desde o início: ${c.mig>0?'+':c.mig<0?'−':''}${nf(abs(c.mig))} pessoas</p>`;}
function showC(c){sel={t:'c',o:c};follow=false;const gs={};for(const[k,p]of c.c)gs[Z[k][0]]=(gs[Z[k][0]]||0)+p;const gl_=Object.entries(gs).sort((a,b)=>b[1]-a[1]),r=c.r;
 open('c'+c.i,`<h2>${esc(c.n)}</h2><div id="live">${live(c)}</div>
<h3>Estados e regiões${c.st?.length?' ('+c.st.length+')':''}</h3><div class="li sc">${(c.st||[]).map(e=>`<button data-est="${e.i}">${esc(e.n)}</button>`).join('')||'<span class="m">Carregando…</span>'}</div><h3>Maiores cidades</h3><div class="li">${c.cities.slice(0,8).map(t=>cb(t.n,t.la,t.lo)).join('')}</div>
<h3>Climas do território</h3><div class="cl">${gl_.map(([g,p])=>`<i style="flex:${p};background:${G[g][1]}"></i>`).join('')}</div>${gl_.map(([g,p])=>`<div class="cr"><i style="background:${G[g][1]}"></i>${G[g][0]}<b>${p}%</b></div>`).join('')}
<h3>Regras do país (você manda)</h3><div class="seg" role="group" aria-label="Fronteira">${FN.map((n,i)=>`<button data-f="${i}" aria-pressed="${r.f===i}">${n}</button>`).join('')}</div>${W.f>=0?'<p class="m">A regra do planeta está valendo no lugar desta.</p>':''}
${RULE.map(q=>slider('r_',q,r[q[0]])).join('')}<button data-reset>Voltar às regras iniciais</button>
<h3>Como é de verdade</h3><dl><dt>Área</dt><dd>${c.ar?nf(c.ar)+' km² (aqui, '+(c.ar/1e4).toLocaleString('pt-BR',{maximumFractionDigits:c.ar<1e5?2:0})+' km²)':'sem dado'}</dd><dt>População</dt><dd>cerca de ${c.p>=1e6?(c.p/1e6).toLocaleString('pt-BR',{maximumFractionDigits:1})+' milhões':nf(c.p)}</dd>${c.l.length?`<dt>Línguas</dt><dd>${esc(c.l.join(', '))}</dd>`:''}${c.mo.length?`<dt>Moeda</dt><dd>${esc(c.mo.join(', '))}</dd>`:''}<dt>Trânsito</dt><dd>dirige pela ${c.L?'esquerda':'direita'}</dd><dt>Descanso</dt><dd>${c.w.map(d=>DW[d]).join(' e ')}</dd>${c.f?`<dt>Bloco</dt><dd>${c.f}, circulação livre entre membros</dd>`:''}<dt>Mar</dt><dd>${c.ll?'não tem saída':'tem litoral'}</dd>${c.b.length?`<dt>Vizinhos</dt><dd>${esc(c.b.map(i=>C[i].n).join(', '))}</dd>`:''}</dl>`);}
function showV(o){sel={t:o.t,o};open('v'+o.n,`<h2>${o.n}</h2><div id="live">${liveV(o)}</div><button class="go" data-fo aria-pressed="${follow}">${follow?'Parar de seguir':'Seguir'}</button>`);}
const liveV=o=>o.t==='p'?`<p>${esc(o.a.n)} → ${esc(o.b.n)}</p><p>${nf(o.d)} km reais (${nf(o.d/100)} km no Mundinho)</p><p>${o.pax} passageiros, 900 km/h, ${round(clamp(o.u,0,1)*100)}% do caminho</p><p class="m">Fronteira: ${o.a.c===o.b.c?'voo doméstico':pass(o.a.c,o.b.c)===1?'livre':pass(o.a.c,o.b.c)?'exige visto':'fechou durante o voo'}</p>`:`<p>${esc(o.a.n)} → ${esc(o.b.n)}</p><p>Carga: ${o.load.toLowerCase()}, 38 km/h</p><p>${nf(o.L*KM)} km, cerca de ${round(o.L*KM/38/24)} dias de viagem</p>${o.dev?'<p style="color:var(--bad)">Desviado por canal fechado</p>':''}`;
const WR=[['warm','Aquecimento em relação a hoje',-10,10,.5,v=>(v>0?'+':'')+(+v).toFixed(1).replace('.',',')+' °C'],['tilt','Inclinação do eixo',0,60,.2,v=>(+v).toFixed(1).replace('.',',')+'°'],['cyc','Ciclones',0,4,.5,v=>v+'×'],['des','Desastres naturais',0,4,.5,v=>v+'×'],['aci','Acidentes e emergências',0,3,.5,v=>v+'×'],['vio','Violência nas cidades',0,3,.5,v=>+v?v+'×':'desligada']];
function showW(){open('w',`<h2>Regras do planeta</h2><p class="m">Valem para todos os países ao mesmo tempo.</p>${WR.map(q=>slider('w_',q,W[q[0]])).join('')}<p class="m">Eixo em 0° acaba com as estações. Em 60° o verão derrete os polos. A Terra real tem 23,4°.</p>
<h3>Canais</h3><div class="seg"><button data-can="suez" aria-pressed="${W.suez}">Suez ${W.suez?'aberto':'fechado'}</button><button data-can="pan" aria-pressed="${W.pan}">Panamá ${W.pan?'aberto':'fechado'}</button></div>
<h3>Fronteiras do mundo</h3><div class="seg">${[[-1,'Cada um decide'],[0,'Todas abertas'],[2,'Todas fechadas']].map(([v,n])=>`<button data-wf="${v}" aria-pressed="${W.f===v}">${n}</button>`).join('')}</div>
<p style="margin-top:14px"><button data-wreset>Voltar à Terra de hoje</button></p>
<h3>Como as regras se ligam</h3><p>Jornada longa faz a economia crescer e derruba o bem-estar. Energia suja aquece o planeta. Planeta quente tira bem-estar de todos e forma mais ciclones. Onde o bem-estar é baixo há mais crime, em qualquer país: a violência daqui não usa estatística real. As pessoas migram para onde o bem-estar é maior, se a fronteira deixar.</p>
<h3>De onde vêm os dados</h3><p class="m">Países, estados, estradas, rios e manchas urbanas: Natural Earth, com fronteiras na versão do Brasil. Cidades e população: GeoNames, mais os municípios do Brasil. As ruas pequenas, os prédios, as pessoas, as matas, as fazendas e os riachos são gerados. Climas: mapa de Köppen-Geiger (Beck e outros). Relevo e luzes: NASA. O tempo do dia, o bem-estar e a economia são simulados: todo país começa igual, com 60 e 100.</p>`);}
function showG(){open('g','<h2>Regras dos climas</h2><p class="m">Cada lugar segue as regras do clima que tem no mapa real.</p>'+G.map(g=>`<div style="margin:12px 0"><div class="cr"><i style="background:${g[1]}"></i><b style="margin:0">${g[0]}</b></div><p>${g[2]}</p></div>`).join('')+'<h3>Regra dos ciclones</h3><p>Só nascem no mar com 26,5 °C ou mais e longe do equador. Perdem força em terra e em água fria, e fecham os aeroportos por onde passam.</p>');}
function showE(){const bt=(k,n,a)=>`<button data-${a}="${k}">${n}</button>`;open('e',`<h2>Provocar evento</h2><h3>Na cidade</h3><p class="m">Acontece na cidade que está na tela. Se você estiver longe, o mapa vai até uma.</p><div class="li">${['transito','crime','emerg'].flatMap(g_=>Object.keys(OC).filter(k=>OC[k][3]===g_)).map(k=>bt(k,OC[k][0],'lv')).join('')}</div><h3>Desastres naturais</h3><div class="li">${Object.keys(DG).map(k=>bt(k,DS[k][0],'dv')).join('')}</div><h3>Tempo e vulcões</h3><p class="m">Ondas de calor e frio atingem ${sel?.t==='c'?esc(sel.o.n):'um país sorteado'}.</p><div class="li">${Object.entries(EV).map(([k,e])=>bt(k,e[0],'ev')).join('')}</div>`);}
function provoca(k){const f=()=>{const o=ocor(k,at.c,true);if(o){showO(o);goto(o.la,o.lo,zFor(.45));}else toast('Não achei uma rua livre aqui, mova o mapa um pouco');};if(at?.c?.sd&&mpp()<14){f();return;}const c=at?.c,t=c||rc();toast('Indo para '+t.n);goCity(t.la,t.lo,t.n,.5);const g_=(n=0)=>{if(n>90)return;if(anim||!at?.c?.sd||mpp()>1)return setTimeout(()=>g_(n+1),150);f();};setTimeout(g_,900);}
function showLog(){const q=INC.filter(o=>!o.fim).slice(0,14),d=DZ.filter(vivoD).slice(0,10);open('log',`<h2>Ocorrências</h2>${d.length?'<h3>Desastres em andamento</h3><div class="lg">'+d.map(o=>`<button data-dz="${o.id}"><i class="pt" style="background:${DS[o.k][1]}"></i><b>${o.n}${o.mag?' '+o.mag.toFixed(1).replace('.',','):''}</b> ${esc(o.lug)}</button>`).join('')+'</div>':''}${q.length?'<h3>Nas cidades agora</h3><div class="lg">'+q.map(o=>`<button data-oc="${o.id}"><i class="pt" style="background:${OC[o.k][1]}"></i><b>${o.n}</b> ${esc(o.lug)}</button>`).join('')+'</div>':''}<h3>Histórico</h3><div class="lg">`+(log.slice(0,40).map((l,i)=>`<button data-l="${i}"><b>${l.d0.toLocaleDateString('pt-BR',{timeZone:'UTC'})}</b> ${esc(l.m)}</button>`).join('')||'<p>Nada ainda.</p>')+'</div>');}
let anim=null;const goto=(la,lo,z)=>{follow=false;const d=((lo-cam.lo+540)%360)-180,D_=Math.hypot(la-cam.la,d*cos(la*RAD))*RAD*base()/max(cw,300),tz=z||cam.z;anim={a:cam.la,o:cam.lo,z:cam.z,la,d,tz,dip:min(Math.log(max(1,D_*min(cam.z,tz)*1.2)),12),T:1.3+min(2.2,D_*min(cam.z,tz)*.02+abs(Math.log(tz/cam.z))*.16),u:matchMedia('(prefers-reduced-motion:reduce)').matches?1:0}};
const zC=c=>clamp(base()?.55*KM/sqrt(max(c.ar,300))*1.1:3,1,140);
side.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('x'in d)close();else if(d.gt){const q=d.gt.split('|');goCity(+q[0],+q[1],q.slice(2).join('|'));}else if(d.pais){const c=C[d.pais];showC(c);goto(c.y,c.x,zC(c));}else if(d.est)goS(ES[d.est]);else if(d.rua)goT(sel.o,+d.rua);else if('dia'in d){follow=!follow;if(follow&&mpp()>.4)cam.z=zFor(.32);showH(sel.o);}else if(d.oc){const o=INC.find(o=>o.id==d.oc);if(o)irOc(o);}else if(d.dz){const o=DZ.find(o=>o.id==d.dz);if(o)irD(o);}else if(d.dv){const o=DG[d.dv](d.dv==='tremor'?F:0);if(o)irD(o);else toast('As condições para isso não existem em nenhum lugar agora');}else if(d.lv)provoca(d.lv);
 else if('sim'in d){const o=sel.o;enter({n:o.n,la:o.la,lo:o.lo,P:V(o.la,o.lo),c:bem(o),p:o.p/1000});}else if(d.f){sel.o.r.f=+d.f;save();showC(sel.o);}else if('reset'in d){sel.o.r={...DEF,f:sel.o.a==='PRK'?2:1};save();showC(sel.o);}
 else if('fo'in d){follow=!follow;if(follow){goto(...LL(pos(sel.o)),zFor(sel.t==='s'?1.1:.35));follow=true;}showV(sel.o);}else if(d.can){W[d.can]=!W[d.can];canals();save();showW();}else if(d.wf){W.f=+d.wf;save();showW();}
 else if('wreset'in d){Object.assign(W,{warm:0,tilt:23.4,cyc:1,des:1,aci:1,vio:1,suez:true,pan:true,f:-1});ash=0;save();showW();}
 else if(d.ev){const p=EV[d.ev][1]();if(p)goto(p.la,p.lo,2.2);}else if(d.l){const l=log[d.l];if(l.d)irD(l.d);else if(l.la!==undefined)goto(l.la,l.lo,2.6);}paint();});
side.addEventListener('input',e=>{const i=e.target.id,k=i.slice(2),v=+e.target.value;if(i.startsWith('r_')){sel.o.r[k]=v;$('o_'+i).textContent=RULE.find(q=>q[0]===k)[5](v);}else if(i.startsWith('w_')){W[k]=v;$('o_'+i).textContent=WR.find(q=>q[0]===k)[5](v);}save();});
$('bw').onclick=()=>showW();$('bc').onclick=showG;$('be').onclick=showE;$('bl').onclick=showLog;
$('br').onclick=()=>{const p=planes[random()*planes.length|0];if(p){follow=true;goto(...LL(pos(p)),zFor(.55));follow=true;showV(p);}};
$('sp').innerHTML=SPEED.map(([v,n],i)=>`<button data-s="${i}">${n}</button>`).join('');const setSp=v=>{speed=v;for(const b of $('sp').children)b.setAttribute('aria-pressed',SPEED[b.dataset.s][0]===v)};$('sp').onclick=e=>{const s=e.target.dataset.s;if(s)setSp(SPEED[s][0])};setSp(1);
const grad=(a,b,c)=>`<b>${a}</b><div style="height:12px;border-radius:3px;margin:5px 0;background:linear-gradient(90deg,${b})"></div><div style="display:flex;justify-content:space-between">${c.map(x=>`<span>${x}</span>`).join('')}</div>`;
$('lay').onchange=e=>{layer=+e.target.value;paint();const l=$('leg');l.hidden=layer<2;const it=q=>q.map(([n,c])=>`<div class="cr"><i style="background:${c}"></i>${n}</div>`).join('');
 l.innerHTML=layer===2?it(G):layer===3?grad('Média do dia','#6b52a8,#4085cc,#9ed6db,#faeda8,#ed8c45,#b2212b',['−45','0','18','38 °C']):layer===4?grad('Bem-estar','#a4303f,#ecd9a0 60%,#1b7f79',['0','60','100']):it(FN.map((n,i)=>[n,FC[i]]));};
/* entrada na cidade: o país e o clima viram a configuração do Mundinho 10 km */
const LG={'português':'pt','espanhol':'es','inglês':'en','francês':'fr','árabe':'ar','russo':'ru','japonês':'ja','coreano':'ko','alemão':'de','italiano':'it'};
let popN=0,cur=null;try{popN=+localStorage.mundinhoPop||0}catch{}
addEventListener('message',e=>{const n=+e.data?.mundinhoPop;const f=$('city').querySelector('iframe');if(!n||!cur||!f||e.source!==f.contentWindow)return;popN=clamp(n,1000,100000);try{localStorage.mundinhoPop=popN}catch{}enter(cur);});
function enter(t){cur=t;$('city').querySelector('iframe')?.remove();const c=t.c,x=wx(t),g=Z[x.k][0],lang=c.l.map(l=>LG[l]).find(Boolean),nm=c.a==='CHN'||c.a==='TWN'||c.a==='HKG'?'zh':c.a==='IND'||c.a==='NPL'||c.a==='LKA'||c.a==='BGD'?'hi':c.r==='Africa'&&lang!=='ar'?'af':lang||(D.C[c.i].r==='Africa'?'af':D.C[c.i].r==='Asia'?'as':'eu');
 let co=false;for(let a=0;a<16;a++)if(kAt(t.la+.45*sin(a*PI/8),t.lo+.45*cos(a*PI/8))===32)co=true;
 const th=document.documentElement.dataset.theme;const cfg={n:t.n,c:c.n,T:round(x.T),w:x.w,wn:x.n,g,wet:Z[x.k][4],co:co&&!c.ll,L:c.L,we:c.w,dow:isoDow(t.lo),H:hour(t.lo),j:c.r.j,v:c.r.v,la:t.la,de:decl(),seed:1+floor(hash(t.la,t.lo,1)*2e9),nm,th,...(popN?{pop:popN}:{})};
 const f=document.createElement('iframe');f.name=JSON.stringify(cfg);f.title='Cidade de '+t.n;f.src='cidade.html';$('city').append(f);$('cn').textContent=t.n+', '+c.n+': '+cfg.T+' °C, '+x.n.toLowerCase();$('city').hidden=false;}
$('back').onclick=()=>{$('city').querySelector('iframe')?.remove();$('city').hidden=true;};
const NZ=new Float32Array(65536).map(()=>random()),nz=(x,y)=>{const i=floor(x),j=floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const q=(a,b)=>NZ[((b&255)<<8)|(a&255)];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v},fb=(x,y,o)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*nz(x,y);t+=a;x=x*2.03+17;y=y*2.03+9;a*=.55;}return s/t};
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},CS={};
/* ---------- 11. MAPA CONTÍNUO: do continente até a rua ---------- */
const KK=1000,EM=6371000,mY=la=>Math.log(Math.tan(PI/4+clamp(la,-84.5,84.5)*RAD/2)),iY=y=>(2*Math.atan(Math.exp(y))-PI/2)/RAD,wr=d=>((d+3*PI)%(2*PI)+2*PI)%(2*PI)-PI;
let ES=null,TIX=null;const PK={};const tiles=new Map();let gen=0;
const mpp=()=>EM/R,zFor=m=>EM/(base()*m);
const td=new TextDecoder;let AE=null;async function carregaIndice(){const V_=Q;const[ix,es]=await Promise.all([infla(V_.mapa+'_indice.bin'),AE||infla('estados.bin')]);if(V_!==Q)return;TIX=new Map(Object.entries(JSON.parse(td.decode(ix))));
 if(!AE){AE=1;ES=JSON.parse(td.decode(es)).map((e,i)=>e&&{i,n:e[0],t:e[1],c:C[e[2]],la:e[3],lo:e[4],ar:e[5],p:e[6],nc:e[7],cl:e[8],top:e[9]});for(const c of C)c.st=[];for(const e of ES)if(e)e.c.st.push(e);for(const c of C)c.st.sort((a,b)=>a.n.localeCompare(b.n));if(sel?.t==='c')showC(sel.o);}gen++;}
/* tabela da projeção: cada latitude do bloco já convertida, assim abrir um ponto é só uma consulta */
const TYc=new Map(),PADY=6;function tabY(j,ex){const k=j+'_'+ex;let t=TYc.get(k);if(t)return t;const p=ceil_(PADY*ex),n=15*ex+2*p+1,yc=mY(j*15-82.5);t=new Float32Array(n);for(let i=0;i<n;i++)t[i]=(mY(j*15-90+(i-p)/ex)-yc)*KK;TYc.set(k,t);return t;}
function geoJS(src,cnt,ty,pad,ex){let s=0,o=0,tot=0;for(const n of cnt)tot+=n;const xy=new Float32Array(tot*2),bb=new Float32Array(cnt.length*4),rd=()=>{let v=0,k=0,t;do{t=src[s++];v|=(t&127)<<k;k+=7}while(t&128);return(v>>>1)^-(v&1)};for(let l=0;l<cnt.length;l++){let x=0,y=0,a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<cnt[l];i++){x+=rd();y+=rd();const X=x*ex,Y=ty[clamp(y+pad,0,ty.length-1)];xy[o++]=X;xy[o++]=Y;if(X<a)a=X;if(X>c)c=X;if(Y<b)b=Y;if(Y>d)d=Y;}bb.set([a,b,c,d],l*4);}return[xy,bb];}
function leBloco(U_,p0,t,ex){let p=p0;const rd=()=>{let v=0,k=1,t_;do{t_=U_[p++];v+=(t_&127)*k;k*=128}while(t_&128);return v};const sea=U_[p+2];p+=3;const tam=rd(),fim=p+tam,nr_=rd(),nb=rd(),S=nb?td.decode(U_.subarray(p,p+nb)).split('\n'):[];p+=nb;let si=nr_;const cnt=[],E={};
 for(const L of'wlus'){const n=rd(),a=E[L]=[];a.ini=cnt.length;for(let i=0;i<n;i++){const o={a:0,r:[]};if(L==='s')o.a=rd();const q=rd();for(let j=0;j<q;j++){o.r.push(cnt.length);cnt.push(rd());}a.push(o);}a.fim=cnt.length;}
 for(const L of'bptrv'){const n=rd(),a=E[L]=[];for(let i=0;i<n;i++){const o=[0,0,0];if(L==='r'){o[1]=rd();o[2]=rd();}else if(L==='v')o[1]=rd();o[0]=cnt.length;cnt.push(rd());a.push(o);}}
 const lo0=t.i*15-180,la0=t.j*15-90,nl=S.length;const lk=E.l.map(()=>S[si++]);let n=rd();t.a=[];for(let i=0;i<n;i++){const x=rd(),y=rd();t.a.push({n:S[si++],lo:lo0+x/ex,la:la0+y/ex});}n=rd();t.c=new Array(n);for(let i=0;i<n;i++){const x=rd(),y=rd(),P=rd(),s_=rd(),f=rd();t.c[i]={n:S[si++],lo:lo0+x/20000,la:la0+y/20000,p:P,s:s_,f,r:clamp(sqrt((P||4000)/4200/PI)*1000,600,42000)};}
 const C_=Uint32Array.from(cnt),ty=tabY(t.j,ex),pad=ceil_(PADY*ex),e_=RAD*KK/ex;let tot=0;for(const q of C_)tot+=q;let XY,BB;
 if(NU){const k0=NU.marca(),gs=fim-p,ps=NU.aloca(gs+8),pc=NU.aloca(C_.length*4+4),pt_=NU.aloca(ty.length*4),pq=NU.aloca(tot*8+8),pb=NU.aloca(C_.length*16+16),pf=NU.aloca(8),B=NU.memory.buffer;new Uint8Array(B).set(U_.subarray(p,fim),ps);new Uint32Array(B,pc,C_.length).set(C_);new Float32Array(B,pt_,ty.length).set(ty);NU.linhas(ps,pc,C_.length,pt_+pad*4,-pad,ty.length-pad-1,e_,pq,pb,pf);XY=new Float32Array(B,pq,tot*2).slice();BB=new Float32Array(B,pb,C_.length*4).slice();NU.volta(k0);}
 else[XY,BB]=geoJS(U_.subarray(p,fim),C_,ty,pad,e_);
 const of=new Uint32Array(C_.length+1);for(let i=0;i<C_.length;i++)of[i+1]=of[i]+C_[i]*2;const an=i=>{const a=XY.subarray(of[i],of[i+1]);a.b=BB.subarray(i*4,i*4+4);return a};
 t.w=E.w.map(o=>o.r.map(an));t.l=E.l.map((o,i)=>{const q=o.r.map(an);q.n=lk[i];return q});t.u=E.u.map(o=>o.r.map(an));t.s=E.s.map(o=>{const q=o.r.map(an);q.s=o.a;return q});t.b=E.b.map(o=>an(o[0]));t.p=E.p.map(o=>an(o[0]));t.t=E.t.map(o=>an(o[0]));t.r=E.r.map(o=>{const q=an(o[0]);q.k=o[1];q.n=S[o[2]];return q});t.v=E.v.map(o=>{const q=an(o[0]);q.k=o[1];return q});
 t.fx={};for(const L of'wlu')t.fx[L]=[XY.subarray(of[E[L].ini],of[E[L].fim]),C_.subarray(E[L].ini,E[L].fim)];if(sea&&!t.w.length)t.sea=1;t.ok=true;return fim;}
function tile(i,j){i=(i+24)%24;if(j<0||j>11||!TIX)return null;const k=i+'_'+j;let t=tiles.get(k);if(t)return t;t={i,j,ok:false,x0:(i*15-180)*RAD,yc:mY(j*15-82.5)};tiles.set(k,t);
 if(!TIX.has(k)){t.ok=true;t.sea=1;t.c=[];return t;}
 const b=TIX.get(k),ex=Q.ex;PK[b]??=infla(Q.mapa+'_b'+b+'.bin').then(U_=>{const m=new Map();let p=0;while(p<U_.length){const p0=p;let q=p+3,v=0,z=1,t_;do{t_=U_[q++];v+=(t_&127)*z;z*=128}while(t_&128);m.set(U_[p]+'_'+U_[p+1],p0);p=q+v;}return{U_,m}}).catch(e=>{delete PK[b];throw e});
 PK[b].then(({U_,m})=>{if(tiles.get(k)!==t)return;leBloco(U_,m.get(k),t,ex);gen++;}).catch(e=>{console.warn(e);if(tiles.get(k)===t)tiles.delete(k)});return t;}
/* teste ponto-em-polígono rápido: arestas guardadas por faixa */
function rowsOf(t,key){if(NU&&t.fx){const[xy,cn]=t.fx[key],a=NU.aloca(xy.length*4+4),c=NU.aloca(cn.length*4+4);new Float32Array(NU.memory.buffer,a,xy.length).set(xy);new Uint32Array(NU.memory.buffer,c,cn.length).set(cn);return t['_'+key]={h:NU.faixas(a,c,cn.length,(mY(t.j*15-90)-t.yc)*KK,(mY(t.j*15-75)-t.yc)*KK,Q.det?1500:700)};}const y0=(mY(t.j*15-90)-t.yc)*KK,y1=(mY(t.j*15-75)-t.yc)*KK,N=500,f=N/(y1-y0),L=Array.from({length:N},()=>[]);for(const p of t[key])for(const r of p){const n=r.length/2;for(let q=0;q<n;q++){const m=(q+1)%n,ax=r[2*q],ay=r[2*q+1],bx=r[2*m],by=r[2*m+1];if(ay===by)continue;const a=clamp(floor((min(ay,by)-y0)*f),0,N-1),b=clamp(floor((max(ay,by)-y0)*f),0,N-1);for(let z=a;z<=b;z++)L[z].push(ax,ay,bx,by);}}return t['_'+key]={L,y0,f,N};}
function inP(t,key,x,y){if(!t[key]?.length)return false;const q=t['_'+key]||rowsOf(t,key);if(q.h)return NU.dentro(q.h,x,y)===1;const l=q.L[clamp(floor((y-q.y0)*q.f),0,q.N-1)];let c=false;for(let i=0;i<l.length;i+=4)if((l[i+1]>y)!==(l[i+3]>y)&&x<(l[i+2]-l[i])*(y-l[i+1])/(l[i+3]-l[i+1])+l[i])c=!c;return c;}
const tAt=(lo,la)=>tile(floor((lo+540)%360/15),clamp(floor((la+90)/15),0,11));
const loc=(t,lo,la)=>[wr(lo*RAD-t.x0-.13)*KK+.13*KK,(mY(la)-t.yc)*KK];
function stateAt(la,lo){const t=tAt(lo,la);if(!t?.ok||!t.s)return null;const[x,y]=loc(t,lo,la);for(const p of t.s){const b=p[0].b;if(x<b[0]||x>b[2]||y<b[1]||y>b[3])continue;let c=false;for(const r of p){const n=r.length/2;for(let i=0,j=n-1;i<n;j=i++)if((r[2*i+1]>y)!==(r[2*j+1]>y)&&x<(r[2*j]-r[2*i])*(y-r[2*i+1])/(r[2*j+1]-r[2*i+1])+r[2*i])c=!c;}if(c)return ES[p.s];}return null;}
/* visão plana: v={k px por radiano, lo, y (Mercator), w, h} */
const vw=(w=cw,H=ch,x=mx,y=my)=>({k:R*cos(cam.la*RAD),lo:cam.lo*RAD,y:mY(cam.la),w,h:H,mx:x,my:y});
const vX=(v,lo)=>v.mx+v.k*wr(lo-v.lo),vY=(v,y)=>v.my-v.k*(y-v.y);
function vTiles(v){const a=v.lo-(v.mx)/v.k,b=v.lo+(v.w-v.mx)/v.k,c=iY(v.y-(v.h-v.my)/v.k),d=iY(v.y+v.my/v.k),o=[];for(let i=floor((a/RAD+180)/15);i<=floor((b/RAD+180)/15);i++)for(let j=max(0,floor((c+90)/15));j<=min(11,floor((d+90)/15));j++){const t=tile(i,j);if(t)o.push(t);}return o;}
/* ===== ruas: malha gerada para cada cidade, dentro da mancha urbana real ===== */
const BL=105,rnd2=(c,a,b,q=0)=>hash(a*1.37+c.sd,b*2.11+c.sd*.7,q);
function frameOf(c){if(c.sd)return c;c.sd=1+hash(c.la,c.lo,3)*97;c.an=(hash(c.lo,c.la,5)-.5)*1.3;c.ca=cos(c.an);c.sa=sin(c.an);c.kc=EM*cos(c.la*RAD);c.x0=c.lo*RAD;c.y0=mY(c.la);c.big=clamp((Math.log10(max(c.p,1000))-4.2)/2.6,0,1);c.ch=new Map();c.vb=new Map();
 c.nb=[];const D=c.r*3+30000;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const t=tAt(c.lo+i*D/111000/cos(c.la*RAD),clamp(c.la+j*D/111000,-89,89));if(t?.ok&&!c.nb.includes(t))c.nb.push(t);}
 c.nb=c.nb.flatMap(t=>(t.c||[]).filter(o=>{if(o===c||o.f===3)return false;const x=wr(o.lo*RAD-c.x0)*c.kc,y=(mY(o.la)-c.y0)*c.kc;if(Math.hypot(x,y)>D)return false;o.q??=0;return true;}).map(o=>[wr(o.lo*RAD-c.x0)*c.kc,(mY(o.la)-c.y0)*c.kc,o.r]));return c;}
const toW=(c,x,y)=>[x*c.ca-y*c.sa,x*c.sa+y*c.ca];
const pu=(c,i)=>i*BL+(hash(i,c.sd,1)-.5)*38,pv=(c,i)=>i*BL+(hash(i,c.sd,2)-.5)*38;
function node(c,i,j){const x=pu(c,i),y=pv(c,j),A=40+min(95,Math.hypot(x,y)/60);return[x+A*sin(y/690+c.sd)*cos(x/1130+c.sd*2),y+A*sin(x/770+c.sd*3)*cos(y/980+c.sd)];}
/* 0 = fora da cidade; senão distância relativa ao centro */
function vb(c,i,j){const k=i*8192+j;let q=c.vb.get(k);if(q!==undefined)return q;c.nbT??=[tAt(c.lo,c.la)];const n=node(c,i+.5,j+.5),[E,N]=toW(c,n[0],n[1]),d=Math.hypot(E,N)/c.r;q=0;let own=d<3.4;if(own)for(const o of c.nb)if(Math.hypot(E-o[0],N-o[1])/o[2]<d){own=false;break;}
 if(own){const lo=(c.x0+E/c.kc)/RAD,la=iY(c.y0+N/c.kc),t=tAt(lo,la);if(!t?.ok)return 0;if(!t.sea){const[x,y]=loc(t,lo,la);const a=Math.atan2(N,E),blob=d<.62+.2*sin(a*3+c.sd)+.12*sin(a*7+c.sd*2);
   if((blob||inP(t,'u',x,y))&&!inP(t,'w',x,y)&&!inP(t,'l',x,y)&&rnd2(c,i,j,4)>max(0,d-.7)*.16){q=max(.001,d);const pad=.001*KK/40;
    for(const[key,W]of[['r',34],['v',90]])for(const r of near1(t,key,x,y)){const dd=segD(r,x,y)/KK*c.kc,ww=key==='r'?(r.k<2?W:22):max(30,(9-r.k)*14)+55;if(dd<ww+(key==='r'?22:0)){q=-q;break;}}}}}
 c.vb.set(k,q);return q;}
function near1(t,key,x,y){const g_=t['g'+key]??=(()=>{const m=new Map();for(const r of t[key]){for(let i=0;i<r.length-2;i+=2){const a=floor(min(r[i],r[i+2])/1.2),b=floor(max(r[i],r[i+2])/1.2),c=floor(min(r[i+1],r[i+3])/1.2),d=floor(max(r[i+1],r[i+3])/1.2);for(let p=a;p<=b;p++)for(let q=c;q<=d;q++){const k=p*4096+q;let l=m.get(k);if(!l)m.set(k,l=new Set());l.add(r);}}}return m;})();return g_.get(floor(x/1.2)*4096+floor(y/1.2))||[];}
function segD(r,x,y){let d=1e9;for(let i=0;i<r.length-2;i+=2){const ax=r[i],ay=r[i+1],dx=r[i+2]-ax,dy=r[i+3]-ay,u=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);d=min(d,Math.hypot(ax+dx*u-x,ay+dy*u-y));}return d;}
const okB=(c,i,j)=>vb(c,i,j)>0,wid=i=>((i%8)+8)%8===0?21:((i%4)+4)%4===0?14:9;
/* ruas entre quarteirões: existe se algum dos dois lados existe */
const segH=(c,i,j)=>okB(c,i,j)||okB(c,i,j-1),segV=(c,i,j)=>okB(c,i,j)||okB(c,i-1,j);
const TIPO={park:['Praça','#34a853'],escola:['Escola','#7a8a99'],hosp:['Hospital','#ea4335'],igreja:['Igreja','#7a8a99'],merc:['Mercado','#4285f4'],est:['Estádio','#34a853']};
const PN=['das Flores','do Sol','das Acácias','da Matriz','dos Coqueiros','do Farol','das Palmeiras','da Estação','Santa Luzia','São José','da Liberdade','do Horizonte','da Serra','do Porto','da Aurora','Boa Vista','Nova Esperança','da Paz','Central','do Lago'];
function chunk(c,I,J){const k=I+'_'+J;let q=c.ch.get(k);if(q&&(q.full||q.gen===gen))return q;q={B:[],s:[new Path2D,new Path2D,new Path2D],side:new Path2D,park:new Path2D,ped:new Path2D,fp:[new Path2D,new Path2D],n:0,gen};
 for(let a=0;a<8;a++)for(let b=0;b<8;b++){const i=I*8+a,j=J*8+b,n0=node(c,i,j);
  if(segH(c,i,j)){const n1=node(c,i+1,j),p=q.s[wid(j)===21?2:wid(j)===14?1:0];p.moveTo(...n0);p.lineTo(...n1);q.n++;}if(segV(c,i,j)){const n1=node(c,i,j+1),p=q.s[wid(i)===21?2:wid(i)===14?1:0];p.moveTo(...n0);p.lineTo(...n1);q.n++;}
  const d=vb(c,i,j);if(d<=0)continue;const P=[n0,node(c,i+1,j),node(c,i+1,j+1),node(c,i,j+1)],L=wid(i)/2,Rr=wid(i+1)/2,Bt=wid(j)/2,Tp=wid(j+1)/2;
  const ins=(e)=>{const w=Math.hypot(P[1][0]-P[0][0],P[1][1]-P[0][1]),h_=Math.hypot(P[3][0]-P[0][0],P[3][1]-P[0][1]),u0=(L+e)/w,u1=1-(Rr+e)/w,v0=(Bt+e)/h_,v1=1-(Tp+e)/h_,at=(u,v)=>[0,1].map(z=>(P[0][z]*(1-u)+P[1][z]*u)*(1-v)+(P[3][z]*(1-u)+P[2][z]*u)*v);return[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)];};
  const quad=(p,Q)=>{p.moveTo(...Q[0]);p.lineTo(...Q[1]);p.lineTo(...Q[2]);p.lineTo(...Q[3]);p.closePath();};
  const curb=ins(0),lot=ins(4.2),h1=rnd2(c,i,j,11),B={i,j,d,Q:lot,walk:ins(2),k:'res',b:null,cx:(lot[0][0]+lot[2][0])/2,cy:(lot[0][1]+lot[2][1])/2};quad(q.side,curb);
  B.k=h1<.05?'park':h1<.066?'escola':h1<.074?'hosp':h1<.092?'igreja':h1<.112?'merc':h1<.114&&c.p>1e5?'est':'res';if(B.k==='park')quad(q.park,lot);else quad(q.ped,lot);q.B.push(B);}
 q.full=true;for(const t of c.nbT??=[tAt(c.lo,c.la)])if(!t?.ok)q.full=false;q.gen=gen;c.ch.set(k,q);return q;}
/* prédios de um quarteirão: [x,y,ux,uy,largura,fundo,altura,cor,tipo] */
const RT=[['#c0694a','#b1583c','#cb8157','#a5523c','#d0a07a'],['#8a8f96','#6f7780','#9c6a58','#7d5a4e','#a3a7ab']],FT=['#e8e2d8','#dcd3c5','#cfd8de','#b9c9d6','#e6d5c0','#c7cdd2','#a9bfd0','#d9c4ae'];
function blds(c,B){if(B.b)return B.b;const o=B.b=[],Q=B.Q,s=B.i*31+B.j*17,r=q=>rnd2(c,B.i,B.j,20+q),w=Math.hypot(Q[1][0]-Q[0][0],Q[1][1]-Q[0][1]),h_=Math.hypot(Q[3][0]-Q[0][0],Q[3][1]-Q[0][1]),ux=(Q[1][0]-Q[0][0])/w,uy=(Q[1][1]-Q[0][1])/w,at=(u,v)=>[0,1].map(z=>(Q[0][z]*(1-u)+Q[1][z]*u)*(1-v)+(Q[3][z]*(1-u)+Q[2][z]*u)*v);
 const add=(u,v,W,D,H,co,t)=>{const p=at(u,v);o.push([p[0],p[1],ux,uy,W,D,H,co,t,o.length]);};const warm=landK2(c),pal=RT[warm?0:1];
 if(w<24||h_<24||B.k==='park')return o;
 if(B.k==='escola'){add(.5,.25,w*.8,h_*.3,9,'#e6cd84','Escola');add(.16,.68,w*.2,h_*.4,8,'#dcc278','Escola');}
 else if(B.k==='hosp'){add(.5,.5,w*.62,h_*.36,26,'#f1f3f5','Hospital');add(.5,.5,w*.26,h_*.8,18,'#e6eaed','Hospital');}
 else if(B.k==='igreja'){add(.5,.5,14,30,13,'#efe6d3','Igreja');add(.5,.2,7,7,27,'#e2d6bd','Igreja');}
 else if(B.k==='merc'){add(.5,.34,w*.86,h_*.52,9,'#d5dde4','Mercado');}
 else if(B.k==='est'){for(let a=0;a<14;a++){const t=a/14*2*PI;add(.5+cos(t)*.4,.5+sin(t)*.4,16,16,17,'#cfd6dc','Estádio');}}
 else{const core=c.big*clamp(1-B.d/(.16+.25*c.big),0,1),mid=c.big*clamp(1.15-B.d,0,1);
  if(r(1)<core*1.5){const nx=max(2,round(w/(27+r(2)*12))),ny=max(2,round(h_/(27+r(3)*12)));for(let a=0;a<nx;a++)for(let b=0;b<ny;b++){const e=r(a*7+b+30);if(e<.1)continue;add((a+.5)/nx,(b+.5)/ny,w/nx*(.72+e*.2),h_/ny*(.72+r(a+b*5+60)*.2),14+core*e*e*150+r(a*3+b+90)*22,FT[floor(r(a*5+b*3+120)*8)],e>.45?'Edifício comercial':'Edifício');}}
  else if(r(1)<mid*1.1){const nx=max(2,round(w/30)),ny=max(2,round(h_/34));for(let a=0;a<nx;a++)for(let b=0;b<ny;b++){const e=r(a*7+b+30);if(e<.12)continue;e>.5?add((a+.5)/nx,(b+.5)/ny,17+e*5,20+r(a+b+60)*8,12+r(a*3+b+90)*34*(.4+mid),FT[floor(r(a*5+b*3+120)*8)],'Edifício'):add((a+.5)/nx,(b+.5)/ny,13,15,6,pal[floor(e*9.9)%5],e<.2?'Loja':'Casa');}}
  else{const nx=max(2,floor(w/13.5)),e0=B.d>.75?.3:.05;for(let a=0;a<nx;a++)for(const v of[8/h_,1-8/h_]){const e=r(a*2+(v>.5?1:0)+30);if(e<e0)continue;add((a+.5)/nx,v,8.6+e*2.6,9.5+r(a+140)*4,e>.93?9:5.5,pal[floor(e*97)%5],e>.95?'Loja':'Casa');}
   const ny=floor((h_-36)/13.5);for(let b=0;b<ny;b++)for(const u of[8/w,1-8/w]){const e=r(b*2+(u>.5?1:0)+230);if(e<e0)continue;add(u,(18+(b+.5)*(h_-36)/ny)/h_,9.5+r(b+340)*4,8.6+e*2.6,5.5,pal[floor(e*97)%5],'Casa');}}}
 return o;}
const landK2=c=>c.wm??=(()=>{const g=Z[landK({la:c.la,lo:c.lo,c:C[0]})][0];c.gr=g;return g<4||g===6||g===4&&hash(c.la,c.lo,1)<.6})();
function trs(c,B){if(B.t)return B.t;const o=B.t=[];landK2(c);const D=c.gr===3?.25:c.gr===9?.05:.62,Q=B.walk;for(let e=0;e<4;e++){const a=Q[e],b=Q[(e+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let q=7;q<l-5;q+=12){const h_=rnd2(c,B.i*4+e,B.j,q);if(h_<D)o.push([a[0]+(b[0]-a[0])*q/l,a[1]+(b[1]-a[1])*q/l,2+h_*2.2,floor(h_*50)%3]);}}
 const n=B.k==='park'?34:B.k==='res'?5:4;for(let q=0;q<n*(D+.3);q++){const u=rnd2(c,B.i,B.j,q+400),v=rnd2(c,B.i,B.j,q+500);if(B.k==='park'?abs(u-.5)<.06||abs(v-.5)<.06:abs(u-.5)>.25||abs(v-.5)>.25)continue;const P=B.Q,z=k=>(P[0][k]*(1-u)+P[1][k]*u)*(1-v)+(P[3][k]*(1-u)+P[2][k]*u)*v;o.push([z(0),z(1),2.4+hash(q,u,v)*2.6,q%3]);}return o;}
/* cidades e blocos visíveis */
function vCities(v,m){const o=[];for(const t of vTiles({...v}))for(const c of t.c||[]){if(c.f===3)continue;const x=vX(v,c.lo*RAD),y=vY(v,c.y1??=mY(c.la)),r=c.r*3.4/m*1.15;if(x>-r&&x<v.w+r&&y>-r&&y<v.h+r&&c.r/m>2.5)o.push(c);}return o;}
const trf=(v,c)=>{const s=v.k/c.kc,x=vX(v,c.x0),y=vY(v,c.y0);return{s,x,y,a:s*c.ca,b:-s*c.sa}};/* px=x+a*X+b*Y ; py=y+b*X-a*Y */
const onS=(f,X,Y)=>[f.x+f.a*X+f.b*Y,f.y+f.b*X-f.a*Y];
function vChunks(v,c,f,m){const L=8*BL,o=[];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[a,b]of[[0,0],[v.w,0],[0,v.h],[v.w,v.h]]){const p=a-f.x,q=b-f.y,s=f.s*f.s,X=(p*f.a+q*f.b)/s,Y=(p*f.b-q*f.a)/s;x0=min(x0,X);x1=max(x1,X);y0=min(y0,Y);y1=max(y1,Y);}
 const r=c.r*3.4;x0=max(x0-120,-r);x1=min(x1+120,r);y0=max(y0-120,-r);y1=min(y1+120,r);for(let i=floor(x0/L);i<=floor(x1/L);i++)for(let j=floor(y0/L);j<=floor(y1/L);j++)o.push([i,j]);return o;}
/* ===== campo, mata, deserto e mar: preenche tudo que não é cidade, conforme o clima ===== */
/* por grupo de clima: [mata, lavoura, cor da mata, cor do capim, cor da lavoura 1, 2, 3, riachos] */
const BIO=[[.86,.10,'#4f8a4a','#9cbf74','#b7c96f','#8fb45c','#c9b878',.030],[.36,.46,'#74994f','#c3c57f','#d3c06d','#a5bb5c','#c99f66',.020],[.24,.24,'#98a062','#d6c892','#d8bd72','#b2b468','#c8a471',.008],[.02,.015,'#b6ab70','#e4cd9c','#a9bd62','#8fb058','#d9c07c',.003],[.38,.58,'#5f9350','#b2ca82','#d0c46c','#93b858','#bf9f68',.022],[.36,.55,'#568c52','#a7ca80','#d9cb72','#8dbb5b','#b89a6a',.024],[.27,.56,'#83964f','#cdc78a','#dcc574','#a8b25c','#b98f63',.010],[.32,.64,'#548355','#b3c986','#e0cd76','#9ab95d','#a98f68',.020],[.82,.03,'#46705a','#a9ba8a','#c4c07a','#a2b569','#a99a74',.026],[0,0,'#8fa08c','#e6ebe9','#dfe6e4','#dfe6e4','#dfe6e4',.004]].map(b=>[b[0],b[1],...b.slice(2,7).map(hx),b[7]]);
for(let i=0;i<NZ.length;i++)NZ[i]=hash(i%256,i>>8,5);              /* mesmo relevo em toda visita */
const qF=(x,y)=>nz(x/38000,y/38000)*.38+nz(x/9000+7,y/9000)*.30+nz(x/1900,y/1900+3)*.20+nz(x/380+5,y/380)*.12,qL=(x,y)=>nz(x/15000+50,y/15000)*.45+nz(x/3300,y/3300+80)*.55,qR=(x,y)=>abs(nz(x/7000+20,y/7000+20)*.62+nz(x/1700+9,y/1700)*.27+nz(x/420,y/420)*.11-.5);
const mataT=b=>.5+(b[0]-.5)*.62,lavT=b=>.5+(b[1]-.5)*.72;
let gUlt=1;const gAt=(xm,ym,m)=>{const j=m<700?9000:0,la=iY(ym/EM+(j?(nz(xm/11000,ym/11000)-.5)*j/EM:0)),lo=xm/EM/RAD+(j?(nz(xm/11000+90,ym/11000+90)-.5)*j/111000:0),k=kAt(clamp(la,-89,89),((lo+540)%360+360)%360-180);return k<32?(gUlt=k):gUlt};
/* 0 capim, 1 mata, 2 lavoura, 3 riacho */
const cob=(x,y,b)=>qR(x,y)<b[7]*.55?3:qF(x,y)<mataT(b)?1:qL(x,y)<lavT(b)?2:0;
const cg=document.createElement('canvas'),cgx=cg.getContext('2d'),sg_=document.createElement('canvas'),sgx=sg_.getContext('2d');
const tela=(cg,cgx,w,H,p)=>{if(cg.width!==w||cg.height!==H){cg.width=w;cg.height=H;}cgx.putImageData(new ImageData(new Uint8ClampedArray(NU.memory.buffer,p,w*H*4),w,H),0,0)};
function chaoW(x,v,m){const st=Q.chao(m),w=ceil_(v.w/st),H=ceil_(v.h/st),k0=NU.marca(),p=NU.aloca(w*H*4+H*4+64),L=new Float32Array(NU.memory.buffer,p+w*H*4,H),dx=st/v.k*EM,y0=(v.y+v.my/v.k)*EM;for(let j=0;j<H;j++)L[j]=iY((y0-j*dx)/EM);
 new Float32Array(NU.memory.buffer,NU.pP(),3).set([season(),W.warm-ash,clamp(1.15-m/1500,.25,1)]);NU.chao(p,w,H,st,m,(v.lo-v.mx/v.k)*EM,y0,dx,Q.fino);tela(cg,cgx,w,H,p);NU.volta(k0);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(cg,0,0,w*st,H*st);}
function chao(x,v,m){if(NU)return chaoW(x,v,m);const st=m<30?3:4,w=ceil_(v.w/st),H=ceil_(v.h/st);cg.width=w;cg.height=H;const im=cgx.createImageData(w,H),d=im.data,se=season(),fo=clamp(1.15-m/1500,.25,1),f0=m<25;
 for(let j=0;j<H;j++){const ym=(v.y-(j*st-v.my)/v.k)*EM,la=iY(ym/EM),bT=27.5-.0072*la*la+W.warm-ash;for(let i=0;i<w;i++){const xm=(v.lo+(i*st-v.mx)/v.k)*EM,k=gAt(xm,ym,m),z=Z[k],b=BIO[z[0]],F_=qF(xm,ym),e=el[min(1023,floor((90-la)/180*1024))*2048+floor((((xm/EM/RAD+540)%360+360)%360)/360*2048)%2048]*.025;
   let c,al=.92;const th=mataT(b),u=ss(th+.022,th-.022,F_),lv=ss(lavT(b)+.02,lavT(b)-.02,qL(xm,ym));const a0=b[3],t2=nz(xm/2600,ym/2600);c=[a0[0],a0[1],a0[2]];
   const lc=t2<.38?b[4]:t2<.62?b[5]:b[6];for(let q=0;q<3;q++){c[q]+=(lc[q]-c[q])*lv*.75;c[q]+=(b[2][q]-c[q])*u;}
   let g_=f0?nz(xm/60,ym/60)*.12+nz(xm/16,ym/16)*.07:nz(xm/700,ym/700)*.10;
   if(z[0]===3||z[0]===2&&u<.2){const du=sin((xm*.8+ym*.5)/ (m<30?95:1900)+nz(xm/(m<30?300:6000),ym/(m<30?300:6000))*9);g_+=du*.055*(z[0]===3?1:.4);}
   if(e>1.6){const rk=ss(1.8,4.2,e)*.7;c[0]+=(158-c[0])*rk;c[1]+=(150-c[1])*rk;c[2]+=(138-c[2])*rk;g_+=(nz(xm/900,ym/900)-.5)*.3*rk;}
   if(m<90){const r=qR(xm,ym),rw=ss(b[7]*.55+.004,b[7]*.42,r);if(rw>0&&e<3){const W3=z[0]===3?[205,176,128]:[134,192,216];for(let q=0;q<3;q++)c[q]+=(W3[q]-c[q])*rw;g_*=1-rw;}}
   const Tt=bT+z[2]+.2*la*z[3]*se-5*e,sn=ss(1,-5,Tt)*(.86-u*.35);const l=1+g_-.09,o=(j*w+i)*4;for(let q=0;q<3;q++)d[o+q]=clamp((c[q]*l)*(1-sn)+[242,246,249][q]*sn,0,255);d[o+3]=255*al*fo;}}
 cgx.putImageData(im,0,0);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(cg,0,0,w*st,H*st);}
const ceil_=Math.ceil;
/* mar: areia na beira, fundo mais escuro longe e ondas de perto */
function mar(x,v,m,TT,tr){if(m<90){x.strokeStyle='#ecdcb0';x.lineWidth=max(1.5,110/m);x.beginPath();for(const t of TT)if(t.ok&&t.w)for(const p of t.w)for(const r of p)tr(t,r,1);x.stroke();}
 x.save();x.beginPath();for(const t of TT)if(t.ok){if(t.w)for(const p of t.w)for(const r of p)tr(t,r,1);if(t.sea){const a=vX(v,t.x0+.13)-.13*v.k-1,b=vY(v,mY(t.j*15-75))-1;x.rect(a,b,15*RAD*v.k+2,vY(v,mY(t.j*15-90))-b+1);}}
 x.fillStyle=MC.sea;x.fill('evenodd');x.clip('evenodd');const st=NU&&Q.fino?2:4,w=ceil_(v.w/st),H=ceil_(v.h/st);if(NU){const k0=NU.marca(),p=NU.aloca(w*H*4+64);NU.mar(p,w,H,m,(v.lo-v.mx/v.k)*EM,(v.y+v.my/v.k)*EM,st/v.k*EM,Q.fino);tela(sg_,sgx,w,H,p);NU.volta(k0);x.drawImage(sg_,0,0,w*st,H*st);x.restore();return;}sg_.width=w;sg_.height=H;const im=sgx.createImageData(w,H),d=im.data,q=clamp(1-m/60,0,1);
 for(let j=0;j<H;j++){const ym=(v.y-(j*st-v.my)/v.k)*EM;for(let i=0;i<w;i++){const xm=(v.lo+(i*st-v.mx)/v.k)*EM,n=nz(xm/60000,ym/60000)*.5+nz(xm/14000,ym/14000)*.3+nz(xm/2600,ym/2600)*.2;let l=(n-.5)*.34;if(q)l+=q*((nz(xm/85+ym/260,ym/34)-.5)*.16+(nz(xm/22+ym/60,ym/9)-.5)*(m<3?.12:0));const o=(j*w+i)*4;d[o]=clamp(128+l*250,0,255);d[o+1]=clamp(196+l*150,0,255);d[o+2]=clamp(222+l*90,0,255);d[o+3]=225;}}
 sgx.putImageData(im,0,0);x.drawImage(sg_,0,0,w*st,H*st);x.restore();}
/* ---- malha rural: sítios, plantações, cercas, estradas de terra ---- */
const RC=520,rN=(i,j)=>[i*RC+130*sin(j*1.7+i*.4)+90*sin(i*2.3),j*RC+130*sin(i*1.3+j*.5)+90*sin(j*1.9)],rh=(i,j,q)=>hash(i%4099,j%4099,q+.5),mP=(v,x,y)=>[v.mx+v.k*(x/EM-v.lo),v.my-v.k*(y/EM-v.y)];
const RU=new Map();let ruG=-1;
function rcell(i,j){if(ruG!==gen||RU.size>9000){RU.clear();ruG=gen;}const k=i+'_'+j;let c=RU.get(k);if(c)return c;const a=rN(i,j),b=rN(i+1,j),e=rN(i+1,j+1),d=rN(i,j+1),x=(a[0]+e[0])/2,y=(a[1]+e[1])/2,la=iY(y/EM),lo=((x/EM/RAD+540)%360+360)%360-180,t=tAt(lo,la);c={i,j,Q:[a,b,e,d],x,y,t:'x',cs:cos(la*RAD),la,lo};RU.set(k,c);
 if(!t?.ok)return c;if(t.sea){c.t='mar';return c;}const L=loc(t,lo,la);if(inP(t,'w',...L)){c.t='mar';return c;}if(inP(t,'l',...L)){c.t='lago';return c;}
 for(const o of t.c){const dd=Math.hypot(wr((o.lo-lo)*RAD),(o.la-la)*RAD)*EM;if(o.f!==3&&dd<o.r*.95+250){c.t='cid';return c;}}if(inP(t,'u',...L)){c.t='cid';return c;}
 const g=Z[gAt(x,y,1)][0],B=BIO[g],q=cob(x,y,B);c.g=g;c.B=B;c.t=q===1?'mata':q===2?'lav':q===3?'rio':g===3?'areia':g===9?'gelo':'pasto';c.casa=(c.t==='lav'?.72:c.t==='pasto'?.6:c.t==='mata'?(g?.09:.03):g===3?.012:.02)>rh(i,j,1);c.vila=(c.t==='lav'||c.t==='pasto')&&rh(i,j,90)<.07;if(c.vila)c.casa=true;c.sn=temp(la,lo,landK({la,lo,c:C[0]}))<0;return c;}
const vCells=(v,p=1)=>{const a=(v.lo-v.mx/v.k)*EM/RC-p,b=(v.lo+(v.w-v.mx)/v.k)*EM/RC+p,c=(v.y-(v.h-v.my)/v.k)*EM/RC-p,d=(v.y+v.my/v.k)*EM/RC+p,o=[];for(let i=floor(a);i<=b;i++)for(let j=floor(c);j<=d;j++)o.push(rcell(i,j));return o;};
const lerpQ=(Q,u,w)=>[0,1].map(z=>(Q[0][z]*(1-u)+Q[1][z]*u)*(1-w)+(Q[3][z]*(1-u)+Q[2][z]*u)*w);
const rgb=(c,f=1,a=1)=>`rgba(${c.map(q=>clamp(q*f,0,255)|0)},${a})`;
function rural(x,v,m){if(m>15)return;const L=vCells(v),s=v.k/EM;
 /* talhões */
 for(const c of L)if(c.t==='lav'){const nx=1+floor(rh(c.i,c.j,2)*3),ny=1+floor(rh(c.i,c.j,3)*3);for(let a=0;a<nx;a++)for(let b=0;b<ny;b++){const h_=rh(c.i*3+a,c.j*3+b,4),e=.012,P=[[a/nx+e,b/ny+e],[(a+1)/nx-e,b/ny+e],[(a+1)/nx-e,(b+1)/ny-e],[a/nx+e,(b+1)/ny-e]].map(q=>mP(v,...lerpQ(c.Q,...q)));
    const piv=c.g===2&&h_>.55||h_>.93;x.fillStyle=c.sn?'#e9eef0':rgb(h_<.36?c.B[4]:h_<.7?c.B[5]:c.B[6],.92+h_*.14);x.beginPath();P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();
    if(piv){const cx=(P[0][0]+P[2][0])/2,cy=(P[0][1]+P[2][1])/2,r=min(Math.hypot(P[0][0]-P[1][0],P[0][1]-P[1][1]),Math.hypot(P[1][0]-P[2][0],P[1][1]-P[2][1]))*.47;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.strokeStyle='#ffffff66';x.lineWidth=max(.6,1.5*s);x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+r*cos(h_*40),cy+r*sin(h_*40));x.stroke();continue;}x.fill();
    if(m<4){x.save();x.clip();const h2=rh(c.i*3+a,c.j*3+b,5)>.5,A=P[h2?1:3],n=floor(Math.hypot(A[0]-P[0][0],A[1]-P[0][1])/max(3.2,5*s));x.strokeStyle=h_<.36?'#00000016':h_<.7?'#1f4a1a2b':'#4a2c1428';x.lineWidth=max(1,2*s);x.beginPath();for(let q=1;q<n;q++){const u=q/n,p=[0,1].map(z=>P[0][z]+(A[z]-P[0][z])*u),w=[0,1].map(z=>P[h2?3:1][z]+(P[2][z]-P[h2?3:1][z])*u);x.moveTo(...p);x.lineTo(...w);}x.stroke();x.restore();}}}
 /* estradas de terra */
 if(m<13){for(const p_ of[0,1]){x.strokeStyle=p_?'#dcc59b':'#b79f74';x.lineWidth=max(p_?1:1.8,(p_?5.5:7.5)*s);x.beginPath();for(const c of L){if(c.t==='mar'||c.t==='cid'||c.t==='x'||c.t==='lago'||c.t==='gelo')continue;const uso=c.t==='lav'||c.t==='pasto'||c.casa;if(uso&&(c.i%2===0||c.casa)){x.moveTo(...mP(v,...c.Q[0]));x.lineTo(...mP(v,...c.Q[3]));}if(uso&&(c.j%3===0||c.casa)){x.moveTo(...mP(v,...c.Q[0]));x.lineTo(...mP(v,...c.Q[1]));}if(c.casa&&m<5){x.moveTo(...mP(v,...c.Q[0]));x.lineTo(...mP(v,...lerpQ(c.Q,.2,.2)));}}x.stroke();}}
 if(m<6)for(const c of L)if(c.casa&&c.t!=='rio'){const P=lerpQ(c.Q,.22,.22),u=rh(c.i,c.j,21)*3,z=1/c.cs,at=(a,b)=>mP(v,P[0]+(a*cos(u)-b*sin(u))*z,P[1]+(a*sin(u)+b*cos(u))*z);x.strokeStyle=c.sn?'#e6ebee':'#d2bd90';x.lineCap='round';x.lineWidth=(c.vila?50:44)*s*z;x.beginPath();x.moveTo(...at(-12,0));x.lineTo(...at(c.vila?232:42,-3));x.stroke();x.lineWidth=max(1,(c.vila?7:4)*s*z);x.strokeStyle='#bfa878';x.beginPath();x.moveTo(...mP(v,...c.Q[0]));x.lineTo(...at(0,-4));x.lineTo(...at(c.vila?234:36,-4));x.stroke();if(m>=Q.rua){x.fillStyle='#9a5a45';for(const[a,b]of c.vila?Array.from({length:22},(_,q)=>[48+(q>>1)*17,q%2?9:-17]):[[0,0],[26,6]]){const p=at(a,b);x.fillRect(p[0]-5*s*z,p[1]-5*s*z,max(1.6,10*s*z),max(1.6,10*s*z));}}}
 /* cercas e açudes */
 for(const c of L)if(c.t==='pasto'){if(m<2.2){x.strokeStyle='#7d6a4c99';x.lineWidth=max(.6,.6*s);x.setLineDash([2*s,2.5*s]);x.beginPath();for(const w of[0,1]){x.moveTo(...mP(v,...lerpQ(c.Q,.05+w*.45,.05)));x.lineTo(...mP(v,...lerpQ(c.Q,.05+w*.45,.95)));}x.stroke();x.setLineDash([]);}
   if(rh(c.i,c.j,7)<.3&&!c.sn){const p=mP(v,...lerpQ(c.Q,.7,.6)),r=(22+rh(c.i,c.j,8)*30)*s;x.fillStyle='#d9c79a';x.beginPath();x.ellipse(p[0],p[1],r*1.12,r*.8,c.i,0,7);x.fill();x.fillStyle='#7fb9d3';x.beginPath();x.ellipse(p[0],p[1],r,r*.68,c.i,0,7);x.fill();}}
 /* árvores uma a uma */
 if(m<9){const cl=L.find(c=>c.B)?.cs||cos(cam.la*RAD),sp=(m<1.4?10:m<2.8?17:m<5.5?30:55)*(m<1.4?1:Q.arv)/cl,T_=[[],[],[],[]],x0=(v.lo-v.mx/v.k)*EM,x1=x0+v.w/v.k*EM,y1=(v.y+v.my/v.k)*EM,y0=y1-v.h/v.k*EM,cell=new Map(L.map(c=>[c.i*1e5+c.j,c]));
  const RR=(m<1.4?4.4:m<2.8?7:m<5.5?12:20);for(let i=floor(x0/sp);i<=x1/sp;i++)for(let j=floor(y0/sp);j<=y1/sp;j++){const h1=rh(i,j,11),X=(i+h1)*sp,Y=(j+rh(i,j,12))*sp,c=cell.get(floor(X/RC)*1e5+floor(Y/RC));if(!c||!c.B)continue;const q=cob(X,Y,c.B);let ok=0;if(c.casa){const P=lerpQ(c.Q,.22,.22),d=Math.hypot(X-P[0],Y-P[1])*c.cs;if(d<(c.vila?245:52)&&(c.vila?h1>.02:h1>.12))continue;}if(q===1)ok=c.g===2?h1<.34:c.g===1?h1<.55:h1<.9;else if(q===3)ok=0;else if(c.t==='lav'){const e0=c.Q[0],e1=c.Q[3],l=Math.hypot(e1[0]-e0[0],e1[1]-e0[1]),dd=abs((e1[0]-e0[0])*(Y-e0[1])-(e1[1]-e0[1])*(X-e0[0]))/l;ok=dd<sp*.9&&dd>7&&h1<.62;}else ok=h1<[.12,.07,.05,.006,.05,.05,.05,.05,.12,0][c.g];if(!ok)continue;
    const p=mP(v,X,Y);T_[floor(h1*97)%3].push(p[0],p[1],RR*(.62+rh(i,j,13)*.6)*s/cl);}
  const con=L.find(c=>c.B)?.g===8,sn=L.find(c=>c.B)?.sn,bc=(L.find(c=>c.B)||{B:BIO[1]}).B[2];if(m<3){x.fillStyle='#16261c38';x.beginPath();for(const l of T_)for(let i=0;i<l.length;i+=3){const r=l[i+2];x.moveTo(l[i]-r*.5+r,l[i+1]-r*.4);x.arc(l[i]-r*.5,l[i+1]-r*.4,r,0,7);}x.fill();}
  T_.forEach((l,k)=>{for(const p_ of m<4?[0,1]:[0]){x.fillStyle=sn&&p_?'#eef3f5':rgb(bc,(.78+k*.12)*(p_?1.24:1));x.beginPath();for(let i=0;i<l.length;i+=3){const r=l[i+2]*(p_?.58:1),X=l[i]+(p_?l[i+2]*.16:0),Y=l[i+1]-(p_?l[i+2]*.18:0);if(con&&m<2){for(let a=0;a<6;a++){const t=a*1.047;a?x.lineTo(X+r*cos(t),Y+r*sin(t)):x.moveTo(X+r*cos(t),Y+r*sin(t));x.lineTo(X+r*.6*cos(t+.52),Y+r*.6*sin(t+.52));}x.closePath();}else{x.moveTo(X+r,Y);x.arc(X,Y,r,0,7);}}x.fill();}});
  if(m<2){x.fillStyle='#9b9184';x.beginPath();for(const c of L)if(c.t==='areia'||c.t==='gelo'||c.g===2)for(let q=0;q<9;q++){const p=mP(v,...lerpQ(c.Q,rh(c.i+q*7,c.j,14),rh(c.i,c.j+q*7,15))),r=(1+rh(c.i,c.j+q,16)*3.4)*s;x.moveTo(p[0]+r,p[1]);x.ellipse(p[0],p[1],r,r*.7,q,0,7);}x.fill();}}}
/* casas de sítio, celeiros, silos: entram no mesmo desenho em pé dos prédios */
function sitios(v,m,all){if(m>=Q.rua){return;}const s=v.k/EM,f={s,x:v.mx-v.k*v.lo,y:v.my+v.k*v.y,a:s,b:0};for(const c of vCells(v,0)){if(!c.casa||c.t==='rio')continue;if(!c.bl){const z=1/c.cs,P=lerpQ(c.Q,.22,.22),u=rh(c.i,c.j,21)*3,o=c.bl=[],add=(dx,dy,W_,D_,H,co,t)=>o.push([P[0]+(dx*cos(u)-dy*sin(u))*z,P[1]+(dx*sin(u)+dy*cos(u))*z,cos(u),sin(u),W_*z,D_*z,H,co,t,o.length]);
   add(0,0,13,10,5.5,RT[c.g<4||c.g===6?0:1][floor(rh(c.i,c.j,22)*5)],'Casa');if(c.t!=='mata'){add(26,6,22,13,8,'#a4483a','Galpão');if(rh(c.i,c.j,23)>.45){add(43,2,7,7,15,'#cfd4d8','Silo');add(43,11,7,7,15,'#dfe3e6','Silo');}if(rh(c.i,c.j,24)>.6)add(-19,-16,10,9,5.5,'#b9805c','Casa');}
   if(c.vila){const nm=[-1,1];for(let q=0;q<11;q++)for(const l of nm){if(rh(c.i*13+q,c.j,l+60)<.16)continue;add(48+q*17,l*13-4,9.5+rh(c.i+q,c.j,l+63)*2.5,9+rh(c.i,c.j+q,l+66)*3,5.5,RT[c.g<4||c.g===6?0:1][floor(rh(c.i+q,c.j,l+69)*5)],'Casa');}add(28,-32,12,24,12,'#efe6d3','Igreja');add(28,-45,6,6,22,'#e2d6bd','Igreja');}}
  c.rural=1;c.n='Zona rural';c.sd=1;for(const b of c.bl){const p=onS(f,b[0],b[1]);if(p[0]>-80&&p[0]<cw+80&&p[1]>-80&&p[1]<ch+80)all.push([b,f,s,c,{i:c.i,j:c.j}]);}}}
/* bichos, tratores, barcos e carros nas estradas de verdade */
function vidaRural(v,m){const s=v.k/EM,t=wt;if(m<Q.rua)for(const c of vCells(v,0)){const z=1/c.cs;if(c.t==='pasto'&&!c.sn){const n=9+floor(rh(c.i,c.j,31)*22),ov=rh(c.i,c.j,32)>.7;for(let q=0;q<n;q++){const u=.12+.36*rh(c.i+q*3,c.j,33)+.02*sin(t*.05+q),w=.15+.7*rh(c.i,c.j+q*3,34)+.02*cos(t*.04+q*2),p=mP(v,...lerpQ(c.Q,u,w));if(p[0]<-9||p[0]>cw+9||p[1]<-9||p[1]>ch+9)continue;const k=max(ov?2:3,(ov?.8:1.5)*s*z),an=q*2.1+sin(t*.03+q);g.save();g.translate(p[0],p[1]);g.rotate(an);g.fillStyle='#0003';g.beginPath();g.ellipse(-k*.2,-k*.3,k*1.1,k*.55,0,0,7);g.fill();g.fillStyle=ov?'#f4f1e8':['#f3efe6','#7a4a30','#2f2a28','#c49a6c'][q%4];g.beginPath();g.ellipse(0,0,k,k*.48,0,0,7);g.fill();g.beginPath();g.ellipse(k*1.1,0,k*.36,k*.26,0,0,7);g.fill();if(!ov&&q%4===0){g.fillStyle='#2f2a28';g.beginPath();g.ellipse(-k*.2,k*.1,k*.35,k*.2,.6,0,7);g.fill();}g.restore();}}
   else if(c.t==='lav'&&rh(c.i,c.j,35)<.35){const u=.5+.42*sin(t*.03+c.i),a=mP(v,...lerpQ(c.Q,u,.5)),b=mP(v,...lerpQ(c.Q,u+.01*Math.sign(cos(t*.03+c.i)),.5)),k=max(3,3*s*z);g.save();g.translate(a[0],a[1]);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));g.fillStyle='#2b8a3e';g.fillRect(-k*.6,-k*.35,k*1.3,k*.7);g.fillStyle='#22282d';for(const y of[-1,1]){g.fillRect(-k*.7,y*k*.5-k*.14,k*.75,k*.28);g.fillRect(k*.4,y*k*.42-k*.09,k*.4,k*.18);}g.fillStyle='#f2c94c';g.fillRect(-k*1.5,-k*.8,k*.6,k*1.6);g.restore();}}
 if(m<9)for(const c of vCells(v,0))if(c.t==='mar'&&rh(c.i,c.j,41)<(m<2?.10:.035)){const h_=rh(c.i,c.j,42),a=h_*7+sin(t*.01+c.i)*.4,p=mP(v,c.x+sin(t*.02+c.j)*120,c.y+cos(t*.017+c.i)*120),L_=max(5,(8+h_*16)*s/c.cs);g.save();g.translate(p[0],p[1]);g.rotate(a);g.strokeStyle='#ffffff90';g.lineWidth=max(1,L_*.09);g.beginPath();g.moveTo(-L_*.4,-L_*.12);g.lineTo(-L_*2,-L_*.55);g.moveTo(-L_*.4,L_*.12);g.lineTo(-L_*2,L_*.55);g.stroke();g.fillStyle=h_>.5?'#f8f9fa':'#c0563f';g.beginPath();g.moveTo(L_*.6,0);g.quadraticCurveTo(L_*.2,-L_*.24,-L_*.5,-L_*.2);g.lineTo(-L_*.5,L_*.2);g.quadraticCurveTo(L_*.2,L_*.24,L_*.6,0);g.fill();g.fillStyle=h_>.5?'#8fa3b0':'#f1e9da';g.fillRect(-L_*.28,-L_*.1,L_*.34,L_*.2);g.restore();}
 if(m<14){let n=0;const esq=(at?.e?.c.L)?-1:1;for(const tl of vTiles(v))if(tl.ok&&tl.r)for(const r of tl.r){const S_=v.k/KK,X=vX(v,tl.x0+.13)-.13*v.k,Y=vY(v,tl.yc),b=r.b;if(b[2]*S_+X<0||b[0]*S_+X>cw||Y-b[1]*S_<0||Y-b[3]*S_>ch)continue;const u=EM*cos(cam.la*RAD)/KK,gap=[190,420,900][r.k],vel=[27,22,15][r.k];let s0=0;for(let i=0;i<r.length-2;i+=2){const ax=r[i]*S_+X,ay=Y-r[i+1]*S_,bx_=r[i+2]*S_+X,by=Y-r[i+3]*S_,l=Math.hypot(r[i+2]-r[i],r[i+3]-r[i+1])*u;
     if(max(ax,bx_)>-10&&min(ax,bx_)<cw+10&&max(ay,by)>-10&&min(ay,by)<ch+10&&l>1){const ux=(bx_-ax)/l,uy=(by-ay)/l,pl=Math.hypot(ux,uy)||1,an=Math.atan2(uy,ux),a0=max(0,min((0-ax)/(ux||1e-9),(cw-ax)/(ux||1e-9))),a1=min(l,max((0-ax)/(ux||1e-9),(cw-ax)/(ux||1e-9)));
       for(const d of[1,-1]){const of=t*vel*d;for(let q=Math.ceil((s0+a0-of)/gap-1);q<=(s0+a1-of)/gap+1&&n<Q.carrosR;q++){const p=q*gap+of+(hash(q%997,d,r.length)-.5)*gap*.8-s0;if(p<0||p>l)continue;n++;const h_=hash(q%997,d,7),cam_=h_>.8,L_=max(cam_?6:3.6,(cam_?14:4.5)/m),w_=max(2,(cam_?2.6:2)/m),o=max(1.6,(r.k?2.4:5)/m)*d*esq;g.save();g.translate(ax+ux*p-uy/pl*o,ay+uy*p+ux/pl*o);g.rotate(an+(d<0?PI:0));g.fillStyle=cam_?'#e9ecef':KC[floor(h_*99)%8];g.fillRect(-L_/2,-w_/2,L_,w_);if(cam_){g.fillStyle='#c0392b';g.fillRect(L_*.32,-w_/2,L_*.18,w_);}else if(m<.8){g.fillStyle='#22303a';g.fillRect(L_*.08,-w_*.4,L_*.18,w_*.8);g.fillRect(-L_*.35,-w_*.4,L_*.12,w_*.8);}g.restore();}}}
     s0+=l;}}}}
const NOMEB={mata:'mata',lav:'plantações',pasto:'pasto',areia:'deserto',gelo:'gelo',rio:'beira de rio',lago:'lago',mar:'mar'};

/* ===== desenho do fundo, guardado em imagem para arrastar liso ===== */
const bg=document.createElement('canvas'),bx=bg.getContext('2d');let snap=null,still=0,lastV='';
const MC={sea:'#a3d3ea',urb:'#e3e1dc',lake:'#a3d3ea',park:'#b7dfb0',ped:'#f1efea',side:'#dfdedb'};
function renderBg(){const pad=.22,w=round(cw*(1+2*pad)),H=round(ch*(1+2*pad));if(bg.width!==w*dpr||bg.height!==H*dpr){bg.width=w*dpr;bg.height=H*dpr;}
 const v=vw(w,H,mx+cw*pad,my+ch*pad),m=mpp(),x=bx;snap={...v,gen,ox:cw*pad,oy:ch*pad,m};x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,H);const TT=vTiles(v);let rdy=TT.length>0;
 const tr=(t,r,cl)=>{const s=v.k/KK,X=vX(v,t.x0+.13)-.13*v.k,Y=vY(v,t.yc),b=r.b;if(b[2]*s+X<-60||b[0]*s+X>w+60||Y-b[1]*s<-60||Y-b[3]*s>H+60)return;let lx=1e9,ly=0;const n=r.length;for(let i=0;i<n;i+=2){const a=r[i]*s+X,c=Y-r[i+1]*s;if(!i){x.moveTo(a,c);lx=a;ly=c;}else if(i===n-2||abs(a-lx)+abs(c-ly)>.8){x.lineTo(a,c);lx=a;ly=c;}}if(cl)x.closePath();};
 const poly=(key,col,al=1)=>{x.fillStyle=col;x.globalAlpha=al;for(const t of TT)if(t.ok&&t[key]){x.beginPath();for(const p of t[key])for(const r of p)tr(t,r,1);x.fill('evenodd');}x.globalAlpha=1;};
 const line=(key,fl,col,lw,dash=[])=>{x.strokeStyle=col;x.lineWidth=lw;x.setLineDash(dash);x.beginPath();for(const t of TT)if(t.ok&&t[key])for(const r of t[key])if(!fl||fl(r))tr(t,r);x.stroke();x.setLineDash([]);};
 for(const t of TT)if(!t.ok)rdy=false;else if(t.sea){x.fillStyle=MC.sea;const a=vX(v,t.x0+.13)-.13*v.k-1,b=vY(v,mY(t.j*15-75))-1;x.fillRect(a,b,15*RAD*v.k+2,vY(v,mY(t.j*15-90))-b+1);}
 snap.rdy=rdy;x.lineJoin='round';x.lineCap='round';
 const nat=!layer&&m<1500;if(nat){let t=performance.now();chao(x,v,m);PF.chao+=performance.now()-t;t=performance.now();rural(x,v,m);PF.rural+=performance.now()-t;}
 if(m<3500&&!layer)poly('u',m>30?'#d9d5cd':MC.urb);
 if(nat){const t=performance.now();mar(x,v,m,TT,tr);PF.mar+=performance.now()-t;}else poly('w',MC.sea);poly('l',MC.lake);
 for(let k=0;k<11;k++)if(m<9000/(k+1)**1.2)line('v',r=>r.k===k,'#8fc7e4',max(m<900?1.1:.7,(9-k)*14*2/m*(m<60?1:0)));
 if(m<45){const t=performance.now();streets(x,v,m);PF.ruas+=performance.now()-t;}
 if(m<900)line('p',0,'#8f8a9e',m>300?.9:1.3,[5,3,1.5,3]);else if(m<5200)line('p',0,'#9b96a899',.8);
 const RW=[[0,3200,'#f2a93b','#c97f1a',22],[1,3000,'#fbd66b','#d3a63a',15],[2,1400,'#ffffff','#b9bcc0',10]];
 for(const pass of[0,1])for(const[k,lim,c1,c0,mt]of[...RW].reverse()){if(m>lim)continue;const asf=m<1.6;const W=max(m<300?k===2?1.6:2.6:m<700?1.5:.9,mt/m);if(!pass&&m>700)continue;line('r',r=>r.k===k,asf?(pass?'#767c83':'#c9c6bd'):pass?c1:c0,pass?W:W+(m<20?2.5:1.3));if(asf&&pass)line('r',r=>r.k===k,'#f3d36a',max(1,.3/m),k?[4/m,5/m]:[]);}
 if(m<260){line('t',0,'#8a8f95',m<60?2:1.2);line('t',0,'#fff',m<60?1:.6,[4,4]);}
 line('b',0,'#fff',m<2500?4:3);line('b',0,'#6b6577',m<2500?1.8:1.2);}
function streets(x,v,m){for(const c of vCities(v,m)){frameOf(c);const f=trf(v,c),CK=vChunks(v,c,f,m);
  if(m>11){const G4=new Set(CK.map(([I,J])=>(I>>2)+'_'+(J>>2))),cs=c.gr4??=new Map(),PS=[];for(const k of G4){let e=cs.get(k);if(!e||!e.ok&&e.gen!==gen){const[a4,b4]=k.split('_').map(Number);e={gen,ok:c.nbT?.every(t=>t?.ok)??false,P:[new Path2D,new Path2D],n:0};for(let I=a4*4;I<a4*4+4;I++)for(let J=b4*4;J<b4*4+4;J++)for(const q of[0,4]){const kk=q?0:1;for(let dir=0;dir<2;dir++){let on=false;for(let a=0;a<=8;a+=2){const i=I*8+(dir?q:a),j=J*8+(dir?a:q),ok=a<8&&okB(c,i,j),n=node(c,i,j);if(on||ok){e.n++;on?e.P[kk].lineTo(n[0],n[1]):e.P[kk].moveTo(n[0],n[1]);}on=ok;}}}cs.set(k,e);}if(e.n)PS.push(e.P);}
   if(!PS.length)continue;x.save();x.transform(f.a,f.b,f.b,-f.a,f.x,f.y);for(const k of[0,1]){if(!k&&m>22)continue;x.strokeStyle=k?'#ffffff':'#f8f7f4';x.lineWidth=max((k?1.7:.9)/f.s,k?21:12);for(const P of PS)x.stroke(P[k]);}x.restore();continue;}
  const Q=CK.map(([i,j])=>chunk(c,i,j)).filter(q=>q.n),T0=temp(c.la,c.lo,landK2(c)!==undefined?landK({la:c.la,lo:c.lo,c:C[0]}):1),sn=T0<0;c.sn=sn;x.save();x.transform(f.a,f.b,f.b,-f.a,f.x,f.y);x.lineCap='round';const near=m<(Q.det?1.7:.75);
  if(near)for(const q of Q)for(let k=0;k<3;k++){x.strokeStyle='#c4c3bf';x.lineWidth=[9,14,21][k]+9;x.stroke(q.s[k]);}
  for(let k=0;k<3;k++){const W=max([9,14,21][k],[.9,1.5,2.6][k]/f.s);if(m<5){x.strokeStyle=near?'#8b9096':'#c9ccd0';x.lineWidth=W+1.6/f.s;for(const q of Q)x.stroke(q.s[k]);}}
  for(let k=0;k<3;k++){x.strokeStyle=near?(sn?'#a3aab0':'#777d84'):k===2?'#ffe9a8':'#ffffff';x.lineWidth=max([9,14,21][k],[.9,1.5,2.6][k]/f.s);for(const q of Q)x.stroke(q.s[k]);}
  if(m<4){for(const q of Q){if(near){x.fillStyle=sn?'#e3e8ec':MC.side;x.fill(q.side);}x.fillStyle=sn?'#f4f7f9':near?(c.gr===3?'#e9dcbd':c.gr===2?'#e4dcc0':'#dfe6d2'):MC.ped;x.fill(q.ped);x.fillStyle=sn?'#e2ecee':MC.park;x.fill(q.park);}}
  else for(const q of Q){x.fillStyle=MC.park;x.fill(q.park);}
  if(near){x.strokeStyle='#f3c64e';x.lineWidth=.35;for(const q of Q){x.stroke(q.s[2]);}x.strokeStyle='#ffffffb0';x.lineWidth=.3;x.setLineDash([4,5]);for(const q of Q){x.stroke(q.s[0]);x.stroke(q.s[1]);}x.setLineDash([]);
   for(const q of Q)for(const B of q.B)if(B.k==='park'){const P=B.Q,a=[0,1].map(z=>(P[0][z]+P[1][z])/2),b=[0,1].map(z=>(P[2][z]+P[3][z])/2),d=[0,1].map(z=>(P[1][z]+P[2][z])/2),e=[0,1].map(z=>(P[0][z]+P[3][z])/2);x.strokeStyle='#e6d8b4';x.lineWidth=4;x.beginPath();x.moveTo(...a);x.lineTo(...b);x.moveTo(...d);x.lineTo(...e);x.stroke();x.fillStyle='#e6d8b4';x.beginPath();x.arc(B.cx,B.cy,10,0,7);x.fill();x.fillStyle='#7fc1e0';x.beginPath();x.arc(B.cx,B.cy,5.5,0,7);x.fill();}}
  if(m<4&&m>=Q.rua){x.fillStyle=sn?'#e9edf0':'#dcd8d0';x.strokeStyle='#c3beb4';x.lineWidth=.6*m;for(const q of Q)for(const B of q.B){const o=onS(f,B.cx,B.cy);if(o[0]<-60||o[0]>v.w+60||o[1]<-60||o[1]>v.h+60)continue;x.beginPath();for(const b of blds(c,B)){const[X,Y,ux,uy,W,D]=b,a=W/2,e=D/2;x.moveTo(X-ux*a+uy*e,Y-uy*a-ux*e);x.lineTo(X+ux*a+uy*e,Y+uy*a-ux*e);x.lineTo(X+ux*a-uy*e,Y+uy*a+ux*e);x.lineTo(X-ux*a-uy*e,Y-uy*a+ux*e);x.closePath();}x.fill();x.stroke();}}
  x.restore();}}
/* ===== rua viva: prédios em pé, árvores, carros e gente ===== */
const PC=['#d6336c','#1c7ed6','#f08c00','#2b8a3e','#f8f9fa','#343a40','#7048e8','#e03131'],SKN=['#f1c9a5','#d9a066','#a86b3c','#7a4a2a','#4a2d1c'],KC=['#e9ecef','#495057','#c92a2a','#3b5bdb','#adb5bd','#212529','#f2c94c','#0c8599'];
const shC=new Map(),shd=(c,f)=>{const k=c+f;let v=shC.get(k);if(!v)shC.set(k,v='rgb('+hx(c).map(q=>clamp(q*f,0,255)|0)+')');return v};
let hitB=[],hitP=[],hitI=[],wt=0;const bem=c=>ES?.[c.s]?.c||C[0];
const LC=document.createElement('canvas'),LX=LC.getContext('2d'),PADL=48;let LS={dx:0,dy:0};
/* os prédios só são redesenhados quando a câmera anda mais que alguns pixels */
function reusa(v,m,H,qk,night){const k=[m.toFixed(5),cw,ch,mx,my,dpr,ver,gen,round(night*10),Math.sign(12-H||1),qk?qk.id+(wt-(qk.vis??0)>1.4?'b':'a'):0,hitB.length?1:0,at?.c?.sn].join();const r=v.k/(LS.k||1);LS.dx=v.k*wr((LS.lo??9)-v.lo);LS.dy=-v.k*((LS.y??9)-v.y);if(LS.key===k&&abs(r-1)<4e-4&&abs(LS.dx)<30&&abs(LS.dy)<30&&wt-LS.t<20)return true;LS={key:k,k:v.k,lo:v.lo,y:v.y,dx:0,dy:0,t:wt};return false;}
function telhado(b,t,o,s,c,B,house){const cx=(t[0][0]+t[2][0])/2,cy=(t[0][1]+t[2][1])/2,P=(u,w)=>[t[0][0]*(1-u)*(1-w)+t[1][0]*u*(1-w)+t[2][0]*u*w+t[3][0]*(1-u)*w,t[0][1]*(1-u)*(1-w)+t[1][1]*u*(1-w)+t[2][1]*u*w+t[3][1]*(1-u)*w],q=(u,w,a,e,co)=>{g.fillStyle=co;g.beginPath();g.moveTo(...P(u,w));g.lineTo(...P(u+a,w));g.lineTo(...P(u+a,w+e));g.lineTo(...P(u,w+e));g.closePath();g.fill();},h_=hash(b[9],B.i||0,B.j||0);
 if(house){if(h_<.5){const p=P(.72,.24);g.fillStyle='#7a5648';g.fillRect(p[0]-.5*s,p[1]-.5*s,s,s);}else if(h_<.72)for(let i=0;i<3;i++)q(.2+i*.2,.60,.16,.24,'#23406b');return;}
 if(b[8]==='Silo'||b[8]==='Igreja'||b[8]==='Escombros')return;const n=2+floor(h_*4);for(let i=0;i<n;i++){const u=.1+hash(i,h_,1)*.68,w=.1+hash(i,h_,2)*.68;if(abs(u-.42)<.22&&abs(w-.42)<.22)continue;q(u+.012,w+.02,.075,.075,'#0003');q(u,w,.075,.075,'#c9d0d6');const p=P(u+.037,w+.037);g.fillStyle='#8b959e';g.beginPath();g.arc(p[0],p[1],max(.7,.7*s),0,7);g.fill();}
 if(b[6]>60&&h_>.55){g.strokeStyle='#ffffffd0';g.lineWidth=max(1,.5*s);g.beginPath();g.arc(cx,cy,min(b[4],b[5])*.26*s,0,7);g.stroke();g.fillStyle='#ffffffd0';g.font=`700 ${max(6,min(b[4],b[5])*.26*s)}px Figtree,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('H',cx,cy);g.textBaseline='alphabetic';}
 else if(h_<.3&&b[6]>12){q(.1,.72,.34,.16,'#4aa9cf');q(.12,.74,.30,.12,'#76cbe6');}else if(b[6]>26&&h_>.4){const p=P(.8,.2);g.strokeStyle='#5b6670';g.lineWidth=max(.8,.3*s);g.beginPath();g.moveTo(...p);g.lineTo(p[0]+(p[0]-mx)*.03,p[1]+(p[1]-my)*.03-3*s);g.stroke();}}
function live3(v,m,H){hitP=[];if(m>=Q.rua)return;const qk=at?.c?dzEm(at.c,'tremor'):null;const night=H<5.2||H>18.8?1:H<6.5?(6.5-H)/1.3:H>17.5?(H-17.5)/1.3:0,tp=wt;
 const usa=reusa(v,m,H,qk,night);if(!usa)hitB=[];const all=[],SHX=-Math.sign(12-H||1)*.6,TR=[[],[],[]],near=true;
 for(const c of vCities(v,m)){frameOf(c);const f=trf(v,c),s=f.s,ct=bem(c),side_=ct.L?-1:1,P=20*100/ct.r.v,n=floor(tp/P),fr=tp%P,ench=dzEm(c,'enchente'),tq=dzEm(c,'tremor');if(ench){g.fillStyle='rgba(104,132,138,.62)';g.fillRect(0,0,cw,ch);g.strokeStyle='#ffffff38';g.lineWidth=1.2;g.beginPath();for(let i=0;i<150;i++){const x=(i*97.3+tp*9)%cw,y=(i*53.7+sin(tp+i)*5)%ch;g.moveTo(x,y);g.lineTo(x+13,y+2);}g.stroke();}
  const CK=vChunks(v,c,f,m);const lim=(p,q=30)=>p[0]>-q&&p[0]<cw+q&&p[1]>-q&&p[1]<ch+q;const cf=min(1.6,Q.carros);
  for(const[I,J]of CK){const q=chunk(c,I,J);if(!q.n)continue;const o=onS(f,(I+.5)*8*BL,(J+.5)*8*BL);if(!lim(o,8*BL*s))continue;
   /* carros: andam um quarteirão no verde e esperam no vermelho */
   if(near){const busy=ench?.03:H<5?.12:H<6.5?.4:H<9.5?.85:H<16.5?.55:H<20?.85:.35;for(let ax=0;ax<2;ax++){const e=clamp((fr-(ax?P/2:0))/(P*.4),0,1),es=e*e*(3-2*e);for(let l=0;l<8;l++)for(let b=0;b<8;b++){const i=I*8+(ax?l:b),j=J*8+(ax?b:l),ln=ax?i:j,W=wid(ln),nm=W===21?2:1;
      if(!(ax?segV(c,i,j):segH(c,i,j)))continue;const A=onS(f,...node(c,i,j));if(!lim(A,130*s))continue;
      const jm=fila(c,i,j);for(const dir of[1,-1])for(let k=0;k<(W===21?3:2);k++)for(let la=0;la<nm;la++){if(jm&&abs((ax?i:j)-(ax?jm.i:jm.j))<1&&abs((ax?j:i)-(ax?jm.j:jm.i))<1&&k===0)continue;const st=ax?j:i,id=st-dir*(jm?(jm.n0??=n):n),h_=rnd2(c,ln*2+ax,id*4+k,dir*3+la*7+50);if(h_>(jm?1.25:min(1,busy*cf))*(W===21?.75:W===14?.55:.28))continue;
        const g0=(a)=>ax?node(c,i,a):node(c,a,j),a0=dir>0?st:st+1,a1=dir>0?st+1:st,a2=dir>0?st+2:st-1;if(!(ax?segV(c,i,dir>0?st+1:st-1):segH(c,dir>0?st+1:st-1,j))&&es>0)continue;const N0=g0(a0),N1=g0(a1),N2=g0(a2),L1=Math.hypot(N1[0]-N0[0],N1[1]-N0[1]),L2=Math.hypot(N2[0]-N1[0],N2[1]-N1[1]),bus=h_*1e4%1<.07,stop=16+k*(bus?14:8);let sd=-stop+(jm?0:es)*L2,X,Y,ux,uy;
        if(sd<0){ux=(N1[0]-N0[0])/L1;uy=(N1[1]-N0[1])/L1;X=N1[0]+ux*sd;Y=N1[1]+uy*sd;}else{ux=(N2[0]-N1[0])/L2;uy=(N2[1]-N1[1])/L2;X=N1[0]+ux*sd;Y=N1[1]+uy*sd;}
        const of=(2.2+la*3.5)*side_;X+=uy*of;Y-=ux*of;const p=onS(f,X,Y);if(!lim(p,20))continue;const an=Math.atan2(f.b*ux-f.a*uy,f.a*ux+f.b*uy),LL_=max((bus?11:4.4)*s,5),WW=max((bus?2.6:1.9)*s,2.6);
        g.save();g.translate(p[0],p[1]);g.rotate(an);if(night>.4){g.fillStyle='#fff2b850';g.beginPath();g.moveTo(LL_/2,-WW*.3);g.lineTo(LL_/2+11*s,-WW);g.lineTo(LL_/2+11*s,WW);g.lineTo(LL_/2,WW*.3);g.fill();}g.fillStyle='#0003';g.fillRect(-LL_/2+1,-WW/2+1.5,LL_,WW);g.fillStyle=bus?'#e8590c':KC[floor(h_*1e3)%8];g.beginPath();g.roundRect(-LL_/2,-WW/2,LL_,WW,WW*.28);g.fill();g.fillStyle='#22303a';if(bus)g.fillRect(LL_*.42,-WW*.4,LL_*.05,WW*.8);else{g.fillRect(LL_*.1,-WW*.4,LL_*.17,WW*.8);g.fillRect(-LL_*.36,-WW*.38,LL_*.12,WW*.76);}if(es<=0||es>=1){g.fillStyle='#ff3b30';g.fillRect(-LL_/2,-WW*.42,LL_*.05,WW*.22);g.fillRect(-LL_/2,WW*.2,LL_*.05,WW*.22);}g.restore();}}}
    if(m<.5)for(let a=0;a<8;a++)for(let b=0;b<8;b++){const i=I*8+a,j=J*8+b;if(i%4&&j%4||!okB(c,i,j))continue;const N=node(c,i,j),w=wid(i)/2+2.5,w2=wid(j)/2+2.5,G1=fr<P*.42,G2=fr>=P/2&&fr<P*.92;for(const[dx,dy,gr]of[[w,w2,G1],[-w,-w2,G1],[w,-w2,G2],[-w,w2,G2]]){const p=onS(f,N[0]+dx,N[1]+dy);if(!lim(p))continue;const r=max(2.6,.9*s);g.fillStyle='#1b1f23';g.beginPath();g.arc(p[0],p[1],r+1.3,0,7);g.fill();g.fillStyle=gr?'#20c05c':'#f03e3e';g.beginPath();g.arc(p[0],p[1],r,0,7);g.fill();}
      g.strokeStyle='#ffffffd8';g.lineWidth=2.6*s;g.setLineDash([.7*s,.8*s]);g.beginPath();for(const[x0,y0,x1,y1]of[[w+1,-w2+3,w+1,w2-3],[-w-1,-w2+3,-w-1,w2-3],[-w+3,w2+1,w-3,w2+1],[-w+3,-w2-1,w-3,-w2-1]]){const p=onS(f,N[0]+x0,N[1]+y0),z=onS(f,N[0]+x1,N[1]+y1);g.moveTo(...p);g.lineTo(...z);}g.stroke();g.setLineDash([]);}}
   for(const B of q.B){const o=onS(f,B.cx,B.cy);if(!lim(o,75*s+90))continue;if(!usa)for(const b of blds(c,B))all.push([escombro(c,b,B,tq),f,s,c,B]);if(B.k==='park'&&!ench&&near)praca(c,B,f,s,H);
    if(!usa)for(const t of trs(c,B)){const p=onS(f,t[0],t[1]);if(lim(p,80))TR[t[3]].push([p[0],p[1],t[2]*s]);}
    if(near)crowd(c,B,f,s,ench?3:H,tp,ct,lim);}}multidao(GL_);GL_.length=0;cenaChao(v,m,c,f,s);if(!ench)desAg(f,c,s);}
 const D=ch*m*1.25+150;if(!usa){sitios(v,m,all);const g0=g,w_=(cw+2*PADL)*dpr,h_=(ch+2*PADL)*dpr;if(LC.width!==w_||LC.height!==h_){LC.width=w_;LC.height=h_;}g=LX;g.setTransform(dpr,0,0,dpr,PADL*dpr,PADL*dpr);g.clearRect(-PADL,-PADL,cw+2*PADL,ch+2*PADL);g.lineJoin='round';
 /* sombras, árvores, prédios do mais longe para o mais perto do centro */
 if(night<.7){g.fillStyle='#1c26322e';g.beginPath();for(const l of TR)for(const t of l){g.moveTo(t[0]+SHX*t[2]*1.4+t[2],t[1]-t[2]*.6);g.arc(t[0]+SHX*t[2]*1.4,t[1]-t[2]*.6,t[2],0,7);}g.fill();}
 const X0=mx,Y0=my,cor=(b,f)=>{const[X,Y,ux,uy,W,E]=b,a=W/2,e=E/2;return[onS(f,X-ux*a+uy*e,Y-uy*a-ux*e),onS(f,X+ux*a+uy*e,Y+uy*a-ux*e),onS(f,X+ux*a-uy*e,Y+uy*a+ux*e),onS(f,X-ux*a-uy*e,Y-uy*a+ux*e)]};
 for(const a of all){a[5]=cor(a[0],a[1]);const o=a[5];a[6]=Math.hypot((o[0][0]+o[2][0])/2-X0,(o[0][1]+o[2][1])/2-Y0);}
 if(night<.7){g.fillStyle='#1c263238';for(const[b,,s,,,o]of all){const l=min(40,b[6]*.6)*s,dx=SHX*l,dy=-l*.55;g.beginPath();g.moveTo(...o[0]);for(let i=0;i<4;i++){const p=o[i],q=o[(i+1)%4];g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.lineTo(q[0]+dx,q[1]+dy);g.lineTo(p[0]+dx,p[1]+dy);g.closePath();}g.fill();}}
 const TC=[['#5a9a4e','#74b365'],['#46853f','#5f9f55'],['#6fae5c','#8ac476']];TR.forEach((l,i)=>{for(const k of[0,1]){g.fillStyle=TC[i][k];g.beginPath();for(const t of l){const r=t[2]*(k?.6:1),x=t[0]-(k?t[2]*.18:0),y=t[1]-(k?t[2]*.2:0);g.moveTo(x+r,y);g.arc(x,y,r,0,7);}g.fill();}});
 all.sort((a,b)=>b[6]-a[6]);
 for(const[b,f,s,c,B,o]of all){const Hh=b[6],F_=1+Hh/D,up=p=>[X0+(p[0]-X0)*F_,Y0+(p[1]-Y0)*F_],t=o.map(up);if(t.every(p=>p[0]<-PADL)&&o.every(p=>p[0]<-PADL)||t.every(p=>p[0]>cw+PADL)&&o.every(p=>p[0]>cw+PADL)||t.every(p=>p[1]<-PADL)&&o.every(p=>p[1]<-PADL)||t.every(p=>p[1]>ch+PADL)&&o.every(p=>p[1]>ch+PADL))continue;
  const house=Hh<7&&b[8]==='Casa',wall=house?'#eee4d4':b[7];let ar=0;for(let i=0;i<4;i++){const p=o[i],q=o[(i+1)%4],nx=q[1]-p[1],ny=p[0]-q[0],mxx=(p[0]+q[0])/2-X0,myy=(p[1]+q[1])/2-Y0,sg=(o[(i+2)%4][0]-p[0])*nx+(o[(i+2)%4][1]-p[1])*ny>0?1:-1;if((nx*mxx+ny*myy)*sg<=0)continue;
    const nn=Math.hypot(nx,ny)||1;g.fillStyle=shd(wall,.66+.2*abs(ny/nn)+(nx*sg<0?.06:0));g.beginPath();g.moveTo(...p);g.lineTo(...q);g.lineTo(...t[(i+1)%4]);g.lineTo(...t[i]);g.closePath();g.fill();
    const dh=Math.hypot(t[i][0]-p[0],t[i][1]-p[1]);if(dh>8&&Hh>8){const nf_=min(30,round(Hh/3.3));g.strokeStyle=night>.45?'#ffd98a99':'#2b435a66';g.lineWidth=max(.6,dh/nf_*.42);g.beginPath();for(let k=1;k<nf_;k++){const u=k/nf_;g.moveTo(p[0]+(t[i][0]-p[0])*u,p[1]+(t[i][1]-p[1])*u);g.lineTo(q[0]+(t[(i+1)%4][0]-q[0])*u,q[1]+(t[(i+1)%4][1]-q[1])*u);}g.stroke();}}
  const roof=c.sn?'#f3f6f8':b[7];g.fillStyle=house?roof:shd(roof,1.05);g.beginPath();t.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fill();
  if(house||b[8]==='Loja'){const lg=b[4]>=b[5],a=lg?[0,3,1,2]:[0,1,3,2],m1=[(t[a[0]][0]+t[a[1]][0])/2,(t[a[0]][1]+t[a[1]][1])/2],m2=[(t[a[2]][0]+t[a[3]][0])/2,(t[a[2]][1]+t[a[3]][1])/2];g.fillStyle=shd(roof,.82);if(lg){g.beginPath();g.moveTo(...m1);g.lineTo(...m2);g.lineTo(...t[2]);g.lineTo(...t[3]);g.closePath();}else{g.beginPath();g.moveTo(...m1);g.lineTo(...m2);g.lineTo(...t[2]);g.lineTo(...t[1]);g.closePath();}g.fill();}
  else if(s>.9){g.strokeStyle=shd(b[7],.82);g.lineWidth=max(.8,.7*s);g.stroke();const cx=(t[0][0]+t[2][0])/2,cy=(t[0][1]+t[2][1])/2;g.fillStyle=shd(b[7],.8);g.beginPath();g.moveTo(cx+(t[0][0]-cx)*.3,cy+(t[0][1]-cy)*.3);for(let i=1;i<4;i++)g.lineTo(cx+(t[i][0]-cx)*.3,cy+(t[i][1]-cy)*.3);g.closePath();g.fill();}
  if(house&&night>.4&&b[9]%3){g.fillStyle='#ffd98a';const p=t[0],q=t[2];g.fillRect((p[0]+q[0])/2-1,(p[1]+q[1])/2-1,max(2,1.6*s),max(2,1.6*s));}
  if(Q.det&&s>1.1&&!c.sn)telhado(b,t,o,s,c,B,house);
  hitB.push([t,b,c,B]);}
 g=g0;}
 g.drawImage(LC,LS.dx-PADL,LS.dy-PADL,cw+2*PADL,ch+2*PADL);
 for(const c of vCities(v,m))cenaAlto(v,m,c,trf(v,c),v.k/c.kc,D);
 if(night>0){g.fillStyle=`rgba(10,18,44,${.4*night})`;g.fillRect(0,0,cw,ch);}
 for(const h_ of hitP)if(sel?.t==='h'&&h_[2].id===sel.o.id){g.strokeStyle='#ea4335';g.lineWidth=2.5;g.beginPath();g.arc(h_[0],h_[1],12,0,7);g.stroke();}
 if(sel?.t==='h'&&sel.o.ag&&follow&&sel.o.L&&!anim){const c=sel.o.c,q=posAg(sel.o),w=toW(c,q[0],q[1]);cam.lo=(c.x0+w[0]/c.kc)/RAD;cam.la=iY(c.y0+w[1]/c.kc);}}
/* chuva, vento e neve no lugar que está na tela */
let wS=null,wA=0;function ceu(m){if(m>900)return;const Pc=V(cam.la,cam.lo);if(m>2.2&&!cyc.some(c=>c.v>.8&&ang(c.P,Pc)<c.R&&c.R*R*2.1>3200))return;const n=performance.now();if(n-wA>900){wA=n;const o=at?.c||{la:cam.la,lo:cam.lo};wS=wx({la:o.la,lo:o.lo,P:V(o.la,o.lo),c:at?.e?.c||C[0]});}const w=wS?.w;if(!w)return;
 if(w==='chuva'||w==='temp'||w==='furacao'){const F_=w==='furacao',q=F_?620:w==='temp'?380:200,sl=F_?26:w==='temp'?7:2,l=F_?22:15;g.fillStyle=F_?'rgba(52,66,78,.42)':w==='temp'?'rgba(52,66,78,.26)':'rgba(70,84,96,.13)';g.fillRect(0,0,cw,ch);g.strokeStyle=F_?'rgba(225,235,242,.5)':'rgba(215,230,242,.55)';g.lineWidth=1.1;g.beginPath();for(let i=0;i<q;i++){const x=((i*97.3-n*(F_?1.5:.25)*(1+i%3*.2))%cw+cw)%cw,y=(i*53.7+n*(.75+i%4*.12))%ch;g.moveTo(x,y);g.lineTo(x-sl,y+l);}g.stroke();}
 else if(w==='neve'||w==='nevasca'){g.fillStyle='#ffffffd8';g.beginPath();for(let i=0;i<(w==='neve'?200:480);i++){const x=((i*97.3+sin(n/900+i)*16-n*(w==='neve'?.01:.2))%cw+cw)%cw,y=(i*53.7+n*(.05+i%5*.012))%ch,r=1+i%3*.7;g.moveTo(x+r,y);g.arc(x,y,r,0,7);}g.fill();}
 else if(w==='areia'){g.fillStyle='rgba(196,146,72,.42)';g.fillRect(0,0,cw,ch);}}
/* gente na calçada: cada uma é sempre a mesma pessoa, com nome e casa */
const GL_=[];
function crowd(c,B,f,s,H,tp,ct,lim){const act=H<5?.04:H<7?.35:H<20?1:H<22.5?.5:.12,cen=c.big*clamp(1.1-B.d,0,1),n=round((B.k==='park'?16:B.k==='res'?6+26*cen*cen:10)*act*(B.k==='park'?1:Q.gente)),W=B.walk,PP=B.pp??=[];let per=0;const E=[0,1,2,3].map(i=>{const a=W[i],b=W[(i+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]);per+=l;return l;});
 for(let q=0;q<n;q++){const pp=PP[q]??=[rnd2(c,B.i,B.j,600+q),rnd2(c,B.i,B.j,700+q),c.n+B.i+'_'+B.j+'_'+q],h1=pp[0],h2=pp[1],dir=q%2?1:-1,sp=1+h2*.6;let X,Y,ux,uy,mv=1;
  if(B.k==='park'&&q%3){const a=h1*7+tp*.03*dir*sp,r=.12+.3*h2,P=B.Q,u=.5+cos(a)*r,v=.5+sin(a)*r;[X,Y]=[0,1].map(z=>(P[0][z]*(1-u)+P[1][z]*u)*(1-v)+(P[3][z]*(1-u)+P[2][z]*u)*v);ux=-sin(a)*dir;uy=cos(a)*dir;mv=q%4?1:0;}
  else{let u=((h1*per+tp*sp*dir)%per+per)%per,e=0;while(e<3&&u>E[e]){u-=E[e];e++;}const a=W[e],b=W[(e+1)%4];ux=(b[0]-a[0])/E[e];uy=(b[1]-a[1])/E[e];const lt=(h2-.5)*2.4;X=a[0]+ux*u-uy*lt;Y=a[1]+uy*u+ux*lt;ux*=dir;uy*=dir;}
  const p=onS(f,X,Y);if(!lim(p,90))continue;const fg=fuga(c,X,Y);if(fg){const w=onS(f,X+fg[0],Y+fg[1]);p[0]=w[0];p[1]=w[1];ux=fg[0]||ux;uy=fg[1]||uy;const l_=Math.hypot(ux,uy)||1;ux/=l_;uy/=l_;mv=1;}const id=pp[2],k=max(3.6,.62*s),an=Math.atan2(f.b*ux-f.a*uy,f.a*ux+f.b*uy);hitP.push([p[0],p[1],{id,c,h:h1,h2,q,ct}]);
  GL_.push([p[0],p[1],an,k,tp*7+q*2,floor(h1*997)%8,floor(h2*991)%5,floor(h1*883)%4,mv]);}}
/* ===== rótulos ===== */
let hitL=[];
function labFlat(v,m){const B=[];hitL=[];const free=(x,y,w,H)=>{if(x<w/2-30||x>cw-w/2+30||y<8||y>ch-100||B.some(b=>abs(b[0]-x)<(b[2]+w)/2&&abs(b[1]-y)<(b[3]+H)/2))return false;B.push([x,y,w,H]);return true};
 const tx=(t,x,y,z,col,b=600,al='center')=>{g.font=`${b} ${z}px Figtree,sans-serif`;g.textAlign=al;g.lineWidth=3.2;g.strokeStyle='#ffffffe6';g.lineJoin='round';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y);};
 if(m>900)for(const c of byA){const w=sqrt(max(c.ar,300))*1000/m;if(w<c.n.length*3.6||w>2600)continue;const x=vX(v,c.x*RAD),y=vY(v,mY(c.y)),z=clamp(11+w/60,12,22);if(free(x,y,c.n.length*z*.58,z+5)){tx(c.n,x,y,z,'#3c4043',700);hitL.push([x,y,c.n.length*z*.3,z,'c',c]);}}
 const est=big=>{if(ES&&m<4200&&m>45)for(const e of ES){if(!e||(e.ar>45000)!==big)continue;const w=sqrt(max(e.ar,20))*1000/m;if(w<e.n.length*5.2||w>3400)continue;const x=vX(v,e.lo*RAD),y=vY(v,e.y1??=mY(e.la));if(x<0||x>cw||y<0||y>ch)continue;const z=clamp(10.5+w/90,11,17);if(free(x,y,e.n.length*z*.64,z+4)){g.letterSpacing='1px';tx(e.n,x,y,z,'#7a7090',600);g.letterSpacing='0px';hitL.push([x,y,e.n.length*z*.33,z,'e',e]);}}};est(true);
 const pm=m<16?-1:4*m**1.6,TT=vTiles(v);let L=[];for(const t of TT)if(t.ok)for(const c of t.c){if(c.p<pm&&!(c.f===1&&m<4000)&&!(c.p===0&&m<130)){if(c.p<pm*.4&&m>130)break;continue;}if(c.f===3&&(m>14||m<.6))continue;const x=vX(v,c.lo*RAD),y=vY(v,c.y1??=mY(c.la));if(x>-20&&x<cw+20&&y>-10&&y<ch+10)L.push([c,x,y]);}
 L.sort((a,b)=>(b[0].f===1)*4e6-(a[0].f===1)*4e6+b[0].p-a[0].p);let n=0;for(const[c,x,y]of L){if(n>110)break;const b3=c.f===3,z=b3?12:clamp(10.5+Math.log10(max(c.p,900))*1.35-(m>1500?1.5:0)+(m<40?2:0),12,21),w=c.n.length*z*.56,big=m<c.r/110;if(m<1.4&&!b3)continue;if(!free(big||b3?x:x+w/2+7,y,w,z+3))continue;n++;
  if(!big&&!b3){g.fillStyle='#fff';g.strokeStyle='#3c4043';g.lineWidth=c.f===1?2.6:1.6;g.beginPath();g.arc(x,y,c.f===1?4:c.p>3e5?3.4:2.6,0,7);g.fill();g.stroke();tx(c.n,x+7,y+z*.34,z,'#202124',c.p>3e5||c.f===1?700:600,'left');hitL.push([x+w/2,y,w/2+6,z,'t',c]);}
  else{tx(c.n,x,y+z*.34,z,b3?'#6b7076':'#202124',b3?600:700);hitL.push([x,y,w/2,z,'t',c]);}}
 est(false);
 if(m<130)for(const t of TT)for(const a of t.a||[]){const x=vX(v,a.lo*RAD),y=vY(v,mY(a.la));if(x<0||x>cw||y<0||y>ch)continue;g.fillStyle='#5b7fb8';g.beginPath();g.arc(x,y,8,0,7);g.fill();g.save();g.translate(x,y);g.rotate(-PI/4);g.fillStyle='#fff';g.fillRect(-5,-.9,10,1.8);g.fillRect(-1,-4.5,2.2,9);g.fillRect(-4.6,-2,1.4,4);g.restore();if(m<60&&free(x,y+17,a.n.length*6.4,14))tx(a.n,x,y+20,12,'#3f66a0');}
 if(m<420&&m>2){let k=0;for(const t of TT)if(t.ok&&t.r)for(const r of t.r){if(!r.n||r.k>1&&m>120||k>26)continue;const i=(r.length>>2)*2,s=v.k/KK,x=vX(v,t.x0+.13)-.13*v.k+r[i]*s,y=vY(v,t.yc)-r[i+1]*s,w=r.n.length*6.4+8;if(x<30||x>cw-30||y<30||y>ch-110||!free(x,y,w+40,34))continue;k++;g.fillStyle=r.k?'#fff':'#e59b26';g.strokeStyle=r.k?'#9aa0a6':'#fff';g.lineWidth=1;g.beginPath();g.roundRect(x-w/2,y-7.5,w,15,3);g.fill();g.stroke();g.font='700 11px Figtree,sans-serif';g.textAlign='center';g.fillStyle=r.k?'#3c4043':'#fff';g.fillText(r.n,x,y+4);}}
 hitI=[];if(m<3.2)for(const c of vCities(v,m)){frameOf(c);const f=trf(v,c),ct=bem(c);for(const[I,J]of vChunks(v,c,f,m)){const q=chunk(c,I,J);if(!q.n)continue;
   for(const B of q.B)if(B.k!=='res'){const p=onS(f,B.cx,B.cy);if(p[0]<10||p[0]>cw-10||p[1]<20||p[1]>ch-100)continue;const T_=TIPO[B.k],nm=T_[0]+' '+PN[floor(rnd2(c,B.i,B.j,900)*20)];if(!free(p[0],p[1]-8,22,24))continue;g.fillStyle=T_[1];g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(p[0],p[1]-13,8,.8,2.34,true);g.lineTo(p[0],p[1]);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(p[0],p[1]-13,2.8,0,7);g.fill();hitI.push([p[0],p[1]-10,B,c,nm]);if(m<2&&free(p[0],p[1]+10,nm.length*6.6,13))tx(nm,p[0],p[1]+13,12,B.k==='park'?'#23803b':B.k==='hosp'?'#c5221f':'#5f6368');}
   for(let ax=0;ax<2;ax++)for(let l=0;l<8;l++){const ln=(ax?I:J)*8+l,W=wid(ln);if(W<14&&m>1.1||W<21&&m>2.2)continue;for(const b of m<.6?[1,4,7]:[3]){const i=ax?ln:I*8+b,j=ax?J*8+b:ln;if(!(ax?segV(c,i,j):segH(c,i,j)))continue;const a=onS(f,...node(c,i,j)),z=onS(f,...(ax?node(c,i,j+1):node(c,i+1,j))),x=(a[0]+z[0])/2,y=(a[1]+z[1])/2;if(x<20||x>cw-20||y<20||y>ch-100)continue;const nm=rua(c,ct,ax,ln,W),wd=nm.length*6.6;if(!free(x,y,ax===(abs(z[0]-a[0])>abs(z[1]-a[1])?1:0)?18:wd*.8,18))continue;let an=Math.atan2(z[1]-a[1],z[0]-a[0]);if(an>PI/2)an-=PI;if(an<-PI/2)an+=PI;g.save();g.translate(x,y);g.rotate(an);tx(nm,0,4,12,'#3c4043');g.restore();}}}}}
const SA=['Sete de Setembro','da Independência','das Mangueiras','do Comércio','Santos Dumont','dos Pescadores','da Harmonia','Quinze de Novembro','do Mercado','da Praia','dos Ipês','Bela Vista','do Rosário','das Laranjeiras','São Pedro','da Fonte','do Moinho','Tiradentes','da Ladeira','das Oficinas','Primavera','do Bosque','da Colina','dos Navegantes','Santa Rita','do Cruzeiro'];
const SE_=['Maple','Oak','King','Church','Mill','Park','Station','River','Hill','Queen','Cedar','Bridge','Market','Garden','Lake','Elm','High','Spring','Union','Forest'],SS=['Mayor','del Sol','San Martín','Libertad','de la Paz','Real','Bolívar','Independencia','del Río','Santa Ana','Colón','de las Flores','Nueva','del Carmen','Juárez','San José'],SF=['de la Gare','Victor Hugo','du Marché','des Lilas','de la Paix','du Moulin','Pasteur','des Écoles','Saint-Jean','du Port','de la République','des Fleurs'];
function rua(c,ct,ax,l,W){const h_=hash(l,ax*7+c.sd,8),L=ct.l[0]==='português'||ct.l.includes('português')?'pt':ct.l.includes('espanhol')?'es':ct.l.includes('inglês')&&ct.r!=='Asia'?'en':ct.l.includes('francês')?'fr':'';const p=a=>a[floor(h_*a.length)],n=abs(l)+1;return L==='pt'?(W===21?'Av. ':'Rua ')+p(SA):L==='es'?(W===21?'Avenida ':'Calle ')+p(SS):L==='en'?p(SE_)+(W===21?' Avenue':' Street'):L==='fr'?(W===21?'Avenue ':'Rue ')+p(SF):(W===21?'Avenida ':'Rua ')+(ax?n*2:n*2-1);}
/* ===== quadro ===== */
function flat(){const m=mpp(),a=clamp((M-.55)/.45,0,1);if(a<=0||!ES)return;const v=vw(),key=v.k.toFixed(3)+v.lo+v.y;still=key===lastV?still+1:0;lastV=key;
 const r=snap?v.k/snap.k:0,dx=snap?v.k*wr(snap.lo-v.lo):0,dy=snap?-v.k*(snap.y-v.y):0,out=!snap||snap.W!==cw||snap.H!==ch||snap.mx0!==mx||snap.my0!==my||r>1.5||r<.72||abs(dx)>cw*.2*max(1,r)||abs(dy)>ch*.2*max(1,r);
 if(out||snap.gen!==gen&&performance.now()-snap.t>250||still>5&&r!==1||snap.layer!==layer){renderBg();Object.assign(snap,{W:cw,H:ch,mx0:mx,my0:my,t:performance.now(),layer});}
 const q=v.k/snap.k,X=mx+v.k*wr(snap.lo-v.lo)-snap.mx*q,Y=my-v.k*(snap.y-v.y)-snap.my*q;g.globalAlpha=a;g.drawImage(bg,X,Y,snap.w*q,snap.h*q);g.globalAlpha=1;
 if(sel?.t==='e'&&m>2){g.fillStyle='#ea433522';g.strokeStyle='#ea4335';for(const t of vTiles(v))if(t.s)for(const p of t.s)if(p.s===sel.o.i){g.beginPath();const s=v.k/KK,A=vX(v,t.x0+.13)-.13*v.k,B=vY(v,t.yc);for(const r of p){for(let i=0;i<r.length;i+=2)i?g.lineTo(r[i]*s+A,B-r[i+1]*s):g.moveTo(r[i]*s+A,B-r[i+1]*s);g.closePath();}g.fill('evenodd');}}
 {const c=at?.c;if(c?.sd)cacheOc(c);if(!layer)vidaRural(v,m);live3(v,m,sh);if(!layer)cenaCampo(v,m);}ceu(m);}
/* ===== fichas de estado, cidade, prédio e pessoa ===== */
const crumb=$('mig');$('bn').onclick=()=>{sh=(sh+3)%24;AG.length=0;$('bn').textContent='Rua '+hF(sh)+' (+3 h)'};let at=null;
function where(){if(M<.8||!ES){crumb.hidden=true;at=null;return;}const e=stateAt(cam.la,cam.lo);let c=null,bd=1;if(e&&mpp()<120){const t=tAt(cam.lo,cam.la);for(const o of t?.c||[]){if(o.f===3)continue;const d=Math.hypot((o.lo-cam.lo)*cos(cam.la*RAD),o.la-cam.la)*111000/(o.r*(mpp()<20?3:1.2));if(d<bd){bd=d;c=o;}}}at={e,c};if(sel?.t==='c'&&e&&e.c!==sel.o&&mpp()<1300&&!anim)close();
 const m=mpp(),br=m<9&&c?(()=>{let b=null,d0=4000;const t=tAt(cam.lo,cam.la);for(const o of t.c)if(o.f===3){const d=Math.hypot((o.lo-cam.lo)*cos(cam.la*RAD),o.la-cam.la)*111000;if(d<d0){d0=d;b=o;}}return b})():null;
 const rz=e&&!c&&!br&&m<60?NOMEB[rcell(floor(cam.lo*RAD*EM/RC),floor(mY(cam.la)*EM/RC)).t]:'';const htm=e?`<button data-w="c">${esc(e.c.n)}</button> › <button data-w="e">${esc(e.n)}</button>`+(c?` › <button data-w="t">${esc(c.n)}</button>`:'')+(br?` › <span>${esc(br.n)}</span>`:rz?` › <span>${rz}</span>`:''):'<span>Mar aberto</span>';if(crumb.innerHTML!==htm)crumb.innerHTML=htm;crumb.hidden=false;}
crumb.onclick=e=>{const w=e.target.dataset.w;if(!w||!at)return;if(w==='c'){showC(at.e.c);goto(at.e.c.y,at.e.c.x,zC(at.e.c));}else if(w==='e')goS(at.e);else goT(at.c);};
const goS=e=>{showS(e);goto(e.la,e.lo,zFor(clamp(sqrt(max(e.ar,60))*1000/min(cw,ch)*1.9,14,9000)))},goT=(c,m)=>{showT(c);goto(c.la,c.lo,zFor(m||clamp(c.r*2.6/min(cw,ch-120),2.2,120)))};
const pPop=p=>p?p>=1e6?(p/1e6).toLocaleString('pt-BR',{maximumFractionDigits:2})+' milhões':nf(p):'sem dado';
const cb=(n,la,lo,x='')=>`<button data-gt="${la}|${lo}|${esc(n)}">${esc(n)}${x}</button>`;
function climaH(cl){const gs={};for(const[k,p]of cl)gs[Z[k][0]]=(gs[Z[k][0]]||0)+p;const L=Object.entries(gs).sort((a,b)=>b[1]-a[1]);return`<div class="cl">${L.map(([q,p])=>`<i style="flex:${p};background:${G[q][1]}"></i>`).join('')}</div>${L.map(([q,p])=>`<div class="cr"><i style="background:${G[q][1]}"></i>${G[q][0]}<b>${p}%</b></div>`).join('')}`;}
const wxl=(la,lo,c)=>{const t={la,lo,P:V(la,lo),c},x=wx(t),H=hour(lo);return`<p>${hm(H)} (hora solar), <b>${round(x.T-3.5*cos((H-3)/12*PI))} °C</b>, ${x.n.toLowerCase()}</p>`};
function showS(e){sel={t:'e',o:e};follow=false;open('e'+e.i,`<h2>${esc(e.n)}</h2><p class="m">${esc(e.t)}, <button class="ln" data-pais="${e.c.i}">${esc(e.c.n)}</button></p><div class="k" style="grid-template-columns:repeat(3,auto)"><div><b>${nf(e.ar)}</b><span>km²</span></div><div><b>${e.p>=1e6?(e.p/1e6).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mi':nf(e.p)}</b><span>nas cidades</span></div><div><b>${nf(e.nc)}</b><span>cidades</span></div></div>${wxl(e.la,e.lo,e.c)}<h3>Maiores cidades</h3><div class="li">${e.top.map(t=>cb(t[0],t[1],t[2])).join('')||'<span class="m">Nenhuma com mais de mil habitantes.</span>'}</div><h3>Climas</h3>${climaH(e.cl)}<h3>Regras</h3><p>Segue as de ${esc(e.c.n)}: jornada de ${e.c.r.j} h, ${e.c.r.v} km/h nas estradas, fronteira ${FN[bord(e.c)].toLowerCase()}.</p><button data-pais="${e.c.i}">Mudar as regras do país</button>`);}
function showT(c){const e=ES[c.s];sel={t:'t',o:c};follow=false;const f=frameOf(c);open('t'+c.n+c.la,`<h2>${esc(c.n)}</h2><p class="m">${c.f===1?'Capital de '+esc(e.c.n)+', em ':c.f===2?'Capital regional, ':''}<button class="ln" data-est="${e.i}">${esc(e.n)}</button>, <button class="ln" data-pais="${e.c.i}">${esc(e.c.n)}</button></p>${wxl(c.la,c.lo,e.c)}<p>População: <b>${pPop(c.p)}</b></p><div class="li" style="margin:10px 0"><button data-rua="0.42">Descer até a rua</button><button data-rua="2.4">Ver o bairro</button><button data-rua="0">Cidade inteira</button></div><p class="m">Toque numa pessoa, num prédio ou numa praça para ver quem é e o que é.</p><h3>Trânsito e regras</h3><p>Dirige pela ${e.c.L?'esquerda':'direita'}, limite de ${e.c.r.v} km/h, jornada de ${e.c.r.j} h.</p><button data-sim>Abrir a simulação com ônibus, eventos e caos</button><p class="m">A posição, a população e a mancha urbana são reais. As ruas pequenas, os prédios e as pessoas são gerados.</p>`);}
const POOL_={pt:['Ana João Maria Pedro Luiza Carlos Beatriz Rafael Júlia Mateus Clara Davi','Silva Souza Lima Costa Alves Rocha Nunes Melo Freitas'],es:['Lucía José Carmen Diego Elena Javier Paula Andrés Valeria','García López Díaz Pérez Torres Ruiz Vargas'],en:['Emma James Olivia Liam Grace Noah Ruby Jack Chloe','Smith Brown Wilson Taylor Walker Clark Evans'],fr:['Camille Louis Chloé Hugo Inès Jules Léa Marc','Martin Bernard Petit Durand Leroy Moreau'],ar:['Fatima Omar Layla Yusuf Mariam Karim Nour Hassan','Haddad Mansour Nasser Khalil Saleh Farah'],ru:['Anna Ivan Olga Dmitri Elena Serguei Nina Pavel','Ivanov Petrov Smirnov Volkov Popov Orlov'],zh:['Wei Li Mei Jun Fang Hao Xia Ming','Wang Zhang Chen Liu Yang Huang'],ja:['Yuki Haruto Sakura Ren Aoi Kenji Hina Takumi','Sato Suzuki Tanaka Ito Yamamoto Mori'],hi:['Priya Arjun Asha Ravi Neha Vikram Anita Rohan','Sharma Patel Das Gupta Rao Singh'],de:['Lena Felix Marie Jonas Clara Lukas Greta Max','Müller Schmidt Weber Fischer Wagner Becker'],it:['Giulia Marco Chiara Luca Sofia Matteo Elisa Paolo','Rossi Russo Ferrari Bianchi Romano Conti'],Africa:['Amina Kwame Zola Tendai Ngozi Sipho Juma Imani','Okafor Mensah Dlamini Banda Mwangi Diallo'],Asia:['Aylin Timur Siti Arif Leila Dara Emre Malik','Rahman Aliyev Wijaya Karimi Tran Santos'],x:['Eva Jan Nora Erik Maja Petr Ella Lars','Novak Larsen Horvat Jansen Nowak Berg']};
const pessoa=(ct,a,b)=>{const k=ct.a==='CHN'||ct.a==='TWN'?'zh':['IND','NPL','LKA','BGD'].includes(ct.a)?'hi':ct.l.map(l=>LG[l]).find(l=>POOL_[l])||(POOL_[ct.r]?ct.r:'x'),q=ct.r==='Africa'&&k!=='ar'&&k!=='pt'?'Africa':k,[N,S]=POOL_[q].map(s=>s.split(' '));return N[floor(a*9973%1*N.length)]+' '+S[floor(b*7919%1*S.length)]};
const JOB=['professor(a)','estudante','motorista','enfermeiro(a)','vendedor(a)','aposentado(a)','engenheiro(a)','cozinheiro(a)','pedreiro(a)','programador(a)'],IND=['para o trabalho','para casa','ao mercado','encontrar um amigo','à praça','ao ponto de ônibus','à escola','passear'];
function showH(p){sel={t:'h',o:p};const age=idade(p),j=age<18?'estudante':age>66?'aposentado(a)':JOB[floor(p.h*99)%10];open('h'+p.id,`<h2>${esc(pessoa(p.ct,p.h,p.h2))}</h2><p>${age} anos, ${j}</p><p class="m">Mora em ${esc(p.c.n)}, ${esc(ES[p.c.s].n)}</p>${p.ag?`<button class="go" data-dia aria-pressed="${follow}">${follow?'Parar de acompanhar':'Acompanhar o dia'}</button>`:''}<div id="live">${liveH(p)}</div>`);}
const MD={bike:'de bicicleta',corre:'correndo',cao:'com o cachorro',dupla:'conversando com alguém',anda:'a pé'};
const liveH=p=>{const q=p.ag&&p.L?posAg(p):null,f=q&&fuga(p.c,q[0],q[1]);return`<p><b>Agora:</b> ${p.ag?(p.pausa>0?'chegou e entrou':f?'correndo para longe do perigo':esc(p.por)+', '+MD[p.modo]):rotina(p)[agora(rotina(p))][1]}</p>${rotH(p)}`};
function showB(b,c,B){if(c.rural){const e=stateAt(c.la,c.lo),ct=e?.c||C[0],n=b[8]==='Casa'?2+floor(rh(c.i,c.j,51)*4):0;sel={t:'b',o:b};return open('b'+c.i+c.j+b[9],`<h2>${b[8]==='Casa'?(c.vila&&b[9]>4?'Casa no povoado '+PN[floor(rh(c.i,c.j,91)*20)]:c.t==='mata'?'Casa na mata':'Sítio '+PN[floor(rh(c.i,c.j,52)*20)]):b[8]}</h2><p class="m">Zona rural, ${esc(e?.n||'')}</p>${n?'<h3>Quem mora aqui</h3>'+Array.from({length:n},(_,i)=>`<p>${esc(pessoa(ct,rh(c.i,c.j,60+i),rh(c.i,c.j,53)))}, ${4+floor(rh(c.i,c.j,70+i)*76)} anos</p>`).join(''):`<p>${b[8]==='Igreja'?'Capela do povoado.':b[8]==='Silo'?'Guarda os grãos da colheita.':'Guarda trator, ração e ferramentas.'}</p>`}`);}const ct=bem(c),n=b[8]==='Casa'?1+floor(rnd2(c,B.i*9+b[9],B.j,3)*5):b[8]==='Edifício'?floor(b[6]/3.2)*4:0;sel={t:'b',o:b};open('b'+c.n+B.i+'_'+B.j+'_'+b[9],`<h2>${b[8]}</h2><p>${esc(rua(c,ct,0,B.j,wid(B.j)))}, ${10+b[9]*8+abs(B.i)*100%900}</p><p class="m">${esc(c.n)}, ${esc(ES[c.s].n)}</p><p>${max(1,round(b[6]/3.2))} ${b[6]<4.8?'andar':'andares'}, ${round(b[4]*b[5])} m² de terreno construído</p>${n?`<h3>Quem mora aqui${n>6?' ('+n*2+' pessoas)':''}</h3>${Array.from({length:min(n,6)},(_,i)=>`<p>${esc(pessoa(ct,rnd2(c,B.i*9+b[9],B.j,40+i),b[8]==='Casa'?rnd2(c,B.i*9+b[9],B.j,60):rnd2(c,B.i*9+b[9],B.j,80+i)))}, ${3+floor(rnd2(c,B.i*9+b[9],B.j,100+i)*78)} anos</p>`).join('')}`:''}`);}
const inQ=(Q,x,y)=>{let c=false;for(let i=0,j=3;i<4;j=i++)if((Q[i][1]>y)!==(Q[j][1]>y)&&x<(Q[j][0]-Q[i][0])*(y-Q[i][1])/(Q[j][1]-Q[i][1])+Q[i][0])c=!c;return c};
function tapFlat(x,y){const m=mpp();if(m<Q.rua){let b=null,bd=11;for(const p of hitP){const d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;b=p[2];}}if(b)return showH(b),true;}
 for(const p of hitI)if(m<3.2&&Math.hypot(p[0]-x,p[1]-y)<13){sel={t:'i',o:p};open('i'+p[4],`<h2>${esc(p[4])}</h2><p class="m">${esc(p[3].n)}, ${esc(ES[p[3].s].n)}</p>`);return true;}
 for(const l of hitL)if(abs(l[0]-x)<l[2]&&abs(l[1]-y)<l[3]){l[4]==='c'?showC(l[5]):l[4]==='e'?goS(l[5]):goT(l[5]);return true;}
 if(m<Q.rua)for(let i=hitB.length-1;i>=0;i--)if(inQ(hitB[i][0],x-LS.dx,y-LS.dy)){showB(...hitB[i].slice(1));return true;}
 const q=invLL(x,y);if(m<5){where();if(at?.c)showT(at.c);return true;}const e=q&&stateAt(q[0],q[1]);if(e){showS(e);return true;}return !!ES&&(close(),true);}
/* ===== busca com todas as cidades ===== */
let IDX=null,idxP=null;const nrm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const loadIdx=()=>idxP??=infla('cidades.bin').then(U_=>{const B=U_.buffer.byteLength===U_.length?U_.buffer:U_.slice().buffer,D_=new DataView(B),n=D_.getUint32(0,true),l=D_.getUint32(4,true),N_=td.decode(new Uint8Array(B,8,l)).split('\n');let o=8+l;o+=(4-o%4)%4;const la=new Float32Array(B,o,n),lo=new Float32Array(B,o+4*n,n),p=new Uint32Array(B,o+8*n,n),s=new Uint16Array(B,o+12*n,n);IDX=N_.map((q,i)=>({n:q,k:nrm(q),la:la[i],lo:lo[i],p:p[i],s:s[i]}));sug();}).catch(()=>{idxP=null});
const qi=$('q'),sg=$('sg');let sgL=[];
function sug(){const s=nrm(qi.value.trim());if(s.length<2){sg.hidden=true;return;}sgL=[];for(const c of C){const k=nrm(c.n);if(k.startsWith(s))sgL.push({t:'c',o:c,w:(k===s?5:2)*1e10});}for(const e of ES||[])if(e){const k=nrm(e.n);if(k.startsWith(s))sgL.push({t:'e',o:e,w:e.p*(k===s?3:1)+e.ar*3});}if(IDX)for(const c of IDX)if(c.k.startsWith(s))sgL.push({t:'t',o:c,w:(c.p+1)*(c.k===s?4:1)});
 sgL.sort((a,b)=>b.w-a.w);sgL=sgL.slice(0,8);sg.innerHTML=sgL.map((x,i)=>`<button data-i="${i}">${esc(x.o.n)}<span class="m"> ${x.t==='c'?'país':x.t==='e'?esc(x.o.t.toLowerCase()+', '+x.o.c.n):esc(ES[x.o.s].n+', '+ES[x.o.s].c.n)}</span></button>`).join('')||`<p class="m" style="margin:8px">${IDX?'Nada com esse nome.':'Carregando as cidades…'}</p>`;sg.hidden=false;}
/* a cidade só vira objeto completo quando o bloco dela carrega */
function goCity(la,lo,n,m){const f=()=>{const t=tAt(lo,la);if(!t?.ok)return setTimeout(f,120);const c=t.c.find(c=>c.n===n&&abs(c.la-la)<.01&&abs(c.lo-lo)<.01)||t.c.filter(c=>c.f!==3).sort((a,b)=>Math.hypot(a.la-la,a.lo-lo)-Math.hypot(b.la-la,b.lo-lo))[0];if(c)goT(c,m);};f();}
const pickS=i=>{const x=sgL[i];if(!x)return;sg.hidden=true;qi.value='';qi.blur();x.t==='c'?(showC(x.o),goto(x.o.y,x.o.x,zC(x.o))):x.t==='e'?goS(x.o):goCity(x.o.la,x.o.lo,x.o.n);};
qi.onfocus=loadIdx;qi.oninput=sug;qi.onkeydown=e=>{if(e.key==='Enter')pickS(0);if(e.key==='Escape')sg.hidden=true;};sg.onclick=e=>{const b=e.target.closest('button');if(b)pickS(+b.dataset.i)};

/* ---------- 12. ROTINAS, OCORRÊNCIAS E DESASTRES ---------- */
let sh=7.2;                                     /* hora na rua: começa de manhã e corre 1 min por segundo */
const hF=x=>hm(((x%24)+24)%24);
/* ===== rotina de cada pessoa ===== */
const idade=p=>8+floor(p.h2*77);
function rotina(p){const a=idade(p),q=k=>hash(p.h*99,p.h2*77,k),j=p.ct?.r.j||8,R_=[];const ex=['treina na academia','faz compras no mercado','encontra amigos na praça','vai ao culto ou à missa','faz um curso','leva o cachorro para passear'][floor(q(1)*6)];
 if(a<18)R_.push([6.4,'acorda e toma café','casa'],[7,'vai para a escola','escola'],[7.5,'está na aula','escola'],[12.1,'volta para almoçar','casa'],[14,'faz a lição','casa'],[16+q(2),'brinca na praça','praça'],[18.4,'volta para casa','casa'],[19.5,'janta com a família','casa'],[21.8,'dorme','casa']);
 else if(a>66)R_.push([5.9,'acorda e coa o café','casa'],[7+q(2),'caminha no bairro','praça'],[9.4,'vai à feira','mercado'],[11.5,'almoça','casa'],[13,'descansa','casa'],[15.5,'conversa com os vizinhos na praça','praça'],[18,'volta para casa','casa'],[21,'dorme','casa']);
 else if(q(3)<.1)R_.push([7,'chega do turno da noite e dorme','casa'],[14.5,'acorda e almoça','casa'],[16.5,ex,'praça'],[19,'janta','casa'],[21,'vai para o turno da noite','trabalho'],[22,'trabalha de madrugada','trabalho']);
 else{const s=7+q(4)*1.6,f=s+j+1.2;R_.push([s-1.3,'acorda e se arruma','casa'],[s-.5,'vai para o trabalho','trabalho'],[s,'trabalha','trabalho'],[12,'sai para almoçar','mercado'],[13.1,'volta ao trabalho','trabalho'],[f,'sai do trabalho','casa']);if(q(5)<.6&&f<19.5)R_.push([f+.6,ex,q(1)<.17?'trabalho':q(1)<.34?'mercado':'praça']);R_.push([min(f+2.2,22.2),'janta e descansa','casa'],[min(f+4.2,23.4),'dorme','casa']);}
 return R_.sort((x,y)=>x[0]-y[0]);}
const agora=R_=>{let k=R_.length-1;for(let i=0;i<R_.length;i++)if(R_[i][0]<=sh)k=i;return k};
const rotH=p=>{const R_=rotina(p),k=agora(R_);return`<h3>O dia desta pessoa</h3>${R_.map((r,i)=>`<div class="rt${i===k?' on':''}"><b>${hF(r[0])}</b><span>${r[1]}</span></div>`).join('')}`};
/* ===== gente que sai de um prédio e entra em outro ===== */
const AG=[];let agT=0,agC=null;
const canto=(c,i,j)=>{const n=node(c,i,j);return[n[0]+wid(i)/2+2,n[1]+wid(j)/2+2]};
function blocosPerto(c,n=2){const f=[wr(cam.lo*RAD-c.x0)*c.kc,(mY(cam.la)-c.y0)*c.kc],X=f[0]*c.ca+f[1]*c.sa,Y=-f[0]*c.sa+f[1]*c.ca,I=floor(X/BL/8),J=floor(Y/BL/8),o=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const B of chunk(c,I+a,J+b).B){const d=Math.hypot(B.cx-X,B.cy-Y);if(d<BL*n+60)o.push([d,B]);}return o.sort((x,y)=>x[0]-y[0]).map(x=>x[1]);}
const TP={escola:'escola','praça':'park',mercado:'merc'};
function trajeto(c,A,a,B,b){const foot=(K,q)=>{const P=K.walk,l=Math.hypot(P[1][0]-P[0][0],P[1][1]-P[0][1]),ux=(P[1][0]-P[0][0])/l,uy=(P[1][1]-P[0][1])/l,t=clamp((q[0]-P[0][0])*ux+(q[1]-P[0][1])*uy,0,l);return[P[0][0]+ux*t,P[0][1]+uy*t]};
 const o=[[a[0],a[1]],foot(A,a)];let i=A.i,j=A.j;const di=Math.sign(B.i-i),dj=Math.sign(B.j-j);o.push(canto(c,i,j));let g_=0;while((i!==B.i||j!==B.j)&&g_++<24){if(i!==B.i&&(j===B.j||hash(i,j,g_)<.5))i+=di;else j+=dj;o.push(canto(c,i,j));}o.push(foot(B,b),[b[0],b[1]]);const L=[0];for(let k=1;k<o.length;k++)L.push(L[k-1]+Math.hypot(o[k][0]-o[k-1][0],o[k][1]-o[k-1][1]));return{o,L};}
const SAI=/vai |volta|sai |caminha|treina|compras|encontra|leva |curso|brinca|conversa/;
function novoAg(c,perto,de){const Bs=blocosPerto(c,perto?1.6:3).filter(B=>B.k==='park'||blds(c,B).length);if(Bs.length<3)return null;const h1=random(),h2=random();let p={h:h1,h2,c,ct:bem(c),id:'a'+random(),ag:1};for(let i=0;i<9;i++){const q=rotina(p),k=agora(q);if(SAI.test(q[k][1]))break;p={...p,h:random(),h2:random()};}return viagem(p,Bs,de);}
function viagem(p,Bs,de){const c=p.c,r=rotina(p),k=agora(r),alvo=r[k][2],pt=B=>{if(B.k==='park')return[B.cx+(random()-.5)*40,B.cy+(random()-.5)*40];const b=blds(c,B);return b.length?b[floor(random()*b.length)]:[B.cx,B.cy]};
 p.A??=de||Bs[floor(random()*Bs.length)];p.a??=pt(p.A);let L=Bs.filter(B=>B!==p.A&&(alvo in TP?B.k===TP[alvo]:B.k==='res'));if(!L.length)L=Bs.filter(B=>B!==p.A);const B=L[floor(random()*min(L.length,14))],b=pt(B);p.B=B;p.b=b;Object.assign(p,trajeto(c,p.A,p.a,B,b));p.d=0;p.por=SAI.test(r[k][1])?r[k][1]:alvo==='casa'?'está a caminho de casa':'está a caminho de um compromisso';p.al=alvo;const a=idade(p);
 p.modo=p.modo||(random()<.1?'bike':random()<.09&&a>15?'corre':random()<.10?'cao':random()<.12?'dupla':'anda');p.sp={bike:4.4,corre:2.9,cao:1.05,dupla:1.15,anda:1.25+p.h2*.4}[p.modo];p.pausa=0;return p;}
function passoAg(dt,m){if(m>Q.rua){if(AG.length&&m>3)AG.length=0;return;}const c=at?.c;if(!c||c.f===undefined||!c.sd)return;if(agC!==c){AG.length=0;agC=c;}
 const q=sh<5?12:sh<6.5?45:sh<21?Q.ag:Q.ag*.4;if(AG.length<q&&(agT-=dt)<0){agT=15/Q.ag;const ini=AG.length<q*.7;const a=novoAg(c,m<.4);if(a){if(ini)a.d=random()*a.L[a.L.length-1]*.9;AG.push(a);}}
 for(let i=AG.length-1;i>=0;i--){const a=AG[i],me=sel?.t==='h'&&sel.o===a;if(a.pausa>0){a.pausa-=dt;if(a.pausa<=0){a.A=a.B;a.a=a.b;viagem(a,blocosPerto(c,3).filter(B=>B.k==='park'||blds(c,B).length));if(me)showH(a);}continue;}
  const pe=posAg(a);const f=fuga(c,pe[0],pe[1]);a.d+=dt*a.sp*(f?2.4:1);if(a.d>=a.L[a.L.length-1]){if(me&&follow){a.pausa=5;showH(a);}else AG.splice(i,1);}else if(!me&&pe.far)AG.splice(i,1);}}
function posAg(a){let k=1;while(k<a.L.length-1&&a.L[k]<a.d)k++;const u=clamp((a.d-a.L[k-1])/(a.L[k]-a.L[k-1]||1),0,1),p=a.o[k-1],q=a.o[k],r=[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,(q[0]-p[0]),(q[1]-p[1])];return r;}
/* desenha uma pessoa vista de cima */
/* desenha de uma vez toda a gente: um traçado para as sombras, um para as pernas e um para cada cor */
const CAB=['#1d1613','#3b2417','#5a3a1e','#cfd3d6'],BK=[8,5,4].map(n=>Array.from({length:n},()=>[]));
function multidao(L){const n=L.length;if(!n)return;if(L[0][3]>22){for(const p of L){g.fillStyle='#0f161e45';g.beginPath();g.ellipse(p[0]+p[3]*.4,p[1]-p[3]*.3,p[3],p[3]*.7,0,0,7);g.fill();bonecoV(...p);}return;}
 for(const G_ of BK)for(const b of G_)b.length=0;const k=L[0][3];g.fillStyle='#0f161e45';g.beginPath();for(const p of L){g.moveTo(p[0]+k*1.4,p[1]-k*.3);g.ellipse(p[0]+k*.4,p[1]-k*.3,k,k*.7,0,0,7);BK[0][p[5]].push(p);BK[1][p[6]].push(p);BK[2][p[7]].push(p);}g.fill();
 g.strokeStyle='#2b3138';g.lineWidth=k*.4;g.lineCap='butt';g.beginPath();for(const p of L)if(p[8]){const c=cos(p[2]),s=sin(p[2]),w=sin(p[4])*k*.8;for(const d of[1,-1]){const a=d*w-k*.35,b=a+k*.75,y=-d*k*.34;g.moveTo(p[0]+c*a-s*y,p[1]+s*a+c*y);g.lineTo(p[0]+c*b-s*y,p[1]+s*b+c*y);}}g.stroke();
 BK[0].forEach((b,i)=>{if(!b.length)return;g.fillStyle=PC[i];g.beginPath();for(const p of b){const c=cos(p[2]),s=sin(p[2]);g.moveTo(p[0]+c*k*.52,p[1]+s*k*.52);g.ellipse(p[0],p[1],k*.52,k,p[2],0,7);}g.fill();});
 BK[1].forEach((b,i)=>{if(!b.length)return;g.fillStyle=SKN[i];g.beginPath();for(const p of b){const x=p[0]+cos(p[2])*k*.14,y=p[1]+sin(p[2])*k*.14;g.moveTo(x+k*.46,y);g.arc(x,y,k*.46,0,7);}g.fill();});
 BK[2].forEach((b,i)=>{if(!b.length)return;g.fillStyle=CAB[i];g.beginPath();for(const p of b){const x=p[0]-cos(p[2])*k*.05,y=p[1]-sin(p[2])*k*.05;g.moveTo(x+k*.4,y);g.arc(x,y,k*.4,0,7);}g.fill();});}
function boneco(x,y,an,k,ph,h1,h2,mv=1){g.fillStyle='#0f161e45';g.beginPath();g.ellipse(x+k*.4,y-k*.3,k,k*.7,0,0,7);g.fill();bonecoV(x,y,an,k,ph,floor(h1*997)%8,floor(h2*991)%5,floor(h1*883)%4,mv);}
function bonecoV(x,y,an,k,ph,co,pe,ca,mv){g.save();g.translate(x,y);g.rotate(an);if(mv){const w=sin(ph)*k*.8;g.fillStyle='#2b3138';g.fillRect(w-k*.35,-k*.55,k*.75,k*.4);g.fillRect(-w-k*.35,k*.14,k*.75,k*.4);}
 g.fillStyle=PC[co];g.beginPath();g.ellipse(0,0,k*.52,k,0,0,7);g.fill();g.fillStyle=SKN[pe];g.beginPath();g.arc(k*.14,0,k*.46,0,7);g.fill();g.fillStyle=['#1d1613','#3b2417','#5a3a1e','#cfd3d6'][ca];g.beginPath();g.arc(-k*.05,0,k*.4,0,7);g.fill();g.restore();}
const dirS=(f,ux,uy)=>Math.atan2(f.b*ux-f.a*uy,f.a*ux+f.b*uy);
function desAg(f,c,s){if(c!==agC)return;const k0=max(3.8,.64*s);for(const a of AG){if(a.pausa>0)continue;const P=posAg(a),p=onS(f,P[0],P[1]),me=sel?.t==='h'&&sel.o===a;if(!me&&(p[0]<-8||p[0]>cw+8||p[1]<-8||p[1]>ch+8))continue;const an=dirS(f,P[2],P[3]),k=k0*(idade(a)<13?.74:1),ph=wt*7*a.sp/1.3+a.h*20;
  if(a.modo==='bike'){g.save();g.translate(p[0],p[1]);g.rotate(an);g.strokeStyle='#22282d';g.lineWidth=max(1.2,.2*s);g.beginPath();g.moveTo(-k*1.7,0);g.lineTo(k*1.7,0);g.moveTo(k,-k*.7);g.lineTo(k,k*.7);g.stroke();g.restore();}
  if(a.modo==='cao'){const q=[p[0]+cos(an+.5)*k*2.6,p[1]+sin(an+.5)*k*2.6];g.strokeStyle='#5a4632';g.lineWidth=.8;g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke();g.save();g.translate(...q);g.rotate(an);g.fillStyle=['#7a4a30','#2f2a28','#d9c4a0'][floor(a.h*50)%3];g.beginPath();g.ellipse(0,0,k*.62,k*.28,0,0,7);g.fill();g.beginPath();g.arc(k*.7,0,k*.26,0,7);g.fill();g.restore();}
  boneco(p[0],p[1],an,k,ph,a.h,a.h2,a.modo==='bike'?0:1);if(a.modo==='dupla')boneco(p[0]-sin(an)*k*2.1,p[1]+cos(an)*k*2.1,an,k*.92,ph+1,a.h2,a.h);hitP.push([p[0],p[1],a]);}}
/* cenas fixas na praça: futebol, conversa no banco, vendedor */
function praca(c,B,f,s,H){if(H<6||H>21.5||s<1.1)return;const P=B.Q,z=(u,w)=>onS(f,...[0,1].map(i=>(P[0][i]*(1-u)+P[1][i]*u)*(1-w)+(P[3][i]*(1-u)+P[2][i]*u)*w)),k=max(3.6,.6*s),h_=rnd2(c,B.i,B.j,950);const t=wt*.5;
 if(H>8){const a=z(.12,.14),b=z(.40,.14),d=z(.12,.38),e=z(.40,.38);g.strokeStyle='#ffffffb5';g.lineWidth=max(1,.25*s);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...e);g.lineTo(...d);g.closePath();const m1=z(.26,.14),m2=z(.26,.38);g.moveTo(...m1);g.lineTo(...m2);g.stroke();const bu=.26+.115*sin(t*1.1+h_*9),bw=.26+.10*cos(t*.83+h_*5);
  for(let i=0;i<9;i++){const u0=.15+.22*rnd2(c,B.i,i,951),w0=.16+.2*rnd2(c,B.j,i,952),pu_=.45+.3*sin(t*.6+i),u=u0+(bu-u0)*pu_*.75+.012*sin(t*2+i*3),w=w0+(bw-w0)*pu_*.75+.012*cos(t*2+i*5),p=z(u,w),q=z(bu,bw);boneco(p[0],p[1],Math.atan2(q[1]-p[1],q[0]-p[0]),k*.95,wt*11+i,i%2?.0002:.0012,rnd2(c,i,B.j,953));}const q=z(bu,bw);g.fillStyle='#fff';g.strokeStyle='#222';g.lineWidth=.8;g.beginPath();g.arc(q[0],q[1],max(1.8,.22*s),0,7);g.fill();g.stroke();}
 for(const[u,w]of[[.62,.44],[.44,.68],[.78,.44]]){const p=z(u,w);g.fillStyle='#8a5a35';g.fillRect(p[0]-k*2,p[1]-k*.5,k*4,k);if(rnd2(c,floor(u*99),B.j,floor(sh)+960)<.7){boneco(p[0]-k,p[1],PI/2,k,0,rnd2(c,B.i,floor(u*99),970),u,0);boneco(p[0]+k,p[1],PI/2,k,0,rnd2(c,B.i,floor(w*99),971),w,0);}}
 const p=z(.88,.9);g.fillStyle='#e03131';g.beginPath();g.arc(p[0],p[1],k*1.9,0,7);g.fill();g.fillStyle='#fff';for(let i=0;i<4;i++){g.beginPath();g.moveTo(p[0],p[1]);g.arc(p[0],p[1],k*1.9,i*PI/2,i*PI/2+PI/4);g.fill();}}

/* ===== ocorrências nas cidades, no campo e no mar ===== */
/* nome, cor, desenho, grupo, assusta, bloqueia a rua, quem atende, fases */
const OC={batida:['Batida de carros','#e8590c','carro','transito',0,1,['policia','guincho'],['Dois carros bateram no cruzamento','Motoristas esperam no local','A polícia organiza o trânsito','O guincho retirou os carros']],
 atrop:['Atropelamento','#e8590c','carro','transito',0,1,['ambulancia','policia'],['Uma pessoa foi atingida na faixa','Quem passava chamou o socorro','A equipe médica atende a pessoa','Levada ao hospital, consciente']],
 moto:['Queda de moto','#e8590c','carro','transito',0,1,['ambulancia'],['Moto derrapou na curva','Pedestres ajudam o motociclista','Socorro no local','Motociclista atendido, via liberada']],
 quebra:['Carro quebrado','#f08c00','carro','transito',0,1,['guincho'],['Carro parou no meio da rua','Trânsito lento atrás','Guincho chegou','Via liberada']],
 assalto:['Assalto a loja','#7048e8','alerta','crime',1,0,['policia','policia'],['Assaltantes entraram em uma loja','Fugiram a pé pelo quarteirão','A polícia cercou a área','Suspeitos presos, ninguém ferido']],
 roubo:['Roubo de celular','#7048e8','alerta','crime',0,0,['policia'],['Celular levado na calçada','O ladrão corre entre os pedestres','A polícia faz buscas','Aparelho recuperado']],
 briga:['Briga na rua','#7048e8','alerta','crime',0,0,['policia'],['Discussão virou briga','Pessoas em volta tentam separar','A polícia separou os envolvidos','Todos liberados']],
 tiro:['Tiroteio','#c2255c','alerta','crime',1,1,['policia','policia','ambulancia'],['Disparos foram ouvidos, todos correm','Moradores se abrigam nos prédios','A polícia isolou a área','Área segura de novo']],
 fogo:['Incêndio em prédio','#f03e3e','fogo','emerg',1,1,['bombeiro','bombeiro','ambulancia'],['Fumaça sai do prédio','Moradores descem para a rua','Bombeiros combatem as chamas','Fogo apagado']],
 mal:['Mal súbito','#1098ad','cruz','emerg',0,0,['ambulancia'],['Uma pessoa passou mal','Alguém liga para a emergência','A equipe atende na calçada','Levada ao hospital, estável']],
 arvore:['Árvore caída','#f08c00','alerta','emerg',0,1,['bombeiro'],['O vento derrubou uma árvore','A rua ficou bloqueada','Bombeiros cortam o tronco','Rua liberada']],
 gado:['Gado na pista','#f08c00','carro','campo',0,1,[],['Cerca caiu e o gado foi para a estrada','Motoristas param','O dono recolhe os animais','Estrada livre']],
 trator:['Trator tombado','#e8590c','carro','campo',0,0,['ambulancia'],['Trator virou no barranco','Vizinhos ajudam','Socorro chegou','Operador atendido']],
 barco:['Barco à deriva','#1098ad','onda','mar',0,0,[],['Motor parou em mar aberto','Tripulação pede ajuda pelo rádio','Lancha de resgate se aproxima','Barco rebocado, todos bem']]};
const INC=[];let incT=6,nInc=0;
const contarT=(c,k)=>{const ct=bem(c),v=clamp(1.75-ct.bem/80,.35,1.9),x=wS?.w;return k==='crime'?W.vio*v:k==='transito'?W.aci*(x==='chuva'||x==='temp'||x==='neve'?1.8:1)*(ct.r.v/100):k==='emerg'?W.aci*.8:W.aci;};
function sorteia(gr){const L=Object.keys(OC).filter(k=>!gr||OC[k][3]===gr);let P=L.map(k=>({batida:3,atrop:1.2,moto:1.6,quebra:2.4,assalto:1.5,roubo:2.4,briga:1.6,tiro:.6,fogo:1.4,mal:1.8,arvore:wS?.w==='temp'||wS?.w==='furacao'?4:.4}[k]||1)),s=P.reduce((a,b)=>a+b,0)*random();return L[P.findIndex(p=>(s-=p)<=0)]||L[0];}
/* cria a ocorrência; c = cidade do mapa ou null (campo ou mar) */
function ocor(k,c,perto,la,lo){const O=OC[k],o={t:'o',id:++nInc,k,n:O[0],c,la,lo,t0:wt,h0:h,sh0:sh,fase:0,rs:null,f:[],vv:[]};
 if(c){frameOf(c);const Bs=blocosPerto(c,perto?1.5:2.6).filter(B=>B.k==='res'&&blds(c,B).length&&!INC.some(i=>i.c===c&&!i.fim&&abs(i.i-B.i)+abs(i.j-B.j)<2));if(!Bs.length)return null;const B=Bs[floor(random()*min(Bs.length,perto?5:16))];o.i=B.i;o.j=B.j;o.B=B;const nd=node(c,B.i,B.j);o.x=nd[0];o.y=nd[1];
  if(k==='fogo'){const L=blds(c,B);o.b=L[floor(random()*L.length)];}else if(O[5]===0||k==='tiro'){const w=B.walk;o.x=(w[0][0]*2+w[1][0])/3;o.y=(w[0][1]*2+w[1][1])/3;}
  if(o.b){o.x=o.b[0];o.y=o.b[1];}const[E,N]=toW(c,o.x,o.y);o.lo=(c.x0+E/c.kc)/RAD;o.la=iY(c.y0+N/c.kc);
  O[6].forEach((v,q)=>{const n=4+floor(random()*4),h_=random()<.5,s=random()<.5?1:-1,P=[];for(let a=n;a>=0;a--)P.push(h_?node(c,B.i+s*max(0,a-2),B.j+min(a,2)*(q%2?1:-1)):node(c,B.i+min(a,2)*(q%2?1:-1),B.j+s*max(0,a-2)));if(o.b)P[P.length-1]=node(c,B.i,B.j);const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));o.vv.push({k:v,o:P,L,d:0,ini:5+q*4+random()*4,sp:15});});
  o.dur=o.vv.reduce((a,v)=>max(a,v.ini+v.L[v.L.length-1]/v.sp),0)+{fogo:32,tiro:22,batida:20}[k]+0||o.vv.reduce((a,v)=>max(a,v.ini+v.L[v.L.length-1]/v.sp),0)+18;o.lug=c.n;}
 else{o.dur=55;const e=stateAt(la,lo);o.lug=e?e.n:'mar aberto';}
 o.P=V(o.la,o.lo);o.f.push([sh,O[7][0]]);INC.unshift(o);if(INC.length>70)INC.pop();return o;}
const tOc=o=>wt-o.t0,chegou=o=>o.vv.some(v=>v.ok);
function passoOc(dt,m){for(const o of INC){if(o.fim||o.longe)continue;const t=tOc(o),F_=OC[o.k][7];if(o.fase===0&&t>5){o.fase=1;o.f.push([sh,F_[1]]);}for(const v of o.vv){if(t>v.ini&&!v.ok){v.d+=dt*v.sp;if(v.d>=v.L[v.L.length-1]-9-o.vv.indexOf(v)*7){v.ok=1;if(o.fase<2){o.fase=2;o.f.push([sh,F_[2]+' (chegada em '+round(t/6+2)+' min)']);}}}}
   if(!o.vv.length&&o.fase===1&&t>25){o.fase=2;o.f.push([sh,F_[2]]);}
   if(t>o.dur){o.fim=wt;o.f.push([sh,F_[3]]);const ct=o.c&&bem(o.c);if(ct)ct.bem=max(3,ct.bem-(OC[o.k][3]==='crime'?.05:.02));}}
 if(m>Q.rua||anim)return;if((incT-=dt)>0||INC.filter(o=>!o.fim&&!o.longe).length>Q.oc)return;incT=(7+random()*13)*(Q.det?.55:1);const c=at?.c;
 if(c?.sd){const gs=['transito','crime','emerg'],p=gs.map(k=>contarT(c,k)*(k==='crime'&&(sh>19||sh<5)?1.7:1)),s=p.reduce((a,b)=>a+b,0);if(random()>s/2.4)return;let q=random()*s,gi=p.findIndex(x=>(q-=x)<=0);const o=ocor(sorteia(gs[max(0,gi)]),c,true);if(o)aviso(o);}
 else if(W.aci>0&&random()<.35){const q=rcell(floor(cam.lo*RAD*EM/RC),floor(mY(cam.la)*EM/RC)),k=q.t==='mar'?'barco':q.t==='lav'?'trator':q.t==='pasto'?'gado':null;if(k){const o=ocor(k,null,true,cam.la+(random()-.5)*.0016,cam.lo+(random()-.5)*.003);if(o)aviso(o);}}}
const aviso=o=>{toast(o.n+' em '+o.lug+', aqui perto');if(view==='log')showLog();};
/* longe da câmera: a notícia existe e a cena é montada quando você chega */
function noticias(dh){if(!ES||random()>dh*.22*(W.vio+W.aci)/2)return;const t=rc(),k=sorteia(random()<.45*W.vio/(W.vio+W.aci+.01)?'crime':random()<.6?'transito':'emerg'),o={t:'o',id:++nInc,k,n:OC[k][0],la:t.la,lo:t.lo,P:t.P,lug:t.n+', '+t.c.n,longe:1,h0:h,f:[],vv:[],cid:t.n};INC.unshift(o);if(INC.length>70)INC.pop();if(view==='log')showLog();}
function irOc(o){if(o.longe){goCity(o.la,o.lo,o.cid,.5);const f=(n=0)=>{if(n>80)return;if(anim||!at?.c?.sd||mpp()>1)return setTimeout(()=>f(n+1),150);const q=ocor(o.k,at.c,true);if(q){INC.splice(INC.indexOf(o),1);showO(q);}};setTimeout(f,900);return;}showO(o);goto(o.la,o.lo,zFor(o.c?.45:.6));}
/* quem está perto corre; carros param na fila */
const ativos=(c,k)=>INC.filter(o=>o.c===c&&!o.fim&&OC[o.k][k]);let atF=[],atJ=[],atK=-1;
function cacheOc(c){atF=ativos(c,4);atJ=ativos(c,5);}
function fuga(c,x,y){for(const o of atF){const dx=x-o.x,dy=y-o.y,d=Math.hypot(dx,dy),R_=o.k==='fogo'?38:85;if(d<R_){const u=ss(0,5,tOc(o))*(R_-d+6)/(d||1);return[dx*u,dy*u];}}return null;}
function fila(c,i,j){for(const o of atJ)if(o.x!==undefined&&abs(o.i-i)<=2&&abs(o.j-j)<=2)return o;return null;}
/* veículo de socorro */
const VC={policia:['#f1f3f5','#1c3faa','#ff2b2b','#2b6bff',4.8],ambulancia:['#ffffff','#e03131','#ff2b2b','#ffffff',6],bombeiro:['#d0021b','#f1f3f5','#ff2b2b','#ffd43b',8.5],guincho:['#f59f00','#343a40','#ffb020','#ff7a00',7]};
function viatura(p,an,s,k){const C_=VC[k],L=max(C_[4]*s,9),w=max(2.3*s,4.4),bl=performance.now()/170|0;g.save();g.translate(p[0],p[1]);const G_=g.createRadialGradient(0,0,0,0,0,L*1.9);G_.addColorStop(0,(bl%2?C_[2]:C_[3])+'70');G_.addColorStop(1,C_[2]+'00');g.fillStyle=G_;g.fillRect(-L*2,-L*2,L*4,L*4);g.rotate(an);g.fillStyle='#0004';g.fillRect(-L/2+1,-w/2+2,L,w);g.fillStyle=C_[0];g.beginPath();g.roundRect(-L/2,-w/2,L,w,w*.22);g.fill();g.strokeStyle='#0005';g.lineWidth=.7;g.stroke();g.fillStyle=C_[1];
 if(k==='ambulancia'){g.fillRect(-L*.22,-w*.09,L*.3,w*.18);g.fillRect(-L*.115,-w*.32,L*.09,w*.64);}else if(k==='bombeiro'){g.fillRect(-L*.42,-w*.12,L*.6,w*.24);}else if(k==='guincho')g.fillRect(-L*.45,-w*.35,L*.55,w*.7);else{g.fillRect(-L*.08,-w/2,L*.26,w);}
 g.fillStyle='#22303a';g.fillRect(L*.24,-w*.4,L*.1,w*.8);g.fillStyle=bl%2?C_[2]:C_[3];g.fillRect(L*.08,-w*.42,L*.07,w*.36);g.fillStyle=bl%2?C_[3]:C_[2];g.fillRect(L*.08,w*.06,L*.07,w*.36);g.restore();}
function cenaChao(v,m,c,f,s){for(const o of INC){if(o.c!==c||o.longe||o.fim&&wt-o.fim>3)continue;const p=onS(f,o.x,o.y);if(p[0]<-400||p[0]>cw+400||p[1]<-400||p[1]>ch+400)continue;const t=tOc(o),k=max(3.8,.64*s),kd=o.k,ok=chegou(o);
  const carro=(dx,dy,a,co)=>{const L=max(4.4*s,6),w=max(1.9*s,3);g.save();g.translate(p[0]+dx*s,p[1]+dy*s);g.rotate(a);g.fillStyle='#0003';g.fillRect(-L/2+1,-w/2+2,L,w);g.fillStyle=co;g.beginPath();g.roundRect(-L/2,-w/2,L,w,w*.25);g.fill();g.fillStyle='#22303a';g.fillRect(L*.08,-w*.4,L*.17,w*.8);g.fillRect(-L*.36,-w*.38,L*.12,w*.76);if((performance.now()/420|0)%2){g.fillStyle='#ffb020';for(const[a_,b_]of[[-.5,-.5],[-.5,.32],[.42,-.5],[.42,.32]])g.fillRect(a_*L,b_*w,L*.08,w*.18);}g.restore();};
  const cone=(n,r)=>{for(let i=0;i<n;i++){const a=i/n*6.28,x=p[0]+cos(a)*r*s,y=p[1]+sin(a)*r*s;g.fillStyle='#ff6b00';g.beginPath();g.arc(x,y,max(1.8,.32*s),0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x,y,max(.8,.14*s),0,7);g.fill();}},
   roda=(n,r,q=0)=>{for(let i=0;i<n;i++){const a=i/n*6.28+hash(i,o.id,2)*.4+q,R_=(r+hash(i,o.id,3)*2.4)*s;boneco(p[0]+cos(a)*R_,p[1]+sin(a)*R_,a+PI,k,0,hash(i,o.id,4),hash(i,o.id,5),0);}},
   fita=r=>{g.strokeStyle='#ffd43b';g.lineWidth=max(1.6,.3*s);g.setLineDash([4,3]);g.beginPath();g.arc(p[0],p[1],r*s,0,7);g.stroke();g.strokeStyle='#22282d';g.lineDashOffset=4;g.setLineDash([3,4]);g.stroke();g.setLineDash([]);g.lineDashOffset=0;};
  if(kd==='batida'){carro(-1.6,-.6,.5,'#3b5bdb');carro(1.7,1.0,2.3,'#c92a2a');g.fillStyle='#d8dee4';for(let i=0;i<14;i++)g.fillRect(p[0]+(hash(i,o.id,1)-.5)*8*s,p[1]+(hash(i,o.id,2)-.5)*8*s,max(1,.2*s),max(1,.2*s));cone(6,6.5);roda(5,8.5);}
  else if(kd==='quebra'){carro(0,0,.3,'#adb5bd');cone(3,4.4);roda(1,3.2);}
  else if(kd==='moto'||kd==='atrop'){if(kd==='moto'){g.save();g.translate(p[0]+2*s,p[1]);g.rotate(.8);g.fillStyle='#22282d';g.fillRect(-1.1*s,-.25*s,max(5,2.2*s),max(2,.5*s));g.fillStyle='#e03131';g.fillRect(-.4*s,-.4*s,max(2,.9*s),max(2.4,.8*s));g.restore();}else carro(3.6,1.2,.1,'#495057');boneco(p[0]-1.2*s,p[1]+.6*s,PI/2,k,0,.31,.44,0);roda(6,3.4);cone(5,7);}
  else if(kd==='mal'){boneco(p[0],p[1],PI/2,k,0,.62,.8,0);roda(5,2.4);}
  else if(kd==='briga'){const w=sin(wt*13)*.35;if(!ok){boneco(p[0]-(.8+w)*s,p[1],0,k,wt*14,.2,.3);boneco(p[0]+(.8+w)*s,p[1],PI,k,wt*14+2,.7,.6);}else{boneco(p[0]-3*s,p[1],PI,k,0,.2,.3,0);boneco(p[0]+3*s,p[1],0,k,0,.7,.6,0);boneco(p[0],p[1],0,k,0,.0011,.2,0);}roda(9,4.4);}
  else if(kd==='arvore'){g.save();g.translate(...p);g.rotate(.7);g.fillStyle='#6b4a2f';g.fillRect(-6*s,-.35*s,9*s,.7*s);g.fillStyle='#4f8f46';for(let i=0;i<9;i++){g.beginPath();g.arc((3+hash(i,o.id,1)*4)*s,(hash(i,o.id,2)-.5)*5*s,1.5*s,0,7);g.fill();}g.restore();cone(6,8);}
  else if(kd==='assalto'||kd==='roubo'){const W_=o.B.walk,fx=t*3.4,E=[0,1,2,3].map(i=>Math.hypot(W_[(i+1)%4][0]-W_[i][0],W_[(i+1)%4][1]-W_[i][1])),per=E.reduce((a,b)=>a+b),n=kd==='assalto'?2:1;if(!o.fim)for(let q=0;q<n;q++){let u=((E[0]/3+(ok?o.pego??=fx:fx)-q*4)%per+per)%per,e=0;while(e<3&&u>E[e])u-=E[e++];const a=W_[e],b=W_[(e+1)%4],ux=(b[0]-a[0])/E[e],uy=(b[1]-a[1])/E[e],r=onS(f,a[0]+ux*u,a[1]+uy*u);boneco(r[0],r[1],dirS(f,ux,uy),k,wt*15+q,.0055,.4+q*.3,ok?0:1);g.strokeStyle='#e03131';g.lineWidth=1.6;g.beginPath();g.arc(r[0],r[1],k*1.9,0,7);g.stroke();if(ok)boneco(r[0]+k*2.4,r[1],PI,k,0,.0011,.3,0);}boneco(p[0],p[1],0,k,0,.45,.2,0);if(kd==='assalto'&&ok)fita(9);}
  else if(kd==='tiro'){if(!ok){for(let i=0;i<4;i++)if(hash(performance.now()/90|0,i,o.id)<.3){const a=hash(i,o.id,1)*6.28,r=(3+hash(i,o.id,2)*6)*s;g.fillStyle='#fff3a0';g.beginPath();g.arc(p[0]+cos(a)*r,p[1]+sin(a)*r,max(3,.9*s),0,7);g.fill();}}else fita(26);}
  else if(kd==='fogo'){roda(12,17);if(ok)fita(24);}
  if(!o.fim)o.vv.forEach((v,q)=>{if(t<v.ini)return;let i=1;while(i<v.L.length-1&&v.L[i]<v.d)i++;const a=v.o[i-1],b=v.o[i],l=v.L[i]-v.L[i-1]||1,u=clamp((v.d-v.L[i-1])/l,0,1),ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,X=a[0]+(b[0]-a[0])*u+uy*2,Y=a[1]+(b[1]-a[1])*u-ux*2,r=onS(f,X,Y);viatura(r,dirS(f,ux,uy),s,v.k);v.px=r;if(v.ok&&v.k!=='guincho')for(let z=0;z<2;z++){const w=.5+.2*sin(wt+z),e=[r[0]+(p[0]-r[0])*w+(z-.5)*k*3,r[1]+(p[1]-r[1])*w];boneco(e[0],e[1],Math.atan2(p[1]-r[1],p[0]-r[0]),k,wt*6,v.k==='policia'?.0011:v.k==='bombeiro'?.0002:.0045,.3+z*.3);}});}}
const chama=(x,y,r,n,sd)=>{const t=performance.now()/1000;for(let i=0;i<n;i++){const u=(t*.55+hash(i,sd,1))%1,a=hash(i,sd,2)*6.28,q=r*.7*hash(i,sd,3),X=x+cos(a)*q+u*r*1.6,Y=y+sin(a)*q-u*r*3.2;g.fillStyle=`rgba(62,58,56,${.34*(1-u)})`;g.beginPath();g.arc(X,Y,r*(.35+u*1.1),0,7);g.fill();}for(const[c_,z]of[['#e8430f',1],['#ff8a1f',.68],['#ffe066',.36]]){g.fillStyle=c_;g.beginPath();for(let i=0;i<n;i++){const a=hash(i,sd,4)*6.28,q=r*.75*hash(i,sd,5),l=r*z*(.42+.22*sin(t*9+i*2.3)),X=x+cos(a)*q,Y=y+sin(a)*q;g.moveTo(X-l*.5,Y+l*.4);g.quadraticCurveTo(X-l*.6,Y-l*.4,X+sin(t*7+i)*l*.3,Y-l*1.5);g.quadraticCurveTo(X+l*.6,Y-l*.4,X+l*.5,Y+l*.4);g.quadraticCurveTo(X,Y+l*.75,X-l*.5,Y+l*.4);}g.fill();}};
function cenaAlto(v,m,c,f,s,D){for(const o of INC)if(o.c===c&&o.k==='fogo'&&o.b&&!(o.fim&&wt-o.fim>6)){const F_=1+o.b[6]/D,q=onS(f,o.b[0],o.b[1]),p=[mx+(q[0]-mx)*F_,my+(q[1]-my)*F_],fo=chegou(o)?clamp((o.dur-tOc(o))/26,.12,1):ss(0,8,tOc(o));if(!o.fim)chama(p[0],p[1],max(9,min(o.b[4],o.b[5])*.42*s)*(.4+.6*fo),16,o.id);for(const u of o.vv)if(u.ok&&u.k==='bombeiro'&&u.px&&!o.fim){g.strokeStyle='#cfefffcc';g.lineWidth=max(1.6,.4*s);g.setLineDash([5,3]);g.lineDashOffset=-performance.now()/22;g.beginPath();g.moveTo(...u.px);g.quadraticCurveTo((u.px[0]+p[0])/2,(u.px[1]+p[1])/2-34,p[0],p[1]);g.stroke();g.setLineDash([]);g.lineDashOffset=0;}}}
/* fora da cidade */
function cenaCampo(v,m){for(const o of INC){if(o.c||o.longe||o.fim&&wt-o.fim>3)continue;const p=[vX(v,o.lo*RAD),vY(v,mY(o.la))],s=1/m;if(p[0]<-60||p[0]>cw+60||p[1]<-60||p[1]>ch+60)continue;const k=max(4,.7*s);
  if(o.k==='gado')for(let i=0;i<9;i++){const a=hash(i,o.id,1)*7+sin(wt*.2+i)*.2,r=(3+hash(i,o.id,2)*9)*s;g.save();g.translate(p[0]+cos(a)*r,p[1]+sin(a)*r);g.rotate(a*2);g.fillStyle=['#f3efe6','#7a4a30','#2f2a28'][i%3];g.beginPath();g.ellipse(0,0,1.4*s,.65*s,0,0,7);g.fill();g.beginPath();g.ellipse(1.5*s,0,.5*s,.36*s,0,0,7);g.fill();g.restore();}
  else if(o.k==='trator'){g.save();g.translate(...p);g.rotate(.9);g.fillStyle='#2b8a3e';g.fillRect(-2*s,-1.1*s,4*s,2.2*s);g.fillStyle='#22282d';g.beginPath();g.arc(-1*s,-1.6*s,1*s,0,7);g.arc(1.5*s,-1.4*s,.6*s,0,7);g.fill();g.restore();for(let i=0;i<4;i++)boneco(p[0]+cos(i*1.6)*5*s,p[1]+sin(i*1.6)*5*s,i*1.6+PI,k,0,hash(i,o.id,1),hash(i,o.id,2),0);}
  else if(o.k==='barco'){const B_=(x,y,a,L,c1)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c1;g.beginPath();g.moveTo(L*.6,0);g.quadraticCurveTo(L*.2,-L*.24,-L*.5,-L*.2);g.lineTo(-L*.5,L*.2);g.quadraticCurveTo(L*.2,L*.24,L*.6,0);g.fill();g.fillStyle='#fff';g.fillRect(-L*.25,-L*.1,L*.3,L*.2);g.restore();};B_(p[0],p[1],sin(wt*.6)*.3,max(12,11*s),'#c0563f');const u=clamp((tOc(o)-10)/16,0,1);if(tOc(o)>10)B_(p[0]+(1-u)*300+22*s*u,p[1]+(1-u)*140,PI+.42,max(9,8*s),'#ff7b00');}}}

/* ===== desastres naturais no planeta inteiro ===== */
/* faixas reais de terremotos: encontro das placas tectônicas */
const PLACA=[[-33,-72],[-20,-70.5],[-12,-77],[-1,-80],[9,-84],[14.5,-92],[17,-100],[19,-104.5],[34.5,-118.5],[38,-122.5],[44,-125],[60,-150],[53,-168],[52,175],[53,160],[45,149],[38,142.5],[35,140],[33,133],[24,122],[15,120],[7,126.5],[0,124],[-6,130],[-5.5,152],[-9,159],[-18,-174],[-41,175],[-8.5,115],[-6,105],[1,98],[13,93.5],[25,95.5],[28,85],[34,73],[36.5,70.5],[31,57],[37,45],[38,39],[40.7,30],[38,22],[42.5,13],[36.5,3],[19,-72],[64,-20],[11.5,42],[-6,29.5],[43,146.5],[31,103]];
/* nome, cor, desenho, raio em km, duração em horas */
const DS={tremor:['Terremoto','#c2255c','tremor',160,60],tsunami:['Tsunami','#1971c2','onda',2600,9],queimada:['Incêndio florestal','#f03e3e','fogo',9,150],enchente:['Enchente','#1c7ed6','onda',34,110],desliza:['Deslizamento de terra','#9c6b3c','monte',5,70],tornado:['Tornado','#5f6b76','espiral',26,3.5],seca:['Seca','#e8a33d','sol',420,900],avalanche:['Avalanche','#74a9cf','monte',4,40]};
const DZ=[];let nD=0;
const pertoT=(la,lo)=>{const P=V(la,lo);let b=null,d=9;for(const t of T){const a=ang(P,t.P);if(a<d){d=a;b=t;}}return[b,d*KM]};
function desastre(k,la,lo,ex={}){const D_=DS[k],[t,km]=pertoT(la,lo);const o={t:'d',id:++nD,k,n:D_[0],la,lo,P:V(la,lo),h0:h,w0:wt,rk:D_[3]*(ex.f||1),dur:D_[4],cid:t,km,mag:ex.mag,seg:random()*360};
 o.lug=km<18?t.n+', '+t.c.n:'a '+nf(km)+' km de '+t.n+', '+t.c.n;const pp=T.reduce((a,c)=>a+(ang(c.P,o.P)*KM<o.rk+25?c.p*1000:0),0);o.exp=pp;const gr={tremor:(ex.mag||5)-4.6,tsunami:3,queimada:.4,enchente:1.3,desliza:.7,tornado:1,seca:1.6,avalanche:.2}[k];o.gr=gr;
 if(km<o.rk+60){t.c.eco*=1-.0022*gr;t.c.bem=max(3,t.c.bem-gr*1.1);}
 DZ.unshift(o);if(DZ.length>34)DZ.pop();note((k==='tremor'?`Terremoto de magnitude ${ex.mag.toFixed(1).replace('.',',')}`:o.n)+' '+(km<18?'em ':'')+o.lug,la,lo);log[0].d=o;if(k==='tremor'&&ex.mag>=7.3&&kAt(la,lo)===32)desastre('tsunami',la,lo);return o;}
const vivoD=o=>h-o.h0<o.dur;
const DG={tremor:(q)=>{const p=q&&1.2?[...PLACA].sort((a,b)=>ang(V(...a),q)-ang(V(...b),q))[0]:PLACA[floor(random()*PLACA.length)],m=clamp(4.9-Math.log(random()+.004)*.62,4.9,8.6);return desastre('tremor',p[0]+(random()-.5)*2.2,p[1]+(random()-.5)*2.2,{mag:q?max(m,6.2):m,f:clamp((m-4.2)/1.9,.4,2.6)});},
 queimada:()=>{for(let i=0;i<500;i++){const la=random()*125-52,lo=random()*360-180,k=kAt(la,lo);if(k>31)continue;const g_=Z[k][0],T_=temp(la,lo,k),se=season()*clamp(la/12,-1,1),seco=g_===6?se:g_===1||g_===2?-se:g_===8||g_===7?se:0;if(T_>15&&(seco>.25||T_>27&&g_<3&&g_>0||W.warm>2&&T_>19))return desastre('queimada',la,lo,{f:.4+random()});}},
 enchente:()=>{for(let i=0;i<300;i++){const t=rc(),x=wx(t);if(x.w==='temp'||x.w==='furacao'||x.w==='chuva'&&random()<.15)return desastre('enchente',t.la,t.lo);}const t=rc();return desastre('enchente',t.la,t.lo);},
 desliza:()=>{for(let i=0;i<900;i++){const t=rc(),x=wx(t);if(eAt(t.la,t.lo)>.45&&(x.w==='temp'||x.w==='chuva'))return desastre('desliza',t.la+.02*(random()-.5),t.lo+.02*(random()-.5));}},
 tornado:()=>{for(let i=0;i<1200;i++){const la=(24+random()*25)*(random()<.65?1:-1),lo=random()*360-180,k=kAt(la,lo);if(k>31||eAt(la,lo)>.9)continue;const g_=Z[k][0];if((g_===4||g_===7||g_===2&&random()<.2)&&temp(la,lo,k)>13)return desastre('tornado',la,lo);}},
 seca:()=>{for(let i=0;i<500;i++){const t=rc(),g_=Z[landK(t)][0];if(g_===2||g_===1&&season()*t.la<0||g_===6&&season()*t.la>0)return desastre('seca',t.la,t.lo);}},
 avalanche:()=>{for(let i=0;i<3000;i++){const la=random()*120-55,lo=random()*360-180;if(kAt(la,lo)<32&&eAt(la,lo)>2.1&&temp(la,lo)<-1&&abs(la)<65)return desastre('avalanche',la,lo);}}};
const TX={tremor:.45,queimada:.5,enchente:.35,desliza:.14,tornado:.22,seca:.03,avalanche:.07};
function passoD(dh){for(const k in TX)if(random()<TX[k]*W.des*dh/24)DG[k]();if(random()<.02*W.des*dh/24)EV.vul[1]();for(let i=DZ.length-1;i>=0;i--)if(!vivoD(DZ[i])&&h-DZ[i].h0>DZ[i].dur+400&&sel?.o!==DZ[i])DZ.splice(i,1);
 for(const o of DZ)if(sel?.o===o&&vivoD(o))o.h0+=dh*.985; /* quem está sendo visto dura mais */
 for(const o of DZ)if(o.k==='tornado'&&vivoD(o)){const q=sel?.o===o?.004:1;o.la+=dh*.18*q*Math.sign(o.la);o.lo+=dh*.42*q;o.P=V(o.la,o.lo);}noticias(dh);}
/* desenhos dos marcadores */
function glifo(k,x,y,r){g.save();g.translate(x,y);g.scale(r/8,r/8);g.fillStyle=g.strokeStyle='#fff';g.lineWidth=1.6;g.lineCap=g.lineJoin='round';g.beginPath();
 if(k==='fogo'){g.moveTo(0,-5.5);g.bezierCurveTo(4.5,-1,4.2,5,0,5);g.bezierCurveTo(-4.2,5,-4.2,.5,-1.8,-1.6);g.bezierCurveTo(-1.2,.2,.4,-.6,0,-5.5);g.fill();}
 else if(k==='onda'){for(const q of[-2.2,1,4.2]){g.moveTo(-5,q);g.quadraticCurveTo(-2.5,q-3,0,q);g.quadraticCurveTo(2.5,q+3,5,q);}g.stroke();}
 else if(k==='tremor'){g.moveTo(-5.5,0);for(const[a,b]of[[-3,0],[-1.8,-4.5],[0,4.5],[1.8,-3],[3,0],[5.5,0]])g.lineTo(a,b);g.stroke();}
 else if(k==='monte'){g.moveTo(-5.5,4);g.lineTo(-1,-4);g.lineTo(1.5,0);g.lineTo(3,-1.6);g.lineTo(5.5,4);g.closePath();g.fill();}
 else if(k==='espiral'){for(const[w,q]of[[5,-4],[3.6,-1.4],[2.2,1.2],[1,3.8]]){g.moveTo(-w,q);g.lineTo(w,q);}g.stroke();}
 else if(k==='sol'){g.arc(0,0,2.4,0,7);g.fill();g.beginPath();for(let i=0;i<8;i++){const a=i*PI/4;g.moveTo(cos(a)*4,sin(a)*4);g.lineTo(cos(a)*5.8,sin(a)*5.8);}g.stroke();}
 else if(k==='carro'){g.roundRect(-6.4,-.8,12.8,3.6,1.2);g.moveTo(-4,-.8);g.lineTo(-2.6,-3.6);g.lineTo(2,-3.6);g.lineTo(4.4,-.8);g.fill();g.beginPath();g.arc(-2.6,3.2,1.4,0,7);g.arc(2.6,3.2,1.4,0,7);g.fill();}
 else if(k==='cruz'){g.fillRect(-1.5,-5,3,10);g.fillRect(-5,-1.5,10,3);}
 else{g.fillRect(-1.1,-5,2.2,6.2);g.arc(0,3.8,1.4,0,7);g.fill();}g.restore();}
let hitO=[];function pino(x,y,co,gl_,r,o,pul){if(pul){const u=(performance.now()/1300)%1;g.strokeStyle=co;g.globalAlpha=1-u;g.lineWidth=2;g.beginPath();g.arc(x,y,r+u*r*1.6,0,7);g.stroke();g.globalAlpha=1;}g.fillStyle=co;g.strokeStyle='#fff';g.lineWidth=1.8;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke();glifo(gl_,x,y,r*.82);hitO.push([x,y,r+5,o]);}
function desD(v,m){hitO=[];const z=1/m;for(const o of DZ){if(!vivoD(o))continue;const s=pr(o.P);if(s[2]<.04)continue;const R_=o.rk*1000/m,ag_=h-o.h0,D_=DS[o.k];if(s[0]<-R_-60||s[0]>cw+R_+60||s[1]<-R_-60||s[1]>ch+R_+60)continue;
  if(o.k==='tsunami'){const r=ag_*800*1000/m;if(r<3000&&ag_<4)for(let i=0;i<3;i++){const q=r-i*26;if(q>0){g.strokeStyle=`rgba(120,200,255,${(.8-i*.22)*(1-ag_/4)})`;g.lineWidth=3-i*.7;g.beginPath();g.ellipse(s[0],s[1],q,q*max(.35,M<1?s[2]:1),0,0,7);g.stroke();}}}
  else if(o.k==='tremor'&&m>40){const u=(performance.now()/2400)%1;if(ag_<20)for(let i=0;i<3;i++){const q=(u+i/3)%1;g.strokeStyle=`rgba(194,37,92,${(1-q)*.75})`;g.lineWidth=2;g.beginPath();g.arc(s[0],s[1],max(16,min(R_,240))*q,0,7);g.stroke();}}
  else if(o.k==='seca'&&m>300){const G_=g.createRadialGradient(s[0],s[1],0,s[0],s[1],max(20,R_));G_.addColorStop(0,'#e8a33d66');G_.addColorStop(1,'#e8a33d00');g.fillStyle=G_;g.beginPath();g.arc(s[0],s[1],max(20,R_),0,7);g.fill();}
  if(m<220){if(o.k==='queimada'){const cr=min(1,.25+ag_/50);g.fillStyle='#2a201aa8';g.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.283,q=R_*cr*(.6+.5*fb(cos(a)*1.6+o.id,sin(a)*1.6,3));i?g.lineTo(s[0]+cos(a)*q,s[1]+sin(a)*q):g.moveTo(s[0]+cos(a)*q,s[1]+sin(a)*q);}g.fill();const n=min(46,12+R_/12),pr_=clamp(26*z,5,30);let k=0;for(let i=0;i<n;i++){const a=i/n*6.283,q=R_*cr*(.6+.5*fb(cos(a)*1.6+o.id,sin(a)*1.6,3)),x=s[0]+cos(a)*q,y=s[1]+sin(a)*q;if(x<-60||x>cw+60||y<-60||y>ch+90||k++>22)continue;chama(x,y,max(5,min(22,pr_)),4,i+o.id*50);}}
   else if(o.k==='enchente'||o.k==='desliza'||o.k==='avalanche'){if(o.k==='enchente'&&m>Q.rua||o.k!=='enchente'){g.fillStyle=o.k==='enchente'?'rgba(92,140,168,.42)':o.k==='desliza'?'rgba(122,82,48,.86)':'rgba(240,247,252,.93)';const L=o.k==='enchente'?1:.16;g.beginPath();for(let i=0;i<=60;i++){const a=i/60*6.283,q=R_*L*(.35+.95*fb(cos(a)*2+o.id,sin(a)*2,4))*(o.k==='enchente'?1:1+.9*max(0,cos(a-o.seg)));i?g.lineTo(s[0]+cos(a)*q,s[1]+sin(a)*q):g.moveTo(s[0]+cos(a)*q,s[1]+sin(a)*q);}g.fill();if(o.k!=='enchente'&&m<6){g.fillStyle=o.k==='desliza'?'#5d3f26':'#cfdfe9';for(let i=0;i<70;i++){const a=hash(i,o.id,1)*6.28,q=R_*L*.55*hash(i,o.id,2),r=(1+hash(i,o.id,3)*3)*z;g.beginPath();g.arc(s[0]+cos(a)*q,s[1]+sin(a)*q,max(1,r),0,7);g.fill();}}}}
   else if(o.k==='tornado'){const Hh=clamp(900/m,60,420),t=performance.now()/1000,w0=clamp(60/m,6,70);for(let i=0;i<26;i++){const u=i/25,w=w0*(.35+u*u*3.4),x=s[0]+sin(t*2+u*4)*w0*.7*u+u*Hh*.2,y=s[1]-u*Hh;g.fillStyle=`rgba(${78+u*40},${84+u*40},${92+u*38},${.42-u*.12})`;g.beginPath();g.ellipse(x,y,w,w*.3,0,0,7);g.fill();}for(let i=0;i<46;i++){const a=t*(5+i%4)+i,q=w0*(.8+hash(i,1,1)*2.6);g.fillStyle=i%3?'#6b5a48':'#8f8576';g.fillRect(s[0]+cos(a)*q,s[1]+sin(a)*q*.4-hash(i,2,1)*Hh*.3,2.4,2.4);}}}
  if(m>2.2)pino(s[0],s[1],D_[1],D_[2],M<.5?10:12,o,ag_<12);}
 if(m<60)for(const o of INC){if(o.longe||o.fim)continue;const p=[vX(v,o.lo*RAD),vY(v,mY(o.la))];if(p[0]<-20||p[0]>cw+20||p[1]<-20||p[1]>ch+20)continue;pino(p[0],p[1]-(m<Q.rua?clamp(13/m,24,70):0),OC[o.k][1],OC[o.k][2],m<Q.rua?11:9,o,1);}
 else if(M>.5||cam.z>1.6)for(const o of INC.slice(0,24))if(o.longe&&h-o.h0<30){const s=pr(o.P);if(s[2]<.1)continue;g.fillStyle=OC[o.k][1];g.strokeStyle='#fff';g.lineWidth=1;g.beginPath();g.arc(s[0],s[1],4.2,0,7);g.fill();g.stroke();hitO.push([s[0],s[1],9,o]);}}
/* efeitos na rua */
const dzEm=(c,k)=>{for(const o of DZ)if(o.k===k&&vivoD(o)&&ang(o.P,c.P1??=V(c.la,c.lo))*KM<o.rk+c.r/1000)return o;return null};
let tremA=0;function tremer(m){const c=at?.c;if(m>4||!c)return 0;const o=dzEm(c,'tremor');if(!o)return 0;const t=wt-(o.vis??=wt);return t<9?(o.mag-4.4)*3.2*Math.exp(-t/3.6):0;}
function escombro(c,b,B,q){if(!q)return b;const p=clamp((q.mag-5.6)*.17,0,.5);return hash(B.i*7+b[9],B.j*3,q.id)<p&&wt-(q.vis??=wt)>1.2?[b[0],b[1],b[2],b[3],b[4]*1.08,b[5]*1.08,1.6,'#a39b90','Escombros',b[9]]:b;}
/* ===== fichas ===== */
const fasesH=o=>o.f.map(([t,x],i)=>`<div class="rt${i===o.f.length-1&&!o.fim?' on':''}"><b>${hF(t)}</b><span>${esc(x)}</span></div>`).join('');
function showO(o){sel={t:'o',o};follow=false;open('o'+o.id,`<h2>${esc(o.n)}</h2><p class="m">${esc(o.lug)}</p><div id="live">${liveO(o)}</div>${o.longe?'<button class="go" data-oc="'+o.id+'">Ir até lá</button>':`<button data-oc="${o.id}">Centralizar</button>`}`);}
const NV={policia:'Polícia',ambulancia:'Ambulância',bombeiro:'Bombeiros',guincho:'Guincho'};
const liveO=o=>o.longe?'<p>Acontecendo agora, longe daqui.</p>':`${fasesH(o)}${o.vv.length?'<h3>Quem atende</h3>'+o.vv.map(v=>`<div class="cr">${NV[v.k]}<b>${o.fim?'encerrou':v.ok?'no local':tOc(o)>v.ini?'a caminho':'acionada'}</b></div>`).join(''):''}<p><b>${o.fim?'Encerrada':'Em andamento'}</b></p>`;
function showD(o){sel={t:'d',o};follow=false;open('d'+o.id,`<h2>${esc(o.n)}</h2><p class="m">${esc(o.lug)}</p><div id="live">${liveD(o)}</div><button class="go" data-dz="${o.id}">Ver de perto</button><p class="m">${{tremor:'Terremotos daqui nascem nas faixas onde as placas da Terra se encontram.',tsunami:'Nasce de terremoto forte embaixo do mar e viaja a uns 800 km/h.',queimada:'Só começa em lugar quente, na época seca daquele clima.',enchente:'Vem de temporal ou ciclone sobre a cidade.',desliza:'Precisa de terreno alto e chuva.',tornado:'Forma-se em planícies de clima temperado, com tempo quente.',seca:'Atinge savana, semiárido e Mediterrâneo na estação seca.',avalanche:'Precisa de montanha alta e neve.'}[o.k]}</p>`);}
const liveD=o=>{const v=vivoD(o),r=o.dur-(h-o.h0);return`<dl>${o.mag?`<dt>Magnitude</dt><dd>${o.mag.toFixed(1).replace('.',',')}</dd>`:''}<dt>Situação</dt><dd>${v?'em andamento':'terminou'}</dd>${v?`<dt>Termina em</dt><dd>${r>48?round(r/24)+' dias':max(1,round(r))+' h'}</dd>`:''}<dt>Alcance</dt><dd>${nf(o.rk)} km</dd><dt>Vivem na área</dt><dd>${o.exp>1e6?(o.exp/1e6).toFixed(1).replace('.',',')+' milhões':o.exp?nf(o.exp):'quase ninguém'}</dd><dt>Efeito</dt><dd>economia e bem-estar em queda (${esc(o.cid.c.n)})</dd></dl>`};
function irD(o){showD(o);const m={tremor:.7,enchente:.8,desliza:3.2,avalanche:3,tornado:9,queimada:14,tsunami:3500,seca:1500}[o.k];if(o.k==='tremor'||o.k==='enchente'){const c=o.k==='enchente'||o.km<o.rk?o.cid:null;if(c){o.vis=undefined;goto(c.la,c.lo,zFor(m));return;}goto(o.la,o.lo,zFor(400));return;}goto(o.la,o.lo,zFor(m));}

/* ---------- 9. CÂMERA ---------- */
const ptr=new Map();let moved=0;const zoomBy=f=>{anim=null;cam.z=clamp(cam.z*f,.7,zFor(.11))};
const zoomAt=(x,y,f)=>{basis();const p=invLL(x,y);zoomBy(f);basis();const q=invLL(x,y);if(p&&q&&!follow&&abs(cam.la)<80){cam.la=clamp(cam.la+p[0]-q[0],-88,88);cam.lo+=((p[1]-q[1]+540)%360)-180;}};
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.offsetX,e.offsetY]);moved=ptr.size===1?0:99;anim=null};
cv.onpointermove=e=>{const o=ptr.get(e.pointerId);if(!o)return;const n=[e.offsetX,e.offsetY];if(ptr.size===1){moved+=Math.hypot(n[0]-o[0],n[1]-o[1]);if(moved>5){follow=false;cam.la=clamp(cam.la+(n[1]-o[1])/R/RAD,M?-83:-88,M?83:88);cam.lo-=(n[0]-o[0])/R/RAD/max(.25,cos(cam.la*RAD));}}
 else{const q=[...ptr].find(q=>q[0]!==e.pointerId)[1],a=Math.hypot(o[0]-q[0],o[1]-q[1]),b=Math.hypot(n[0]-q[0],n[1]-q[1]);if(a>5)zoomAt((n[0]+q[0])/2,(n[1]+q[1])/2,b/a);}ptr.set(e.pointerId,n)};
cv.onpointerup=e=>{ptr.delete(e.pointerId);if(moved<=5)tap(e.offsetX,e.offsetY)};cv.onpointercancel=e=>ptr.delete(e.pointerId);
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.offsetX,e.offsetY,Math.exp(-e.deltaY*.0014))},{passive:false});
$('zi').onclick=()=>zoomBy(1.6);$('zo').onclick=()=>zoomBy(1/1.6);$('zf').onclick=()=>{follow=false;anim=null;cam.z=1};
function tap(x,y){sg.hidden=true;for(const q of hitO)if(Math.hypot(q[0]-x,q[1]-y)<q[2])return q[3].t==='d'?showD(q[3]):q[3].longe?irOc(q[3]):showO(q[3]);for(const q of hitC)if(Math.hypot(q[0]-x,q[1]-y)<q[2])return showCy(q[3]);if(M>.9&&mpp()<=8&&![...planes,...ships].some(o=>{const s=pr(pos(o));return s[2]>0&&Math.hypot(s[0]-x,s[1]-y)<max(10,(o.t==='p'?16:70)/mpp())})&&tapFlat(x,y))return;let b=null,bd=13;for(const o of[...planes,...ships]){const s=pr(pos(o));if(s[2]<0)continue;const d=max(0,Math.hypot(s[0]-x,s[1]-y)-(o.t==='p'?14:60)/mpp());if(d<bd){bd=d;b=o;}}if(b)return showV(b);
 if(M<.55)for(const q of hit){const d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){bd=d;b=q[2];}}if(b)return goCity(b.la,b.lo,b.n);
 if(M>.9&&tapFlat(x,y))return;const p=inv(x,y);if(!p)return close();const q=LL(p),i=idm[min(2047,floor((90-q[0])/180*2048))*4096+floor((q[1]+180)/360*4096)%4096];if(i<C.length)return showC(C[i]);
 let c=null;bd=16;for(const k of C){const s=pr(k.P);if(s[2]<0)continue;const d=Math.hypot(s[0]-x,s[1]-y);if(d<bd){bd=d;c=k;}}c?showC(c):close();}
/* ---------- 10. LAÇO ---------- */
let last=0,ui=0,acc=0,slow=0,fps=60;
let capV=1;
function sim(dh){h+=dh;const dv=min(dh,.12);vh+=dv;move(min(dv,capV));let r=dh;while(r>0){const s=min(3,r);stepCyc(s);r-=s;}passoD(dh);acc+=dh/24;if(acc>.25){day(acc);acc=0;}}
function frame(now){requestAnimationFrame(frame);if(!anim&&abs(cam.lo)>180)cam.lo=((cam.lo+540)%360+360)%360-180;const dt=min(.1,(now-last)/1000);if(now>last)fps+=(1000/(now-last)-fps)*.06;last=now;if(!$('city').hidden)return;
 if(anim&&follow&&sel&&(sel.t==='p'||sel.t==='s')){const q=LL(pos(sel.o));anim.la=q[0];anim.d=((q[1]-anim.o+540)%360+360)%360-180;}
 if(anim){anim.u=min(1,anim.u+dt/anim.T);const u=anim.u,e=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},p=anim.dip>.1?e((u-.12)/.6):e(u),q=e(u);cam.la=anim.a+(anim.la-anim.a)*p;cam.lo=anim.o+anim.d*p;cam.z=clamp(Math.exp(Math.log(anim.z)+(Math.log(anim.tz)-Math.log(anim.z))*q-anim.dip*sin(PI*u)**2),.7,1e6);if(anim.u>=1)anim=null;}
 if(speed){const dw=dt*clamp(speed*2,.5,3),m_=mpp();wt+=dw;if(m_<6)sh=(sh+dt*min(speed,1/60))%24;passoAg(dw,m_);passoOc(dw,m_);}
 capV=mpp()<900?dt*max(1/3600,mpp()/3000):1;if(speed)sim(dt*(mpp()<6?min(speed,1/60):speed));draw();
 if(now-ui>450){ui=now;const d=date();$('clock').textContent=d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'})+(speed<20?' '+hm(d.getUTCHours()+d.getUTCMinutes()/60)+' UTC':'');
  $('stats').innerHTML=`${nf(C.reduce((a,c)=>a+c.pop,0)/1e5)} moradores (1 = 100 mil pessoas)<br>${planes.length} aviões, ${ships.length} navios, ${cyc.length} ciclone${cyc.length===1?'':'s'}, clima ${W.warm>=0?'+':'−'}${abs(W.warm).toFixed(2).replace('.',',')} °C<br>Versão ${Q.n.toLowerCase()}${NU?'':' (sem WebAssembly)'}, ${round(fps)} quadros/s`;
  where();if(mpp()<6)$('bn').textContent='Rua '+hF(sh)+' (+3 h)';
  if(++slow%4===0)if(layer>3)paint();const L=$('live');if(L&&sel)L.innerHTML=sel.t==='c'?live(sel.o):sel.t==='y'?liveCy(sel.o):sel.t==='o'?liveO(sel.o):sel.t==='d'?liveD(sel.o):sel.t==='h'?liveH(sel.o):liveV(sel.o);}}
const load=s=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=s});
const px=i=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const d=x.getImageData(0,0,i.width,i.height).data,o=new Uint8Array(d.length/4);for(let j=0;j<o.length;j++)o[j]=d[j*4];return o};
(async()=>{try{const im={};for(const k in IMG)im[k]=await load(IMG[k]);kg=px(im.kg);el=px(im.el);idm=px(im.id);if(gl)initGL(im);else toast('Este navegador não tem WebGL: só as fronteiras aparecem');
 size();addEventListener('resize',size);await ligaNucleo();carregaIndice().catch(e=>{console.warn(e);toast('Não consegui carregar o mapa detalhado')});paint();for(let i=0;i<Q.avioes*.9;i++)fly(1);for(let i=0;i<Q.navios;i++)sail(1);for(let i=0;i<120;i++)stepCyc(6);for(let i=0;i<5;i++)DG[['tremor','queimada','enchente','tornado','queimada'][i]]();log.length=0;nc=0;for(const c of cyc)c.n=c.n.split(' ')[0]+' '+NC[nc++];
 $('boot').remove();$('toast').hidden=true;if(cw>1000)showC(C.find(c=>c.a==='BRA'));requestAnimationFrame(t=>{last=t;frame(t)});const trocaVer=n=>{if(!VERS[n]||n===ver)return;ver=n;Q=VERS[n];try{localStorage.mundinhoVer=n}catch{}$('ver').value=n;tiles.clear();for(const k in PK)delete PK[k];TIX=null;RU.clear();snap=null;LS={dx:0,dy:0};AG.length=0;gen++;size();carregaIndice();toast('Versão '+Q.n.toLowerCase()+(n==='completa'?': mais gente, mais trânsito, mapa mais fino e telhados detalhados':': mais rápida, para qualquer aparelho'));};
 $('ver').value=ver;$('ver').onchange=e=>trocaVer(e.target.value);addEventListener('hashchange',()=>trocaVer(location.hash.slice(1)));
 window.mundinho={P:PF,trocaVer,get NU(){return NU},cycSprite,CS,get ver(){return ver},segue:(o,m)=>{showV(o);goto(...LL(pos(o)),zFor(m));follow=true},goto,OC,DG,DZ,INC,AG,ocor,irD,irOc,showO,showH,provoca,get at(){return at},setH:x=>{sh=x},rcell,showCy,mpp,zFor,tiles,goCity,goS,get ES(){return ES},get hitP(){return hitP},get hitB(){return hitB},get M(){return M},draw,renderBg,stateAt,C,T,W,cam,ships,planes,roads,cyc,EV,wx,temp,showC,sim,canals,enter,goto,searoute,hour};}
 catch(e){$('boot').textContent='Não consegui montar o planeta: '+e.message;console.error(e);}})();
}
