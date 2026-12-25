vec3 env(vec3 d){
 vec3 c=mix(vec3(.55,.5,.47),vec3(.92,.93,.97),smoothstep(-.2,.9,d.y))*.62;
 c+=vec3(1.,.93,.82)*8.*smoothstep(.80,.93,dot(d,normalize(vec3(-.62,.72,.36))));   // window, left
 c+=vec3(1.,.96,.92)*1.7*smoothstep(.72,.95,dot(d,normalize(vec3(.85,.35,.5))));   // soft fill, right
 return c; }
vec3 nor(vec3 p){ vec3 n=vec3(0); for(int i=0;i<4;i++){ vec3 e=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.); n+=e*map(p+e*.0012).x; } return normalize(n); }
vec3 cosdir(vec3 n){ float a=6.28318*rnd(),z=2.*rnd()-1.,r=sqrt(max(0.,1.-z*z)); return normalize(n*1.0001+vec3(r*cos(a),r*sin(a),z)); }
void main(){
 vec2 fc=gl_FragCoord.xy; st=uint(fc.x); rnd(); st^=uint(fc.y)*2654435761u; rnd(); st^=uint(uSeed)*3266489917u+17u; rnd(); rnd();
 vec2 uv=((fc+vec2(rnd(),rnd())-.5)-.5*uRes)/uRes.y;
 vec3 f=normalize(uLook-uCam),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
 vec3 rd=normalize(f+uFov*(uv.x*r+uv.y*u)),ro=uCam,th=vec3(1),L=vec3(0); float al=0.,shA=0.,shB=0.; bool sh=false; vec3 e0=vec3(0);
 for(int b=0;b<5;b++){
  float t=.002; float m=-1.; vec2 h;
  float tg=rd.y<-1e-4?-ro.y/rd.y:1e5;
  float bb=dot(ro-uLook,rd),bc=dot(ro-uLook,ro-uLook)-BOUND*BOUND,disc=bb*bb-bc;
  float tmax=min(tg,disc>0.?-bb+sqrt(disc):0.); if(bc>0.&&disc>0.) t=max(t,-bb-sqrt(disc));
  if(tmax>0.) for(int i=0;i<240;i++){ h=map(ro+rd*t); if(h.x<.0006*(1.+.2*t)){ m=h.y; break; } t+=h.x*STEP; if(t>tmax) break; if(i==239) m=h.y; }
  if(m<0.){
   if(tg<1e4){ // table
    if(b==0){ sh=true; ro=ro+rd*tg+vec3(0,.002,0); rd=cosdir(vec3(0,1,0)); e0=env(rd); continue; }
    if(sh) break;
    th*=uGround; ro=ro+rd*tg+vec3(0,.002,0); rd=cosdir(vec3(0,1,0)); continue; }
   if(sh){ shA=dot(e0,vec3(.33)); } else if(b>0) L+=min(th*env(rd),vec3(7.)); break; }
  if(sh) break;
  if(b==0) al=1.;
  vec3 p=ro+rd*t,n=nor(p); vec3 alb; float gl,ro2; mat(m,p,n,alb,gl,ro2);
  float fr=gl*(.04+.96*pow(1.-max(0.,dot(-rd,n)),5.));
  ro=p+n*.003;
  if(rnd()<fr/(fr+.6)*1.6&&gl>0.){ float pr=min(1.,fr/(fr+.6)*1.6); th*=fr/pr; rd=normalize(reflect(rd,n)+ro2*(cosdir(n)-n)*.8); if(dot(rd,n)<0.) rd=reflect(rd,n); }
  else { float pr=1.-min(1.,fr/(fr+.6)*1.6)*step(1e-5,gl); th*=alb*(1.-fr)/max(pr,.05); rd=cosdir(n); }
 }
 shB=sh?dot(e0,vec3(.33)):0.;
 oCol=vec4(L,al); oAux=vec4(shA,shB,sh?1.:0.,1.);
}
