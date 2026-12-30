// The printing press. Every world is drawn into three plates (colour + light, normal + id + depth, glow),
// then "printed" by a style shader. Colours are display-space throughout; there is no tone mapping.
import * as THREE from 'three'
import { TR, TR_DEFS } from './transitions.js'

THREE.ColorManagement.enabled = false

const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
`

// ---------------------------------------------------------------- material
const VERT = /* glsl */`
uniform float uId;
out vec3 vW, vNw, vNv, vL, vNl; out vec2 vUv2; out float vId, vZ; out vec3 vTint;
float hh(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
void main(){
  mat4 m = modelMatrix;
  float inst = 0.;
  vTint = vec3(1.);
  #ifdef USE_INSTANCING
    m = m * instanceMatrix; inst = float(gl_InstanceID) + 1.;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vTint = instanceColor;
  #endif
  vec3 sc = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz));
  vec3 n = normalize(mat3(m) * (normal / (sc*sc)));
  vec4 w = m * vec4(position, 1.);
  vW = w.xyz; vNw = n; vNl = normal; vL = position * sc;
  vNv = normalize(mat3(viewMatrix) * n);
  vUv2 = uv;
  vId = uId >= 2. ? uId : .02 + .9*hh(uId*71.7 + inst*3.17);
  vec4 v = viewMatrix * w; vZ = -v.z;
  gl_Position = projectionMatrix * v;
}`

const FRAG = /* glsl */`
precision highp float;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
in vec3 vW, vNw, vNv, vL, vNl; in vec2 vUv2; in float vId, vZ; in vec3 vTint;
uniform vec3 uColor, uColor2, uColor3, uLight; uniform float uGlow, uFlat, uRaw, uLit, uTime, uAlpha;
uniform vec2 uCell; uniform sampler2D uMap;
/*DEFS*/
${NOISE}
void main(){
  vec3 N = normalize(vNw);
  if(!gl_FrontFacing) N = -N;
  vec3 col = uColor * vTint; float id = vId; vec3 glow = vec3(0.);
  float L = dot(N, normalize(uLight))*.5+.5;
  float raw = uRaw;
  #if PAT == 1
  { // buildings: windows become inked cells
    vec3 a = abs(vNl);
    if(a.y < .5){
      vec2 p = vec2(a.x>.5 ? vL.z : vL.x, vW.y);
      vec2 c = p/uCell, f = fract(c), k = floor(c);
      float fw = max(fwidth(c.x), fwidth(c.y));
      float fade = smoothstep(.2,.085,fw);
      float r = h21(k + vId*91.);
      float inw = step(.2,f.x)*step(f.x,.8)*step(.24,f.y)*step(f.y,.84);
      float lit = step(1.-uLit, r);
      vec3 wc = mix(uColor2, uColor3, lit);
      // split shine on the glass
      wc = mix(wc, uColor3, (1.-lit)*step(.9, fract(f.x*.8+f.y*.45+r))*.8);
      col = mix(mix(col, wc, .33), mix(col, wc, inw), fade);
      id = fade>.5 ? vId + inw*(.01+.03*r) : vId;
      glow = wc*lit*uGlow*mix(.33,inw,fade)*step(.001,uGlow);
      L = mix(L, max(L,.75), lit*inw*step(.001,uGlow));
      if(uGlow>0. && lit*inw>.5 && fade>.5) L = 1.6;
    }
  }
  #elif PAT == 2
  { // avenue
    float x=abs(vW.x); float z=vW.z;
    float cross = abs(mod(z+30.,70.)-35.);     // cross streets every 70m
    float walk = step(11.,x)*step(8.,cross);
    col = mix(uColor, uColor2, walk);
    id += walk*.05;
    float mark = 0.;
    if(cross>14.){ mark = max(mark, step(abs(x-.35),.13)); mark=max(mark, step(abs(x-5.4),.12)*step(.5,fract(z/7.))); }
    if(cross>8.6 && cross<12.6 && x<11.) mark = max(mark, step(.5,fract(vW.x/1.7)));
    col = mix(col, uColor3, mark); id += mark*.03;
    vec2 t=fract(vec2(vW.x,z)/3.); if(walk>.5 && vZ<60. && min(t.x,t.y)<.02) col*=.6;
    L = mix(.8,.22, smoothstep(-2.,-2.4, vW.x + sin(floor(z/23.)*4.)*5.));   // hard building shadow
  }
  #elif PAT == 3
  { // roof slabs
    vec2 g=vW.xz/uCell; vec2 f=fract(g); float r=h21(floor(g));
    col = mix(col, uColor2, step(.72,r)*.6);
    float fw=fwidth(g.x)+fwidth(g.y);
    if(fw<.5) id += r*.05;
    L = mix(L,.3, step(.0, sin(vW.x*.35+vW.z*.22)-.72));
  }
  #elif PAT == 4
  { // printed art
    vec4 t = texture(uMap, vUv2);
    if(t.a*uAlpha < .5) discard;
    col = t.rgb*vTint*uColor; glow = col*uGlow; if(uGlow>0.) L=1.6;
  }
  #elif PAT == 5
  { // cosmic machinery
    vec3 a=abs(vNl); vec2 p = a.x>.6?vL.zy:(a.y>.6?vL.xz:vL.xy); p/=uCell;
    vec2 k=floor(p), f=fract(p); float r=h21(k+vId*9.);
    float bar = r<.35 ? step(.55,fract(f.x*3.)) : (r<.65 ? step(length(f-.5),.33)-step(length(f-.5),.18) : step(abs(f.x+f.y-1.),.16));
    col = mix(col, uColor2, bar); col = mix(col, uColor3, step(.86,r)*(1.-bar));
    if(max(fwidth(p.x),fwidth(p.y))<.4) id += bar*.02 + r*.02;
  }
  #elif PAT == 6
  { // planet
    float b = vn(vec2(vNl.y*7.+vn(vNl.xz*3.)*1.6, 1.+vId*8.));
    col = mix(uColor,uColor2,step(.5,b)); col=mix(col,uColor3,step(.72,b));
    id += step(.5,b)*.02+step(.72,b)*.02;
  }
  #elif PAT == 7
  { // neon road: uv = metres across, metres along
    float x=vUv2.x, s=vUv2.y; float ax=abs(x);
    float dash = step(abs(ax-2.4),.09)*step(.55,fract(s/9.));
    float rail = step(abs(ax-6.5),.1);
    col = uColor;
    // wet reflections, drawn as marker streaks
    float n = vn(vec2(x*1.7, s*.035)); float n2 = vn(vec2(x*4.+30., s*.02));
    col = mix(col, uColor2, step(.6,n)*.34); col = mix(col, uColor3, step(.72,n2)*.26);
    glow = uColor3*dash*.9 + uColor2*rail*1.3;
    if(dash+rail>.5){ col = mix(uColor3,uColor2,rail); L=1.6; id+=.05; } else L=.6;
  }
  #elif PAT == 8
  { // little street road for the manga world
    float x=abs(vW.x); col=uColor; float m=step(abs(x-2.7),.07); col=mix(col,uColor2,m);
    float st = step(.93,h21(floor(vec2(vW.x*1.2,vW.z*.35)))); col=mix(col,uColor2,st*.35);
    L=mix(.95,.4,smoothstep(.1,.0,vW.x+1.9+sin(floor(vW.z/7.)*2.3)*.9));
  }
  #endif
  /*CUSTOM*/
  if(uFlat>.5) L = max(L,1.);
  if(PAT!=1 && PAT!=4 && PAT!=7 && uGlow>0.){ glow=col*uGlow; L=1.6; }
  o0 = vec4(col, raw>.5 ? 3. : L);
  o1 = vec4(normalize(vNv).xy, id, vZ);
  o2 = vec4(glow, 1.);
}`

let idc = 1
const C = c => new THREE.Color(c)
export const LIGHT = new THREE.Vector3(.7, .8, .45)
export function ink(opts = {}) {
  const o = { color: '#ffffff', color2: '#111111', color3: '#ffffff', pat: 0, glow: 0, flat: 0, raw: 0, lit: .2, cell: [1, 1], map: null, id: null, side: THREE.FrontSide, light: LIGHT, ...opts }
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, defines: { PAT: o.pat }, vertexShader: VERT, fragmentShader: o.glsl ? FRAG.replace('/*DEFS*/', o.defs || '').replace('/*CUSTOM*/', `{ ${o.glsl} }`) : FRAG, side: o.side,
    uniforms: {
      ...o.uniforms,
      uColor: { value: C(o.color) }, uColor2: { value: C(o.color2) }, uColor3: { value: C(o.color3) },
      uId: { value: o.id ?? (idc++ % 997) / 1000 }, uGlow: { value: o.glow }, uFlat: { value: o.flat }, uRaw: { value: o.raw },
      uLit: { value: o.lit }, uCell: { value: new THREE.Vector2(...o.cell) }, uMap: { value: o.map }, uLight: { value: o.light },
      uTime: { value: 0 }, uAlpha: { value: 1 },
    },
  })
}

// ---------------------------------------------------------------- portal (a printed panel showing another world)
export function portal(tex) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { uTex: { value: tex }, uK: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uAsp: { value: 1 }, uZoom: { value: 1 }, uTexAsp: { value: 1.6 }, uOff: { value: new THREE.Vector2() } },
    vertexShader: `out vec2 u; out float z; void main(){u=uv; vec4 v=modelViewMatrix*vec4(position,1.); z=-v.z; gl_Position=projectionMatrix*v;}`,
    fragmentShader: `precision highp float; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
      in vec2 u; in float z; uniform sampler2D uTex; uniform float uK,uAsp,uZoom,uTexAsp; uniform vec2 uRes,uOff;
      void main(){ vec2 q=(u-.5); float r=uAsp/uTexAsp; if(r<1.) q.x*=r; else q.y/=r; q=q/uZoom+.5+uOff;
        vec2 s=gl_FragCoord.xy/uRes; vec2 p=mix(q,s,uK); o0=vec4(texture(uTex,p).rgb,3.); o1=vec4(0.,0.,.5,z); o2=vec4(0.);} `,
  })
}

// ---------------------------------------------------------------- style pass
const STYLE = /* glsl */`
precision highp float; in vec2 vUv; out vec4 outC;
uniform sampler2D t0,t1,t2; uniform vec2 uRes,uFocus; uniform float uT,uTick,uSpeed,uSketch,uLines,uPx; uniform mat4 uInv;
${NOISE}
#define S uPx
const vec3 INK=vec3(.055,.04,.09);
float dotd(vec2 p,float a,float c){float s=sin(a),k=cos(a);p=mat2(k,-s,s,k)*p/c;return length(fract(p)-.5);}
float tone(vec2 p,float a,float c,float v){float d=dotd(p,a,c);float r=sqrt(clamp(v,0.,1.))*.72;float w=.9/c;return smoothstep(r+w,r-w,d)*step(.004,v);}
float hatch(vec2 p,float a,float c,float v){float x=(p.x*cos(a)+p.y*sin(a))/c;x+=vn(p*.02)*.6;float d=abs(fract(x)-.5)*2.;float w=1.6/c;return smoothstep(1.-v-w,1.-v+w,d)*step(.004,v);}
vec4 g1(vec2 u){vec4 c=texture(t1,u);if(c.w<=0.)c.w=9000.;return c;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}

float edge(vec2 u,out float dm){
  vec2 px=1./uRes; vec4 c=g1(u); dm=c.w;
  vec2 r=3.*S*px; dm=min(dm,g1(u+vec2(r.x,0)).w);dm=min(dm,g1(u-vec2(r.x,0)).w);dm=min(dm,g1(u+vec2(0,r.y)).w);dm=min(dm,g1(u-vec2(0,r.y)).w);
  float w=S*mix(1.9,.75,smoothstep(6.,170.,dm)); if(dm<1.6) w=2.5*S;
  w*=LINEW; w*=.75+.6*vn(u*uRes/(46.*S)+uTick*3.7);        // brush pressure
  float nz=sqrt(max(0.,1.-dot(c.xy,c.xy))); float thr=.09/max(nz,.05); float e=0.;
  for(int i=0;i<8;i++){ float a=float(i)*.7854; vec4 s=g1(u+vec2(cos(a),sin(a))*w*px);
    float di=step(.002,abs(s.z-c.z)); float dn=smoothstep(.45,.95,length(s.xy-c.xy)); float dd=smoothstep(thr,thr*2.,abs(s.w-c.w)/min(s.w,c.w));
    e+=max(di,max(dn,dd)); }
  return smoothstep(.06,.42,e/8.);
}

// you: always printed in your own colours, whatever world you are in
vec3 hero(vec3 b,float L,vec2 p){
  vec3 c=b; vec3 sh=b*vec3(.86,.5,.62);
  c=mix(c,sh,tone(p,.78,6.*S,smoothstep(.66,.42,L)*.9));
  c=mix(c,b*vec3(.42,.2,.42)+vec3(.03,.0,.08),smoothstep(.31,.29,L));
  c=mix(c,vec3(1.,.99,.9),tone(p,.26,5.*S,smoothstep(.82,1.05,L)*.55));
  return c;
}

#if STYLE==1
vec3 sky(vec3 d,vec2 p){
  float h=d.y; vec3 c=mix(vec3(1.,.83,.36),vec3(1.,.42,.36),smoothstep(-.02,.42,h));
  float t=smoothstep(.0,.55,h); c=mix(vec3(1.,.80,.33),vec3(1.,.38,.35),tone(p,.4,11.*S,t*1.25)); 
  vec3 sd=normalize(vec3(-.12,.17,-1.)); float a=acos(clamp(dot(normalize(d),sd),-1.,1.));
  vec2 q=vec2(d.x-sd.x,d.y-sd.y); float an=atan(q.y,q.x); float ray=step(.5,fract(an*3.5+.1)); 
  c=mix(c,vec3(1.,.93,.62),ray*tone(p,.9,9.*S,smoothstep(1.1,.2,a)*.8)*step(-.02,h));
  c=mix(c,vec3(1.,.97,.8),smoothstep(.232,.228,a)); 
  float ri=abs(a-.23); c=mix(c,INK,smoothstep(.0045,.0028,ri));
  c=mix(c,vec3(1.,.86,.4),smoothstep(.2,.1,0.)*0.);
  // clouds with an ink line and flat undersides
  vec2 cu=vec2(atan(d.x,-d.z)*3.2+uT*.004,h*7.); float n=fbm(cu*1.4+3.)-abs(h-.33)*1.5; float n2=fbm(cu*1.4+vec2(3.,3.28))-abs(h-.33)*1.5;
  c=mix(c,mix(vec3(1.,.96,.88),vec3(1.,.66,.55),step(.4,n2)),step(.4,n)); {float w=fwidth(n)*2.+.0004; c=mix(c,INK,smoothstep(w*1.4,w*.7,abs(n-.4))*step(w,.05));}
  return c;
}
vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
  vec3 c=b;
  c=mix(c,b*vec3(.8,.5,.62),tone(p,.78,7.*S,smoothstep(.74,.4,L)*.8));
  vec3 deep=mix(vec3(.085,.05,.17),b*vec3(.25,.16,.42),.35);
  float dk=smoothstep(.46,.26,L); c=mix(c,deep,max(step(.8,dk),hatch(p,.9,8.*S,dk)));
  c=mix(c,vec3(1.,.97,.86),tone(p,.26,6.*S,smoothstep(.86,1.02,L)*.4));
  float at=smoothstep(90.,520.,d); vec3 air=mix(vec3(1.,.62,.42),vec3(1.,.5,.4),.5);
  c=mix(c,air,at*.62); c=mix(c,air,tone(p,.4,7.*S,at*.7));
  return c;
}
#elif STYLE==2
vec3 sky(vec3 d,vec2 p){
  float h=d.y; vec3 c=vec3(1.); 
  c=mix(c,vec3(.0),tone(p,.785,6.*S,smoothstep(.12,.95,h)*.62));
  vec2 cu=vec2(atan(d.x,-d.z)*2.4,h*4.); float n=fbm(cu*vec2(1.,2.2)+9.); c=mix(c,vec3(1.),step(.53,n)); {float w=fwidth(n)*1.8+.0003; c=mix(c,vec3(.05),smoothstep(w*1.4,w*.7,abs(n-.53))*step(.04,h));}
  return c;
}
vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
  float v=lum(b)*mix(.56,1.1,smoothstep(.25,.72,L));
  v=mix(v,1.,smoothstep(22.,150.,d)*.85);
  vec3 c=vec3(1.); float k=.05;
  c=mix(c,vec3(k),tone(p,.785,5.*S,.16)*step(v,.74));
  c=mix(c,vec3(k),tone(p,.785,5.*S,.5)*step(v,.52));
  c=mix(c,vec3(k),step(v,.27));
  float hz=smoothstep(.36,.27,v)*step(.27,v); c=mix(c,vec3(k),hatch(p,1.1,7.*S,hz));
  return c;
}
#elif STYLE==3
vec3 sky(vec3 d,vec2 p){
  float h=d.y; float b=clamp(h*1.8+.12,0.,1.); vec3 c=mix(vec3(.93,.16,.47),vec3(.10,.05,.30),smoothstep(0.,.5,b+vn(vec2(d.x*6.,h*40.))*.1));
  c=mix(c,vec3(.05,.03,.17),tone(p,.3,9.*S,smoothstep(.15,.9,b)));
  vec3 sd=normalize(vec3(.05,.20,-1.)); float a=acos(clamp(dot(d,sd),-1.,1.));
  float mo=smoothstep(.302,.298,a); vec3 mc=mix(vec3(1.,.86,.55),vec3(1.,.36,.36),tone(p,.78,8.*S,smoothstep(.36,.02,h)*1.)); 
  float cr=step(.6,vn((d.xy-sd.xy)*17.)); mc=mix(mc,vec3(1.,.66,.45),cr*.7);
  c=mix(c,mc,mo); 
  float st=step(.9975,h21(floor(vec2(atan(d.x,-d.z),h)*160.))); c+=st*(1.-mo)*step(.2,h);
  return c;
}
vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
  if(L>1.5) return min(b*1.12+.05,1.);
  float q=floor(clamp(L*1.15,0.,.999)*4.)/3.; vec3 c=b*mix(vec3(.16,.12,.42),vec3(1.05,.95,1.),q);
  // marker strokes for the in-between tones
  float m=hatch(p+vec2(0.,uTick*3.),.35,13.*S,fract(L*4.6)*.9); c=mix(c,c*1.28+vec3(.03,.01,.06),m*.7);
  float rim=smoothstep(.72,.98,length(n.xy))*smoothstep(.9,.55,abs(n.y))*.85; c=mix(c,vec3(.1,.85,.95),rim*step(0.,n.x)*.55); c=mix(c,vec3(1.,.2,.55),rim*step(n.x,0.)*.45);
  float at=smoothstep(60.,620.,d); c=mix(c,vec3(.55,.10,.46),at*.85);
  return c;
}
#elif STYLE==4
vec2 cel(vec2 q,float sc){ vec2 i=floor(q*sc),f=fract(q*sc); float m=9.,id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=h22(i+g);float r=.25+.55*h21(i+g+7.);float dd=length(g+o-f)-r*.62;if(dd<m){m=dd;id=h21(i+g+3.);}}return vec2(m/sc,id);}
vec3 sky(vec3 d,vec2 p){
  vec2 q=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.))); q.x*=mix(1.,cos(q.y),.6);
  float n=fbm(q*1.9+vec2(uT*.006,4.)); float n2=fbm(q*2.6+vec2(21.,-uT*.005));
  vec3 c=vec3(.045,.02,.12);
  float band=smoothstep(.17,.0,abs(n-.5)); float b2=smoothstep(.12,.0,abs(n2-.52));
  vec3 hot=mix(vec3(1.,.12,.52),vec3(1.,.83,.12),smoothstep(.45,.95,band)); 
  c=mix(c,vec3(.31,.06,.56),tone(p,.6,8.*S,smoothstep(.3,.7,n2)*.9));
  c=mix(c,vec3(.0,.72,.86),step(.45,b2)); c=mix(c,vec3(.75,1.,.95),step(.8,b2));
  c=mix(c,hot,step(.32,band)); c=mix(c,vec3(1.,.97,.8),step(.9,band));
  // the krackle: black dots crowding the edge of the energy
  float k1=cel(q+n*.12,7.).x; float k2=cel(q+31.,15.).x; float k3=cel(q-11.,30.).x;
  float edgeb=smoothstep(.95,.3,band), e2=smoothstep(.95,.35,b2);
  float in1=step(.12,band)+step(.2,b2);
  float gate=max(edgeb*step(.02,band),e2*step(.05,b2));
  c=mix(c,vec3(.03,.01,.08),step(k1,.055*gate-.012)); c=mix(c,vec3(.03,.01,.08),step(k2,.03*gate-.008)); c=mix(c,vec3(.03,.01,.08),step(k3,.012*gate-.003));
  float s=h21(floor(q*95.)); c=mix(c,vec3(1.),step(.994,s)*step(in1,.5)*step(length(fract(q*95.)-.5),.4));
  return c;
}
vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
  vec3 c=b; if(L>1.5) return b;
  c=mix(c,b*vec3(.62,.3,.78),tone(p,.78,8.*S,smoothstep(.72,.42,L)));
  float dk=smoothstep(.5,.3,L); c=mix(c,vec3(.05,.015,.12),max(step(.75,dk),hatch(p,-.7,9.*S,dk)));
  c=mix(c,vec3(1.,.95,.7),smoothstep(.9,.92,L)*.8);
  return c;
}
#elif STYLE==9
/*STYLE9*/
#else
vec3 sky(vec3 d,vec2 p){ // the reader's room: a pop burst
  vec2 q=(p/uRes-vec2(.5,.44))*vec2(uRes.x/uRes.y,1.); float a=atan(q.y,q.x)+uT*.03; float r=length(q);
  float ray=step(.5,fract(a*14./6.2832)); vec3 c=mix(vec3(1.,.83,.05),vec3(1.,.72,.0),ray);
  c=mix(c,vec3(1.,.18,.42),tone(p,.785,15.*S,smoothstep(.28,1.15,r)*1.05));
  return c;
}
vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){ return mix(b,b*vec3(.8,.55,.62),tone(p,.78,7.*S,smoothstep(.7,.4,L))); }
#endif

vec3 pencil(vec2 u,vec2 p,float e){
  vec3 c=vec3(.975,.965,.935)-.03*vn(p*.8/S);
  float gr=.55+.45*vn(p*.9/S); c=mix(c,vec3(.38,.62,.93),e*.85*gr);
  vec2 q=(p-.5*uRes)/uRes.y; float g=min(min(abs(q.y+.18-q.x*.1),abs(q.y-.02+q.x*.25)),min(abs(q.x-.12-q.y*.2),abs(length(q-vec2(.05,.02))-.33)));
  c=mix(c,vec3(.95,.5,.5),smoothstep(.0022,.0008,g)*.55*gr); return c;
}
void main(){
  vec2 p=vUv*uRes;
  vec2 wb=(vec2(vn(p/(70.*S)+uTick*1.7),vn(p/(70.*S)+40.+uTick*2.3))-.5)*2.6*S/uRes; // line boil
  vec4 G=g1(vUv); vec4 A=texture(t0,vUv); float he=step(1.99,G.z);
  float raw=step(2.5,A.a);
  vec4 nd=vec4((vUv*2.-1.),1.,1.); vec4 wv=uInv*nd; vec3 dir=normalize(wv.xyz/wv.w);
  float far=smoothstep(14.,260.,G.w);
  vec2 rad=(vUv-uFocus); vec2 off=(vec2(1.1,.5)*S*(1.+3.5*far) + rad*uRes.y*(.004+.022*uSpeed)*far)/uRes; if(he>.5||raw>.5) off=vec2(.8,.3)*S/uRes*(1.-raw);
  #if STYLE==2
  off*=.0;
  #endif
  off*=PLATES;
  vec4 a=texture(t0,vUv+off), b=texture(t0,vUv-off);
  bool bg=G.w>8000.;
  vec3 c; float L=min(A.a,2.);
  vec3 base=vec3(a.a>0.?a.r:A.r, A.g, b.a>0.?b.b:A.b);
  if(raw>.5) c=A.rgb; else if(bg) c=sky(dir,p); else if(he>.5) c=hero(base,L,p); else c=world(base,L,G.w,p,vec3(G.xy,0.));
  #if STYLE==1
  if(bg){ c.r=mix(c.r, a.a>0.?.2:c.r,.6); }                  // plate slip at the skyline
  #endif
  float dm; float e=edge(vUv+wb,dm);
  if(raw>.5) e*=0.;
  #if STYLE==3
  vec3 lineC=mix(vec3(.03,.015,.09),vec3(.32,.05,.36),smoothstep(50.,420.,dm)); 
  #elif STYLE==1
  vec3 lineC=mix(INK,vec3(.62,.2,.3),smoothstep(120.,620.,dm)); 
  #elif STYLE==2
  vec3 lineC=mix(vec3(.04),vec3(.55),smoothstep(60.,300.,dm));
  #elif STYLE==9
  vec3 lineC=lineCol(dm);
  #else
  vec3 lineC=INK;
  #endif
  c=mix(c,lineC,e);
  #if STYLE==9
  c=post(c,p,e,G.w,dir,he,raw);
  #endif
  #if STYLE==3 || GLOW==1
  { vec3 g=textureLod(t2,vUv,3.).rgb*.35+textureLod(t2,vUv,5.).rgb*.8+textureLod(t2,vUv,6.5).rgb*.9; 
    vec3 st=vec3(0.); for(int i=-4;i<=4;i++){ st+=textureLod(t2,vUv+vec2(float(i)*.022,0.),4.).rgb/(1.+abs(float(i))); } g+=st*.16;
    float m=max(g.r,max(g.g,g.b)); vec3 gc=g/max(m,.001); c=mix(c,gc,tone(p,.5,8.*S,min(m*.75,.75))*.6*step(.02,m)); c+=g*.42; }
  #endif
  // focus lines, wedges that point at the subject
  if(uLines>.001){ vec2 q=(vUv-uFocus)*vec2(uRes.x/uRes.y,1.); float an=atan(q.y,q.x); float r=length(q); float k=0.;
    for(int i=0;i<2;i++){ float N=i==0?70.:150.; float ci=floor((an/6.2832+.5)*N); float f=abs(fract((an/6.2832+.5)*N)-.5)*2.; float rr=h11(ci+uTick*13.+float(i)*50.);
      float st=mix(.95,.3,uLines)+rr*.55; float w=clamp((r-st)*1.5,0.,1.)*(.4+.6*rr); k=max(k,step(.35,rr)*smoothstep(w+.06,w-.06,f)*step(st,r)); }
    #if STYLE==2
    vec3 lc=vec3(.04);
    #elif STYLE==3
    vec3 lc=vec3(.75,.97,1.);
    #elif STYLE==9
    vec3 lc=FOCUSC;
    #else
    vec3 lc=vec3(1.,.98,.9);
    #endif
    c=mix(c,lc,k*(1.-he)*step(raw,.5)); }
  if(uSketch>.001){ // the eraser: a zigzag scrub back to pencil
    vec2 q=vUv; float row=(1.-q.y)*7.+q.x*.9; float ri=floor(row); float x=mod(ri,2.)<.5?q.x:1.-q.x; float at=(ri+x)/8.9; at+= (vn(p/(26.*S))-.5)*.03; float edgeN=abs(fract(row)-.5);
    float k=step(at,uSketch*1.12); float rim=smoothstep(.05,.0,uSketch*1.12-at)*k; 
    vec3 pc=pencil(vUv,p,e); pc=mix(pc,c,.035*step(.4,vn(p/(5.*S)))*(1.-uSketch)); if(he>.5||raw>.5) k*=smoothstep(.93,1.,uSketch);
    c=mix(c,pc,k); c=mix(c,vec3(1.,.55,.62),rim*.6*(1.-he)); }
  // paper
  #if STYLE==1
  c*=mix(vec3(1.),vec3(1.,.965,.87),.9);
  #endif
  c-=(h21(floor(p/S)+.5)-.5)*.035;
  outC=vec4(clamp(c,0.,1.),he);
}`

const FS_VERT = `out vec2 vUv; void main(){vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}`
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y)
// style: 0-4 for the built-in presses, or an object with your own GLSL (see CHAPTERS.md)
export function styleMaterial(style) {
  const o = typeof style === 'object' ? style : null, f = (x, d) => (x ?? d).toFixed(4)
  const code = o && `${o.defs || ''}\n${o.sky}\n${o.world}\n${o.line || 'vec3 lineCol(float d){return INK;}'}\n${o.post || 'vec3 post(vec3 c,vec2 p,float e,float d,vec3 dir,float he,float raw){return c;}'}`
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, defines: { STYLE: o ? 9 : style, LINEW: f(o?.lineW, 1), PLATES: f(o?.plates, 1), GLOW: o?.glow ? 1 : 0, FOCUSC: `vec3(${(o?.focus || [1, .98, .9]).map(x => f(x)).join(',')})` }, vertexShader: FS_VERT, fragmentShader: o ? STYLE.replace('/*STYLE9*/', code) : STYLE, depthTest: false, depthWrite: false,
    uniforms: { ...(o?.uniforms || {}), t0: { value: null }, t1: { value: null }, t2: { value: null }, uRes: { value: V2(1, 1) }, uFocus: { value: V2(.5, .5) }, uT: { value: 0 }, uTick: { value: 0 }, uSpeed: { value: 0 }, uSketch: { value: 0 }, uLines: { value: 0 }, uPx: { value: 1 }, uInv: { value: new THREE.Matrix4() } },
  })
}

// ---------------------------------------------------------------- page composite: gutters, split panels, transitions
const COMP = /* glsl */`
precision highp float; in vec2 vUv; out vec4 outC;
uniform sampler2D tA,tB,tL; uniform vec2 uRes,uLC,uC; uniform float uPx,uP,uSplit,uSplitAng,uInvert,uTick,uFrame,uSkew,uFade; uniform int uType; uniform vec4 uSZ; uniform vec4 uSO1,uSO2;
${NOISE}
vec3 paper(vec2 p){return vec3(.985,.975,.945)-.025*vn(p*.7/uPx)-.012*vn(p*.05/uPx);}
/*TRANSITIONS*/
vec4 scene(vec2 u){
  vec4 a=texture(tA,u); if(uType==0||uType==1) return a;
  /*TRCALL*/
  vec4 b=texture(tB,u); vec2 q=(u-uC)*vec2(uRes.x/uRes.y,1.);
  if(uType==2){ // the sound effect is the doorway
    float z=exp(mix(log(.10),log(46.),uP*uP*(.35+.65*uP))); float rot=(1.-uP)*-.22; q=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*q; vec2 l=q/z; l.y*=2.; l*=vec2(1.); 
    vec2 lu=l*.5+uLC*smoothstep(.0,.35,uP)+vec2(.5)*(1.-smoothstep(.0,.35,uP)); 
    vec4 m=(lu.x<0.||lu.x>1.||lu.y<0.||lu.y>1.)?vec4(0.):texture(tL,lu); float w=fwidth(m.r)+.02;
    vec3 c=a.rgb; float bl=smoothstep(.5-w,.5+w,m.b), g=smoothstep(.5-w,.5+w,m.g), r=smoothstep(.5-w,.5+w,m.r);
    c=mix(c,vec3(.04,.03,.08),bl); c=mix(c,vec3(1.),g); c=mix(c,b.rgb,r); return vec4(c,mix(a.a,b.a,r)*(1.-bl*(1.-r)));
  }
  // krackle eats the page
  float n=fbm(q*2.6+3.); float grow=uP*3.1-length(q)*.5-smoothstep(.25,.75,n)*1.35; float best=9.;
  for(int s=0;s<3;s++){ float sc=s==0?3.2:(s==1?6.5:13.); vec2 g=q*sc+float(s)*19.; vec2 i=floor(g),f=fract(g);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); vec2 h=h22(i+o); float r=clamp((grow-h21(i+o)*.4)*.9,0.,1.)*1.6*(.35+.95*h.x); if(r>.03) best=min(best,(length(o+h-f)-r)/sc); } }
  float e=.010; vec3 c=a.rgb; c=mix(c,vec3(1.,.82,.1),smoothstep(e*2.6,e*2.3,best)); c=mix(c,vec3(.04,.01,.1),smoothstep(e*1.5,e*1.2,best)); float ins=smoothstep(.002,-.002,best); c=mix(c,b.rgb,ins); return vec4(c,ins>.5?b.a:a.a*step(e*2.5,best));
}
void main(){
  vec2 p=vUv*uRes; vec2 u=vUv; float hero=0.; vec3 c;
  float asp=uRes.x/uRes.y;
  // panel frame: slightly crooked, hands may break out of it
  float m=uFrame*uPx; float sk=uSkew*uPx;
  vec2 q=vUv; float l=m+sk*(q.y-.5), r=uRes.x-m+sk*.7*(q.y-.5), b=m-sk*.5*(q.x-.5), t=uRes.y-m-sk*.6*(q.x-.5);
  float dist=min(min(p.x-l,r-p.x),min(p.y-b,t-p.y));
  if(uSplit>.001){ // slanted panels, each its own lens
    float s=(vUv.x-.5)*asp*cos(uSplitAng)+(vUv.y-.5)*sin(uSplitAng); float W=(asp*abs(cos(uSplitAng))+abs(sin(uSplitAng)))*.5;
    float b1=mix(-W*1.1,-W*.36,uSplit), b2=mix(W*1.1,W*.34,uSplit); float g=.011;
    float dd=min(abs(s-b1),abs(s-b2))-g; dist=min(dist,dd*uRes.y);
    vec2 o=vec2(0.); float z=1.; if(s<b1){z=uSZ.x;o=uSO1.xy;} else if(s<b2){z=uSZ.y;o=uSO1.zw;} else {z=uSZ.z;o=uSO2.xy;}
    z=mix(1.,z,uSplit); u=(vUv-.5)/z+.5+o*uSplit;
  }
  vec4 sc=scene(clamp(u,.001,.999)); c=sc.rgb; hero=uSplit>.001?0.:sc.a;
  float rule=2.6*uPx; vec3 pg=paper(p);
  float inside=smoothstep(-.7,.7,dist); 
  vec3 fr=mix(pg,vec3(.05,.04,.08),smoothstep(-rule-.7,-rule+.7,dist)); 
  if(uFrame>.01||uSplit>.001) c=mix(fr,c,max(inside,step(.5,hero)));
  if(uInvert>.5){ float v=dot(c,vec3(.3,.59,.11)); c=vec3(step(v,.42)); }
  c=mix(c,pg,uFade);
  outC=vec4(c,1.);
}`
// one material for each transition (together they take minutes to compile); all of them share one set of uniforms
export function compMaterial(name, uniforms) {
  const code = COMP.replace('/*TRANSITIONS*/', name ? TR_DEFS + '\n' + TR[name].glsl : '').replace('/*TRCALL*/', name ? `if(uType>=10) return tr_${name}(u,uP);` : '')
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: FS_VERT, fragmentShader: code, depthTest: false, depthWrite: false,
    uniforms: uniforms || {
      tA: { value: null }, tB: { value: null }, tL: { value: null }, uRes: { value: V2(1, 1) }, uPx: { value: 1 }, uP: { value: 0 }, uType: { value: 0 }, uLC: { value: V2(.5, .5) }, uC: { value: V2(.5, .5) },
      uSplit: { value: 0 }, uSplitAng: { value: .3 }, uSZ: { value: new THREE.Vector4(1, 1, 1, 1) }, uSO1: { value: new THREE.Vector4() }, uSO2: { value: new THREE.Vector4() },
      uInvert: { value: 0 }, uTick: { value: 0 }, uFrame: { value: 0 }, uSkew: { value: 0 }, uFade: { value: 0 },
    },
  })
}

// the smash: the outgoing page is a sheet of torn pieces
export function shardMesh() {
  const R = [0, .1, .24, .44, .72, 1.1, 1.8], N = 15, rnd = (i => () => { i = (i * 16807) % 2147483647; return i / 2147483647 })(77)
  const pts = R.map((r, i) => Array.from({ length: N }, (_, k) => { const a = (k + (rnd() - .5) * .75 + (i % 2) * .4) / N * Math.PI * 2, q = r * (1 + (rnd() - .5) * .28); return [Math.cos(a) * q, Math.sin(a) * q] }))
  const pos = [], cen = [], ran = [], e = []
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < N; k++) {
    const a = pts[i][k], b = pts[i][(k + 1) % N], c = pts[i + 1][(k + 1) % N], d = pts[i + 1][k]
    const m = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4], r = [rnd(), rnd(), rnd()]
    const quad = [[a, 0, 0], [b, 1, 0], [c, 1, 1], [a, 0, 0], [c, 1, 1], [d, 0, 1]]
    for (const [v, x, y] of quad) { pos.push(v[0], v[1], 0); cen.push(...m); ran.push(...r); e.push(x, y) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('cen', new THREE.Float32BufferAttribute(cen, 2)); g.setAttribute('ran', new THREE.Float32BufferAttribute(ran, 3)); g.setAttribute('ed', new THREE.Float32BufferAttribute(e, 2))
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { tA: { value: null }, uP: { value: 0 }, uAsp: { value: 1 }, uC: { value: V2(.5, .5) }, uPx: { value: 1 } },
    vertexShader: `in vec2 cen,ed; in vec3 ran; out vec2 u,e; out float sh; uniform float uP,uAsp; uniform vec2 uC;
      mat3 rot(vec3 a,float t){a=normalize(a);float s=sin(t),c=cos(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y-a.z*s,o*a.z*a.x+a.y*s,o*a.x*a.y+a.z*s,o*a.y*a.y+c,o*a.y*a.z-a.x*s,o*a.z*a.x-a.y*s,o*a.y*a.z+a.x*s,o*a.z*a.z+c);}
      void main(){ vec2 org=(uC-.5)*vec2(uAsp,1.); vec2 P=position.xy+org; u=P/vec2(uAsp,1.)+.5; e=ed; float d=length(cen);
        float crack=smoothstep(0.,.12,uP); float t=max(0.,uP-.1-d*.10-ran.x*.06)/.84; float k=t*t*1.6+t*.5;
        mat3 M=rot(vec3(ran.xy-.5,(ran.z-.5)*.6),k*5.*(ran.z-.35)*2.+crack*.03*(ran.x-.5)); vec3 q=M*vec3(position.xy-cen,0.);
        vec3 w=q+vec3(cen*(1.+k*2.1+crack*.012),0.)+vec3(org,0.); w.y-=k*k*.5; w.z+=k*(.5+ran.x*1.6);
        float pr=max(.08,1.-w.z*.42); sh=normalize(M*vec3(0.,0.,1.)).z; vec2 s=w.xy/pr; gl_Position=vec4(s/vec2(uAsp,1.)*2.,.5-w.z*.05,1.); if(w.z>2.2) gl_Position=vec4(9.); }`,
    fragmentShader: `precision highp float; in vec2 u,e; in float sh; out vec4 o; uniform sampler2D tA; uniform float uP,uPx;
      void main(){ vec2 f=min(e,1.-e); vec2 w=fwidth(e); float d=min(f.x/w.x,f.y/w.y); vec3 c=texture(tA,clamp(u,0.,1.)).rgb*mix(.6,1.,abs(sh));
        if(gl_FrontFacing){ vec2 g=fract(gl_FragCoord.xy/(9.*uPx))-.5; c=mix(vec3(.96,.92,.82),vec3(.98,.45,.5),step(length(g),.26)); }
        float wd=smoothstep(0.,.1,uP)*5.*uPx; c=mix(vec3(1.,.985,.95),c,smoothstep(wd-.7,wd+.7,d)); c=mix(vec3(.05,.04,.08),c,smoothstep(.6*uPx,1.7*uPx,d)); o=vec4(c,1.);} `,
  })
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m
}

export class Press {
  constructor(renderer) {
    this.r = renderer; this.quad = new THREE.Mesh(tri); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad); this.cam = new THREE.Camera()
    this.tick = 0; this.t = 0
  }
  size(w, h, px) {
    this.w = w; this.h = h; this.px = px
    this.g?.dispose()
    const g = this.g = new THREE.WebGLRenderTarget(w, h, { count: 3, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    g.textures[0].minFilter = g.textures[0].magFilter = THREE.LinearFilter
    const m = g.textures[2]; m.generateMipmaps = true; m.minFilter = THREE.LinearMipmapLinearFilter; m.magFilter = THREE.LinearFilter
  }
  target(w, h) { return new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }) }
  print(world, out) {
    const { r } = this, u = world.style.uniforms, cam = world.cam
    r.setRenderTarget(this.g); r.setClearColor(0, 0); r.clear(); r.render(world.scene, cam)
    u.t0.value = this.g.textures[0]; u.t1.value = this.g.textures[1]; u.t2.value = this.g.textures[2]
    u.uRes.value.set(this.w, this.h); u.uPx.value = this.px; u.uT.value = this.t; u.uTick.value = this.tick
    const fx = world.fx; u.uSpeed.value = fx.speed; u.uLines.value = fx.lines; u.uFocus.value.set(...fx.focus); u.uSketch.value = fx.sketch || 0
    const rot = new THREE.Matrix4().extractRotation(cam.matrixWorld); u.uInv.value.copy(rot).multiply(cam.projectionMatrixInverse)
    this.blit(world.style, out)
  }
  // the world and its style, compiled off the main thread for the targets they are drawn to
  async compile(world, out) {
    const { r } = this, sc = new THREE.Scene(), m = new THREE.Mesh(tri, world.style); m.frustumCulled = false; sc.add(m)
    r.setRenderTarget(this.g); const a = r.compileAsync(world.scene, world.cam); r.setRenderTarget(out); const b = r.compileAsync(sc, this.cam); r.setRenderTarget(null); await Promise.all([a, b])
  }
  // some drivers finish a material only when it is first drawn: draw them one by one, with a breath between, so the page never freezes for long
  async warm(world, breathe) {
    const { r } = this, all = [], seen = new Set(); world.scene.traverse(o => o.isMesh && all.push(o))
    for (const o of all) for (const m of [o.material].flat()) {
      const k = m.fragmentShader + m.side + JSON.stringify(m.defines) + !!o.isInstancedMesh + !!o.instanceColor + m.transparent; if (seen.has(k)) continue; seen.add(k); await breathe()
      const c = o.clone(false); c.material = m; c.frustumCulled = false; c.visible = true; c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; c.matrixWorld.makeScale(0, 0, 0)
      const s = new THREE.Scene(); s.matrixWorldAutoUpdate = false; s.children.push(c); r.setRenderTarget(this.g); r.render(s, world.cam)
    }
    await breathe()
  }
  blit(mat, out) { this.quad.material = mat; this.r.setRenderTarget(out || null); this.r.render(this.sc, this.cam) }
}
