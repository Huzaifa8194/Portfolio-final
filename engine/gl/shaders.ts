// Security-print shaders.
// Vertex: planes sit on a curved wall (barrel bend from screen position), which tightens with
// scroll velocity, and swell on hover.
// Fragment: every capture is engraved as intaglio line work in banknote ink on security paper.
// Under the UV torch, on hover, or with the lights off, the true colors fluoresce through.

export const vertex = /* glsl */ `
attribute vec3 position;
attribute vec2 uv;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uVelocity;
uniform float uHover;
uniform float uCurve;
uniform vec2 uViewport;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  float bend = sin(uv.x * 3.14159265);
  p.y += bend * uVelocity * 0.05;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec2 n = mv.xy / (uViewport * 0.5);
  float d = dot(n, n);
  float k = uCurve + abs(uVelocity) * 0.012 * step(0.001, uCurve);
  mv.xy *= 1.0 - k * d * 0.5;
  mv.xy *= 1.0 + uHover * 0.015 * step(0.001, uCurve);
  gl_Position = projectionMatrix * mv;
}`;

export const imageFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tMap;
uniform vec2 uImage;
uniform vec2 uPlane;
uniform float uTime;
uniform float uHover;
uniform float uVelocity;
uniform float uReveal;
uniform vec2 uMouse;
uniform vec2 uTorch;
uniform float uTorchR;
uniform float uTorchOn;
uniform float uUV;
uniform float uDpr;
uniform float uSeed;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uGlow;
uniform float uReady;

vec2 cover(vec2 uv) {
  vec2 r = vec2(min((uPlane.x / uPlane.y) / (uImage.x / uImage.y), 1.0), min((uPlane.y / uPlane.x) / (uImage.y / uImage.x), 1.0));
  return uv * r + (1.0 - r) * 0.5;
}

void main() {
  vec2 uv = 0.5 + (vUv - 0.5) * (1.0 - uHover * 0.04);
  vec2 t = cover(uv);
  float shift = abs(uVelocity) * 0.003;
  vec3 tex = vec3(texture2D(tMap, t + vec2(shift, 0.0)).r, texture2D(tMap, t).g, texture2D(tMap, t - vec2(shift, 0.0)).b);
  float lum = dot(tex, vec3(0.299, 0.587, 0.114));

  // Intaglio: wavy diagonal lines whose width carries the tone, cross-hatched in the shadows.
  vec2 fc = gl_FragCoord.xy / uDpr;
  float period = 4.6;
  float a1 = (fc.x + fc.y) * 0.7071 + sin(fc.y * 0.031 + uSeed) * 2.4 + sin(fc.x * 0.019 + uSeed * 2.0) * 1.8;
  float l1 = abs(fract(a1 / period) - 0.5) * 2.0;
  float tone = clamp(pow(1.0 - lum, 1.25) * 0.88, 0.0, 1.0) * uReveal;
  float ink = smoothstep(tone + 0.2, tone - 0.2, l1);
  float a2 = (fc.x - fc.y) * 0.7071 + sin(fc.x * 0.027 - uSeed) * 2.0;
  float l2 = abs(fract(a2 / period) - 0.5) * 2.0;
  float tone2 = clamp((tone - 0.5) * 2.0, 0.0, 1.0);
  ink = max(ink, smoothstep(tone2 + 0.2, tone2 - 0.2, l2));
  vec3 engraved = mix(uPaper, uInk, ink * 0.82);

  // UV torch: a soft lens in screen space.
  float dist = distance(fc, uTorch);
  float lens = smoothstep(uTorchR, uTorchR * 0.7, dist) * uTorchOn;
  float edge = smoothstep(uTorchR * 0.55, uTorchR, dist) * lens;
  vec3 lit = tex * 1.08 + vec3(0.04, 0.0, 0.08);
  float show = clamp(max(max(lens, uUV), uHover * 0.92), 0.0, 1.0);
  vec3 col = mix(engraved, lit, show);
  col = mix(col, col * 0.6 + uGlow * 0.4, edge * 0.3 * (1.0 - uUV));

  float a = smoothstep(0.0, 0.12, uReveal) * uReady;
  gl_FragColor = vec4(col * a, a);
}`;
