// Page-to-page transitions, as GLSL. Each entry: glsl defining `vec4 tr_<name>(vec2 u, float P)`.
// tA is the outgoing page, tB the incoming one; alpha 1 marks the hands (they may break the panel frame).
// Everything depends only on P, u and uTick, so a page can be scrubbed both ways. P 0 is exactly tA, P 1 exactly tB.
// Units: q = page position with the short side of the page 1 long and 0,0 in the middle; px() is one drawn pixel in q.
export const TR_DEFS = /* glsl */`
const vec3 T_INK=vec3(.05,.04,.08), T_WHITE=vec3(1.,.99,.96);
float t_m(){return min(uRes.x,uRes.y);}
float px(){return uPx/t_m();}
vec2 t_q(vec2 u){return (u-.5)*uRes/t_m();}
vec2 t_u(vec2 q){return q*t_m()/uRes+.5;}
vec4 t_a(vec2 q){return textureLod(tA,clamp(t_u(q),.001,.999),0.);}
vec4 t_b(vec2 q){return textureLod(tB,clamp(t_u(q),.001,.999),0.);}
float sat(float x){return clamp(x,0.,1.);}
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float eOut(float t){t=1.-sat(t);return 1.-t*t*t;}
float eBack(float t){t=sat(t)-1.;return 1.+t*t*(2.4*t+1.4);}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}      // turns a vector by +a
float cov(float d){return sat(.5-d*t_m()/1.3);}                        // 1 inside (d<0), one pixel soft
float lin(float d,float w){return cov(abs(d)-w*.5*px());}              // a line w drawn pixels wide where d=0
float smn(float a,float b,float k){float h=sat(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1.-h);}
float t_box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float dots(vec2 q,float a,float cell,float v){                        // halftone cover, v = tone 0..1
  if(v<.015) return 0.; cell*=px(); vec2 g=fract(rt(a)*q/cell)-.5; float r=sqrt(v)*.68; return smoothstep(r+.09,r-.09,length(g)); }
float fcv(float v){return sat(.5-v/max(fwidth(v),1e-6));}             // the same for any field, by its own slope
float t_lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
#define LP(n) (uType>0?n:0)  // a loop count the compiler cannot see: it keeps the loop, which compiles many times faster
bool ev(int i){return fract(float(i)*.5)<.25;}
vec4 t_end(vec2 u,float P,vec4 c){vec2 v=clamp(u,.001,.999);return P<=0.?textureLod(tA,v,0.):(P>=1.?textureLod(tB,v,0.):c);}
`
export const TR = {
  dots: { glsl: `vec4 tr_dots(vec2 u,float P){ vec4 a=texture(tA,u),b=texture(tB,u); vec2 p=u*uRes/(34.*uPx); p=mat2(.8,-.6,.6,.8)*p; float d=length(fract(p)-.5); float k=P*1.7-u.x*.7; float r=clamp(k,0.,1.)*.78; float m=smoothstep(r+.03,r-.03,d)*step(.001,k); return mix(a,b,m); }` },

  // the page is a comic page: white gutters cut it into six slanted cards, each card swings off one corner and falls
  gutters: { glsl: /* glsl */`
float gu_cell(int i,vec2 p,vec2 X,bool por,out vec2 c,out float top){ // distance to card i, <0 inside
  int r=por?(i<2?0:(i<4?1:2)):(i<3?0:1), k=por?i-r*2:i-r*3; float xl,xr,yb,yt; vec2 F=X+.0;
  if(por){ float y1=X.y*.30+p.x*.16, y2=-X.y*.34-p.x*.13; yt=r==0?F.y:(r==1?y1:y2); yb=r==0?y1:(r==1?y2:-F.y);
    float m=(r==0?.10:(r==1?-.13:.07))+p.y*(r==1?-.16:.13); xl=k==0?-F.x:m; xr=k==0?m:F.x;
    c=vec2(k==0?-.25:.25,r==0?X.y*.65:(r==1?0.:-X.y*.67)); top=r==0?F.y:(r==1?X.y*.30:-X.y*.34); }
  else { float y1=.03+p.x*(-.10); yt=r==0?F.y:y1; yb=r==0?y1:-F.y; float a=(r==0?-.40:-.24)*X.x, b=(r==0?.26:.42)*X.x, s=(r==0?.22:-.17);
    a+=s*p.y; b-=s*.7*p.y; xl=k==0?-F.x:(k==1?a:b); xr=k==0?a:(k==1?b:F.x);
    c=vec2(k==0?-.7*X.x:(k==1?0.:.7*X.x),r==0?.26:-.25); top=r==0?F.y:.03; }
  return max(max(xl-p.x,p.x-xr),max(yb-p.y,p.y-yt)); }
vec4 tr_gutters(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; bool por=uRes.y>uRes.x; float w=px(), op=ss(0.,.13,P), cl=ss(.80,1.,P), g=op*(1.-cl)*(por?15.:17.)*w, ru=min(g*.3,3.*w);
  const int od[6]=int[6](3,1,5,0,4,2);
  // the next world, already ruled into the same panels
  vec2 c; float tp, best=9., d; int bi=0; vec2 bc=vec2(0.);
  for(int i=0;i<LP(6);i++){ d=gu_cell(i,q,X,por,c,tp); if(d<best){best=d;bi=i;bc=c;} }
  float h=h11(float(bi)*7.3+2.), z=mix(1.,1.18+.3*h,1.-ss(.55,1.,P));
  vec4 B=t_b((q-bc*.6)/z+bc*.6); vec3 pg=paper(u*uRes); float inn=mix(1.,cov(best+g),sat(g/w));
  vec3 col=mix(pg,T_INK,cov(best+g-ru)); col=mix(col,B.rgb,inn); float al=B.a*inn*cl;
  // cards, last to fall first, so the early ones fall in front
  for(int k=LP(5);k>=0;k--){ int i=od[k]; float fk=float(k), r1=h11(float(i)*3.7+1.), r2=h11(float(i)*9.1+4.), st=.10+fk*.105, t=sat((P-st)/(.40-.10*r1)); if(t>=1.) continue;
    float sg=r1>.5?1.:-1.; gu_cell(i,vec2(0.),X,por,c,tp); vec2 piv=vec2(c.x+sg*(por?.16:.22)*(X.x/ .8),tp-.03);
    float sw=sin(min(t*3.2,1.57))*.17, fl=max(t-.26,0.)/.74, a=-sg*(sw+fl*fl*(.5+.9*r2)+op*.006), s=1.+.45*fl*fl; 
    vec2 of=vec2(-sg*.16*fl,-(X.y*2.+1.0)*fl*fl*1.12+.03*sin(min(t*6.,3.14)));
    vec2 p=rt(-a)*(q-piv-of)/s+piv; d=gu_cell(i,p,X,por,c,tp); float lift=.012*op+.05*fl; 
    if(d>.6) continue;
    if(t>0.){ vec2 ps=rt(-a)*(q-vec2(lift*.7,-lift)-piv-of)/s+piv; vec2 cc; float ds=gu_cell(i,ps,X,por,cc,tp); col=mix(col,T_INK,dots(q,.5,6.,.62*(1.-smoothstep(-.02,.03+lift,ds)))*cov(-d)); }
    if(fl>0.&&P<.93){ // speed strokes left behind in the air
      float cw=26.*w, id=floor(p.x/cw), hh=h21(vec2(id,float(i))), tt=d/((.10+.42*hh)*min(fl*3.,1.)*(1.-ss(.8,.92,P))+.0001), ld=abs(p.x-(id+.5)*cw)-(1.-tt)*5.*w*hh;
      float on=step(.42,hh)*step(abs(p.x-c.x),por?.2:.26)*step(c.y,p.y)*step(0.,d)*step(tt,1.); col=mix(col,T_WHITE,on*cov(ld-2.*w)); col=mix(col,T_INK,on*cov(ld)); }
    vec4 A=t_a(p); float cut=d+g*.42*(1.+fl), im=d+g*(1.+.1*fl); vec3 cd=mix(pg,T_INK,cov(im-ru)); cd=mix(cd,A.rgb,cov(im));
    float grey=dots(q,.5,6.,.5*fl*sat(.5+(p.y-c.y)*sg)); cd=mix(cd,T_INK,grey*.8);
    float ol=ru*.8*op; float m=cov(cut-ol); if(t<=0.) m=max(m,step(d,0.)*(1.-sat(op*30.))); cd=mix(cd,T_INK,cov(-cut)*step(.0001,op)); if(t<=0.) { cd=mix(A.rgb,cd,sat(op*30.)); }
    col=mix(col,cd,m); al=mix(al,A.a*cov(im)*(1.-sat(t*20.)),m); }
  return t_end(u,P,vec4(col,al)); }` },

  // a real page turn: flat page, half cylinder, then the printed back lying over it
  curl: { glsl: /* glsl */`
vec4 tr_curl(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; float w=px(), e=mix(P,P*P*(3.-2.*P),.3); e=mix(e,sqrt(P),.22*(1.-P));
  float an=mix(-.78,-.10,ss(0.,.75,P)); vec2 ex=vec2(cos(an),sin(an)), ey=vec2(-ex.y,ex.x);
  float X1=X.x*abs(ex.x)+X.y*abs(ex.y), t=dot(q,ey), r=(.05+.13*ss(0.,.45,P))*(1.+.28*t/ (X1+.2)), c=mix(X1,-X1-.27,e), x=dot(q,ex)-c, L=3.14159*r;
  vec3 pg=paper(u*uRes); vec4 B=t_b(q); vec3 col; float al;
  // where the back flap of this pixel comes from on the sheet
  bool roll=x>0.&&x<r; float th=roll?3.14159-asin(x/r):3.14159, s2=x<=0.?c+L-x:c+r*th; vec2 q2=ex*s2+ey*t; float b2=t_box(q2,X);
  float sf=ss(0.,.06,P)*(1.-ss(.93,1.,P));
  if(x>=r){ // next page, in the shadow of the roll
    float sx=(x-r)/(.05+r*.9), v=.62*(1.-sat(sx))*(1.-sat(sx))*sf; col=mix(B.rgb,T_INK,dots(q,.5,6.5,v)); al=B.a*step(v,.05);
  } else {
    float s1=roll?c+r*asin(x/r):x+c; vec2 q1=ex*s1+ey*t; float b1=t_box(q1,X); vec4 A=t_a(q1);
    if(b1>0.&&roll){ col=B.rgb; al=0.; col=mix(col,T_INK,dots(q,.5,6.5,.62*sf)); }
    else { col=A.rgb; al=A.a*step(x,-.06); float v=roll?ss(.15,1.,x/r)*.8:0.; if(!roll||b2>0.) v=max(v,.72*sf*(1.-smoothstep(0.,.045+r*.55,b2))); col=mix(col,T_INK,dots(q,.5,6.5,v)); }
  }
  if(x<r){ // the back of the sheet: cream stock, the front ghosting through in blue
    vec4 G=t_a(q2); float gl=t_lum(G.rgb); vec3 bk=mix(vec3(.97,.925,.80),vec3(.985,.965,.89),vn(q2*60.)); 
    float dt=dots(q2,.26,7.,sat(.78-gl)*.62); bk=mix(bk,vec3(.36,.62,.78),dt*.75); 
    float ed=sat((abs(gl-t_lum(t_a(q2+vec2(1.6*w,1.6*w)).rgb)))*2.2); bk=mix(bk,vec3(.20,.28,.48),ed*.55);
    float rr=x/r, sh=x>0.?ss(.35,1.,rr)*.75:ss(-1.6,-.15,rr)*(1.-ss(-.15,.35,rr))*.0; bk=mix(bk,vec3(.17,.12,.30),dots(q,.5,6.5,sh)); 
    float hl=x>-r*1.2&&x<r*.4?cov(abs(rr+.05+.03*sin(t*30.))-.07*(.6+.4*sin(t*9.))):0.; bk=mix(bk,T_WHITE,hl*.9);
    // printed margin and page edge: two sheets of thickness
    float ln=cov(b2)*sf; float mg=cov(-(b2+15.*w)); bk=mix(bk,vec3(.985,.965,.89),mg*.0); bk=mix(bk,vec3(.20,.28,.48),lin(b2+16.*w,1.6)*.6);
    vec3 th2=mix(T_WHITE,T_INK,lin(b2-3.2*w,1.2)); float o=cov(b2-7.5*w)*sat(sf*8.); vec3 e3=mix(th2,T_INK,cov(-(b2-5.6*w))); e3=mix(e3,bk,cov(b2)); e3=mix(e3,T_INK,lin(b2,2.4)); 
    col=mix(col,e3,o); al*=1.-o; col=mix(col,T_INK,lin(x-r+1.2*w,3.)*cov(b2-7.*w)*sat(sf*8.));
  }
  return t_end(u,P,vec4(col,al)); }` },

  // black ink is poured down the page, then swiped off with a blade
  flood: { glsl: /* glsl */`
float fl_ink(vec2 q,vec2 X,float P){ // <0 in the ink
  float k=ss(0.,.50,P)*.35+.65*sat(P/.5); float L=mix(X.y+.10,-X.y-.22,k*k*.8+.2*k); 
  float d=q.y>-9.?-(q.y-L-.05*sin(q.x*5.+1.)-.03*sin(q.x*13.+P*6.)):0.; d=-d; d=-(q.y-L-.05*sin(q.x*5.+1.)-.03*sin(q.x*13.+P*6.));
  for(int l=0;l<LP(2);l++){ float W=l==0?.082:.215, i0=floor(q.x/W); for(int j=-1;j<=LP(1);j++){ float id=i0+float(j); vec2 h=h22(vec2(id,float(l)*31.+3.)); float h3=h11(id*1.7+float(l)*13.);
    float rr=W*(.12+.17*h.y), cx=(id+.5+(h.x-.5)*.5)*W+.006*sin(q.y*9.+id*4.), len=(.10+.62*h3*h3)*ss(.0,.22,P)*(.6+1.6*h.y), hy=L-len; // fat drips run furthest
    vec2 p=vec2(q.x-cx,q.y-hy); float nk=rr*(.52+.35*ss(.0,.35,p.y)); float bulb=length(vec2(p.x,p.y*(p.y>0.?.55:1.)))-rr; float neck=p.y>0.?abs(p.x)-nk:9.; d=smn(d,smn(bulb,neck,rr*.5),.035*(l==0?1.:1.6)); } }
  return d; }
float fl_splat(vec2 q,vec2 X,float P){ float d=9.; for(int i=0;i<LP(6);i++){ vec2 h=h22(vec2(float(i)*3.1+1.,7.)); float h3=h11(float(i)*5.7+.3), t=(P-.035-float(i)*.045)/.07; if(t<=0.) continue; vec2 c=vec2((fract(float(i)*.618+.17)*2.-1.)*X.x*.88,mix(X.y*.75,-X.y*.75,h.y)); vec2 p=q-c; float a=atan(p.y,p.x), l=length(p), R=(.035+.075*h3)*eBack(t);
      float n=pow(.5+.5*sin(a*7.+h.x*9.+1.4*sin(a*2.+h3*17.)),2.5)*(.35+.65*h11(floor(a*1.11)+h3*9.)); float e=l-R*(.82+.50*n); d=min(d,e*.75);
      for(int j=0;j<LP(3);j++){ float b=h.x*6.28+float(j)*2.2; vec2 o=vec2(cos(b),sin(b))*R*(1.9+.7*h11(float(i*3+j))); d=min(d,length(p-o)-R*(.10+.13*h11(float(i*3+j)+9.))); }
      if(p.y<0.) d=smn(d,max(abs(p.x)-R*.16,-(p.y+.45*(P-.035-float(i)*.045))),.02); }
  return d; }
vec4 tr_flood(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; float w=px(); vec4 A=t_a(q),B=t_b(q); vec3 col=A.rgb; float al=A.a;
  float d=9.; if(P<.62){ d=fl_ink(q,X,P); d=smn(d,fl_splat(q,X,P),.02); } else d=-1.;
  // blade strokes, each from the other side
  float an=.20, V=X.x*sin(an)+X.y*cos(an), S=X.x*cos(an)+X.y*sin(an); vec2 r=rt(-an)*q; bool por=uRes.y>uRes.x; float N=por?5.:4., bw=2.*V/N; float clear=9., ridge=9., rs=0., open=0.;
  for(int j=0;j<LP(5);j++){ if(float(j)>=N) break; float fj=float(j), sg=mod(fj,2.)<.5?1.:-1., t=(P-.41-fj*(por?.075:.095))/.27; if(t<=0.) continue; float v=r.y-(V-(fj+.5)*bw), s=r.x*sg, ft=mix(-S-.06,S+.16,sat(t)*(1.6-.6*sat(t))); 
    float lip=.022*vn(vec2(v*22.,fj))+.012*sin(v*40.+fj)-.10*v*v/(bw*bw); float fr=s-ft-lip; float ev=abs(v)-bw*.56-.010*(vn(vec2(s*9.,fj*7.))-.5)*2.; float age=sat((ft-s)*.55+(t-.7)*1.2);
    float bn=vn(vec2(v*95.,s*1.3+fj*9.))*.62+vn(vec2(v*31.,s*.7+fj*3.))*.38; float th=mix(.60,1.02,sat(age*1.15)); float stk=(bn-th)*.03; if(stk>-.001) stk=max(stk,.002); // left over streaks
    float c=max(max(ev,fr),stk); clear=min(clear,c); float rd=max(abs(v)-bw*.60,max(fr-.035-.02*vn(vec2(v*14.,P*20.)),-fr)); if(rd<ridge){ridge=rd;rs=fr;} }
  float ink=max(d,-clear); if(ridge<ink&&P>.41) ink=min(ink,ridge); 
  float cb=cov(clear); col=mix(col,B.rgb,cb); al=mix(al,B.a*step(.97,P),cb);
  // wet black
  float iv=ink; vec2 n=vec2(dFdx(iv),dFdy(iv)); n/=max(length(n),1e-5); float li=dot(n,normalize(vec2(-.55,.83))), dp=-ink;
  vec3 k=T_INK; float fw=vn(vec2(q.x*7.+.6*sin(q.y*3.),q.y*1.1+P*7.)), fz=vn(vec2(q.x*23.,q.y*2.3+P*9.)); 
  float gl=abs(fw-.5)-.085-.05*fz; k=mix(k,vec3(.12,.14,.34),fcv(gl)); k=mix(k,vec3(.30,.36,.72),fcv(abs(fw-.5+.05)-.040*sat(fz*1.8-.3))); k=mix(k,T_WHITE,fcv(abs(fw-.5+.055)-.020*sat(fz*4.-2.1))); k=mix(k,vec3(.30,.36,.72),fcv(abs(fw-.27)-.02*sat(fz*4.-1.7))); 
  k=mix(k,vec3(.16,.19,.44),ss(.05,.35,li)*cov(abs(dp-9.*w)-5.*w)); k=mix(k,T_WHITE,cov(abs(dp-8.*w)-(2.6*w)*sat((li-.55)*4.))*step(.56,li)); 
  if(ridge<.0){ k=mix(k,vec3(.20,.23,.52),cov(abs(rs-.022)-.008)); k=mix(k,T_WHITE,cov(abs(rs-.024)-.0028*step(.35,vn(vec2(r.y*17.,3.))))); }
  col=mix(col,T_WHITE,cov(ink-2.4*w)); float m=cov(ink); col=mix(col,k,m); al*=1.-cov(ink-2.4*w);
  return t_end(u,P,vec4(col,al)); }` },

  // ripped from the top by hand; both halves pull apart and roll back
  tear: { glsl: /* glsl */`
float te_e(float y){ float t=y*3.1+.4; float z=abs(fract(t)-.5)*2.-.5, z2=abs(fract(y*8.3+.2)-.5)*2.-.5; return -.10*y+.050*z*(.6+.8*vn(vec2(y*2.,4.)))+.022*z2*vn(vec2(y*5.,1.))+.020*(vn(vec2(y*21.,2.))-.5); }
float te_s(float y){ return -.10*y+.022*sin(y*5.+1.); }
vec4 tr_tear(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; float w=px(); vec3 pg=paper(u*uRes); float T=P/.46, yt=mix(X.y+.02,-X.y-.35,T*(.75+.25*T)); // tip of the rip
  float o=max(q.y-yt,0.), go=sat((P-.38)/.60), wd=.17*o*o/(o+.12)*(1.+.8*go)+go*go*go*(X.x+.14), rl=.10*go;
  vec4 B=t_b(q); vec3 col=B.rgb; float al=0., nearest=9.; 
  col=mix(col,T_INK,0.);
  for(int i=0;i<LP(2);i++){ float sd=i==0?-1.:1.; vec2 s=q; s.x-=sd*wd; s=rt(sd*rl)*(s-vec2(0.,-X.y))+vec2(0.,-X.y); 
    float ej=te_e(s.y), es=te_s(s.y), x=sd*(s.x-ej), xs=sd*(s.x-es); float lk=sat(wd*9.); 
    float L=min(wd*.55,.17)*(.55+.75*vn(vec2(s.y*2.6,sd*3.+9.)))*ss(.12,.42,P)-.055*(1.-ss(.02,.09,wd)); // how much edge has rolled over
    bool rolled=L>-.04; float front=rolled?max(-x,L-xs):-x; // <0 on the sheet
    front-=3.*w*(1.-sat(wd*300.)); 
    vec4 A=t_a(s); vec3 c=A.rgb; float ed=t_box(s,X); front=max(front,ed); 
    float cw=(i==0?.006:.017)*(.5+1.1*vn(vec2(s.y*19.,sd)))+.010*vn(vec2(s.y*70.,sd*5.)); cw*=lk; float fb=.006*(vn(vec2(s.y*230.,x*40.))-.5)*lk; // white core, hairy
    float core=cov(x-cw+fb)*step(.001,lk); vec3 wh=mix(T_WHITE,vec3(.80,.78,.76),cov((abs(vn(vec2(s.y*150.+x*60.,x*60.))-.5)-.05)*.02)*.8); c=mix(c,T_INK,lin(x-cw+fb,1.6)*lk*.85); c=mix(c,wh,core);
    float over=0.; if(rolled){ float mx=2.*L-xs; float bx=es+sd*mx, sx=sd*(bx-ej); // the rolled part, seen from behind
      float shw=(1.-smoothstep(-.01,.035+L*.3,-sx))*step(0.,xs-L); c=mix(c,T_INK,dots(q,.5,6.5,.62*shw*lk)); 
      over=cov(-sx)*cov(L-xs); if(over>0.){ vec4 G=t_a(vec2(bx,s.y)); vec3 bk=mix(vec3(.97,.925,.80),vec3(.985,.965,.89),vn(s*50.)); bk=mix(bk,vec3(.36,.62,.78),dots(vec2(bx,s.y),.26,7.,sat(.8-t_lum(G.rgb))*.5)*.7); 
        float rr=(xs-L)/max(L,.01); bk=mix(bk,vec3(.17,.12,.30),dots(q,.5,6.5,.6*(1.-ss(0.,.55,rr)))); bk=mix(bk,wh,cov(sx-cw*1.1-.006)); bk=mix(bk,T_INK,lin(sx-cw*1.1-.006,1.4)*.8); c=mix(c,bk,over); c=mix(c,T_INK,lin(sx,2.2)); } }
    float sh=.60*(1.-smoothstep(0.,.05+.05*go,front+.0))*lk; col=mix(col,T_INK,dots(q-vec2(.0),.5,6.5,sh)*cov(-front)); 
    float m=cov(front); col=mix(col,c,m); al=mix(al,A.a*(1.-over)*step(cw,x)*(1.-ss(.45,.55,P)),m); col=mix(col,T_INK,lin(front,3.)*lk*step(ed,front+.0001)); if(lk<=0.&&m>.999) break; }
  // pull ticks round the tip
  if(T<1.08){ vec2 p=q-vec2(te_e(yt),yt); float a=atan(p.x,-p.y), l=length(p), k=floor(a/.42+.5); float da=abs(a-k*.42)*l; float r0=.035+.02*h11(k+floor(uTick/2.)), r1=r0+.05+.06*h11(k*3.+floor(uTick/2.)); float ww=(1.-(l-r0)/(r1-r0))*4.*w; if(l>r0&&l<r1&&abs(k)<4.5){ col=mix(col,T_WHITE,cov(da-ww-2.*w)); col=mix(col,T_INK,cov(da-ww)); } }
  return t_end(u,P,vec4(col,al)); }` },

  // anime cut-in: wedge slices of the next world slam in from alternate sides, then one impact frame
  cutin: { glsl: /* glsl */`
vec4 tr_cutin(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; bool por=uRes.y>uRes.x; float w=px(), an=por?.42:.30; vec2 r=rt(-an)*q; float S=X.x*cos(an)+X.y*sin(an), V=X.x*sin(an)+X.y*cos(an), bh=2.*V/5.; float fr=floor(uTick/2.);
  // the old page freezes and turns to speed lines
  float k0=ss(.03,.30,P); vec4 A=t_a(q); vec3 col=A.rgb; float al=A.a; vec4 B=t_b(q);
  { float cw=.030, id=floor(r.y/cw), h=h21(vec2(id,3.+fr*step(.5,h11(id)))), h2=h11(id*3.3+1.); float sd=h2>.5?1.:-1.; float tp=mix(-.1,1.7*h+.35,k0)*S; float x=S+r.x*sd; // distance from the edge the line starts at
    float ww=(1.-x/max(tp,.001))*cw*.46*(.35+h); float ld=abs(r.y-(id+.5)*cw)-ww; if(tp>0.&&x<tp){ col=mix(col,h11(id*9.1)>.62?T_WHITE:T_INK,cov(ld)); al*=1.-cov(ld); } }
  const int od[5]=int[5](2,0,4,1,3); float shake=0.;
  for(int k=0;k<LP(5);k++){ int j=od[k]; float fj=float(j), st=.09+float(k)*.095, t=sat((P-st)/.17); if(t<=0.) continue; float sg=ev(k)?1.:-1.; float e=eBack(t), of=-sg*(1.-e)*(2.3*S+.2), cl=ss(.74,.97,P);
    float tl=(fj-2.)*.05*(1.-cl), v=r.y-tl*r.x*.6, y0=-V+fj*bh, y1=y0+bh; if(j==0) y0-=1.; if(j==4) y1+=1.; float sx=(r.x-of)*sg; // sx grows toward the leading tip
    float ov=.020*(1.-cl), d=max(y0-ov-v,v-y1-ov); float tip=sx-(S+.12)+abs(v-(y0+y1)*.5)*1.1; if(t<1.||e>1.) d=max(d,tip); d=max(d,-sx-S*1.02-.35);
    float bw=(1.-cl); // white and ink borders, and a colour slab just behind
    float slab=max(max(y0-ov-.018*bw-v,v-y1-ov-.018*bw),max(sx-(S+.17)+abs(v-(y0+y1)*.5)*1.1,-sx-S-.4)); vec3 sc=ev(k)?vec3(1.,.80,.08):vec3(.95,.16,.30);
    col=mix(col,T_INK,cov(slab-3.*w)*step(.001,bw)); col=mix(col,sc,cov(slab)*step(.001,bw));
    float z=1.+.16*(1.-ss(st+.12,.98,P)); vec2 bq=q-rt(an)*vec2(of,0.); vec3 c;
    if(t<.8){ c=vec3(0.); float bl=.09*(1.-t); for(int n=0;n<LP(4);n++) c+=t_b((bq+rt(an)*vec2(bl*(float(n)-1.5),0.))/z).rgb*.25; } else c=t_b(bq/z).rgb;
    float me=cov(d+9.*w*bw); vec3 cd=mix(T_INK,T_WHITE,cov(d+3.5*w*bw)); cd=mix(cd,T_INK,cov(d+6.8*w*bw)); cd=mix(cd,c,me);
    // speed lines riding the slice
    float sp=1.-ss(.55,1.,(P-st)/.34); float cw=bh/9., id=floor(v/cw), h=h21(vec2(id,fj*7.+fr)); float ln=(.2+1.5*h)*S*sp, xx=sx+S; float ld=abs(v-(id+.5)*cw)-(1.-xx/max(ln,.001))*cw*.40*h; if(h>.35&&xx<ln&&xx>-9.) cd=mix(cd,h11(id+fj)>.45?T_WHITE:T_INK,cov(ld)*me);
    float m=cov(d); col=mix(col,cd,m*step(.0001,1.)); al=mix(al,B.a*cl*me,m); }
  // impact: ink and paper only, with a burst
  float im=step(.672,P)*step(P,.735), bu=sat((P-.655)/.05)*(1.-ss(.76,.93,P)); 
  if(bu>0.){ vec2 c=q-t_q(uC); float a=atan(c.y,c.x), l=length(c), N=46., id=floor(a/6.2832*N), h=h21(vec2(id,fr+5.)), da=abs(fract(a/6.2832*N)-.5)*6.2832/N*l; float R=length(X); float r0=mix(1.15,.26,bu)*R*(.75+.6*h); float ld=da-(l-r0)*.075*(.5+h);
    if(im>.5){ float g=t_lum(col); float hot=step(.46,g+.10*(vn(q*40.)-.5)); vec3 rd=vec3(.93,.07,.16); col=mix(T_INK,T_WHITE,hot); float ring=l-R*(.34+.06*vn(vec2(a*7.,fr))); col=mix(col,mix(rd,T_INK,1.-hot),cov(-ring)*.9999); al=0.; }
    if(l>r0){ col=mix(col,im>.5?T_WHITE:T_INK,cov(ld-2.*w)); col=mix(col,im>.5?T_INK:T_WHITE,cov(ld)); al*=1.-cov(ld); } }
  return t_end(u,P,vec4(col,al)); }` },

  // watercolour: drops of the next world bloom on wet paper
  bleed: { glsl: /* glsl */`
vec4 tr_bleed(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; float w=px(); vec3 pg=paper(u*uRes); 
  float n1=vn(q*5.+3.), n2=vn(q*13.+9.), n3=vn(q*37.); float cr=(n1-.5)*.16+(n2-.5)*.07+(n3-.5)*.022; // crinkled wet edge
  float d=9., d2=9., wet=0., pool=0., back=0.; vec3 tint=vec3(0.); float ts=0., spa=9.;
  for(int i=0;i<LP(8);i++){ float f=float(i); vec2 h=h22(vec2(f*2.7+.6,3.)); vec2 c=vec2(fract(f*.618+.12)*2.-1.,fract(f*.382+.31)*2.-1.)*X*vec2(.86,.80)+(h-.5)*.12; float st=f*.050, t=(P-st)/(.90-st); if(t<=0.) continue;
    float R=(1.-pow(1.-sat(t),2.2))*(.60+.22*h.x)*max(1.,(X.x+X.y)*.74)+.03*sat(t*20.); float l=length((q-c)*vec2(1.,1.+.2*h.y)), di=l-R+cr*(.35+.65*sat(R*3.)); if(di<d){d2=d;d=di;} else d2=min(d2,di);
    float in_=sat(-di/.012); int i4=i<4?i:i-4; vec3 pc=i4==0?vec3(.42,.63,.90):(i4==1?vec3(.97,.56,.55):(i4==2?vec3(1.,.83,.40):vec3(.42,.80,.72))); float ww=in_*(1.-sat(-di/(.10+R*.9))*.75); tint=mix(tint,pc,ts<=0.?1.:in_*.75); ts=max(ts,ww); 
    float dn=min(di,0.); pool+=step(di,0.)*(exp(dn/.0045)*.75+exp(dn/.028)*.40); // pigment carried out to the rim
    float br=l-R*(.50+.12*h.y)+(n2-.5)*.17+(n3-.5)*.07; if(ev(i)){ float bn=min(br,0.); back+=step(br,0.)*(exp(bn/.004)*.7+exp(bn/.03)*.3)*step(di,0.); wet=max(wet,step(br,0.)*step(di,0.)*(1.-sat(-br/.16))); } }
  // spatter thrown round each drop
  { vec2 g=q/.052, id=floor(g); vec2 h=h22(id+7.); float hh=h21(id*1.3+2.); float r=length((fract(g)-.5-(h-.5)*.5))*.052-.014*hh*hh; spa=(hh>.55&&d>.012&&d<.17*h.x+.03&&P>.02)?r:9.; }
  float fin=ss(.72,1.,P), early=1.-ss(.25,.85,P);
  // old page: water runs ahead of the paint and lifts it to bare paper
  float gap=.015+.085*ss(0.,.35,P)+.05*n1; vec4 A=t_a(q+vec2(n1-.5,n2-.5)*.05*exp(-max(d-gap,0.)/.05)*ss(0.,.1,P)); float lift=1.-smoothstep(gap*.55,gap*1.05,d+.05*(n3-.5)); lift*=ss(0.,.04,P); 
  float dry=exp(-abs(d-gap*1.08)/.007)*.55*ss(.0,.08,P)*step(gap,d); vec3 a=mix(A.rgb,pg,sat(lift)*.97); a*=1.-vec3(.55,.42,.22)*dry; a=mix(a,mix(pg,a,.82+.18*n3),ss(.05,.4,P)*.5); vec3 col=a; float al=A.a*step(gap*1.6,d);
  // the wash: soft wet samples, thin colour, hard rim
  float bl=.020*(1.-ss(.30,.88,P)); vec2 j=vec2(n2-.5,n3-.5)*bl*.5; vec3 b=t_b(q+j).rgb*.36; for(int i=0;i<LP(4);i++){ float a4=float(i)*1.5708+.6; b+=t_b(q+j+vec2(cos(a4),sin(a4))*bl).rgb*.16; } 
  vec4 B=t_b(q); vec3 tc=ts>0.?tint:vec3(1.); float thin=mix(.36,1.,ss(.30,.86,P)); vec3 wash=mix(vec3(1.),b,thin); vec3 stain=mix(vec3(1.),tc,sat(ts*1.6)*early); wash=wash*stain+stain*.06*early; wash*=pg; 
  wash=mix(wash,mix(pg,wash,.55),wet*early); float gr=vn(q/w*.55)*.6+vn(q/w*.23)*.4; wash*=1.-(gr-.45)*.34*(1.-fin); 
  vec3 pig=tc*tc*mix(vec3(1.),vec3(.45,.45,.70),.6); float pk=sat(pool+back*.8)*(1.-fin); wash*=mix(vec3(1.),pig,pk); wash=mix(wash,B.rgb,fin);
  float m=sat(.5-d/(.0035+.004*n3)); { float s=cov(spa); vec3 dc=pg*mix(vec3(.55,.70,.92),vec3(.20,.32,.66),exp(min(spa,0.)/.004)); col=mix(col,dc,s*(1.-fin)); al*=1.-s; } col=mix(col,wash,m); al=mix(al,B.a*step(.9,P),m);
  return t_end(u,P,vec4(col,al)); }` },

  // you hit the sea: a woodblock wave slaps up over the page, then you are under it and it clears
  splash: { glsl: /* glsl */`
float sp_w(vec2 q,vec2 X,float L,float P){ // <0 in the water
  float x=q.x; float cx=-X.x*.42, up=ss(.0,.25,P); float hump=(.30*exp(-pow((x-cx+.30)/.36,2.))+.13*exp(-pow((x-X.x*.95)/.30,2.)))*up; 
  float d=(q.y-L-hump-.028*sin(x*7.+P*14.)-.012*sin(x*17.-P*20.))*.78; vec2 c=vec2(cx,L+.13*up); float R=.30*up+.001; 
  float cres=max(length(q-c)-R,R*.80-length(q-c-vec2(R*.40,-R*.20))); cres=max(cres,-(q.x-c.x+R*1.2)); d=smn(d,cres,.03);
  vec2 c2=vec2(X.x*.62,L-.02); float R2=.17*up+.001; float cr2=max(length(q-c2)-R2,R2*.78-length(q-c2-vec2(R2*.42,-R2*.18))); return smn(d,cr2,.025); }
vec4 tr_splash(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; float w=px(); const vec3 DEEP=vec3(.05,.13,.30), PRU=vec3(.10,.27,.50), MID=vec3(.36,.60,.74), PALE=vec3(.80,.90,.88), FOAM=vec3(.99,.98,.93); vec3 OL=vec3(.04,.08,.20);
  float T=P/.62, L=mix(-X.y-.34,X.y+.95,T*(.50+.50*T)); // the waterline
  float d=sp_w(q,X,L,P); vec4 A=t_a(q); vec3 col=A.rgb; float al=A.a;
  // under the surface: next world, bent and tinted
  float dep=-d, clr=ss(.58,.99,P), thick=.40*(1.-ss(.50,.80,P)); vec2 rf=vec2(sin(q.y*17.+P*24.+sin(q.x*7.)),cos(q.x*13.-P*19.+sin(q.y*9.)))*.013*(1.-clr); vec4 B=t_b(q+rf); vec3 b=B.rgb; b=mix(b,b*vec3(.42,.72,.90)+vec3(.0,.05,.10),(1.-clr)*.85*(1.-B.a));
  
  // body of the wave: printed stripes that follow its shape
  float wob=.016*sin(q.x*11.+q.y*5.)+.010*sin(q.x*27.); float s=(dep+wob)/.062; float fs=fract(s), wd=.30+.35*sat(dep/.4); vec3 body=PRU; body=mix(body,MID,fcv(abs(fs-.5)-.5*(1.-wd)*.95)); body=mix(body,PALE,fcv(abs(fs-.5)-.13*(1.-sat(dep/.34)))); body=mix(body,DEEP,fcv(abs(fs-.99)-.05)); 
  float lace=thick+.05*sin(q.x*9.+P*9.)+.10*(vn(q*7.+P*3.)-.5); float in2=dep-lace; // the wave thins to clear water
  vec3 wat; 
  float net=0.; { vec2 g=q*9.+vec2(sin(q.y*6.+P*4.),P*7.+sin(q.x*5.))*.6; vec2 id=floor(g), f=fract(g); float a1=9.,a2=9.; for(int y=-1;y<=LP(1);y++)for(int x=-1;x<=LP(1);x++){ vec2 o=vec2(x,y); float l=length(o+h22(id+o)*.8+.1-f); if(l<a1){a2=a1;a1=l;} else a2=min(a2,l); } net=a2-a1; b=mix(b,mix(b,vec3(.75,.93,.95),.42),fcv(net-.07*(1.-clr))*step(clr,.98)); }
  wat=mix(body,b,fcv(-in2)); wat=mix(wat,OL,fcv(abs(in2)-.0022));
  float band=sat(1.-abs(in2-.06)/.20)*(1.-ss(.60,.86,P)); float nw=.16*band; wat=mix(wat,OL,fcv(net-nw-.035)*step(.03,band)); wat=mix(wat,FOAM,fcv(net-nw)*step(.03,band)); 
  col=mix(col,OL,cov(d-1.6*w)); al*=1.-cov(d-1.6*w); col=mix(col,wat,cov(d)); al=mix(al,B.a*clr*step(.97,P),cov(d));
  // foam: scalloped beads and hooked claws set along the crest
  float fo=9., ho=9., fin=9.; if(P<.66) for(int l=0;l<LP(2);l++){ float W=l==0?.074:.036; vec2 g=q/W+float(l)*13., id=floor(g); for(int y=-1;y<=LP(1);y++)for(int x=-1;x<=LP(1);x++){ vec2 o=id+vec2(x,y); vec2 h=h22(o); vec2 c=(o+.2+.6*h-float(l)*13.)*W; float e=sp_w(c,X,L,P); 
      if(l==0){ if(e<.012&&e>-.085){ float r=W*(.42+.42*h.x)*(1.-.55*sat(-e/.085)); fo=min(fo,length(q-c)-r); if(h.y>.45){ vec2 p=q-c-vec2(.6,-.1)*r; float cl=max(length(p)-r*1.05,r*.86-length(p-vec2(.36,-.42)*r)); fo=min(fo,cl); } } }
      else if(e>-.02&&e<.10*h.x*(1.-ss(.45,.62,P))+.004){ float r=W*(.14+.34*h.y)*(1.-sat(e/.10)*.6); fin=min(fin,length(q-c)-r); } } }
  float f=min(fo,fin); col=mix(col,OL,cov(f-3.2*w)); al*=1.-cov(f-3.2*w); col=mix(col,FOAM,cov(f)); col=mix(col,MID,cov(fo+.016)*fcv(abs(fract((d+fo*.6)/.022)-.5)-.13)*.9);
  // bubbles going up past the lens
  if(P>.25){ for(int l=0;l<LP(3);l++){ float W=l==0?.23:(l==1?.12:.065), sp=l==0?1.5:(l==1?1.0:.7); vec2 g=(q-vec2(.02*sin(q.y*9.+float(l)*2.),(P-.4)*sp))/W+float(l)*7.; vec2 id=floor(g), h=h22(id+float(l)*5.); float on=h21(id*1.7+3.), life=1.-ss(.60+.3*on,.70+.3*on,P); float r=W*(.10+.20*h.x)*life; vec2 p=(fract(g)-.5-(h-.5)*.45)*W; float e=length(p)-r; if(on>.38+(l==2?.22:.06)+.22*ss(.45,.65,P)&&dep>lace*.8&&r>1.5*w){ 
      vec3 bc=mix(col,vec3(.80,.95,.97),.28); bc=mix(bc,FOAM,cov(max(length(p)-r*.74,r*.70-length(p-vec2(.16,-.2)*r)))); bc=mix(bc,FOAM,cov(length(p-vec2(.34,-.40)*r)-r*.10)); col=mix(col,OL,cov(e-2.2*w)); col=mix(col,bc,cov(e)); al=0.; } } }
  return t_end(u,P,vec4(col,al)); }` },

  // printing error: the four plates slide out of register, the next page's plates slide in one by one
  plates: { glsl: /* glsl */`
vec4 pl_cmyk(vec3 c){ vec3 i=1.-c; float k=.68*min(i.x,min(i.y,i.z)); return vec4((i-k)/max(1.-k,.001),k); }
float pl_mark(vec2 p){ float w=px(); float l=length(p); return min(min(max(abs(p.x),abs(p.y)-.030)-w,max(abs(p.y),abs(p.x)-.030)-w),abs(l-.016)-w); }
vec4 tr_plates(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; float w=px(); vec3 pg=vec3(.985,.975,.945)-.03*vn(u*uRes*.7/uPx); 
  float mid=ss(0.,.16,P)*(1.-ss(.86,1.,P)), mg=.052*mid; vec2 Y=X-mg; float sc=1.-mg/min(X.x,X.y); // the sheet shows its margins
  vec3 col=mix(vec3(1.),pg,mid); float al=0.; const vec3 inkc[4]=vec3[4](vec3(0.,.62,.88),vec3(.90,.06,.50),vec3(1.,.87,.02),vec3(.07,.06,.10)); 
  const vec2 dA[4]=vec2[4](vec2(-1.,.16),vec2(1.,-.12),vec2(.10,-1.),vec2(-.18,1.)), dB[4]=vec2[4](vec2(-1.,-.10),vec2(1.,.14),vec2(-.08,1.),vec2(.12,-1.)); const float sA[4]=float[4](.40,.30,.20,.12), sB[4]=float[4](.54,.36,.26,.44); 
  for(int o=0;o<LP(4);o++){ int i=o==0?2:(o==1?0:(o==2?1:3)); float ang=i==0?.262:(i==1?1.309:(i==2?0.:.785)); vec3 ic=inkc[i];
    for(int pass=0;pass<LP(2);pass++){ bool a=pass==0; vec2 of; float rot, slip;
      if(a){ float t=sat((P-sA[i])/.24); slip=ss(0.,.13,P); of=dA[i]*(slip*.020*(1.+.6*float(i))+t*t*(length(X)*2.+.1)); rot=(float(i)-1.5)*.012*slip+(ev(i)?.10:-.10)*t; }
      else { float e=eOut(sat((P-sB[i])/.26)); slip=1.-ss(.80,.975,P); of=dB[i]*((1.-e)*(length(X)*2.+.1)+.016*slip*(1.+.5*float(3-i))); rot=((float(i)-1.5)*-.011)*slip+(ev(i)?-.12:.12)*(1.-e); }
      vec2 p=rt(-rot)*(q-of); float e=t_box(p,Y); vec4 T=a?t_a(p/sc):t_b(p/sc); vec4 k=pl_cmyk(T.rgb); float v=i==0?k.x:(i==1?k.y:(i==2?k.z:k.w)); 
      float ht=mix(v,dots(p,ang,i==2?7.:6.,v*.92),mid*(v>.97?0.:.72)); float m=e>.0?0.:1.; m=mix(1.,cov(e),step(.0001,mid))*(a?step(P,sA[i]+.24):step(sB[i],P)); 
      vec3 full=i==0?vec3(0.,1.,1.):(i==1?vec3(1.,0.,1.):vec3(1.,1.,0.)); vec3 abso=i==3?vec3(0.):mix(full,ic,mid*.9); col*=mix(vec3(1.),mix(vec3(1.),i==3?mix(vec3(0.),ic,mid):abso,ht),m); 
      if(mid>0.){ float ed=lin(e,1.6)*mid; col*=mix(vec3(1.),ic,ed*.9); // plate edge, corner ticks, register marks and colour bar
        vec2 ap=abs(p); vec2 m1=vec2(p.x,ap.y-Y.y-.026), m2=vec2(ap.x-Y.x-.026,p.y); float mk=pl_mark(dot(m1,m1)<dot(m2,m2)?m1:m2); mk=min(mk,min(max(abs(ap.x-Y.x)-w*.8,abs(ap.y-Y.y-.030)-.016),max(abs(ap.y-Y.y)-w*.8,abs(ap.x-Y.x-.030)-.016))); col*=mix(vec3(1.),ic,cov(mk)*mid);
        vec2 bp=vec2(p.x-(float(i)-3.5)*.034-.20*(a?-1.:1.)-(a?.0:.0),p.y+Y.y+.026); float bar=t_box(bp,vec2(.0155,.013)); col*=mix(vec3(1.),ic,cov(bar)*mid); bar=t_box(bp-vec2(.136,0.),vec2(.0155,.013)); col*=mix(vec3(1.),ic,cov(bar)*mid*dots(p,ang,5.,.45)); }
      if(i==3) al=max(al,T.a*(1.-sat(mid*30.))*m); } }
  return t_end(u,P,vec4(col,al)); }` },

  // crushed into a paper ball and flicked away
  crumple: { glsl: /* glsl */`
vec4 cr_vor(vec2 g,out vec2 id,out vec2 rel){ // x: distance to the nearest crease
  vec2 i=floor(g),f=fract(g),mr=vec2(0.),mo=vec2(0.); float md=9.; for(int y=-1;y<=LP(1);y++)for(int x=-1;x<=LP(1);x++){ vec2 o=vec2(x,y),r=o+h22(i+o)-f; float d=dot(r,r); if(d<md){md=d;mr=r;mo=o;} }
  float e=9.; for(int y=-1;y<=LP(1);y++)for(int x=-1;x<=LP(1);x++){ vec2 o=mo+vec2(x,y),r=o+h22(i+o)-f; if(dot(mr-r,mr-r)>1e-5) e=min(e,dot(.5*(mr+r),normalize(r-mr))); }
  id=i+mo; rel=-mr; return vec4(e,md,0.,0.); }
float cr_poly(float a,float N,float s){ float x=(a/6.28319+1.)*N, i=floor(x), f=x-i; return mix(h11(mod(i,N)*2.3+s),h11(mod(i+1.,N)*2.3+s),f); } // straight cut outline
vec4 tr_crumple(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; float w=px(); vec4 B=t_b(q); vec3 col=B.rgb; float al=B.a*step(.97,P);
  float k=ss(0.,.42,P), j=floor(P*16.)/16.; k=mix(k,k*k,.35); // how crushed
  float fk=sat((P-.60)/.36), wind=sin(sat((P-.50)/.12)*3.14159); // wind up, then the flick
  vec2 c=vec2(0.,-.03*k-.05*wind)+vec2(X.x*1.05*fk*1.15,(1.9*fk-1.75*fk*fk)*X.y*1.15); float sz=mix(1.,.34,fk)*(1.-.07*wind), rot=.22*k*sin(P*23.)*(1.-k)-.10*wind-7.*fk*fk-1.5*fk; 
  vec2 p=rt(-rot)*(q-c)/sz; float Rb=.27, l=length(p), a=atan(p.y,p.x); 
  // outline: the sheet, drawn in to a jagged ball
  float jag=(cr_poly(a,11.,1.)*.62+cr_poly(a+.2,25.,5.)*.38-.5)*mix(.0,.17,ss(.05,.6,k)); vec2 E=mix(X,vec2(Rb),k); float pw=mix(9.,2.,ss(0.,.8,k)); float box=t_box(p,E*1.0)-jag; float ball=l-Rb-jag*.8; float d=mix(box,ball,ss(.35,1.,k)); d+=.09*(cr_poly(a,9.,8.)-.5)*k*(1.-k)*4.;
  // shadow on the next page
  float ds=mix(t_box(rt(-rot)*(q-c-vec2(.05,-.06)*(.3+k+fk))/sz,E),length((q-c-vec2(.05,-.07)*(1.+fk))/sz)-Rb,ss(.35,1.,k)); col=mix(col,T_INK,dots(q,.5,6.5,.62*(1.-smoothstep(-.03,.10*k+.005,ds))*sat(k*8.)*(1.-ss(.75,.95,fk))));
  if(d<.05){
    vec2 s0=p*mix(vec2(1.),X/Rb,k); // place on the flat sheet
    float bulge=k>.5?1.+.30*ss(.5,1.,k)*(l*l)/(Rb*Rb):1.; vec2 g=p/mix(1.,Rb/.62,k)*bulge*2.7; g=mat2(1.30,.55,-.42,.80)*g+3.7; vec2 id,rel,id2,rel2; vec4 v=cr_vor(g,id,rel); 
    // each face is folded once or twice more, straight across
    vec2 hd=h22(id+21.); float f1=dot(rel-(hd-.5)*.3,vec2(cos(hd.x*6.3),sin(hd.x*6.3))), f2=dot(rel+(hd-.5)*.3,vec2(cos(hd.x*6.3+1.1+hd.y),sin(hd.x*6.3+1.1+hd.y))); id2=id*3.+vec2(step(0.,f1),step(0.,f1)*step(0.,f2)*2.); rel2=vec2(min(abs(f1),f1>0.?abs(f2):9.),0.); 
    vec2 h=h22(id+3.),h2=h22(id2+11.); float am=ss(0.,.55,k); vec2 s=s0*mix(1.,.62,k)+((h-.5)*.42+(h2-.5)*.15)*am+rel*.05*am; s=mod(s+X,4.*X)-X; s=mix(s,2.*X-s,step(X,s)); 
    vec4 A=t_a(s); vec3 pc=A.rgb; bool bk=h21(id+5.)<.30*ss(.25,.6,k); if(bk){ float gl=t_lum(A.rgb); pc=mix(vec3(.975,.94,.84),vec3(.36,.62,.78),dots(s,.26,7.,sat(.8-gl)*.4)*.6); }
    // three values: lit, grey, dark
    vec2 n=(h-.5)*1.7+(h2-.5)*.9; n=mix(n,n*.6+p/Rb*1.15,ss(.45,1.,k)); float li=dot(n,normalize(vec2(-.6,.8))); float tone=sat(.30-li*.62)*am; tone=tone<.16?0.:(tone<.46?.30:.62); 
    pc=mix(pc,mix(pc,T_WHITE,.45),step(.55,li)*am); pc=mix(pc,T_INK,dots(p,.5,6.,tone)*.92); 
    float un=mix(1.,Rb/.62,k)/(3.1*bulge); float e1=v.x*un,e2=rel2.x*un; float hw=vn(p*30.); pc=mix(pc,T_WHITE,cov(e1-(5.5*hw)*w/sz)*am*.95); pc=mix(pc,T_INK,cov(e1-(.6+2.4*(1.-hw))*w*am/sz)*sat(am*4.)); pc=mix(pc,T_INK,cov(e2-.75*w*am/sz)*sat(am*3.)*.9);
    pc=mix(pc,A.rgb,1.-sat(k*30.)); float m=cov((d)*sz); float o=cov(d*sz-3.4*w*sat(k*20.)); col=mix(col,T_WHITE,cov(d*sz-6.*w)*sat(k*20.)); col=mix(col,T_INK,o); col=mix(col,pc,m); al=mix(al,A.a*(1.-sat(k*12.)),o); }
  // crushing lines pressing in, then the flick trail
  float cl=ss(.03,.12,k)*(1.-ss(.85,1.,k)); if(cl>0.){ float N=28., sa=floor(a/6.2832*N), hh=h21(vec2(sa,floor(P*24.))); float da=abs(fract(a/6.2832*N)-.5)*6.2832/N*l; float g0=.03+.03*hh, len=(.05+.11*hh)*cl; float t=(d-g0)/len; if(hh>.45&&t>0.&&t<1.){ float ww=t*5.*w; col=mix(col,T_WHITE,cov(da-ww-2.2*w)); col=mix(col,T_INK,cov(da-ww)); } }
  if(fk>.02){ vec2 vv=normalize(vec2(X.x*1.2,(1.9-3.5*fk)*X.y*1.15)); vec2 z=q-c; float al2=-dot(z,vv), ac=dot(z,vec2(-vv.y,vv.x)); ac+=al2*al2*.30; float R=Rb*sz; float id=floor(ac/(R*.36)+.5); float hh=h11(id*3.1+7.), t=(al2-R*1.12)/((.25+.5*hh)*min(fk*4.,1.)*.8); if(abs(id)<2.5&&t>0.&&t<1.){ float ww=(1.-t)*5.*w; float da=abs(ac-id*R*.36); col=mix(col,T_WHITE,cov(da-ww-2.4*w)); col=mix(col,T_INK,cov(da-ww)); } }
  return t_end(u,P,vec4(col,al)); }` },

  // the 1930s iris: closes, holds, winks, then bursts open as a shout balloon
  iris: { glsl: /* glsl */`
float ir_star(vec2 p,float R,float sd){ // jagged shout balloon, straight sided spikes
  float a=atan(p.y,p.x)/6.2832+.5, l=length(p), N=17.; float x=a*N, i=floor(x), f=x-i; float hh=h11(mod(i,N)*3.7+sd), h2=h11(mod(i,N)*7.9+sd+3.); float pk=.5+.3*(h2-.5); float ro=R*(1.18+.55*hh); float t=f<pk?f/pk:(1.-f)/(1.-pk); 
  float a0=0., st=6.2832/N; float ang=f<pk?(pk-f)*st:(f-pk)*st, tot=f<pk?pk*st:(1.-pk)*st; // edge from the tip at ro to the valley at R
  vec2 T=vec2(ro,0.),V=R*vec2(cos(tot),sin(tot)),z=l*vec2(cos(ang),sin(ang)); vec2 e=normalize(V-T); return -(e.x*(z.y-T.y)-e.y*(z.x-T.x)); }
vec4 tr_iris(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; float w=px(), fr=floor(uTick/2.); vec2 c=vec2(0.,.02); vec2 p=q-c; float a=atan(p.y,p.x), l=length(p), F=length(X)+.12;
  float wob=(vn(vec2(cos(a)*1.6+fr*3.1,sin(a)*1.6+9.))-.5)*.05+(vn(vec2(cos(a)*5.+fr*1.7,sin(a)*5.+3.))-.5)*.016; // redrawn on twos
  float cl=sat(P/.36); float r=mix(F,.125,1.-pow(1.-cl,1.7)); r+=.022*sin(sat((P-.33)/.10)*6.2832)*step(.33,P); // settles with a bounce
  float wk=sat((P-.45)/.12), sh=1.-sin(wk*3.14159); // the wink
  bool open=P>=.51; vec4 A=t_a(q),B=t_b(q); vec3 col; float al=0.;
  vec3 bl=vec3(.055,.045,.07); bl+=.022*step(.5,vn(q*vec2(3.,260.)+fr*7.))*vn(q*4.); // brushed black, not flat
  float op=sat((P-.60)/.38), o2=op<=0.?0.:eOut(op*1.02); 
  float ey=max(sh,.02); vec2 pe=vec2(p.x,(p.y+.030*(1.-sh)*(1.-pow(p.x/.13,2.)))/ey); float le=length(pe); float d=(le-r-wob*sat(r*3.))*(sh<.99?mix(.25,1.,sh):1.);
  vec3 in_=open?B.rgb:A.rgb; float ia=open?0.:A.a*step(P,.12);
  col=bl; float ring=l-r-wob*1.2; if(op<=0.){ // rough brushed rings outside the hole
      float bw=.016+.010*vn(vec2(a*3.,fr)); float g1=abs(ring-.050-.012*sin(a*3.+fr))-.0045*vn(vec2(a*9.,fr+4.)); col=mix(col,vec3(.93,.90,.82),cov(g1)*step(.32,vn(vec2(a*5.+fr*2.,1.)))*sh); g1=abs(ring-.105)-.003*vn(vec2(a*11.,fr+8.)); col=mix(col,vec3(.55,.52,.48),cov(g1)*step(.5,vn(vec2(a*4.+fr*3.,6.)))*sh);
      col=mix(col,vec3(.95,.92,.84),cov(d-5.*w)); col=mix(col,T_INK,cov(d-1.*w)); col=mix(col,in_,cov(d+2.*w)*step(.12,sh)); al=ia*cov(d+2.*w)*step(.12,sh); if(sh<.12) col=bl;
      if(sh<.6){ // closed lid: one fat curve, three lashes, a twinkle
        float s=1.-sh/.6; float cy=p.y+.045*(1.-pow(p.x/.13,2.)); float lid=max(abs(cy)-(.0095-.006*abs(p.x)/.13),abs(p.x)-.13); vec2 z=vec2(p.x,p.y); float la=9.; for(int i=0;i<LP(3);i++){ float f=float(i)-1.; vec2 b0=vec2(f*.075,-.045*(1.-f*f*.33)); vec2 dr=normalize(vec2(f*.8,-1.)); vec2 v=z-b0; float t=clamp(dot(v,dr),0.,.055); la=min(la,length(v-dr*t)-.0065*(1.-t/.07)); } 
        float m=cov(min(lid,la))*step(.25,s); col=mix(col,vec3(.97,.94,.86),m); vec2 tw=p-vec2(.21,.12); tw=rt(.3)*tw; float sp=pow(abs(tw.x),.55)+pow(abs(tw.y),.55)-pow(.055*s,.55); col=mix(col,vec3(1.,.82,.1),sat(-sp*90.)); }
  } else { // bang
      float N=40., id=floor(a/6.2832*N), hh=h21(vec2(id,2.)); float da=abs(fract(a/6.2832*N)-.5)*6.2832/N*l; float R=mix(.125,F*1.04,pow(op,.85)); float back=sin(min(op/.16,1.)*3.14159)*.0; vec2 ps=rt(.10*(1.-o2))*p; 
      float s3=ir_star(ps,R*1.17+.03,2.), s2=ir_star(ps,R*1.06+.012,2.), s1=ir_star(ps,R,2.); float ray=da-(l-R*1.5)*.05*(.4+hh); if(l>R*1.5&&hh>.35) col=mix(col,vec3(.96,.93,.85),cov(ray)); 
      col=mix(col,vec3(1.,.80,.08),cov(s3)); col=mix(col,T_INK,lin(s3,4.)); col=mix(col,T_INK,cov(s2)); col=mix(col,T_WHITE,cov(s2+3.*w)); col=mix(col,T_INK,cov(s1-3.*w)); col=mix(col,B.rgb,cov(s1)); al=B.a*step(.9,P)*cov(s1); }
  // dust and a hair in the gate
  float ds=P*(1.-P)*4.; vec2 dg=q*3.+fr*vec2(3.7,1.9); vec2 di=floor(dg),dh=h22(di+.3); float dd=length((fract(dg)-dh*.8-.1))-.012*dh.x; if(h21(di+fr)>.72) col=mix(col,T_WHITE,fcv(dd)*sat(ds*3.)*.8);
  return t_end(u,P,vec4(col,al)); }` },

  // the page is the face of a twisting puzzle cube: columns scramble, rows solve
  cube: { glsl: /* glsl */`
vec4 cu_hit(vec2 q,vec2 X,float P,float mid,float px1,out float al){
  bool two=P>=.50; float D=two?X.x:X.y; // half depth
  float bs=two?sat((P-.50)/.44):sat((P-.05)/.45); float bump=sin(bs*3.14159); float F=2.1, pull=1.0*mid; vec3 ro=vec3(0.,0.,D+F+pull), rd=normalize(vec3(q,-F)); 
  float yaw=(two?-.30:.26)*bump, pit=(two?-.10:.16)*bump; mat2 my=rt(yaw),mp=rt(pit); ro.xz=my*ro.xz; rd.xz=my*rd.xz; ro.yz=mp*ro.yz; rd.yz=mp*rd.yz;
  float tb=1e5; vec3 col=vec3(-1.); al=0.; vec3 S=vec3(X,D);
  for(int i=0;i<LP(3);i++){ float fi=float(i); float st=two?.50+.085*fi:.06+.085*fi, t=sat((P-st)/.26); if(two&&i==1) t=sat((P-st-.0)/.26); float e=t<=0.?0.:(t>=1.?1.:t*t*(3.-2.*t)+.10*sin(t*6.2832)*-t*(1.-t)*2.); float sg=i==1?-1.:1.; float th=sg*e*1.570796;
    vec3 o=ro,d=rd; vec3 c=vec3(0.),h=S; if(two){ c.y=(1.-fi)*X.y*2./3.; h.y=X.y/3.; } else { c.x=(fi-1.)*X.x*2./3.; h.x=X.x/3.; }
    mat2 m=rt(-th); if(two){ o.zx=m*o.zx; d.zx=m*d.zx; } else { o.yz=m*o.yz; d.yz=m*d.yz; } // ry: turns +x (or -x) to the front; rx: turns +-y to the front
    vec3 iv=1./(d+vec3(1e-6)*vec3(equal(d,vec3(0.)))); vec3 t0=(c-h-o)*iv,t1=(c+h-o)*iv,mn=min(t0,t1),mx=max(t0,t1); float a=max(max(mn.x,mn.y),mn.z),b=min(min(mx.x,mx.y),mx.z); if(a>b||a<0.||a>tb) continue; tb=a; vec3 H=o+d*a; 
    vec3 n=vec3(0.); vec2 s=vec2(0.); int face; if(mn.z>=mn.x&&mn.z>=mn.y){ face=0; n.z=-sign(d.z); s=H.xy; if(n.z<0.) face=3; } else if(mn.x>=mn.y){ face=1; n.x=-sign(d.x); s=vec2(-n.x*H.z*X.x/D,H.y); } else { face=2; n.y=-sign(d.y); s=vec2(H.x,-n.y*H.z*X.y/D); }
    // facing: which picture is on this side
    vec2 tl=(s/X*.5+.5)*3.; vec2 id=clamp(floor(tl),0.,2.), f=(tl-id-.5); vec2 cs=X*2./3.; vec2 p2=f*cs; vec3 pc; bool front=face==0, side=two?face==1:face==2; vec2 sm=vec2(mod(id.x+id.y+1.,3.),mod(id.y*2.+id.x+2.,3.)); vec2 scr=((sm+.5+f)/3.*2.-1.)*X; float hd=0.; vec4 T;
    bool inner=(two&&face==2)||(!two&&face==1); if(inner&&(n.x+n.y)*0.==0.){ pc=vec3(.10,.09,.14); }
    if(!two&&front){ T=t_a(s); pc=T.rgb; hd=T.a; } else if(two&&side&&n.x*sg*-1.>-2.){ T=t_b(s); pc=T.rgb; hd=T.a; } else if((!two&&side)||(two&&front)){ pc=t_b(scr).rgb; } else pc=vec3(.10,.09,.14);
    float R=.055*min(cs.x,cs.y)*4.*mid; float g=t_box(p2,cs*.5-(.018*mid)-R)-R; if(!inner&&face!=3){ vec3 bd=vec3(.09,.08,.13); vec3 pk=mix(bd,pc,smoothstep(px1,-px1,g+4.5*px1*mid)); float hl=smoothstep(px1,-px1,abs(g+1.6*px1)-1.1*px1)*step(p2.x-p2.y,0.); pk=mix(pk,vec3(.42,.42,.60),hl*mid); pc=mix(pc,pk,sat(mid*40.)); }
    vec3 nw=n; if(two){ nw.zx=rt(th)*nw.zx; } else { nw.yz=rt(th)*nw.yz; } float li=dot(nw,normalize(vec3(-.25,.42,.87))); float tn=sat((.80-li)*.85)*sat(mid*3.); tn=tn<.05?0.:tn; pc=mix(pc,T_INK,dots(q,.5,6.5,tn)*.9); 
    float ge=min(min(cs.x*0.+X.x-abs(s.x),9.),X.y-abs(s.y)); pc=mix(pc,T_INK,sat(mid*30.)*(1.-smoothstep(2.*px1,3.2*px1,ge))); 
    col=pc; al=hd*(1.-sat(mid*30.)); }
  return vec4(col,tb); }
vec4 tr_cube(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; float w=px(), mid=ss(0.,.10,P)*(1.-ss(.86,1.,P)); vec3 sum=vec3(0.); float al=0.; 
  // behind: a loud 90s burst
  float a=atan(q.y,q.x+.02), l=length(q); float seg=fract(a/6.2832*13.+.02*floor(uTick/3.)); vec3 bg=mix(vec3(1.,.78,.05),vec3(.98,.36,.12),step(.5,seg)); bg=mix(bg,vec3(.86,.08,.30),dots(q,.3,15.,sat(l*.75-.12))); bg=mix(bg,T_INK,lin((seg-.5)*l*6.2832/13.,2.5)); 
  float cm=0.; for(int k=0;k<LP(3);k++){ vec2 o=(k==0?vec2(0.):(k==1?vec2(.36,.30):vec2(-.32,.34)))*sat(mid*3.)/t_m(); float ax; vec4 h=cu_hit(q+o,X,P,mid,w,ax); if(h.x>=0.){ sum+=h.rgb; cm+=1.; } al+=ax/3.; }
  vec3 col=sum+bg*(3.-cm); col/=3.; 
  // smack lines as each layer locks
  return t_end(u,P,vec4(col,al)); }` },

  // a few enormous dry brush strokes, the next world inside them
  brush: { glsl: /* glsl */`
vec4 tr_brush(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; bool por=uRes.y>uRes.x; float w=px(); vec4 A=t_a(q),B=t_b(q); vec3 col=A.rgb; float al=A.a; float fin=ss(.80,.99,P);
  for(int i=0;i<LP(4);i++){ float f=float(i), st=f*.18, t=sat((P-st)/.34); if(t<=0.) continue; float sg=ev(i)?1.:-1.; float an=(por?.62:.20)*sg+(h11(f+2.)-.5)*.2; vec2 r=rt(-an)*q; float S=X.x*abs(cos(an))+X.y*abs(sin(an)), V=X.x*abs(sin(an))+X.y*abs(cos(an)); 
    float s=r.x*sg, ct=V*(i==0?.52:(i==1?-.50:(i==2?.06:-.95))), soak=ss(.22,.72,P-st), hw=V*((i==2?.42:.40)+.42*soak); if(i==3){ ct=por?-.80*V:-.86*V; } float v=r.y-ct-.09*sin(s*1.7/S+f*2.)*S*.6-.03*sin(s*5.+f); 
    float e=t*t*(3.-2.*t), ft=mix(-S-.12,S+.30,e); // the tuft
    float br=vn(vec2(v*150.,s*1.1+f*17.)), b2=vn(vec2(v*46.,s*.8+f*5.)), b3=vn(vec2(v*13.,s*2.2+f*3.)); float bris=br*.45+b2*.35+b3*.20;
    float lag=.16*(bris-.5)+.10*(v/hw)*(v/hw); float d1=s-ft+lag; // ragged leading edge
    float ed=abs(v)-hw+.05*(b3-.5)+.075*(b2-.5)*sat((s+S)/S); float run=sat((s+S+.1)/(2.*S)); float dry=.20+.34*run*run+.35*ss(-.12,0.,ed)+.30*ss(-.30,.02,d1); dry*=1.-ss(.30,.95,(P-st)/.62)*.85; dry*=1.-fin; // the ink runs out, then the wash soaks in
    float cut=dry-bris; float body=max(max(ed,d1),cut*.055*step(.001,dry)); body=max(body,-(s+S+.14)); float m=sat(.5-body/(1.6*w)); 
    // ink first, picture out of it
    float gone=(1.-ss(.26,.62,P-st))*(1.-ss(.84,.97,P)); float wet=ss(-.95,-.10,d1)*gone, rim=ss(-.11,-.01,ed)*gone; float ik=max(wet*1.08,rim*.80); float hb=br*.6+b2*.4; float bk=ss(-.03,.03,ik-.12-hb*.92), gy=ss(-.03,.03,ik+.12-(b3*.55+b2*.45)*.98); vec3 c=mix(B.rgb,B.rgb*.42+vec3(.20,.205,.225),gy*sat(ik*6.)); c=mix(c,T_INK,bk); 
    float halo=sat(.5-(max(max(ed,d1),-(s+S+.14))-.004)/(1.6*w)); col=mix(col,mix(col,T_WHITE,.55),halo*(1.-m)*(1.-fin)); // the dry gaps lift the old page
    col=mix(col,c,m); al=mix(al,B.a*fin,m);
    // spatter flung off the end and along the edge
    vec2 gg=vec2(s,v)/vec2(.085,.060)+f*9.; vec2 id=floor(gg); vec2 h=h22(id); float hh=h21(id+4.4); float near=max(abs(v)-hw-.16*h.x,s-ft-.20*h.y); if(hh>.66&&near<0.&&(ed>-.01||d1>-.02)){ vec2 z=(fract(gg)-.5-(h-.5)*.6)*vec2(.085,.060); float rr=.013*h11(hh*91.)*(1.-fin); float dd=length(z*vec2(.55,1.))-rr; float mm=cov(dd); col=mix(col,T_INK,mm); al*=1.-mm; } }
  { float e=ss(.93,1.,P); col=mix(col,B.rgb,e); al=mix(al,B.a,e); }
  return t_end(u,P,vec4(col,al)); }` },

  // quiet: graphite hatches in across the sheet from one point
  redraw: { glsl: /* glsl */`
float rd_hatch(vec2 q,float an,float cell,float k,float sd){ // pencil lines, k = how far they are drawn, 0..1
  vec2 r=rt(an)*q; r.y+=.006*sin(r.x*9.+sd)+.003*sin(r.x*31.+sd*2.); float y=r.y/cell, id=floor(y), h=h21(vec2(id,sd)); float L=.16+.16*h; float x=r.x/L+h*7., xi=floor(x), h2=h21(vec2(xi,id+sd)); float on=sat((k*1.5-h2*.5)*1.4); float fx=fract(x); 
  float pr=ss(0.,.10,fx)*(1.-ss(on*.96-.10,on*.96+.02,fx)); float ww=(.10+.16*h2)*pr; float dy=abs(fract(y)-.5-(h2-.5)*.35); return (1.-smoothstep(ww,ww+.16,dy))*step(.001,pr)*(.55+.45*h2); }
vec4 tr_redraw(vec2 u,float P){
  vec2 q=t_q(u),X=uRes/t_m()*.5; float w=px(); vec2 c=vec2(-.18*X.x,-.10); float l=length((q-c)*vec2(1.,1.15)), F=length(X)+.45; float n=vn(q*3.1+5.)*.6+vn(q*8.)*.4; 
  float g=P*(F+1.05)-l-(n-.5)*.34; // how long ago the pencil reached here
  float tooth=vn(q/w*.62)*.6+vn(q/w*.29)*.4; vec4 A=t_a(q),B=t_b(q); float cell=7.5*w; 
  float k1=sat(g/.42), k2=sat((g-.16)/.42), k3=sat((g-.32)/.42); float fade=1.-ss(.45,1.05,g);
  float h1=rd_hatch(q,-.72,cell,k1,1.), h2=rd_hatch(q,-.98,cell*.93,k2,7.), h3=rd_hatch(q,.62,cell*1.08,k3,3.); float gr=.50+.75*tooth; 
  float mk=max(max(h1*ss(.05,.4,g),h2*ss(.2,.5,g)),h3*ss(.3,.6,g)); float s=ss(.28,.95,g+(tooth-.5)*.35); float m=max(sat(mk*gr*1.2)*ss(.10,.5,g),s); m=mix(m,1.,ss(.8,1.05,g)); 
  vec3 col=mix(A.rgb,B.rgb,m); float lead=max(h1*sat(k1*3.),max(h2*sat(k2*3.)*.8,h3*sat(k3*3.)*.6))*gr*fade; float lm=t_lum(col); vec3 gp=lm>.35?vec3(.30,.31,.36):vec3(.80,.81,.86); col=mix(col,gp,sat(lead*.62)); 
  float haze=ss(0.,.16,g)*(1.-ss(.16,.75,g))*.10; col=mix(col,vec3(.55,.56,.60),haze*step(.35,tooth)); 
  // a few loose blue construction arcs lead the way
  float ar=9.; for(int i=0;i<LP(3);i++){ float f=float(i); ar=min(ar,abs(length(q-c-vec2(.03*f,-.02*f))-(max(P*(F+1.05),0.)-.02+.055*f))); } float a=atan(q.y-c.y,q.x-c.x); float arc=sat(1.-ar/(1.5*w))*ss(.45,.6,vn(vec2(a*2.5,3.)))*gr*sat(P*20.); col=mix(col,vec3(.45,.70,.90),arc*.65); 
  float al=A.a*step(m,.01)+B.a*step(.99,m); return t_end(u,P,vec4(col,al)); }` },
}
