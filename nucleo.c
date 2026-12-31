/* Núcleo do Mundinho Terra em WebAssembly (SIMD). Compilar:
   clang --target=wasm32 -O3 -msimd128 -mbulk-memory -ffast-math -nostdlib -Wl,--no-entry -Wl,--export-dynamic -o nucleo.wasm nucleo.c */
#include <stdint.h>
#include <wasm_simd128.h>
#define X __attribute__((visibility("default")))
#define N 4096
typedef uint8_t u8; typedef uint32_t u32; typedef int32_t i32;
static float NZ[65536]; static u8 KG[2880*1440], EL[2048*1024];
static float Zt[33][3], BI[10][23], PA[32];
static float A[24][N] __attribute__((aligned(16)));
static u8 KR[N]; static float ER[N];
X void* pNZ(){return NZ;} X void* pKG(){return KG;} X void* pEL(){return EL;} X void* pZ(){return Zt;} X void* pB(){return BI;} X void* pP(){return PA;}
/* memória: pilha simples, com marca para devolver */
extern u8 __heap_base; static u32 hp=0;
X u32 aloca(u32 n){if(!hp)hp=(u32)&__heap_base;hp=(hp+15)&~15u;u32 r=hp;hp+=n;u32 pg=(hp+65535)>>16,at=__builtin_wasm_memory_size(0);if(pg>at)__builtin_wasm_memory_grow(0,pg-at+16);return r;}
X u32 marca(){return aloca(0);} X void volta(u32 m){hp=m;}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float fsin(float x){x-=6.2831853f*__builtin_rintf(x*.15915494f);float ax=__builtin_fabsf(x),y=1.27323954f*x-.405284735f*x*ax;return .225f*(y*__builtin_fabsf(y)-y)+y;}
static inline float fcos(float x){return fsin(x+1.57079633f);}
static inline float flog(float x){union{float f;u32 i;}u={x};i32 e=(i32)(u.i>>23)-127;u.i=(u.i&0x7fffff)|0x3f800000;float m=u.f;if(m>1.41421356f){m*=.5f;e++;}float t=(m-1)/(m+1),q=t*t;return .69314718f*e+2*t*(1+q*(.33333333f+q*(.2f+q*.14285714f)));}
static inline float fexp(float x){x=cl(x,-60,60)*1.44269504f;float f=__builtin_floorf(x),r=x-f;union{u32 i;float v;}u;u.i=(u32)((i32)f+127)<<23;return u.v*(1+r*(.69314718f+r*(.24022651f+r*(.0555041f+r*.0096181f))));}
static inline float fatan2(float y,float x){float ax=__builtin_fabsf(x),ay=__builtin_fabsf(y),mn=ax<ay?ax:ay,mx=ax>ay?ax:ay,a=mn/(mx+1e-12f),s=a*a,r=((-.0464964749f*s+.15931422f)*s-.327622764f)*s*a+a;if(ay>ax)r=1.57079637f-r;if(x<0)r=3.14159274f-r;return y<0?-r:r;}
static inline double md(double x){x-=256.0*__builtin_floor(x/256.0);return x;}
/* uma linha de ruído: interpola a grade na vertical uma vez e percorre 4 pontos por vez */
static float LN[260];
static void nr(float*o,int n,double x0,double dx,double y){y=md(y);int iy=(int)y;float v=(float)(y-iy);v=v*v*(3-2*v);const float*a=NZ+((iy&255)<<8),*b=NZ+(((iy+1)&255)<<8);for(int k=0;k<256;k++)LN[k]=a[k]+(b[k]-a[k])*v;LN[256]=LN[0];
 float x=(float)md(x0);v128_t vx=wasm_f32x4_make(x,x+(float)dx,x+(float)(2*dx),x+(float)(3*dx)),st=wasm_f32x4_splat((float)(4*dx)),c3=wasm_f32x4_splat(3),c2=wasm_f32x4_splat(2),m=wasm_i32x4_splat(255);v128_t b0=vx;
 for(int i=0;i<n;i+=4){v128_t p=wasm_f32x4_add(b0,wasm_f32x4_mul(st,wasm_f32x4_splat((float)(i>>2)))),f=wasm_f32x4_floor(p),u=wasm_f32x4_sub(p,f),ix=wasm_v128_and(wasm_i32x4_trunc_sat_f32x4(f),m);u=wasm_f32x4_mul(wasm_f32x4_mul(u,u),wasm_f32x4_sub(c3,wasm_f32x4_mul(c2,u)));
  v128_t q0=wasm_v128_load64_zero(LN+wasm_i32x4_extract_lane(ix,0)),q1=wasm_v128_load64_zero(LN+wasm_i32x4_extract_lane(ix,1)),q2=wasm_v128_load64_zero(LN+wasm_i32x4_extract_lane(ix,2)),q3=wasm_v128_load64_zero(LN+wasm_i32x4_extract_lane(ix,3));
  v128_t lo=wasm_i32x4_shuffle(q0,q1,0,4,1,5),hi=wasm_i32x4_shuffle(q2,q3,0,4,1,5),va=wasm_i64x2_shuffle(lo,hi,0,2),vb=wasm_i64x2_shuffle(lo,hi,1,3);wasm_v128_store(o+i,wasm_f32x4_add(va,wasm_f32x4_mul(wasm_f32x4_sub(vb,va),u)));}}
/* chão: mata, lavoura, capim, duna, rocha, riacho e neve. w,h,passo,metros por pixel; x0,y0 em metros de Mercator */
X void chao(u8*out,int w,int h,double st,double m,double x0,double y0,double dx,int fino){
 const float se=PA[0],wa=PA[1],fo=PA[2];const int f0=m<25,jt=m<700,rio=m<90;const double EM=6371000,RAD=.017453292519943295;const float*TL=0;
 for(int j=0;j<h;j++){double ym=y0-j*dx;float la=((float*)out)[0];(void)TL;la=*(float*)(out+(u32)w*h*4+j*4);
  #define L(k,s,ox,oy) nr(A[k],w,x0/(s)+(ox),dx/(s),ym/(s)+(oy))
  L(0,38000.,0,0);L(1,9000.,7,0);L(2,1900.,0,3);L(3,380.,5,0);L(4,15000.,50,0);L(5,3300.,0,80);L(6,2600.,0,0);L(7,900.,0,0);
  if(f0){L(8,60.,0,0);L(9,16.,0,0);L(10,300.,0,0);}else{L(8,700.,0,0);L(10,6000.,0,0);}
  if(rio){L(11,7000.,20,20);L(12,1700.,9,0);L(13,420.,0,0);}
  if(fino){L(16,f0?6.:240.,3,5);L(17,f0?27.:1300.,9,2);}
  if(jt){L(14,11000.,0,0);L(15,11000.,90,90);}
  float cla=fcos(la*.0174533f),bT=27.5f-.0072f*la*la+wa,ja=9000.f/111195.f*cla;int row=(int)((90-la)*8);row=row<0?0:row>1439?1439:row;float ef=(90-la)/180*1024-.5f;ef=cl(ef,0,1022.99f);int er=(int)ef;const float ev_=ef-er;const u8*E=EL+er*2048,*E1=E+2048;
  double lon0=x0/EM/RAD,dl=dx/EM/RAD;lon0=lon0+540;lon0-=360*__builtin_floor(lon0/360);
  static int gu=1;for(int i=0;i<w;i++){double lo=lon0+i*dl;float la2=la;double lk=lo;if(jt){la2+=(A[14][i]-.5f)*ja+(A[6][i]-.5f)*ja*.5f;lk+=(A[15][i]-.5f)*9000./111000.+(A[2][i]-.5f)*4500./111000.;}int r2=(int)((90-la2)*8);r2=r2<0?0:r2>1439?1439:r2;int c=(int)(lk*8);c%=2880;if(c<0)c+=2880;int k=KG[r2*2880+c];if(k<32&&k>0)gu=k;KR[i]=(u8)gu;float xf=(float)(lo*(2048./360.)-.5)+2048.f;int xi=(int)xf;float u=xf-xi;int x0_=xi&2047,x1_=(xi+1)&2047;float t0=E[x0_]+(E[x1_]-E[x0_])*u,t1=E1[x0_]+(E1[x1_]-E1[x0_])*u;ER[i]=(t0+(t1-t0)*ev_)*.025f;}
  u8*o=out+(u32)j*w*4;const float duN=f0?95.f:1900.f;double dph=md((x0*.8+ym*.5)/duN/6.283185307179586*1.0);dph=((x0*.8+ym*.5)/duN);dph-=6.283185307179586*__builtin_floor(dph/6.283185307179586);const float ddx=(float)(dx*.8/duN);
  for(int s=0;s<w;){int k=KR[s],e=s;while(e<w&&KR[e]==k)e++;const int g=(int)Zt[k][0];const float*b=BI[g],th=b[0],tl=b[1],rt=b[2],T0=bT+Zt[k][1]+.2f*la*Zt[k][2]*se;const int du=g==3||g==2;const float dm=g==3?.055f:.022f,wr0=g==3?205.f:134.f,wr1=g==3?176.f:192.f,wr2=g==3?128.f:216.f;
   float*restrict a0=A[0],*restrict a1=A[1],*restrict a2=A[2],*restrict a3=A[3],*restrict a4=A[4],*restrict a5=A[5],*restrict a6=A[6],*restrict a7=A[7],*restrict a8=A[8],*restrict a9=A[9],*restrict aa=A[10],*restrict ab=A[11],*restrict ac=A[12],*restrict ad=A[13],*restrict ae=A[16],*restrict af=A[17],*restrict R=A[20],*restrict G=A[21],*restrict B=A[22];
   #pragma clang loop vectorize(enable) interleave(disable)
   for(int i=s;i<e;i++){float F=a0[i]*.38f+a1[i]*.30f+a2[i]*.20f+a3[i]*.12f,u=ss(th+.022f,th-.022f,F),lv=ss(tl+.02f,tl-.02f,a4[i]*.45f+a5[i]*.55f)*.75f,t=a6[i];
    float c0=b[6],c1=b[7],c2=b[8],l0=t<.38f?b[9]:t<.62f?b[12]:b[15],l1=t<.38f?b[10]:t<.62f?b[13]:b[16],l2=t<.38f?b[11]:t<.62f?b[14]:b[17];
    c0+=(l0-c0)*lv;c1+=(l1-c1)*lv;c2+=(l2-c2)*lv;c0+=(b[3]-c0)*u;c1+=(b[4]-c1)*u;c2+=(b[5]-c2)*u;
    float q=f0?a8[i]*.12f+a9[i]*.07f:a8[i]*.10f;if(fino)q+=(ae[i]-.5f)*(.05f+u*.12f)+(af[i]-.5f)*.07f;
    float dn=fsin((float)dph+i*ddx+aa[i]*9)*dm*((g==3||u<.2f)?1.f:0.f);q+=du?dn:0.f;
    float ev=ER[i],rk=ev>1.6f?ss(1.8f,4.2f,ev)*.7f:0.f;c0+=(158-c0)*rk;c1+=(150-c1)*rk;c2+=(138-c2)*rk;q+=(a7[i]-.5f)*.3f*rk;
    float r=__builtin_fabsf(ab[i]*.62f+ac[i]*.27f+ad[i]*.11f-.5f),rw=(rio&&ev<3)?ss(rt*.55f+.004f,rt*.42f,r):0.f;c0+=(wr0-c0)*rw;c1+=(wr1-c1)*rw;c2+=(wr2-c2)*rw;q*=1-rw;
    float sn=ss(1,-5,T0-5*ev)*(.86f-u*.35f),l=(1+q-.09f)*(1-sn);R[i]=cl(c0*l+242*sn,0,255);G[i]=cl(c1*l+246*sn,0,255);B[i]=cl(c2*l+249*sn,0,255);}
   s=e;}
  const u32 al=(u32)(255*.92f*fo)<<24;float*restrict R=A[20],*restrict G=A[21],*restrict B=A[22];u32*restrict p=(u32*)o;
  for(int i=0;i<w;i++)p[i]=(u32)(i32)R[i]|(u32)(i32)G[i]<<8|(u32)(i32)B[i]<<16|al;}}
/* mar: cor pelo fundo, ondas de perto */
X void mar(u8*out,int w,int h,double m,double x0,double y0,double dx,int fino){float q=cl(1-m/60,0,1);int perto=m<3;
 for(int j=0;j<h;j++){double ym=y0-j*dx;nr(A[0],w,x0/60000,dx/60000,ym/60000);nr(A[1],w,x0/14000,dx/14000,ym/14000);nr(A[2],w,x0/2600,dx/2600,ym/2600);if(q>0){nr(A[3],w,x0/85+ym/260,dx/85,ym/34);if(perto)nr(A[4],w,x0/22+ym/60,dx/22,ym/9);if(fino)nr(A[5],w,x0/11-ym/40,dx/11,ym/4.5);}
  float*restrict a=A[0],*restrict b=A[1],*restrict c=A[2],*restrict d=A[3],*restrict e=A[4],*restrict f=A[5];u32*restrict p=(u32*)(out+(u32)j*w*4);const float qe=perto?.12f*q:0,qf=fino&&m<2?.10f*q:0;
  for(int i=0;i<w;i++){float l=(a[i]*.5f+b[i]*.3f+c[i]*.2f-.5f)*.34f+q*(d[i]-.5f)*.16f*(q>0?1:0)+(e[i]-.5f)*qe+(f[i]-.5f)*qf;float R=cl(128+l*250,0,255),G=cl(196+l*150,0,255),B=cl(222+l*90,0,255);p[i]=(u32)(i32)R|(u32)(i32)G<<8|(u32)(i32)B<<16|225u<<24;}}}
static inline float n1(float x,float y){float fx=__builtin_floorf(x),fy=__builtin_floorf(y);int i=(int)fx,j=(int)fy;float u=x-fx,v=y-fy;u=u*u*(3-2*u);v=v*v*(3-2*v);const float*a=NZ+((j&255)<<8),*b=NZ+(((j+1)&255)<<8);i&=255;int k=(i+1)&255;float p=a[i]+(a[k]-a[i])*u,q=b[i]+(b[k]-b[i])*u;return p+(q-p)*v;}
static float fb(float x,float y,int o){float s=0,a=.5f,t=0;for(int i=0;i<o;i++){s+=a*n1(x,y);t+=a;x=x*2.03f+17;y=y*2.03f+9;a*=.55f;}return s/t;}
/* nuvem de ciclone; D guarda a densidade para dar relevo sem calcular duas vezes */
X void ciclone(u8*out,float*D,int n,int q){float cat=q/5.f,sd=q*31,er0=.062f-.022f*cat;for(int j=0;j<n;j++)for(int i=0;i<n;i++){float px=i/(float)n*2-1,py=j/(float)n*2-1,*d_=D+(j*n+i)*3;if(px*px+py*py>1){d_[0]=-1;continue;}
  float d=__builtin_sqrtf(px*px+py*py)+1e-4f,an=fatan2(py,px),ld=flog(d+.1f),a=an-1.55f*ld,b=an-.75f*ld,w=fb(px*3+sd,py*3+5,3)-.5f,N_=fb(d*fcos(a)*4.2f+sd+9+w,d*fsin(a)*4.2f+9,5),f=fb(d*fcos(b)*15+sd+40+w*3,d*fsin(b)*15+40,4),dd=d*(1+.16f*fcos(an+sd)+.5f*w),co=1-ss(.16f+.12f*cat,.36f+.2f*cat,dd),ar=ss(.52f,.95f,.5f+.5f*fcos(2*a+N_*2.6f+sd))*ss(1,.45f,dd),a2=ss(.6f,.98f,.5f+.5f*fcos(5*a+N_*5))*ss(.95f,.5f,dd)*.55f;
  d_[0]=co*1.15f+ar*(.75f+f*.7f)+a2*f*1.1f+(N_-.5f)*.9f+(f-.5f)*(.9f-co*.7f)-.18f-.25f*ss(.5f,1,d);d_[1]=f;d_[2]=co;}
 int ox=(int)(.005f*n+.5f),oy=(int)(.006f*n+.5f);u32*p=(u32*)out;for(int j=0;j<n;j++)for(int i=0;i<n;i++){float px=i/(float)n*2-1,py=j/(float)n*2-1,r2=px*px+py*py;if(r2>1){p[j*n+i]=0;continue;}float*c=D+(j*n+i)*3,d=__builtin_sqrtf(r2)+1e-4f,D2=(j>=oy&&i>=ox)?D[((j-oy)*n+i-ox)*3]:c[0];if(D2==-1)D2=c[0];float al=ss(.12f,.62f,c[0])*ss(1,.8f,d)*(.72f+.28f*ss(.4f,.9f,c[0])),li=cl(.86f+(c[0]-D2)*(1.3f-c[2]*.75f)+(c[1]-.5f)*.22f+c[2]*.09f,.52f,1);
  if(q>=2){float e=er0*(1+.06f*fsin(fatan2(py,px)*3+sd)),lit=(px*.6f+py*.8f)/d;al*=ss(e*.7f,e*1.02f,d);if(d<e*1.7f)li*=.80f+.2f*ss(e*.9f,e*1.7f,d)+.10f*lit;}
  float b=li*1.02f;p[j*n+i]=(u32)(255*cl(li*.985f,0,1))|(u32)(255*cl(li*.993f,0,1))<<8|(u32)(255*cl(b,0,1))<<16|(u32)(255*cl(al*.97f,0,1))<<24;}}
/* geometria binária: varint zigue-zague com deltas -> pontos f32 e caixa de cada linha. devolve bytes lidos */
X u32 linhas(const u8*s,const u32*cnt,u32 nl,const float*ty,i32 y0,i32 y1,float ex,float*xy,float*bb,u32*fim){const u8*z=s;float*o=xy;for(u32 l=0;l<nl;l++){i32 x=0,y=0;float a=1e9f,b=1e9f,c=-1e9f,d=-1e9f;for(u32 i=0;i<cnt[l];i++){u32 v=0,sh=0,t;do{t=*s++;v|=(t&127)<<sh;sh+=7;}while(t&128);x+=(i32)(v>>1)^-(i32)(v&1);v=0;sh=0;do{t=*s++;v|=(t&127)<<sh;sh+=7;}while(t&128);y+=(i32)(v>>1)^-(i32)(v&1);float fx=x*ex,fy=ty[y<y0?y0:y>y1?y1:y];*o++=fx;*o++=fy;a=fx<a?fx:a;b=fy<b?fy:b;c=fx>c?fx:c;d=fy>d?fy:d;}bb[0]=a;bb[1]=b;bb[2]=c;bb[3]=d;bb+=4;}*fim=(u32)(o-xy);return(u32)(s-z);}
/* ponto em polígono: arestas separadas por faixa (contagem + prefixo) */
X u32 faixas(const float*xy,const u32*cnt,u32 nl,float y0,float y1,u32 nf){u32 h=aloca(16+(nf+1)*4);u32*H=(u32*)h;float f=nf/(y1-y0);((float*)H)[0]=y0;((float*)H)[1]=f;H[2]=nf;u32*of=H+4;for(u32 i=0;i<=nf;i++)of[i]=0;
 #define FX(v) ({int _q=(int)((v-y0)*f);_q<0?0:_q>=(int)nf?(int)nf-1:_q;})
 for(int pass=0;pass<2;pass++){float*ed=0;if(pass){u32 t=0;for(u32 i=0;i<=nf;i++){u32 c=of[i];of[i]=t;t+=c;}ed=(float*)aloca(t*16);H=(u32*)h;of=H+4;H[3]=(u32)ed;}const float*p=xy;for(u32 l=0;l<nl;l++){u32 n=cnt[l];for(u32 q=0;q<n;q++){u32 m=q+1==n?0:q+1;float ay=p[2*q+1],by=p[2*m+1];if(ay==by)continue;int a=FX((ay<by?ay:by)),b=FX((ay>by?ay:by));for(int z=a;z<=b;z++){if(!pass)of[z]++;else{float*e=ed+4*of[z]++;e[0]=p[2*q];e[1]=ay;e[2]=p[2*m];e[3]=by;}}}p+=2*n;}}
 for(u32 i=nf;i>0;i--)of[i]=of[i-1];of[0]=0;return h;}
X int dentro(u32 h,float x,float y){const u32*H=(u32*)h,*of=H+4;float y0=((float*)H)[0],f=((float*)H)[1];u32 nf=H[2];int z=FX(y);const float*e=(float*)H[3]+4*of[z],*t=(float*)H[3]+4*of[z+1];int c=0;for(;e<t;e+=4)if((e[1]>y)!=(e[3]>y)&&x<(e[2]-e[0])*(y-e[1])/(e[3]-e[1])+e[0])c^=1;return c;}
