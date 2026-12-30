import { STOPS, TEXELS } from "./figures";
import { MARKS } from "./prints";

export const vertex = /* glsl */ `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D sheets, tracks;
uniform float time, from, to, change, arrive, shrink;
uniform vec3 keep;      // words stand left of x and below y, the menu above z, so sheets end there
uniform vec3 wind;      // pointer in view space, strength
uniform mat3 pose; uniform vec4 place; uniform mat4 lens;
in vec2 spot; in vec4 seed;
out vec3 vNormal, vView; out vec2 vUv; flat out float vTone, vPrint, vHero;

mat3 of(vec4 q) { q = normalize(q); vec3 a = q.xyz * 2.; float x = q.x*a.x, y = q.y*a.y, z = q.z*a.z, xy = q.x*a.y, xz = q.x*a.z, yz = q.y*a.z, wx = q.w*a.x, wy = q.w*a.y, wz = q.w*a.z;
  return mat3(1.-y-z, xy+wz, xz-wy, xy-wz, 1.-x-z, yz+wx, xz+wy, yz-wx, 1.-x-y); }
mat3 around(vec3 a, float r) { return of(vec4(normalize(a) * sin(r * .5), cos(r * .5))); }
mat3 tidy(mat3 m) { vec3 z = normalize(m[2] + vec3(0., 0., 1e-4)), x = m[0] - z * dot(z, m[0]); x = normalize(x + vec3(1e-4, 0., 0.)); return mat3(x, cross(z, x), z); }
vec4 stop(int k, float t) { return texelFetch(tracks, ivec2(k, int(t)), 0); }

void read(float figure, out vec3 at, out mat3 way, out float size, out vec4 look) {
  int x = gl_InstanceID, y = int(figure + .5) * ${TEXELS};
  vec4 a = texelFetch(sheets, ivec2(x, y), 0), q = texelFetch(sheets, ivec2(x, y + 1), 0), c = texelFetch(sheets, ivec2(x, y + 2), 0);
  look = texelFetch(sheets, ivec2(x, y + 3), 0);
  at = a.xyz; size = a.w; way = of(q);
  float swing = sin(time * (1.1 + seed.x) + seed.y * 40.);
  look.z += swing * .5 * c.w;
  if (c.x > -.5) {
    float t = fract(c.y + time * c.z), f = t * ${STOPS - 1}., u = fract(f); int k = min(int(f), ${STOPS - 2});
    vec4 p0 = stop(max(k - 1, 0), c.x), p = stop(k, c.x), n = stop(k + 1, c.x), n1 = stop(min(k + 2, ${STOPS - 1}), c.x);
    vec3 ahead = normalize(mix(n.xyz - p0.xyz, n1.xyz - p.xyz, u)), side = normalize(cross(ahead, vec3(0., 1., .02))), up = cross(side, ahead);
    vec4 here = mix(p, n, u); float loose = here.w;
    at = here.xyz + (side * a.x + up * a.y) * max(loose, .02) + up * swing * .12 * loose * c.w;
    if (loose == 0.) at = here.xyz + up * a.y;
    way = mat3(side, up, -ahead) * way * around(seed.xyz - .5, loose * loose * c.w * (seed.w * 5. + time * (.35 + seed.x * .5)));
    size *= max(look.w, smoothstep(0., .05, t) * (1. - smoothstep(.95, 1., t)));
  }
}
void main() {
  vec3 a, b; mat3 wa, wb; float sa, sb; vec4 la, lb;
  read(from, a, wa, sa, la); read(to, b, wb, sb, lb);
  float hero = gl_InstanceID == 0 ? 1. : 0.;
  // Every sheet leaves at its own moment, is lifted by the same gust and settles again.
  float m = clamp(change * 1.6 - seed.x * .6, 0., 1.); if (hero > .5) m = clamp(change * 1.25 - .2, 0., 1.);
  m = m * m * m * (m * (m * 6. - 15.) + 10.);
  float loose = 4. * m * (1. - m);
  vec3 at = mix(a, b, m) + ((seed.yzw - .5) * vec3(5., 4., 5.) + vec3(.8, 1.3, -1.)) * loose * (1. - hero * .8);
  mat3 way = tidy(wa * (1. - m) + wb * m) * around(seed.wyx - .5, loose * (3.4 - hero * 2.4));
  float size = mix(sa, sb, m), bend = mix(la.z, lb.z, m) + loose * (seed.z - .5) * 3.;
  if (hero < .5) size = max(size, .5 * loose * step(.45, seed.w));

  float h = clamp(arrive * 1.6 - seed.y * .6, 0., 1.); h = 1. - pow(1. - h, 3.);
  at += vec3(7., 6., -12.) * (1. - h) * (.4 + seed.z); way = way * around(seed.xyz - .5, (1. - h) * 5.);

  vec4 centre = vec4(pose * at * place.w + place.xyz, 1.); size *= place.w;
  vec2 off = centre.xy - wind.xy; float near = exp(-dot(off, off) * 1.6) * wind.z * (1. - hero);
  centre.xy += normalize(off + 1e-4) * near * .55; centre.z += near * .7; way = way * around(seed.yzx - .5, near * 1.5); bend += near * 1.5;

  vec4 on = lens * centre; vec2 see = on.xy / on.w;
  size *= mix(1., smoothstep(keep.x - .16, keep.x + .05, see.x) * smoothstep(keep.y - .02, keep.y + .16, see.y) * (1. - smoothstep(keep.z - .12, keep.z, see.y)), shrink * (1. - hero));

  // The sheet itself: as wide as A4, rolled a little around its long side.
  float r = clamp(bend, -2.4, 2.4); r = abs(r) < .02 ? .02 : r;
  float w = spot.x * .707 * r;
  vec3 local = vec3(sin(w) / r, spot.y, (1. - cos(w)) / r) * size, normal = vec3(-sin(w), 0., cos(w));
  mat3 all = pose * way; vec4 eye = centre + vec4(all * local, 0.);
  vNormal = all * normal; vView = -eye.xyz; vUv = vec2(spot.x + .5, .5 - spot.y); vHero = hero;
  vec4 look = m < .5 ? la : lb; vTone = look.x; vPrint = look.y;
  gl_Position = lens * eye;
}`;

export const fragment = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D prints; uniform vec4 cells[6]; uniform vec4 marks[${MARKS.length}]; uniform vec3 ground; uniform float reading;
in vec3 vNormal, vView; in vec2 vUv; flat in float vTone, vPrint, vHero; out vec4 pixel;
// Distance to a hand-drawn box, and how far around it a point lies.
vec2 box(vec2 p, vec4 r) { vec2 c = r.xy + r.zw * .5, d = (p - c) * vec2(.707, 1.), h = r.zw * .5 * vec2(.707, 1.) - .006; d += sin(p.yx * 90. + r.x * 9.) * .0008; vec2 q = abs(d) - h; return vec2(abs(length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .006), atan(d.y / h.y, d.x / h.x) / 6.2832 + .5); }
void main() {
  vec3 n = normalize(vNormal), e = normalize(vView); float front = gl_FrontFacing ? 1. : 0.; n *= front * 2. - 1.;
  vec4 c = cells[int(vPrint + .5)];
  vec3 ink = texture(prints, c.xy + vUv * c.zw).rgb, paper = vec3(.96, .955, .93);
  vec3 colour = paper;
  if (vTone > .5) colour = vec3(.85, .045, .025);
  if (vTone > 1.5) colour = vec3(.07, .2, .86);
  if (front > .5) {
    if (vTone > .5) { float light = vPrint > 3.5 && vPrint < 4.5 ? ink.r : 1. - ink.r; colour = mix(colour, vec3(1., .95, .92), light * .9); }
    else colour *= ink * ink;
    if (vHero > .5 && vPrint < .5 && reading > 0.) for (int i = 0; i < ${MARKS.length}; i++) {
      float t = clamp(reading * ${MARKS.length + 2}. - float(i), 0., 1.); if (t <= 0.) continue;
      vec2 b = box(vUv, marks[i]); float soft = fwidth(b.x) + .0006; bool last = i == ${MARKS.length - 1};
      float line = (1. - smoothstep(last ? .0032 : .0019, (last ? .0032 : .0019) + soft, b.x)) * step(b.y, t);
      colour = mix(colour, last ? vec3(.8, .03, .015) : vec3(.02, .1, .8), line);
    }
  } else colour *= .94;
  vec3 key = normalize(vec3(-.35, .85, .6));
  float lit = max(dot(n, key), 0.), through = max(dot(-n, key), 0.) * .28, rim = pow(1. - abs(dot(n, e)), 3.);
  colour *= .34 + lit * .66 + through + max(dot(n, vec3(.8, -.1, .5)), 0.) * .16 + rim * .1;
  // A thin darker edge keeps neighbours apart.
  vec2 q = min(vUv, 1. - vUv) / max(fwidth(vUv), 1e-5); colour *= .74 + .26 * smoothstep(0., 1.6, min(q.x, q.y));
  float far = smoothstep(14., 34., length(vView)); colour = mix(colour, ground, far * .94);
  pixel = vec4(mix(colour * 12.92, 1.055 * pow(max(colour, 0.), vec3(1. / 2.4)) - .055, step(.0031308, colour)), 1.);
}`;
