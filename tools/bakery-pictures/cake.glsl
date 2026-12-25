#define BOUND 2.05
#define STEP .72
// 1 stand 2 icing/cream 3 chocolate 4 inside 5 cherry 6 stem 7 strawberry 8 leaf
const float H=1.02, Y0=.62;
float wedge(vec3 p){ // distance to the missing slice: positive outside it
 float a=.46; vec2 q=p.xz*rot(-1.05); // slice opening
 q=vec2(q.y,q.x); return max(-(q.x)-.0, max(q.y*cos(a)-q.x*sin(a), -q.y*cos(a)-q.x*sin(a))); }
float drip(vec3 p){
 float r=length(p.xz),a=atan(p.z,p.x),d=cyl(p-vec3(0,Y0+H+.012,0),1.035,.036,.034);
 const float N=23.; float k=floor((a/6.28318+.5)*N),best=1e3;
 for(float i=-1.;i<=1.;i++){ float id=mod(k+i+N,N),an=((id+.5+.3*(h1(id)-.5))/N-.5)*6.28318; vec3 c=vec3(cos(an)*1.012,0,sin(an)*1.012);
  float len=.10+.40*h1(id+7.3),w=.05+.018*h1(id+3.1); float y=Y0+H;
  float q=cap(p,c+vec3(0,y,0),c+vec3(0,y-len,0),w*.8); q=smin(q,length((p-c-vec3(0,y-len,0))*vec3(1,.8,1))-w*1.05,.05); best=smin(best,q,.05); }
 return smin(d,best,.075); }
float rose(vec3 p,float s){ // piped cream
 p/=s; float r=length(p.xz),a=atan(p.z,p.x); float tw=a*6.+p.y*15.; float R=.205*(1.-smoothstep(0.,.36,p.y)*.93)*(1.+.17*sin(tw)); 
 float d=max(r-R,max(-p.y,p.y-.37)); return d*.55*s; }
float berry(vec3 p,float s,out float leaf){ p/=s; float d=ell(p-vec3(0,.16,0),vec3(.15,.185,.15)); d=smin(d,ell(p-vec3(0,.07,0),vec3(.155,.10,.155)),.08);
 float a=atan(p.z,p.x),y=p.y; vec2 g=vec2(a*3.2,y*22.); g.x+=mod(floor(g.y),2.)*.5; vec2 c=fract(g)-.5; d+=.010*(1.-smoothstep(.1,.34,length(c*vec2(.9,1.))))*step(.03,y); leaf=1e3; return d*s*.8; }
float side(vec3 p,float N){ float a=atan(p.z,p.x)/6.28318*N+.5; float f=fract(a); return length(p.xz)*sin(min(min(f,1.-f)/N*6.28318,1.5))+.02; } // never step across an unseen neighbour
vec2 map(vec3 p){
 p.xz*=rot(uTurn); float lim=1e3;
 // stand
 float r=length(p.xz); float d=cyl(p-vec3(0,Y0-.045,0),1.36,.032,.03); d=smin(d,abs(length(vec2(r-1.36,p.y-Y0+.02))-.0)-.036,.03);
 float neck=.11+.42*pow(clamp(1.-p.y/.52,0.,1.),3.2)+.16*pow(clamp((p.y-.35)/.22,0.,1.),2.); float nk=max(r-neck,max(p.y-Y0+.05,-p.y+.012))*.62; d=smin(d,nk,.04); 
 vec2 o=vec2(d,1.);
 float bx=cyl(p-vec3(0,Y0+H*.5+.25,0),1.12,H*.5+.45,.02); if(bx>.25) return un(o,vec2(bx-.1,2.));
 float w=wedge(p);
 vec3 c=p-vec3(0,Y0+H*.5,0); float body=cyl(c,1.-.0035*sin(p.y*46.)*smoothstep(.0,.3,.55-abs(c.y)),H*.5,.05);
 float ic=smax(body,-w,.012);
 float inn=max(cyl(c-vec3(0,-.03,0),.945,H*.5-.05,.02),-(w-.0)); // the cut face
 inn=max(cyl(c-vec3(0,-.02,0),.94,H*.5-.035,.01),-w+.0);
 bool cut=abs(w)<.02&&r<.945&&c.y<H*.5-.055;
 if(cut){ float y=(p.y-Y0)/H; float s=fract(y*4.); float isc=smoothstep(.06,.0,abs(s-.5)-.44); ic+=.012*(fbm(p*22.)-.4)*(1.-isc)-.006*isc; o=un(o,vec2(ic*.9,4.)); }
 else o=un(o,vec2(ic,2.));
 o=un(o,vec2(smax(drip(p),-w+.002,.02),3.));
 // border of cream at the foot
 { const float N=34.; if(p.y<Y0+.16) lim=min(lim,max(side(p,N),p.y-Y0-.115)); float a=atan(p.z,p.x),k=floor(a/6.28318*N+.5)/N*6.28318; vec3 q=p-vec3(cos(k)*1.03,Y0+.045,sin(k)*1.03); if(wedge(vec3(cos(k),0,sin(k)))>.03) o=un(o,vec2(ell(q,vec3(.105,.07,.105))*.9,2.)); }
 // crown
 float top=Y0+H+.045; { const float N=10.; float a=atan(p.z,p.x),id=floor(a/6.28318*N+.5),k=id/N*6.28318; id=mod(id+N,N); if(p.y>top-.1) lim=min(lim,side(p,N)); vec3 at=vec3(cos(k)*.76,top,sin(k)*.76);
  if(wedge(at)>.17){ vec3 q=p-at; o=un(o,vec2(rose(q,1.),2.)); 
   if(mod(id+20.,2.)<.5){ vec3 c0=q-vec3(0,.40,0); float ch=length(c0*vec3(1,1.06,1))-.128+.012*smoothstep(.07,.0,length(c0.xz))*step(0.,c0.y); o=un(o,vec2(ch,5.));
     vec3 s=c0-vec3(0,.1,0); s.x-=.35*s.y*s.y*(h1(id)>.5?1.:-1.); s.z+=.2*s.y*s.y; o=un(o,vec2(cap(s,vec3(0),vec3(0,.34,0),.0105)*.8,6.)); }
  } }
 // strawberries in the middle
 for(int i=0;i<6;i++){ float f=float(i); vec3 at=i<5?vec3(cos(f*1.2566+.4)*.27,top-.02,sin(f*1.2566+.4)*.27):vec3(0.,top+.16,0.); if(wedge(at)<.12) continue; vec3 q=p-at; 
  q.xz*=rot(f*2.1); q.xy*=rot(i<5?.28:.05); float lf; float b=berry(q,i<5?1.12:1.25,lf); o=un(o,vec2(b,7.)); }
 if(o.x>lim) o.x=lim; return o; }
void mat(float m,vec3 p,vec3 n,out vec3 a,out float g,out float ro){
 p.xz*=rot(uTurn); g=1.; ro=.25; 
 if(m<1.5){ a=vec3(.86,.85,.83); g=1.; ro=.04; }
 else if(m<2.5){ a=vec3(.93,.83,.68); g=.45; ro=.5; }
 else if(m<3.5){ a=vec3(.045,.014,.006); g=1.3; ro=.07; }
 else if(m<4.5){ float y=(p.y-Y0)/H+.004*sin(p.x*20.),s=fract(y*4.),l=floor(y*4.); float f=fbm(p*26.); 
   vec3 sp=mix(vec3(.60,.33,.11),vec3(.86,.60,.27),f*1.5); sp*=1.-.20*smoothstep(.45,.85,noise(p*52.)); a=sp; g=0.;
   float cr=smoothstep(.13,.10,s); if(cr>0.&&l>0.){ a=mix(a,vec3(.94,.85,.72),cr); g=.3; ro=.5; } float jam=smoothstep(.0,.02,s-.13)*smoothstep(.2,.17,s); if(l>0.) { a=mix(a,vec3(.50,.03,.04),jam); if(jam>.5){g=1.;ro=.15;} } }
 else if(m<5.5){ a=vec3(.42,.008,.018); g=1.7; ro=.03; }
 else if(m<6.5){ a=vec3(.23,.20,.05); g=.5; }
 else { float yy=p.y-(Y0+H+.045); a=mix(vec3(.62,.03,.02),vec3(.52,.012,.015),noise(p*9.)); vec2 g2=vec2(atan(p.z,p.x),0.); g=1.3; ro=.12; }
}
