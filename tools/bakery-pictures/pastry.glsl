#define BOUND 2.75
#define STEP .7
// 1 platter 2 croissant 3 doughnut 4 icing 5 sprinkle 6 tart shell 7 custard 8 strawberry 9 blueberry 10-12 macaron 13 filling 14 eclair 15 chocolate 16 cream line
float croi(vec3 p){ // a crescent of overlapping folds, thick in the middle
 p.z+=.34; float a=atan(p.x,p.z),R=.60; float t=clamp(a/1.72,-1.,1.); float am=clamp(a,-1.72,1.72); vec3 c=vec3(sin(am)*R*1.05,0,cos(am)*R); 
 float w=0.345*pow(max(0.,1.-t*t*.95),.78); float s=abs(t)*4.4+.5; float f=fract(s); w*=1.+.17*smoothstep(0.,.16,f)*(1.-f)-.05; w=max(w,.03);
 vec3 q=p-c-vec3(0,w*.78,0); q.y*=1.12; return (length(q)-w+.006*sin(p.y*60.+a*20.)*.4)*.55; }
float dough(vec3 p){ vec2 q=vec2(length(p.xz)-.40,p.y-.21); return length(q*vec2(1.,1.08))-.215; }
float glaze(vec3 p){ float a=atan(p.z,p.x); float lo=.235+.035*sin(a*5.)+.025*sin(a*9.+1.)+.015*sin(a*14.); vec2 q=vec2(length(p.xz)-.40,p.y-.21); float d=length(q*vec2(1.,1.08))-.238; return smax(d,lo-p.y,.03); }
vec2 donut(vec3 p){ if(length(p-vec3(0,.2,0))>.95) return vec2(length(p-vec3(0,.2,0))-.75,3.); vec2 o=un(vec2(dough(p),3.),vec2(glaze(p),4.));
 // sprinkles
 float a=atan(p.z,p.x),N=22.,k=floor(a/6.28318*N+.5),best=1e3; for(int j=0;j<3;j++){ float id=k*3.+float(j)+66.,an=(k+.5*(h1(id)-.5))/N*6.28318,rr=.40+(float(j)-1.)*.095+.04*(h1(id+5.)-.5); float dr=rr-.40; float y=.21+sqrt(max(0.,.238*.238-dr*dr))/1.08+.004;
  vec3 q=p-vec3(cos(an)*rr,y,sin(an)*rr); q.xz*=rot(h1(id+9.)*6.28); best=min(best,cap(q,vec3(-.03,0,0),vec3(.03,0,0),.0115)); }
 return un(o,vec2(best*.7,5.)); }
float sberry(vec3 p,float s){ p/=s; float d=ell(p-vec3(0,.14,0),vec3(.15,.19,.15)); float a=atan(p.z,p.x); vec2 g=vec2(a*3.2,p.y*22.); g.x+=mod(floor(g.y),2.)*.5; vec2 c=fract(g)-.5; d+=.010*(1.-smoothstep(.1,.34,length(c))); return d*s*.75; }
vec2 tart(vec3 p){ float L=length(p-vec3(0,.2,0)); if(L>1.) return vec2(L-.8,6.); float a=atan(p.z,p.x),r=length(p.xz); float rr=.50+p.y*.30+.022*abs(sin(a*13.)); float sh=max(r-rr,abs(p.y-.13)-.13)*.8; sh=max(sh,-max(r-rr+.07,.05-p.y)*.8); vec2 o=vec2(sh-.008,6.);
 o=un(o,vec2(cyl(p-vec3(0,.12,0),.50,.105,.03),7.));
 for(int i=0;i<8;i++){ float f=float(i); vec3 q; if(i<7){ float k=f/7.*6.28318; q=p-vec3(cos(k)*.335,.20,sin(k)*.335); if(mod(f,2.)<.5) o=un(o,vec2(sberry(q,.86),8.)); else o=un(o,vec2(length(q-vec3(0,.10,0))-.105+.02*smoothstep(.045,.02,length(q.xz))*step(.1,q.y),9.)); } else o=un(o,vec2(sberry(p-vec3(0,.21,0),1.1),8.)); }
 return o; }
vec2 mac(vec3 p,float m){ float d=1e3; vec3 q=p; q.y=abs(p.y-.15)-.035; float r=length(p.xz); 
 float dome=max(ell(q-vec3(0,.02,0),vec3(.275,.105,.275)),-q.y+.02); float feet=cyl(q-vec3(0,.018,0),.272+.012*noise(p*42.),.022,.018); vec2 o=vec2(min(dome,feet)*.8,m); return un(o,vec2(cyl(p-vec3(0,.15,0),.245,.04,.02),13.)); }
vec2 ecl(vec3 p){ vec3 q=p-vec3(0,.2,0); q.x-=clamp(q.x,-.52,.52); float d=length(q*vec3(1.,1.08,1.))-.215-.006*sin(p.x*9.); vec2 o=vec2(d*.85,14.); float lo=.255+.02*sin(p.x*11.)+.02*sin(p.x*5.+p.z*9.); float g=smax(length(q*vec3(1.,1.08,1.))-.235,lo-p.y,.03); o=un(o,vec2(g*.85,15.));
 float zz=.075*sin(p.x*15.); float ln=length(vec2(p.z-zz,(length(q*vec3(1.,1.08,1.))-.236)))-.0125; ln=max(ln,abs(p.x)-.56); ln=max(ln,.25-p.y); return un(o,vec2(ln*.5,16.)); }
vec2 map(vec3 p){
 p.xz*=rot(uTurn);
 vec3 e=vec3(p.x/1.32,p.y,p.z); float d=cyl(e-vec3(0,.05,0),1.62,.032,.028); float rim=abs(length(e.xz)-1.62); d=smin(d,length(vec2(rim,e.y-.085))-.035,.06); vec2 o=vec2(d*.8,1.);
 vec3 q=p-vec3(0,.082,0);
 vec3 a=q-vec3(-1.14,0,-.52); a.xz*=rot(.55); float b=length(a)-1.05; o=un(o,b>.15?vec2(b,2.):vec2(croi(a),2.));
 a=q-vec3(.18,0,-.72); o=un(o,donut(a));
 a=q-vec3(1.32,0,-.30); o=un(o,tart(a));
 a=q-vec3(.62,0,.72); a.xz*=rot(-.16); b=length(a)-.95; o=un(o,b>.15?vec2(b,14.):ecl(a));
 a=q-vec3(-.92,0,.78); b=length(a-vec3(.1,.3,0))-.95; if(b>.15) o=un(o,vec2(b,10.)); else { o=un(o,mac(a-vec3(-.28,0,.0),10.)); o=un(o,mac(a-vec3(.30,0,.08),11.)); vec3 t=a-vec3(.02,.292,.03); t.xy*=rot(.07); o=un(o,mac(t,12.)); }
 return o; }
void mat(float m,vec3 p,vec3 n,out vec3 a,out float g,out float ro){
 p.xz*=rot(uTurn); g=1.; ro=.25;
 if(m<1.5){ a=vec3(.86,.85,.83); ro=.04; }
 else if(m<2.5){ vec3 q=p-vec3(-1.14,.082,-.52); q.xz*=rot(.55); q.z+=.34; float t=abs(atan(q.x,q.z)/1.72),f=fract(t*4.4+.5); float br=smoothstep(.0,.55,q.y)*.42+.42*smoothstep(0.,.2,f)*(1.-f)+.34*(noise(vec3(t*46.,q.y*7.,q.z*5.))-.5)+.18*(noise(p*22.)-.5); a=mix(vec3(.62,.25,.055),vec3(.23,.055,.012),clamp(br,0.,1.)); g=.9; ro=.22; }
 else if(m<3.5){ float y=(p.y-.082); a=mix(vec3(.42,.14,.026),vec3(.78,.46,.19),smoothstep(.07,.0,abs(y-.20))); a*=.9+.2*noise(p*25.); g=.4; ro=.5; }
 else if(m<4.5){ a=vec3(.90,.34,.40); g=1.3; ro=.05; }
 else if(m<5.5){ vec3 q=floor(p*9.); float h=h3(q+.5); a=h<.3?vec3(.95,.93,.88):h<.55?vec3(.95,.62,.08):h<.8?vec3(.10,.42,.66):vec3(.25,.62,.30); g=.7; }
 else if(m<6.5){ a=mix(vec3(.56,.25,.07),vec3(.33,.12,.028),noise(p*11.)); g=.3; ro=.5; }
 else if(m<7.5){ a=vec3(.93,.72,.28); g=.8; ro=.2; }
 else if(m<8.5){ a=mix(vec3(.64,.03,.02),vec3(.52,.012,.015),noise(p*9.)); g=1.5; ro=.08; }
 else if(m<9.5){ a=vec3(.045,.06,.16)*(.7+.8*noise(p*8.)); g=.9; ro=.3; }
 else if(m<10.5){ a=vec3(.50,.64,.27); g=.4; ro=.5; }
 else if(m<11.5){ a=vec3(.86,.36,.42); g=.4; ro=.5; }
 else if(m<12.5){ a=vec3(.90,.68,.30); g=.4; ro=.5; }
 else if(m<13.5){ a=vec3(.94,.88,.78); g=.3; ro=.5; }
 else if(m<14.5){ a=mix(vec3(.52,.20,.05),vec3(.30,.09,.017),noise(p*vec3(7.,16.,16.))); g=.4; ro=.4; }
 else if(m<15.5){ a=vec3(.045,.014,.006); g=1.3; ro=.07; }
 else { a=vec3(.93,.86,.74); g=.6; ro=.3; }
}
