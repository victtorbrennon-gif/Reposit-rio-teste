/* glass.js: Liquid Glass UI (MIT, github.com/bilalgursen/liquid-glass), arquivos em glass/vendor. Gerado por tools/build-glass.mjs: não edite à mão. */
(()=>{function Ve(n,e,{omega:a,zeta:s},d){let m=n.x-e;if(s>.9995){let k=n.v+a*m,x=Math.exp(-a*d);n.x=e+(m+k*d)*x,n.v=(n.v-a*k*d)*x}else{let k=a*Math.sqrt(1-s*s),x=(n.v+s*a*m)/k,u=Math.exp(-s*a*d),p=Math.cos(k*d),C=Math.sin(k*d),A=(m*p+x*C)*u;n.x=e+A,n.v=u*k*(x*p-m*C)-s*a*A}let f=Math.max(1,Math.abs(e)),y=Math.abs(n.x-e)<5e-4*f&&Math.abs(n.v)<.005*f;return y&&(n.x=e,n.v=0),!y}var Rn={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},me={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1},jn={...Rn,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},Io={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},lo={...Rn,stack:3.5,hold:.5},pr={...jn,stack:lo.stack,hold:lo.hold},pt={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},gt={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},Me={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},Vt={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function Kn(n){return Vt.on?Math.min(Math.max(Vt.reach*n,Vt.reachMin),Math.max(Vt.reachMin,Vt.reachMax)):0}var Wt={wait:.117,lead:.05,stagger:.02,from:.5,seed:.35,grown:.55,grownStep:.05,overshoot:.06,softness:.26},Yn=new WeakSet;var ho=`[data-glass-tempo=quick]{--glass-swap-time:.25s;--glass-swap-ease:cubic-bezier(0.23,1,0.32,1);--glass-letter-time:.25s;--glass-letter-ease:cubic-bezier(0.23,1,0.32,1)}
[data-glass-tempo=default]{--glass-swap-time:.38s;--glass-swap-ease:cubic-bezier(.2,.8,.2,1);--glass-letter-time:.4s;--glass-letter-ease:ease-out}`;function uo(n,e,a=.55){return e>0?Math.sign(n)*e*(1-1/(Math.abs(n)*a/e+1)):0}var be=(n,e,a)=>n+(e-n)*a,X=(n,e=0,a=1)=>Math.max(e,Math.min(a,n)),It=(n,e,a)=>{let s=X((a-n)/(e-n));return s*s*(3-2*s)},bn=(n,e,a)=>[be(n[0],e[0],a),be(n[1],e[1],a),be(n[2],e[2],a)],fo=n=>`rgb(${Math.round(n[0]*255)} ${Math.round(n[1]*255)} ${Math.round(n[2]*255)})`,Wo=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function In(n){for(let e=n;e;e=e.parentElement){let a=getComputedStyle(e).backgroundColor;if(Wo(a))return a}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}var vn=120,co=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],Xo=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,Uo=`#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uHalf, uLightDir;
uniform float uUnit, uDevicePx, uRadius, uBevel, uBodyX, uBand, uFieldRadius;
// The body's four corners, where they differ (GlassLens.corners): top left, top right, bottom
// right, bottom left. uCorners is their radius, uFieldCorners the radius the bend follows at each
// (as uRadius and uFieldRadius, which all four equal on every other glass).
uniform vec4 uCorners, uFieldCorners;
uniform vec3 uDrop;
// More droplets (GlassLens.droplets), four at most: centre, radius, bridge softness.
uniform vec4 uDrops[4];
uniform float uDropCount;
uniform vec4 uBlob;
uniform vec2 uBlobShape, uBlobNeck, uBlobFade;
uniform float uRim, uCaustic, uInner, uTopRefl, uTopBase, uRimWidth, uFresnel;
uniform float uShadow, uShadowSoft, uShadowOffset, uShadowFlush;
uniform float uLightMix, uEdgeClear;
uniform vec3 uSurface, uColor, uBorder;
uniform float uBorderWidth, uBorderAlpha;
// An outline (GlassLens.outline): its colour and opacity, and its width.
uniform vec4 uOutline;
uniform float uOutlineWidth;
uniform sampler2D uBack, uFront;
uniform float uTextured, uRefract, uMag, uDisp, uBlurCenter, uBlurEdge, uBlurShift, uFrost, uFrostBlur, uFrostMix;
uniform float uFrostEdge, uSaturation, uBendCurve, uEdgeBand;
uniform vec2 uRadial;
uniform vec4 uBezel;
uniform float uBezelShine;
uniform vec4 uGlow;
uniform vec2 uGlowHalo;
uniform float uGlowBlob;
uniform vec4 uLight;
uniform vec4 uBlobMat;
uniform vec4 uBlobLine;
uniform vec4 uBlobLook;
// The frost of large glass, worked out beforehand at a fraction of the size (FROST_PASS in the
// engine). uFrostPass.x: 0 = no such picture, the frost is worked out here as ever; 1 = this draw
// is that picture; 2 = this draw reads it. Then how many pixels one of its texels covers each
// way, and 1 / (that x the picture's size), to find a pixel in it.
uniform sampler2D uFrostPic;
uniform vec4 uFrostPass;
// How many halvings smaller the picture of the page was painted (BACK_SKIP in the engine): its
// mip levels are read that many lower.
uniform float uBackSkip;
uniform float uCssPx;
uniform sampler2D uAround;
uniform vec4 uAroundBox;
uniform float uAroundScale, uReach;
uniform vec4 uMirror, uSeen;
uniform vec2 uBounce;
uniform float uFall, uSoft;
uniform vec2 uUnder;
// The glass this one melts into (COHESION), up to four, in this glass's design units. uNear: centre
// (from the lens centre) and half size. uNearShape: corner radius, the radius its bend follows (as
// uFieldRadius), the bridge's softness, bevel. What the two share across the bridge: uNearTint
// (tint colour and how much of it covers clear glass, or the colour of tinted glass), uNearLine
// (rim line colour and opacity), uNearLook (bend, 1 = clear, rim line width, cursor light angle),
// uNearShade (shadow, its softness and offset, its design unit in this glass's), uNearMirror (as
// uMirror.z, uReach and uSoft, and how much it mirrors, \xD7 this glass's) and the light of a press,
// uNearGlow and uNearLight (as uGlow and uLight).
// uNearPair: 1 = that glass's canvas lies over this one's; how joined the two are (0 = apart, 1 =
// the bridge between them has some body: the light of a press on either fills both).
uniform float uNearCount;
uniform vec4 uNear[4], uNearShape[4], uNearTint[4], uNearLine[4], uNearLook[4], uNearShade[4], uNearMirror[4], uNearGlow[4], uNearLight[4];
uniform vec2 uNearPair[4];
// How far the light of a press runs into the glass it reaches before it has faded (\xD7 its half height).
uniform float uNearFade;
out vec4 outColor;

// design units -> texture uv (textures are uploaded flipped: top row at v = 1)
vec2 toUv(vec2 d) {
  vec2 q = d * uUnit;
  return clamp(vec2(q.x / uSize.x, 1.0 - q.y / uSize.y), vec2(0.0005), vec2(0.9995));
}
vec3 backdrop(vec2 st, float lod) {
  vec4 c = textureLod(uBack, st, max(lod - uBackSkip, 0.0));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// What surrounds the glass (GlassLens.reflection), at a point of the canvas in design units and
// blurred over spread. Where the picture is empty, or there is none, it is the surface colour.
vec3 around(vec2 d, float spread) {
  vec2 st = clamp((d - uAroundBox.xy) / uAroundBox.zw, vec2(0.002), vec2(0.998));
  vec4 c = textureLod(uAround, vec2(st.x, 1.0 - st.y), log2(max(spread * uAroundScale, 1.0)));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// Frosted glass: the backdrop under a gaussian blur of deviation sigma (design units),
// gathered from 32 taps on a golden-angle spiral out to 2.5 deviations. Each tap reads a
// mip about as wide as the gap between taps, so the frost stays smooth while the backdrop moves.
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod) * w;
    total += w;
  }
  return sum / total;
}
// The sharp bend: the backdrop at p pushed by bend, its colours split slightly.
vec3 bent(vec2 p, vec2 bend, float split, float lod) {
  return vec3(
    backdrop(toUv(p + bend * (1.0 + split)), lod).r,
    backdrop(toUv(p + bend), lod).g,
    backdrop(toUv(p + bend * (1.0 - split)), lod).b);
}
float roundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// The body: a rounded box with a radius of its own in each corner. (The four distances agree
// where the quadrants meet: away from a corner, a rounded box does not depend on its radius.)
float bodyRect(vec2 p, vec4 r) {
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
// The glass shape: a pill body, smoothly unioned with a separating droplet.
float bodyShape(vec2 p) {
  float body = bodyRect(p - vec2(uBodyX, 0.0), uCorners);
  if (uDrop.y > 0.0) {
    float d = length(p - vec2(uDrop.x, 0.0)) - uDrop.y;
    float k = max(uDrop.z, 1e-3);
    float h = clamp(0.5 + 0.5 * (d - body) / k, 0.0, 1.0);
    body = mix(d, body, h) - k * h * (1.0 - h);
  }
  // A row of droplets: each melts into the body and the droplets before it, so they leave as a chain.
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uDropCount) break;
    body = melt(length(p - uDrops[i].xy) - uDrops[i].z, body, max(uDrops[i].w, 1e-3));
  }
  return body;
}
// ...and with the optional second box (uBlobShape.y = its bridge softness, 0 = none).
float blobSoft(vec2 p) {
  float k = uBlobShape.y;
  if (uBlobNeck.y > 0.0) {
    float n = (p.x - uBlobNeck.x) / uBlobNeck.y;
    // A peaked falloff: as the softness drops, the bridge thins into a thread before it breaks.
    k *= exp(0.2 - sqrt(n * n + 0.04));
  }
  // On a small body the bridge belongs to the side that faces the second box: towards the far
  // edge the softness fades out (uBlobFade: how much, and how far in), or it raises a ridge there.
  if (uBlobFade.x > 0.0) {
    float back = smoothstep(-uHalf.y, -uHalf.y + 2.0 * uHalf.y * max(uBlobFade.y, 0.01), p.y * sign(uBlob.y));
    k *= mix(1.0, back, uBlobFade.x);
  }
  return max(k, 1e-3);
}
// The glass's own shape: the body, its droplet and its blob.
float selfShape(vec2 p) {
  float s = bodyShape(p);
  if (uBlobShape.y <= 0.0) return s;
  return melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), s, blobSoft(p));
}
// A glass this one melts into (COHESION): a rounded box.
float nearBox(int i, vec2 p) {
  return roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].x);
}
// The shape: its own, melted into every glass within reach.
float shape(vec2 p) {
  float s = selfShape(p);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
  return s;
}
// What casts the drop shadow: the body alone once a blob has a glass of its own.
float caster(vec2 p) {
  return uBlobShape.y > 0.0 && uBlobLine.z > 0.5 ? bodyShape(p) : shape(p);
}
// The body with corners at least as round as the bend is deep (see uBand in main).
float field(vec2 p) {
  float f = bodyRect(p - vec2(uBodyX, 0.0), uFieldCorners);
  if (uBlobShape.y > 0.0) f = melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), f, blobSoft(p));
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    f = melt(roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].y), f, max(uNearShape[i].z, 1e-3));
  }
  return f;
}
// The reference darkens linear colour; on sRGB values the same factor is k^(1/2.2).
float dim(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
vec3 dim(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
// Radial bend (the SVG card's): towards the centre, strongest at the rim, fading over the
// half size. uRadial is the full bend per axis (design units); uEdgeBand / 0.35 = bendDepth.
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
// d = shape(q): the caller has it already.
vec2 radialBend(vec2 q, float d) {
  vec2 c = q - vec2(uBodyX, 0.0);
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -c / max(length(c), 1e-4) * k * uRadial;
}
// Frost after the bend: every tap is bent on its own, and taps outside the glass are left
// out (the SVG filter saw nothing beyond the card), so the rim keeps its colour.
vec3 frostedRadial(vec2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t = q + r * vec2(cos(a), sin(a));
    // One shape per tap: it masks the tap and bends it.
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(toUv(uCenter + t + radialBend(t, dt)), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(toUv(uCenter + q + radialBend(q, dq)), lod);
}
// How much of the frost this deep in the glass is read from the picture (0 = worked out here).
// Within four of the picture's texels of the rim it is worked out in full: it changes too fast
// there for a smaller picture. The picture fades in over the inner half of that band.
float frostDeep(float d) {
  if (uFrostPass.x < 1.5) return 0.0;
  float band = 4.0 * uFrostPass.y * uDevicePx;
  return 1.0 - smoothstep(-band, -0.5 * band, d);
}
vec3 frostPicture() {
  return texture(uFrostPic, gl_FragCoord.xy * uFrostPass.zw).rgb;
}

void main() {
  // The frost's own pass draws one texel for every uFrostPass.y pixels each way, and a little
  // past the rim, so that a pixel on the rim finds its neighbours in the picture.
  bool pre = uFrostPass.x > 0.5 && uFrostPass.x < 1.5;
  vec2 fc = pre ? gl_FragCoord.xy * uFrostPass.y : gl_FragCoord.xy;
  float frostReach = pre ? 1.0 + 2.0 * uFrostPass.y * uDevicePx : 1.0;
  vec2 px = vec2(fc.x, uSize.y - fc.y);
  vec2 local = px / uUnit - uCenter;
  float dist = shape(local);

  // Melted into other glass (COHESION), both canvases draw one body: each its own side of the line
  // where the two glasses are as near (side: how much nearer the nearest neighbour is here). What
  // the look depends on is shared across the bridge: a neighbour takes r / (1 + \u03A3 r) of it, none
  // deep in this glass, half on that line, all of it deep in its own glass. Both canvases work out
  // the same values on the line, so it does not show. Without neighbours, each is this glass's own.
  float side = -1.0;
  float share = 1.0;
  float mine = dist;
  float nearTotal = 1.0;
  float nearT[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float nearD[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float shadowAmount = uShadow;
  float shadowSoft = uShadowSoft;
  float shadowOffset = uShadowOffset;
  float ny = local.y / uHalf.y;
  float nx = (local.x - uBodyX) / uHalf.x;
  float ly = local.y;
  vec2 lightDir = uLightDir;
  vec3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  vec3 mirrorShape = vec3(uMirror.z, uReach, uSoft);
  float glowNear = 0.0;
  float lightNear = 0.0;
  float ownLight = 1.0;
  if (uNearCount > 0.0) {
    mine = selfShape(local);
    float nearest = 1e9;
    float sumScale = 1.0;
    float sumBevel = uBevel;
    float sumRefract = uRefract;
    vec3 sumShadow = vec3(uShadow, uShadowSoft, uShadowOffset);
    vec3 sumPlace = vec3(ny, nx, ly);
    vec2 sumDir = uLightDir;
    vec3 sumLine = uBorder * lineAlpha;
    float sumAlpha = lineAlpha;
    float sumWidth = uBorderWidth * lineAlpha;
    vec3 sumMirror = mirrorShape;
    float apartAll = 0.0;
    float glowJoined = 0.0;
    float lightJoined = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float d = nearBox(i, local);
      nearD[i] = d;
      nearest = min(nearest, d);
      // How far this point has gone over to the neighbour: 0 to 1 across the bridge's softness.
      float t = clamp(0.5 + (mine - d) / max(uNearShape[i].z, 1e-3), 0.0, 1.0);
      nearT[i] = t;
      float r = t / max(1.0 - t, 1e-4);
      nearTotal += r;
      vec4 n = uNear[i];
      sumScale += r * uNearShade[i].w;
      sumBevel += r * uNearShape[i].w;
      sumRefract += r * uNearLook[i].x;
      sumShadow += r * uNearShade[i].xyz;
      sumPlace += r * vec3((local.y - n.y) / n.w, (local.x - n.x) / n.z, local.y - n.y);
      sumDir += r * vec2(cos(uNearLook[i].w), sin(uNearLook[i].w));
      float a = uNearLine[i].w;
      sumLine += r * a * uNearLine[i].rgb;
      sumAlpha += r * a;
      sumWidth += r * a * uNearLook[i].z;
      sumMirror += r * uNearMirror[i].xyz;
      // The light of a press on either glass: shared like the rest while they are apart, and all of
      // it everywhere once they are joined, so it runs on through the whole body.
      // ...fading as it goes deeper into this glass from the line between them, as a reflection would.
      float join = uNearPair[i].y * exp(-max(d - mine, 0.0) / max(uHalf.y * uNearFade, 0.5));
      float apart = r * (1.0 - join);
      apartAll += apart;
      vec2 gd = (local - uNearGlow[i].xy) / max(uNearGlow[i].z, 1.0);
      float glow = uNearGlow[i].w * exp(-dot(gd, gd));
      float light = uNearLight[i].w * max(1.0 - length(local - uNearLight[i].xy) / max(uNearLight[i].z, 1e-3), 0.0);
      glowNear += apart * glow;
      lightNear += apart * light;
      glowJoined += join * glow;
      lightJoined += join * light;
    }
    side = mine - nearest;
    share = clamp(0.5 - side / (4.0 * uDevicePx), 0.0, 1.0);
    // Lengths built into the look (in design units) follow the shared design unit.
    scale = sumScale / nearTotal;
    bevel = sumBevel / nearTotal;
    refract = sumRefract / nearTotal;
    blurShift = uBlurShift + log2(max(scale, 1e-3));
    shadowAmount = sumShadow.x / nearTotal;
    shadowSoft = sumShadow.y / nearTotal;
    shadowOffset = sumShadow.z / nearTotal;
    ny = sumPlace.x / nearTotal;
    nx = sumPlace.y / nearTotal;
    ly = sumPlace.z / nearTotal;
    if (dot(sumDir, sumDir) > 1e-6) lightDir = normalize(sumDir);
    lineAlpha = sumAlpha / nearTotal;
    if (sumAlpha > 1e-4) {
      lineColor = sumLine / sumAlpha;
      lineWidth = sumWidth / sumAlpha;
    }
    mirrorShape = sumMirror / nearTotal;
    glowNear = glowNear / nearTotal + glowJoined;
    lightNear = lightNear / nearTotal + lightJoined;
    ownLight = 1.0 - apartAll / nearTotal;
  }

  // Drop shadow: tight + ambient, kept near the glass, faded before the canvas edge.
  float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
  // (uShadowFlush: the shadow is whole from the edge on, with no lighter band between it and the glass.)
  float outside = mix(smoothstep(-4.0 * scale, 14.0 * scale, dist), 1.0, uShadowFlush);
  float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
  float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));
  float border = min(min(px.x, px.y), min(uSize.x - px.x, uSize.y - px.y));
  float sh = clamp((near + far) * shadowAmount * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, 1.0 - dim(1.0 - sh));

  // Glow (see below): its strength here. It stays inside the glass unless a halo is asked for
  // (uGlowHalo: 1 = around the body, 2 = around the blob; and how much).
  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
    if (uGlowHalo.x > 0.5) {
      // Past that edge it brightens the page the same way: the page's own colour at its
      // brightest, laid over just thick enough to lift the surface colour to L^(1 / (1 + halo)).
      float edgeDist = uGlowHalo.x > 1.5 ? roundRect(local - uBlob.xy, uBlob.zw, uBlobShape.x) : bodyRect(local - vec2(uBodyX, 0.0), uCorners);
      float halo = glowAt * uGlowHalo.y * exp(-max(edgeDist, 0.0) / 28.0) * smoothstep(0.0, 14.0, border);
      float pageL = max(dot(uSurface, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float pageMax = max(max(uSurface.r, uSurface.g), uSurface.b);
      float cover = clamp((pow(pageL, 1.0 / (1.0 + halo)) / pageL - 1.0) * pageMax / max(1.0 - pageMax, 1e-3), 0.0, 1.0);
      outsideCol = vec4(uSurface / max(pageMax, 1e-3) * cover, cover + outsideCol.a * (1.0 - cover));
    }
  }

  // Outside the glass the shadow (and the halo) is the whole pixel: about half of every canvas
  // stops here, before the bevel, the bend and the light are worked out.
  float aa = max(fwidth(dist), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  // Past the line, the neighbour's own canvas draws the body: here only this glass's share of the
  // shadow the two cast together. Along the line the two canvases cross-fade over a few px: the
  // one beneath draws its glass a little past the line, and the one above fades in over it, so
  // what little the two pictures differ by (each blurs its own picture of the page) does not show
  // as a line. cover: how much of the glass this canvas draws here.
  float cover = 1.0;
  if (uNearCount > 0.0) {
    outsideCol *= share;
    float fade = 4.0 * uCssPx;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float s = mine - nearD[i];
      if (uNearPair[i].x > 0.5) cover *= step(s, fade + 2.0 * uDevicePx);
      else cover *= smoothstep(fade, -fade, s);
    }
    if (cover <= 0.0 && !pre) {
      outColor = outsideCol * (1.0 - mask);
      return;
    }
  }
  if (mask <= 0.0 && !pre) {
    outColor = outsideCol;
    return;
  }

  // The lighting belongs to the body. A melted blob takes none of it (no reflection, inner
  // shading, rim light or caustic): its face stays flat, and the light fades out where it begins.
  float lit = 1.0;
  if (uBlobShape.y > 0.0) lit = 1.0 - smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners));
  // A blob with a glass of its own: its tint, frost and bend take over where the light leaves.
  float own = (1.0 - lit) * uBlobLine.z;
  float frostCover = mix(uFrost, uBlobMat.x, own);
  float frostBlur = mix(uFrostBlur, uBlobMat.y, own);
  float bendCurve = mix(uBendCurve, uBlobMat.z, own);
  float edgeBand = mix(uEdgeBand, uBlobMat.w, own);

  // Surface normal from the bevel height field.
  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);

  vec3 glass;
  if (uTextured > 0.5 && uBezel.x > 0.0) {
    // Bezel bend (Glisse's optics, MIT). uBezel: the bevel's width, the pull at the very edge
    // (design units), the zoom, and how far apart the colours are read along the pull.
    // The way in from the rim turns smoothly round each corner: that of a shape whose corners
    // are at least as round as the bevel is wide (the field; see uFieldRadius).
    float fd = field(local);
    vec2 way = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
    float x = clamp(-dist / uBezel.x, 0.0, 1.0);
    float pull = uBezel.y * (1.0 - sqrt((2.0 - x) * x));
    vec2 middle = uCenter + vec2(uBodyX, 0.0);
    vec2 base = middle + (local - vec2(uBodyX, 0.0)) / uBezel.z - way * pull;
    vec2 spread = way * pull * uBezel.w;
    // (Read apart by under a fifth of a device px, the colours are one reading.)
    bool split = dot(spread, spread) * uUnit * uUnit >= 0.04;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted: each colour gathers its own patch, where the weight of its readings lies.
      // (Deep in large glass it is read from the frost's own picture, as on every other bend.)
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) {
        vec3 here = split
          ? vec3(frosted(base + spread * 0.7778, frostBlur).r, frosted(base, frostBlur).g, frosted(base - spread * 0.7778, frostBlur).b)
          : frosted(base, frostBlur);
        frost = mix(here, frost, deep);
      }
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = frost;
    } else if (split) {
      // Seven readings along the bend: red weighted to the far end, blue to the near, green
      // between, each as soft as the readings are apart, so the colours run into each other.
      float wide = max(log2(max(length(spread) * uUnit / 3.0, 1.0)), 0.0);
      vec3 a = backdrop(toUv(base + spread), wide);
      vec3 b = backdrop(toUv(base + spread * 0.6667), wide);
      vec3 c = backdrop(toUv(base + spread * 0.3333), wide);
      vec3 d = backdrop(toUv(base), wide);
      vec3 f = backdrop(toUv(base - spread * 0.3333), wide);
      vec3 g = backdrop(toUv(base - spread * 0.6667), wide);
      vec3 k = backdrop(toUv(base - spread), wide);
      glass = vec3(
        (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
        (b.g * 0.3333 + c.g * 0.6667 + d.g + f.g * 0.6667 + g.g * 0.3333) / 3.0,
        (f.b * 0.3333 + g.b * 0.6667 + k.b) * 0.5);
    } else {
      glass = backdrop(toUv(base), 0.0);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    // Radial bend, then frost: the old SVG card's rim.
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    // Refraction: magnify the middle, bend inwards at the rim, split colours slightly.
    // A lens with square corners (uBand > 0) bends deeper than its corner radius. The
    // bend then follows a shape whose corners are at least that round: on the real
    // shape its direction would break along the diagonals. Mask and light keep the real shape.
    float bendEdge = edge;
    vec2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    vec2 magnified = local / (uMag * h + 1.0);
    vec2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35 * (1.0 - own);
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    vec2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted (inside the glass only: outside, nothing of it shows). The frost hides the
      // colour split, so one bent point is enough; uFrostMix lets the sharp bend show through.
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    // Vibrancy: what shows through, more (or less) saturated; a blob's own glass has its own.
    float vivid = mix(uSaturation, uBlobLook.w, own);
    if (vivid != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, vivid), 0.0);
  } else {
    // Tinted glass: its own colour in the middle, thinning towards the rim.
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  // (The frost's own pass ends here: where there is no frost, its picture is empty.)
  if (pre) {
    outColor = vec4(0.0);
    return;
  }

  // Top reflection.
  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase) * lit;
  vec3 topDim = dim(1.0 - vec3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  vec3 seenThrough = glass;

  // Frosted resting state: a still lens is the flat highlight colour.
  glass = mix(glass, mix(uColor, uBlobLook.rgb, own), frostCover * step(0.5, uTextured));
  // Melted into a neighbour (COHESION), the glass turns into that one's tint or colour across the
  // bridge. Clear glass beside tinted turns all the way by the line, for the tinted side cannot
  // draw what lies behind: that one keeps its own look, and the clear side meets it there.
  float mirrorShare = 1.0;
  if (uNearCount > 0.0) {
    vec3 sumLook = glass;
    float sumW = 1.0;
    float sumMirrors = 1.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      bool clearNear = uNearLook[i].y > 0.5;
      float t = clearNear == (uTextured > 0.5) ? nearT[i] : (clearNear ? 0.0 : min(1.0, 2.0 * nearT[i]));
      float w = t / max(1.0 - t, 1e-4);
      vec3 look = clearNear ? mix(seenThrough, uNearTint[i].rgb, uNearTint[i].a) : mix(uSurface, uNearTint[i].rgb, 1.0 - edge * uEdgeClear) * topDim;
      sumLook += w * look;
      sumW += w;
      sumMirrors += w * uNearMirror[i].w;
    }
    glass = sumLook / sumW;
    // What it mirrors is shared the same way: towards tinted glass, which mirrors nothing, it fades
    // out. Each canvas mirrors its own picture of the surroundings, so the mirror fades out across
    // the bridge too, to nothing on the line: the middle of one body mirrors nothing anyway.
    mirrorShare = sumMirrors / sumW;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      mirrorShare *= 1.0 - 4.0 * nearT[i] * (1.0 - nearT[i]);
    }
  }

  // Inner shading: just inside the rim, a wide band on the left, a deep ring.
  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner * lit;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  // Rim light + fresnel; leans a little towards the cursor when there is one.
  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);
  // What this point of the glass mirrors. The bevel is a curved mirror: its very edge looks far
  // out, the way the rim faces there, and the look shortens with depth, down to nothing at the
  // band's inner end (uMirror.z). So a neighbour's picture is squeezed into the rim, deepest
  // where it is nearest and thinner as the rim turns away from it: a crescent on a round glass,
  // on a pill a band that tapers round the ends. Each point gathers a soft patch of the
  // surroundings (uSoft wide) at three places along its look, so the picture has no hard edge.
  // What the glass lies on is gathered the same way on the rim's inner side, as far in as the
  // look goes out (no further than the glass's shorter half): the mirror shows what differs from
  // that, so a picture the glass lies on is not taken for a neighbour. It counts once it differs
  // from the page's surface by more than a neighbour's colour can reach in through those soft
  // patches (uUnder: from where, and where in full): on a plain page it is the surface itself.
  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  vec2 rimAt = uCenter + local - dir * dist;
  vec2 across = vec2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  vec3 seen = vec3(0.0);
  vec3 under = mirrors ? vec3(0.0) : uSurface;
  for (int i = 0; i < 3; i++) {
    float ahead = look * (0.4 + 0.3 * float(i));
    vec2 at = rimAt + dir * ahead;
    seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * uSeen[i];
    if (mirrors) {
      vec2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * uSeen[i];
    }
  }
  vec3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  // The light is white where it lands; the far side and the bottom are lit by what bounces back
  // from the surroundings, and take their colour (white from anything dark or grey).
  float seenMax = max(max(seen.r, seen.g), seen.b);
  vec3 bounce = mix(vec3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  vec3 rimCol = mix(vec3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim)) * lit;

  // Reflection: the rim mirrors what differs from what the glass lies on (the page's surface, or
  // the picture under it). A neighbour of another colour shows on the rim that faces it; a darker
  // one dims it a little. What lies under the glass itself shows through it and is mirrored
  // nowhere: the tint covers the glass to its edge.
  // (uMirror: on the line, in the band inside it, that band's depth, the dimming. uSeen.w: the gain.)
  // much: how far what is seen differs from what is under; hue: that difference at full strength.
  vec3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  vec3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  // On the rim it is the rim light's own line, no thicker; the band begins inside that line.
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(lit * max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  // What it lacks of the colour under the glass is taken out of the glass; then the glass is
  // lifted towards the neighbour's colour: dark glass mirrors it on any page.
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  // Glow: light let in at one point, fading smoothly with distance. It brightens whatever glass
  // is near, evenly from the middle to the rim, a melted blob included (the halo is above),
  // unless the light is kept to the body (uGlowBlob: how much of it the blob takes).
  // Melted, the light of a press on a neighbour runs on into this side of the bridge.
  float glassL = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  float glowHere = glowAt * mix(uGlowBlob, 1.0, lit);
  if (uNearCount > 0.0) glowHere = glowHere * ownLight + glowNear;
  glass *= pow(glassL, 1.0 / (1.0 + glowHere)) / glassL;

  // Pointer light (LIGHT): white laid over the glass, strongest where the press landed and falling
  // off evenly to nothing at its radius. (uLight: its centre, its radius, how white.)
  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (uNearCount > 0.0) white = white * ownLight + lightNear;
  if (white > 0.0) glass = mix(glass, vec3(1.0), min(white, 1.0));

  // Caustic: warm light gathering inside the bottom edge.
  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic * lit;

  // Bordered body (outline buttons): a flat line just inside the edge.
  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  // An outline on the very edge, over that line: what is left of the line shows just inside it.
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);
  // The light on a bezel's rim (Glisse's, as iOS draws it): a line brightest at the very edge
  // and gone 1.22px in, slightly bowed. A light from the upper left lights the left side and the
  // top, its echo the right side and the bottom; it fades out over the corners between and is a
  // little wider on the two it faces.
  if (uBezelShine > 0.0) {
    float toLight = abs(dir.x + dir.y);
    float along = max(-dist, 0.0) / (1.22 * uCssPx * sqrt(max(1.0, toLight)));
    if (along < 1.0) glass = mix(glass, vec3(1.0), uBezelShine * pow(min(1.0, toLight), 1.5) * (1.0 - pow(along, 1.5)));
  }
  // ...and the line of a blob with its own glass, in its own shade.
  glass = mix(glass, vec3(uBlobLine.w), smoothstep(-uBlobLine.x - aa, -uBlobLine.x + aa, dist) * uBlobLine.y * own);
  vec4 col = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask * cover);
  // Front layer (selected labels) sits on the frosted pill and fades as the lens clears.
  vec4 fg = texture(uFront, gl_FragCoord.xy / uSize) * mask * cover * uFrost * step(0.5, uTextured);
  outColor = fg + col * (1.0 - fg.a);
}
`;function $o(){let n=document.createElement("canvas"),e=n.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!e)return null;let a=(t,o)=>{let c=e.createShader(t);return c?(e.shaderSource(c,o),e.compileShader(c),c):null},s=a(e.VERTEX_SHADER,Xo),d=a(e.FRAGMENT_SHADER,Uo),m=e.createProgram();if(!s||!d||!m)return null;if(e.attachShader(m,s),e.attachShader(m,d),e.linkProgram(m),!e.getProgramParameter(m,e.LINK_STATUS)){for(let t of[s,d])e.getShaderParameter(t,e.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",e.getShaderInfoLog(t));return null}e.useProgram(m),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let f=e.getAttribLocation(m,"a");e.enableVertexAttribArray(f),e.vertexAttribPointer(f,2,e.FLOAT,!1,0,0);let y=()=>{let t=document.createElement("canvas");return{canvas:t,ctx:t.getContext("2d")}},k=t=>{e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,t?e.LINEAR_MIPMAP_LINEAR:e.LINEAR)},x=t=>{let o=e.createTexture();return e.bindTexture(e.TEXTURE_2D,o),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),k(t),t&&e.generateMipmap(e.TEXTURE_2D),o},u=y(),p=(t,o,c,i)=>{let r=o.width,l=o.height;if(!t.tex||t.w!==r||t.h!==l?(t.tex&&e.deleteTexture(t.tex),t.tex=e.createTexture(),e.bindTexture(e.TEXTURE_2D,t.tex),k(c),e.texStorage2D(e.TEXTURE_2D,c?Math.floor(Math.log2(Math.max(r,l)))+1:1,e.RGBA8,r,l),t.w=r,t.h=l,i=null):e.bindTexture(e.TEXTURE_2D,t.tex),i&&u.ctx){let h=Math.min(r,Math.max(u.canvas.width,i.w)),M=Math.min(l,Math.max(u.canvas.height,i.h));(u.canvas.width!==h||u.canvas.height!==M)&&(u.canvas.width=h,u.canvas.height=M),i={x:Math.min(i.x,r-h),y:Math.min(i.y,l-M),w:h,h:M};let b=u.ctx;b.globalCompositeOperation="copy",b.imageSmoothingEnabled=!1,b.drawImage(o,i.x,i.y,i.w,i.h,0,0,i.w,i.h),e.texSubImage2D(e.TEXTURE_2D,0,i.x,l-i.y-i.h,e.RGBA,e.UNSIGNED_BYTE,u.canvas)}else i=null,e.texSubImage2D(e.TEXTURE_2D,0,0,0,e.RGBA,e.UNSIGNED_BYTE,o);return c&&e.generateMipmap(e.TEXTURE_2D),i??null},C=y(),A=y();if(!C.ctx||!A.ctx)return null;let N=12,O=new Map,ee=0,K=(t,o)=>{let c=y();return c.canvas.width=t,c.canvas.height=o,c},w=(t,o,c,i)=>{let r=`${t}x${o}|${c}x${i}`,l=O.get(r);if(!l){if(O.size>=N){let h="",M=1/0;for(let[B,g]of O)g.used<M&&([h,M]=[B,g.used]);let b=O.get(h);for(let B of b?[b.back,b.front]:[])B&&(B.canvas.width=B.canvas.height=0);O.delete(h)}O.set(r,l={back:K(t,o),front:null,used:0})}return c&&!l.front&&(l.front=K(c,i)),l.used=++ee,l},F={most:2},ue=(t,o)=>{let c=t.refraction;if(!c||t.blob?.material||X(c.blurMix??1)<1)return 0;let i=Math.max(0,c.blur??0)*Math.min(1,Math.max(.05,t.tune?.frostEdge??1))*o;return i>0?X(Math.floor(Math.log2(i*.8)-.5),0,F.most):0},T=new Map,Z=y();if(!Z.ctx)return null;let Ee=[],pe=new Map,oe=.5,Ze=400,De=2e3,Y=!1,R=!1,ce={back:x(!0),front:x(!1)};e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,ce.front),e.activeTexture(e.TEXTURE0);let V=120;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.uniform1i(e.getUniformLocation(m,"uBack"),0),e.uniform1i(e.getUniformLocation(m,"uFront"),1),e.uniform1i(e.getUniformLocation(m,"uAround"),2);let ge={area:15e4,sigma:5,texel:2.5,most:3};e.uniform1i(e.getUniformLocation(m,"uFrostPic"),3);let H=e.getUniformLocation(m,"uFrostPass"),J=0,Q={tex:null,fbo:null,w:0,h:0,broken:!1},ut=(t,o)=>{if(Q.broken)return!1;if(Q.tex&&Q.w>=t&&Q.h>=o)return!0;let c=Math.max(Q.w,t),i=Math.max(Q.h,o);return Q.tex&&e.deleteTexture(Q.tex),Q.tex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,Q.tex),k(!1),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,c,i),Q.fbo??(Q.fbo=e.createFramebuffer()),e.bindFramebuffer(e.FRAMEBUFFER,Q.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,Q.tex,0),Q.broken=e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE,e.bindFramebuffer(e.FRAMEBUFFER,null),Q.w=c,Q.h=i,!Q.broken},Ft=new Map,vt=t=>(Ft.has(t)||Ft.set(t,e.getUniformLocation(m,t)),Ft.get(t)??null),qe=[],We=[],Nt=[],E=(t,o,c,i,r)=>{We.push(t),Nt.push(c===void 0?1:i===void 0?2:r===void 0?3:4),qe.push(o,c??0,i??0,r??0)},Et=new Map,at=()=>{for(let t=0;t<We.length;t++){let o=t*4,c=qe[o],i=qe[o+1],r=qe[o+2],l=qe[o+3],h=Et.get(We[t]);if(h&&h[0]===c&&h[1]===i&&h[2]===r&&h[3]===l)continue;h?[h[0],h[1],h[2],h[3]]=[c,i,r,l]:Et.set(We[t],h=[c,i,r,l]);let M=vt(We[t]);Nt[t]===1?e.uniform1f(M,c):Nt[t]===2?e.uniform2f(M,c,i):Nt[t]===3?e.uniform3f(M,c,i,r):e.uniform4f(M,c,i,r,l)}},tn=new WeakMap,ve=new Set,Xt=window.matchMedia("(prefers-reduced-motion: reduce)"),bt=!1,Bt=document.createElement("canvas");Bt.width=Bt.height=1;let S=Bt.getContext("2d",{willReadFrequently:!0}),At=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,et=new Map,kt=t=>{if(!S)return[1,1,1,1];let o=At.test(t)&&!/currentcolor/i.test(t),c=o?et.get(t):void 0;if(c)return[c[0],c[1],c[2],c[3]];let i=document.createElement("span");i.style.color=t,document.body.appendChild(i);let r=getComputedStyle(i).color;i.remove(),S.clearRect(0,0,1,1),S.fillStyle=r,S.fillRect(0,0,1,1);let[l,h,M,b]=S.getImageData(0,0,1,1).data;return o&&(et.size>400&&et.clear(),et.set(t,[l/255,h/255,M/255,b/255])),[l/255,h/255,M/255,b/255]},we={x:0,y:0,active:!1,moved:!1,mix:0},de={x:0,y:0,over:null,id:-1},he=new Map,Mt=!1,tt=t=>t.canvas.parentElement,qt=t=>!!t.blob&&Math.abs(de.x-(t.sx-t.bodyX+t.blob.x))<=t.blob.hx&&Math.abs(de.y-(t.sy+t.blob.y))<=t.blob.hy,Yt=(t,o)=>{if((Math.abs(de.x-o.sx)>o.hx||Math.abs(de.y-o.sy)>o.hy)&&!qt(o))return!1;if(o.free)return!0;let c=tt(t);return!!c&&de.over instanceof Node&&c.contains(de.over)&&!c.matches(':disabled, [data-disabled], [aria-disabled="true"]')},jt=t=>{let o=tt(t);for(let[c,i]of he){let r=tt(c);if(c!==t&&!i.free&&c.visible&&o&&r&&r!==o&&o.contains(r)&&Yt(c,i))return!1}return!0},Ut=(t,o,c)=>{let i=he.get(t);if(!i)return!1;let r=i.press||i.key,l=pt.on&&r?pt.press:0;if(c){let h=i.glow.x!==l;return i.glow.x=l,i.glow.v=0,h}return Ve(i.glow,l,r?{omega:2*Math.PI/Math.max(pt.rise,.01),zeta:X(1-pt.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(pt.fade,.01),zeta:1},o)},Pt=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",nt=new Map,v=(t,o=!1)=>{if(o)return{...v(t),...Io};if(t<=0)return Rn;if(t>=1)return jn;let c={...Rn};for(let i of Object.keys(c))c[i]=be(Rn[i],jn[i],t);return c},P=(t,o,c,i,r,l=!1,h=!1)=>{let M=tt(t);if(!M)return null;let b=nt.get(t);b||nt.set(t,b={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let B=M.getBoundingClientRect();b.glow.x<.08&&(b.spread.x=b.spread.v=0),b.x=o===void 0?0:X(o-(B.left+B.width/2),-B.width/2,B.width/2),b.y=c===void 0?0:X(c-(B.top+B.height/2),-B.height/2,B.height/2),b.choice=!!i,b.halo=l,b.brief=h,b.height=(i??r??M).offsetHeight,b.small=i?0:1-It(2,2.4,(r??M).offsetWidth/Math.max(b.height,1));let g=v(b.small,b.brief);return b.level=Math.min(Math.max(b.glow.x,0)+(i?g.select:1),g.stack),b.hold=g.hold,ae(),b},D=(t,o,c)=>{let i=nt.get(t);if(!i)return!1;if(c){let B=i.glow.x!==0;return i.glow.x=i.glow.v=i.spread.x=i.spread.v=i.hold=0,B}let r=i.by!==-1||i.key||i.hold>0,l=i.hold>0;i.hold=Math.max(0,i.hold-o);let h=v(i.small,i.brief),M=Ve(i.glow,r?i.level:0,{omega:r?h.riseSpeed:h.fadeSpeed,zeta:1},o),b=Ve(i.spread,r||i.glow.x>.004?1:0,{omega:h.spreadSpeed,zeta:1},o);return l||M||b&&i.glow.x>.004},z=t=>{let o=nt.get(t);if(!o||o.glow.x<=.004)return;let c=v(o.small,o.brief),i=Math.max(.5,t.grow??1),r=X(o.spread.x),l=o.choice?c.selectReach+c.selectSpread*r:c.reach+c.spread*r;return{x:o.x/i,y:o.y/i,r:o.height*l,amount:Math.max(0,o.glow.x)*c.amount,blob:1,halo:o.halo?{around:"body",amount:c.halo}:void 0}},_=new Map,Te=t=>{let o=_.get(t);return o||_.set(t,o={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),o},se=(t,o)=>{let c=t.getBoundingClientRect();return{x:c.left+c.width/2-o.x.x,y:c.top+c.height/2-o.y.x}},Ye=(t,o)=>{o.by=null,t.held=!1},st=(t,o,c)=>{let i=_.get(t);if(!i&&t.grow===void 0)return!1;let r=tt(t);if(!r)return!1;let l=i??Te(t);l.by&&(t.pull!==!0||!Me.on)&&Ye(t,l);let h=1,M=1,b=!1;if(c)l.x.x=l.x.v=l.y.x=l.y.v=l.driftX=l.driftY=0;else if(l.by||l.x.x!==0||l.y.x!==0||l.x.v!==0||l.y.v!==0||l.driftX!==0||l.driftY!==0){let _e=Math.max(r.offsetWidth,1),Xe=Math.max(r.offsetHeight,1),Be=Math.max(_e,Xe),Ge=Be<=Me.smallUntil,ne=0,Ae=0,U=l.by;if(U){let q=se(r,l),$e=Ge?U.nowX-U.x-(q.x-U.cx):U.nowX-X(U.nowX,q.x-_e/2,q.x+_e/2),te=Ge?U.nowY-U.y-(q.y-U.cy):U.nowY-X(U.nowY,q.y-Xe/2,q.y+Xe/2),Se=Ge?Me.smallReach+Me.smallReachPerPx*Be:Math.min(Me.reachMax,Me.reach+Me.reachPerPx*Be);ne=uo($e,Se,Me.resistance),Ae=uo(te,Se,Me.resistance),o>0&&(l.driftX+=((q.x-U.lastX)/o-l.driftX)*Math.min(1,o*Me.driftIn),l.driftY+=((q.y-U.lastY)/o-l.driftY)*Math.min(1,o*Me.driftIn)),U.lastX=q.x,U.lastY=q.y}else l.driftX=Math.abs(l.driftX)<1?0:l.driftX*Math.exp(-o*Me.driftOut),l.driftY=Math.abs(l.driftY)<1?0:l.driftY*Math.exp(-o*Me.driftOut);let Fe=U?{omega:2*Math.PI/(Me.follow+Me.followPerPx*U.size),zeta:1}:{omega:2*Math.PI/Me.release,zeta:1-Me.releaseBounce},rt=Ve(l.x,ne,Fe,o),Ne=Ve(l.y,Ae,Fe,o),it=Ge?Me.smallStretchMax:Me.stretchMax,j=(q,$e,te)=>Math.min(it,Me.stretch*Math.abs(q.x)/$e+Me.stretchPerSpeed*Math.abs(q.v)+Me.stretchPerDrift*Math.abs(te)),yt=j(l.x,_e,l.driftX),Ue=j(l.y,Xe,l.driftY);h=(1+yt)/Math.sqrt(1+Ue),M=(1+Ue)/Math.sqrt(1+yt),b=!!U||rt||Ne||l.driftX!==0||l.driftY!==0}let B=Math.abs(l.x.x)>.01||Math.abs(l.y.x)>.01,g=`${l.x.x.toFixed(3)}px`,$=`${l.y.x.toFixed(3)}px`,W=B?l.own?`calc(${l.own[0]} + ${g}) calc(${l.own[1]??"0px"} + ${$})`:`${g} ${$}`:"",G=t.grow??1,le=Math.abs(h-1)<1e-4&&Math.abs(M-1)<1e-4,Le=le?G===1?"":G.toFixed(4):`${(G*h).toFixed(5)} ${(G*M).toFixed(5)}`;(W!==l.moved||Le!==l.scaled)&&(b=!0),W!==l.moved&&(r.style.translate=l.moved=W),Le!==l.scaled&&(r.style.scale=l.scaled=Le);let I=t.pulled??(t.pulled={x:0,y:0,sx:1,sy:1});return I.x=B?l.x.x:0,I.y=B?l.y.x:0,I.sx=le?1:h,I.sy=le?1:M,b},ie=t=>{let o=we.x-t.screenX,c=we.y-t.screenY,i=Math.hypot(o,c),r=t.cursorLight?we.mix:0;return{aim:r>0&&i>.5?Math.round(Math.atan2(c,o)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:r}},ct=(t,o)=>{let c=pt.on&&o.pointerLight!==!1?X(t.glow.x):0;if(c<=0)return null;let i=.2126*o.surface[0]+.7152*o.surface[1]+.0722*o.surface[2],r=t.onBlob&&t.blob?Math.max(t.blob.hx,t.blob.hy):Math.max(o.hx,o.hy),l=X(pt.size*2*r,pt.sizeMin,Math.max(pt.sizeMin,pt.sizeMax));return[t.x,t.y,l,c*X(be(pt.strengthDark,pt.strength,It(.25,.6,i)))]},Ce=4,Kt=Array.from({length:Ce},(t,o)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(c=>`${c}[${o}]`)),$t=Array.from({length:Ce},(t,o)=>`uNearPair[${o}]`),ot=Kt[0].length*4+2,Tt=t=>t.refraction?t.strength*Math.max(0,t.tune?.mirror??1)*X((1-t.refraction.frost)/.4):0,Dt=t=>{let o=t.reflection?X(t.reflection.height*me.reach,me.reachMin,Math.max(me.reachMin,me.reachMax)):0;return{deep:Math.max(.01,me.depth)*Math.max(1,Math.min(t.hx,t.hy,o||1/0)),reach:Tt(t)>0&&t.reflection?o:0,soft:Math.max(0,me.soft)*o}},fe=new Map,Gt=new Set,un=!1,Gn=(t,o)=>{let c=tt(t);if(!c||!o||o.width<2||o.height<2)return null;let i=o.scale&&o.scale>0?o.scale:1,r=Math.max(0,Math.min(o.radius,o.hx-.5,o.hy-.5)),l=o.refraction?(o.band??0)*o.unit:0;return{v:t,m:o,host:c,g:i,sx:o.screenX,sy:o.screenY,x:o.screenX+o.bodyX*i,y:o.screenY,hx:Math.max(o.hx,.5*o.unit)*i,hy:Math.max(o.hy,.5*o.unit)*i,r:r*i,fr:Math.min(Math.max(r,l),Math.max(0,Math.min(o.hx,o.hy)-.5))*i,rest:vn*o.unit*i,du:o.unit*i}},Fn=(t,o,c,i,r)=>{let l=1/t.du,h=o.m,M=h.refraction,b=h.border?Math.max(0,h.borderWidth??1):0,B=h.border??h.color;r.push((o.x-t.sx)*l,(o.y-t.sy)*l,o.hx*l,o.hy*l),r.push(o.r*l,o.fr*l,Math.max(c*l,.001),Math.max(h.bevel,2)*o.du*l),r.push(h.color[0],h.color[1],h.color[2],M?X(M.frost):0),r.push(B[0],B[1],B[2],b>0?X(h.borderAlpha??1):0),r.push((M?.refract??0)*o.du*l,M?1:0,b*o.g*l,ie(h).aim),r.push(h.shadow*h.strength,h.shadowSoftness*o.du*l,h.shadowOffset*o.du*l,o.du*l);let g=Dt(h),$=Tt(t.m);r.push(g.deep*o.g*l,g.reach*o.g*l,g.soft*o.g*l,$>0?Tt(h)/$:0);let W=h.glow??z(o.v);W?r.push((o.sx+W.x*o.g-t.sx)*l,(o.sy+W.y*o.g-t.sy)*l,W.r*o.g*l,Math.max(0,W.amount)):r.push(0,0,1,0);let G=he.get(o.v),le=G?ct(G,h):null;le?r.push((o.sx+le[0]*o.g-t.sx)*l,(o.sy+le[1]*o.g-t.sy)*l,le[2]*o.g*l,le[3]):r.push(0,0,1,0),r.push(t.host.compareDocumentPosition(o.host)&Node.DOCUMENT_POSITION_FOLLOWING?1:0,i)},re=t=>{let o=[],c=new Set;for(let h of ve){if(h.button!==!0||!h.visible)continue;c.add(h);let M=t.get(h);M===void 0&&t.set(h,M=h.lens(!1));let b=Gn(h,M);b&&o.push(b)}Gt=c;let i=new Set,r=new Set,l=new Set;for(let h of o){let M=[];for(let W of o){if(W===h||h.host.contains(W.host)||W.host.contains(h.host))continue;let G=Kn(Math.min(h.rest,W.rest));if(G<=0)continue;let le=Math.max(Math.abs(W.x-h.x)-h.hx-W.hx,Math.abs(W.y-h.y)-h.hy-W.hy),Le=G*(1-It(.5,1,le/G));Le>.05&&M.push({b:W,gap:le,k:Le,join:(1-It(G/4,G/2,le))*X(Vt.light)})}M.sort((W,G)=>W.gap-G.gap);let b=[],B=[];for(let{b:W,k:G,join:le}of M.slice(0,Ce))Fn(h,W,G,le,b),B.push(W.host);let g=fe.get(h.v);((g?.length??0)!==b.length||b.some((W,G)=>W!==g[G]))&&i.add(h.v),b.length?(fe.set(h.v,b),l.add(h.v)):fe.delete(h.v);let $=h.v.near??[];($.length!==B.length||B.some(W=>!$.includes(W)))&&(h.v.near=B.length?B:void 0,r.add(h.v))}for(let h of[...fe.keys()])l.has(h)||(fe.delete(h),i.add(h));return{changed:i,regrouped:r}},dt={grain:32,most:.85},je=(t,o,c,i,r,l)=>{let h=o.refraction;if(!h?.part||l||(h.blur??0)>0||(h.radial??0)>0||h.bezel&&h.bezel.depth>0||h.magnify<=-1||o.blob||o.droplet&&o.droplet.r>0||o.droplets?.length||t.button===!0&&Vt.on&&fe.get(t)?.length)return null;let M=o.unit,b=h.magnify>=0?1:1/(1+h.magnify),B=Math.max(o.hx,M/2)+2,g=Math.max(o.hy,M/2)+2,$=Math.abs(h.refract)*(1+.35*Math.abs(h.dispersion))*M,W=Math.max(h.blurCenter,h.blurEdge)+Math.log2(Math.max(M*c/2.27,.001)),G=2**(Math.ceil(Math.max(W,0))+2)+4,le=(Be,Ge,ne)=>{let Ae=Math.max(0,Math.floor(X(Be*c,0,ne)-G)),U=Math.min(ne,Math.ceil(X(Ge*c,0,ne)+G)),Fe=Math.min(ne,Math.ceil((U-Ae)/dt.grain)*dt.grain);return[Math.max(0,Math.min(Ae,ne-Fe)),Fe]},[Le,I]=le(o.cx+Math.min(0,b*(o.bodyX-B))-$,o.cx+Math.max(0,b*(o.bodyX+B))+$,i),[_e,Xe]=le(o.cy-b*g-$,o.cy+b*g+$,r);return I*Xe<dt.most*i*r?{x:Le,y:_e,w:I,h:Xe}:null},Ke=(t,o)=>!t||!!o&&t.x<=o.x&&t.y<=o.y&&t.x+t.w>=o.x+o.w&&t.y+t.h>=o.y+o.h,Je={pad:3,most:.85},xt=(t,o,c,i,r,l)=>{if(r||l||t.blob||t.droplet&&t.droplet.r>0||t.droplets?.length)return null;let h=t.unit,M=Math.max(t.hx/h,.5),b=Math.max(t.hy/h,.5),B=M,g=b,$=b;if(t.shadow*t.strength>0){let Be=t.shadowSoftness,Ge=t.shadowOffset;if(!(Be>0)||!Number.isFinite(Ge))return null;B=M+1.5*Be,g=b+Math.max(0,Be-Ge,1.5*Be-1.6*Ge),$=b+Math.max(0,Be+Ge,1.5*Be+1.6*Ge)}let W=h*o,G=(t.cx+t.bodyX)/h,le=t.cy/h,Le=Math.max(0,Math.floor((G-B)*W)-Je.pad),I=Math.min(c,Math.ceil((G+B)*W)+Je.pad),_e=Math.max(0,Math.floor((le-g)*W)-Je.pad),Xe=Math.min(i,Math.ceil((le+$)*W)+Je.pad);return I>Le&&Xe>_e&&(I-Le)*(Xe-_e)<Je.most*c*i?{x:Le,y:_e,w:I-Le,h:Xe-_e}:null},Rt=(t,o,c,i)=>{let r=i!==void 0?i:t.lens(o),l=tn.get(t);if(l||tn.set(t,l={sent:[],box:""}),!r||r.width<2||r.height<2){t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height),l.sent.length=0;return}let h=`${r.left}|${r.top}|${r.width}|${r.height}`;if(h!==l.box){l.box=h;let L=t.canvas.style;L.left=`${r.left}px`,L.top=`${r.top}px`,L.width=`${r.width}px`,L.height=`${r.height}px`}let M=Math.min(window.devicePixelRatio||1,2),b=Math.max(2,Math.round(r.width*M)),B=Math.max(2,Math.round(r.height*M));(t.canvas.width!==b||t.canvas.height!==B)&&(t.canvas.width=b,t.canvas.height=B,l.sent.length=0);let g=r.unit,$=r.refraction,W=!0,G,le,Le=!!$&&$.paint.length>1,I=ue(r,M),_e=$?.part?je(t,r,M,b,B,I):null;if($){G=T.get(t),G||T.set(t,G={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null});let L=performance.now(),Ie=G.w===b&&G.h===B&&G.skip===I,Re=Ke(G.held,_e);if(W=!c&&Ie&&Re&&L-G.at<V,!W){let ke=I?Math.max(2,Math.ceil(b/2**I)):b,Zt=I?Math.max(2,Math.ceil(B/2**I)):B,mt=w(ke,Zt,Le?b:0,Le?B:0);mt.back.ctx.setTransform(1,0,0,1,0,0),mt.back.ctx.clearRect(0,0,ke,Zt),I?mt.back.ctx.setTransform(ke/r.width,0,0,Zt/r.height,0,0):mt.back.ctx.setTransform(M,0,0,M,0,0),Le&&mt.front&&(mt.front.ctx.setTransform(1,0,0,1,0,0),mt.front.ctx.clearRect(0,0,b,B),mt.front.ctx.setTransform(M,0,0,M,0,0)),W=$.paint(mt.back.ctx,(mt.front??A).ctx)===!1&&Ie&&Re,W||(le=mt,G.w=b,G.h=B,G.skip=I,G.at=L)}}qe.length=We.length=Nt.length=0;let Xe=$?X((1-$.frost)/.4):0,Be=r.strength*Math.max(0,r.tune?.mirror??1)*Xe,Ge=Be>.001?r.reflection:void 0;if(o&&r.reflection&&!Ge){let L=pe.get(t);L&&(L.due=!0)}let ne;if(Ge){let L=pe.get(t);L||pe.set(t,L={pic:{tex:null,w:0,h:0},w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1});let Ie=L,Re=X(Ge.height*me.reach,me.reachMin,Math.max(me.reachMin,me.reachMax)),ke=Math.max(2,Math.ceil((r.width+2*Re)*oe)),Zt=Math.max(2,Math.ceil((r.height+2*Re)*oe)),mt=performance.now();if((o||Ge.live&&c||L.w!==ke||L.h!==Zt||L.reach!==Re)&&(L.due=!0),L.due&&L.w&&Y&&!Ge.live&&mt-L.at<De)L.busy=!0;else if(L.due&&L.w&&mt-L.at<Ze)L.timer||(L.timer=window.setTimeout(()=>{Ie.timer=0,pe.get(t)===Ie&&(t.repaint=!0,ae())},Ze-(mt-L.at)));else if(L.due){L.due=!1,(Z.canvas.width!==ke||Z.canvas.height!==Zt)&&(Z.canvas.width=ke,Z.canvas.height=Zt);let On=Z.ctx;On.setTransform(1,0,0,1,0,0),On.clearRect(0,0,ke,Zt),On.setTransform(oe,0,0,oe,Re*oe,Re*oe),Ge.paint(On,Re),ne=L,L.w=ke,L.h=Zt,L.at=mt,L.left=r.left,L.top=r.top,L.reach=Re,Ee.push(L),W=!1}E("uAroundBox",(L.left-r.left-L.reach)/g,(L.top-r.top-L.reach)/g,L.w/oe/g,L.h/oe/g),E("uAroundScale",oe*g),E("uReach",Re/g)}else E("uAroundBox",0,0,1,1),E("uAroundScale",1),E("uReach",0);E("uTextured",$?1:0),E("uRefract",$?.refract??0),E("uMag",$?.magnify??0),E("uDisp",$?.dispersion??0),E("uBlurCenter",$?.blurCenter??0),E("uBlurEdge",$?.blurEdge??0),E("uBlurShift",Math.log2(Math.max(g*M/2.27,.001))),E("uFrost",$?.frost??0),E("uBackSkip",I),E("uFrostBlur",Math.max(0,$?.blur??0)/g),E("uFrostMix",X($?.blurMix??1));let Ae=Math.max(0,$?.radial??0);E("uRadial",Ae*window.innerWidth/g,Ae*window.innerHeight/g);let U=$?.bezel&&$.bezel.depth>0?$.bezel:void 0;E("uBezel",U?U.depth/g:0,U?U.bend/g:0,U?X(U.zoom??1,.25,8):1,U?Math.max(0,U.split??0):0),E("uBezelShine",U?X(U.shine??0):0),E("uCssPx",1/g),E("uSize",b,B),E("uUnit",g*M),E("uDevicePx",1/(g*M)),E("uCenter",r.cx/g,r.cy/g),E("uHalf",Math.max(r.hx/g,.5),Math.max(r.hy/g,.5));let Fe=Math.max(0,Math.min(r.radius,r.hx-.5,r.hy-.5)/g);E("uRadius",Fe);let rt=$?U?U.depth/g:r.band??0:0;E("uBand",rt);let Ne=L=>Math.min(Math.max(L,rt),Math.max(0,(Math.min(r.hx,r.hy)-.5)/g));E("uFieldRadius",Ne(Fe));let[it,j,yt,Ue]=r.corners?r.corners.map(L=>Math.max(0,Math.min(L,r.hx-.5,r.hy-.5)/g)):[Fe,Fe,Fe,Fe];E("uCorners",it,j,yt,Ue),E("uFieldCorners",Ne(it),Ne(j),Ne(yt),Ne(Ue)),E("uBodyX",r.bodyX/g),E("uDrop",(r.droplet?.x??0)/g,(r.droplet?.r??0)/g,(r.droplet?.k??0)/g);let q=r.droplets,$e=q?Math.min(co.length,q.length):0;E("uDropCount",$e);for(let L=0;L<$e;L++)E(co[L],q[L].x/g,q[L].y/g,q[L].r/g,q[L].k/g);let te=r.blob;E("uBlob",(te?.x??0)/g,(te?.y??0)/g,(te?.hx??0)/g,(te?.hy??0)/g),E("uBlobShape",(te?.r??0)/g,(te?.k??0)/g),E("uBlobNeck",(te?.neck?.x??0)/g,(te?.neck?.w??0)/g),E("uBlobFade",te?.fade?.amount??0,te?.fade?.reach??.5);let Se=te?.material;E("uBlobMat",X(Se?.frost??0),Math.max(0,Se?.blur??0)/g,Math.max(.05,Se?.bendCurve??1.6),.35*Math.max(.05,Se?.bendDepth??1)),E("uBlobLine",Math.max(0,Se?.borderWidth??0)/g,X(Se?.borderAlpha??0),Se?1:0,X(Se?.borderShade??1));let Pe=Se?.color??r.color;E("uBlobLook",Pe[0],Pe[1],Pe[2],Math.max(0,Se?.saturation??r.tune?.saturation??1)),E("uBevel",Math.max(r.bevel,2));let ye=r.tune??{};E("uRim",.55*r.strength*(ye.rim??1)),E("uCaustic",.08*r.strength*(ye.caustic??1)),E("uInner",.1*r.strength*(ye.inner??1)),E("uTopRefl",.3*r.strength*(ye.reflection??1)),E("uTopBase",.02*r.strength*(ye.reflection??1)),E("uRimWidth",Math.max(.05,ye.rimWidth??1)),E("uFresnel",.02*(ye.fresnel??1));let Oe=r.reflection?X(r.reflection.height*me.reach,me.reachMin,Math.max(me.reachMin,me.reachMax)):0,Tn=Math.max(.01,me.depth)*Math.max(1,Math.min(r.hx,r.hy,Oe||1/0))/g;E("uMirror",X(me.line)*Be,me.band*Be,Tn,X(me.dim)),E("uSoft",Math.max(0,me.soft)*Oe/g);let Qt=Math.max(me.near+me.mid+me.far,.001);E("uSeen",me.near/Qt,me.mid/Qt,me.far/Qt,Math.max(0,me.gain)),E("uBounce",Math.max(0,me.bounce),X(me.tint)*Xe),E("uFall",Math.max(.05,me.fall)),E("uUnder",Math.max(0,me.under),Math.max(me.under+.001,me.underFull)),E("uBendCurve",Math.max(.05,ye.bendCurve??1.6)),E("uEdgeBand",.35*Math.max(.05,ye.bendDepth??1)),E("uSaturation",Math.max(0,ye.saturation??1)),E("uFrostEdge",Math.max(.05,ye.frostEdge??1)),E("uShadow",r.shadow*r.strength),E("uShadowSoft",r.shadowSoftness),E("uShadowOffset",r.shadowOffset),E("uShadowFlush",r.shadowFlush?1:0),E("uSurface",...r.surface),E("uColor",...r.color),E("uEdgeClear",r.edgeClear),E("uBorder",...r.border??r.color);let nn=r.outline&&r.outline.alpha>0?Math.max(0,r.outline.width):0;E("uBorderWidth",r.border?(Math.max(0,r.borderWidth??1)+nn)/g:0),E("uOutline",...r.outline?.color??r.color,nn?X(r.outline.alpha):0),E("uOutlineWidth",nn/g),E("uBorderAlpha",X(r.borderAlpha??1));let{aim:fn,mix:Pn}=ie(r);E("uLightDir",Math.cos(fn),Math.sin(fn)),E("uLightMix",Pn);let St=r.glow??z(t);E("uGlow",(St?.x??0)/g,(St?.y??0)/g,(St?.r??0)/g,Math.max(0,St?.amount??0)),E("uGlowHalo",St?.halo?St.halo.around==="blob"&&te?2:1:0,X(St?.halo?.amount??0)),E("uGlowBlob",X(St?.blob??1));let xe=he.get(t),_t=r.lightOf&&r.lightOf!==t?he.get(r.lightOf):void 0;if(_t)xe={..._t,x:_t.x+_t.sx-_t.bodyX-r.screenX,y:_t.y+_t.sy-r.screenY};else if(pt.on&&r.pointerLight!==!1){if(!xe){let Ie=tt(t);xe={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!Ie&&getComputedStyle(Ie).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},he.set(t,xe)}xe.sx=r.screenX+r.bodyX,xe.sy=r.screenY,xe.hx=r.hx,xe.hy=r.hy,xe.bodyX=r.bodyX,xe.blob=te?{x:te.x,y:te.y,hx:te.hx,hy:te.hy}:null;let L=xe.press||de.id!==-1&&Yt(t,xe)&&jt(t);L!==xe.press&&(Mt=!0,L&&(xe.x=de.x-r.screenX,xe.y=de.y-r.screenY,xe.onBlob=qt(xe)&&(Math.abs(de.x-xe.sx)>xe.hx||Math.abs(de.y-xe.sy)>xe.hy))),xe.press=L}let on=xe?ct(xe,r):null;on?E("uLight",on[0]/g,on[1]/g,on[2]/g,on[3]):E("uLight",0,0,1,0);let zt=t.button===!0&&Vt.on?fe.get(t):void 0,mn=zt?Math.min(Ce,zt.length/ot):0;E("uNearCount",mn),mn&&E("uNearFade",Math.max(.01,Vt.lightFade));for(let L=0;L<mn;L++){let Ie=Kt[L];for(let Re=0;Re<Ie.length;Re++){let ke=L*ot+Re*4;E(Ie[Re],zt[ke],zt[ke+1],zt[ke+2],zt[ke+3])}E($t[L],zt[L*ot+ot-2],zt[L*ot+ot-1])}if(W&&l.sent.length===qe.length&&qe.every((L,Ie)=>L===l.sent[Ie]))return;l.sent=qe.slice(),(n.width<b||n.height<B)&&(n.width=Math.max(n.width,b),n.height=Math.max(n.height,B)),e.viewport(0,0,b,B),e.activeTexture(e.TEXTURE0),G&&le?G.held=p(G.back,le.back.canvas,!0,_e):e.bindTexture(e.TEXTURE_2D,G?.back.tex??ce.back),e.activeTexture(e.TEXTURE1),G&&le?.front&&Le?p(G.front,le.front.canvas,!1):e.bindTexture(e.TEXTURE_2D,Le&&G?.front.tex||ce.front),e.activeTexture(e.TEXTURE2),ne?p(ne.pic,Z.canvas,!0):e.bindTexture(e.TEXTURE_2D,Ge&&pe.get(t)?.pic.tex||ce.back),at();let Qe=$&&!te?.material?Math.max(0,$.blur??0)*Math.min(1,Math.max(.05,ye.frostEdge??1))*M:0,ze=Qe>=ge.sigma&&4*r.hx*r.hy*M*M>=ge.area?Math.min(ge.most,Math.floor(Qe/ge.texel)):0,pn=ze>=2?Math.ceil(b/ze)+1:0,gn=ze>=2?Math.ceil(B/ze)+1:0;if(ze>=2&&ut(pn,gn)){let L=1/(ze*Q.w),Ie=1/(ze*Q.h);e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,ce.front),e.bindFramebuffer(e.FRAMEBUFFER,Q.fbo),e.invalidateFramebuffer(e.FRAMEBUFFER,[e.COLOR_ATTACHMENT0]),e.viewport(0,0,pn,gn),e.uniform4f(H,1,ze,L,Ie),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,b,B),e.bindTexture(e.TEXTURE_2D,Q.tex),e.uniform4f(H,2,ze,L,Ie),J=2}else J&&(e.uniform4f(H,0,1,0,0),J=0);let lt=xt(r,M,b,B,mn,!!St?.halo);lt&&(e.enable(e.SCISSOR_TEST),e.scissor(lt.x,B-lt.y-lt.h,lt.w,lt.h)),e.drawArrays(e.TRIANGLES,0,3),t.ctx.clearRect(0,0,b,B),lt?(e.disable(e.SCISSOR_TEST),t.ctx.drawImage(n,lt.x,n.height-B+lt.y,lt.w,lt.h,lt.x,lt.y,lt.w,lt.h)):t.ctx.drawImage(n,0,n.height-B,b,B,0,0,b,B),t.drawn?.()},Ot=new Set,Ht=t=>{let o=!1;for(let c of[...Ot])c(t)?o=!0:Ot.delete(c);return o},wt=!1,Jt=0,Ct=t=>{let o=Jt?Math.min((t-Jt)/1e3,.03333333333333333):.016666666666666666;Jt=t,wt=Ht(o),wt?requestAnimationFrame(Ct):Jt=0},cn=()=>{wt||!Ot.size||(wt=!0,requestAnimationFrame(Ct))},ht=0,ft=0,dn=t=>{if(ht=0,bt)return;let o=ft?Math.min((t-ft)/1e3,1/30):1/60;ft=t;let c=Xt.matches,i=we.active&&!c?1:0,r=we.mix;we.mix+=(i-we.mix)*Math.min(1,o*6),Math.abs(we.mix-i)<.002&&(we.mix=i);let l=we.moved||we.mix!==r;we.moved=!1;let h=we.mix!==i;Y=R||h,Ht(o)&&(h=Y=!0);let M=Vt.on;if(!M&&fe.size){for(let g of fe.keys())g.near=void 0,g.dirty=!0;fe.clear()}let b=[],B=un;un=!1;for(let g of ve){let $=g.step(o,c),W=st(g,o,c),G=$||W,le=Ut(g,o,c),Le=D(g,o,c),I=le||Le;(G||I)&&(h=Y=!0);let _e=M&&g.button===!0;if(_e&&g.visible!==Gt.has(g)&&(B=!0),!g.visible)continue;let Xe=g.repaint===!0;if(G||I||g.dirty||Xe||l){let Be=g.dirty;g.dirty=!1,g.repaint=!1,_e?b.push({v:g,refresh:Be,repaint:G||Be||Xe}):Rt(g,Be,G||Be||Xe)}}if(M&&(b.length||B)){let g=new Map;for(let G of b)g.set(G.v,G.v.lens(G.refresh));let{changed:$,regrouped:W}=re(g);for(let G of b)Rt(G.v,G.refresh,G.repaint||W.has(G.v),g.get(G.v));for(let G of $)G.visible&&!b.some(le=>le.v===G)&&Rt(G,!1,W.has(G),g.get(G))}if(Mt&&(h=!0),Mt=!1,h)for(let g of Ee)g.busy=!0;if(Ee.length=0,R=h,h)ae();else{ht||(ft=0);let g=!1;for(let[$,W]of pe)W.busy&&(W.busy=!1,W.due=!0,W.at=0,$.repaint=!0,g=!0);g&&ae()}},ae=()=>{!ht&&!bt&&(ht=requestAnimationFrame(dn))},He=()=>{for(let t of ve)t.dirty=!0;ae()};window.addEventListener("pointermove",t=>{t.pointerType==="mouse"&&(we.x=t.clientX,we.y=t.clientY,we.active=!0,we.moved=!0,ae())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{we.active=!1,we.moved=!0,ae()}),window.addEventListener("pointerdown",t=>{if(!Me.on||t.button!==0||Xt.matches||!(t.target instanceof Node)||Yn.has(t))return;let o=null,c=null;for(let l of ve){let h=tt(l);if(!(l.pull!==!0||!h||!h.contains(t.target)||h.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(_.get(l)?.by)return;(!c||c.contains(h))&&(o=l,c=h)}}if(!o||!c)return;let i=Te(o);if(!i.moved){let l=getComputedStyle(c).translate;i.own=!l||l==="none"?null:l.split(" ")}let r=se(c,i);i.by={id:t.pointerId,x:t.clientX,y:t.clientY,nowX:t.clientX,nowY:t.clientY,cx:r.x,cy:r.y,lastX:r.x,lastY:r.y,size:Math.max(c.offsetWidth,c.offsetHeight)},i.driftX=i.driftY=0,o.held=!0,ae()},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{for(let o of _.values())o.by?.id===t.pointerId&&(o.by.nowX=t.clientX,o.by.nowY=t.clientY,ae())},{passive:!0,capture:!0});let kn=t=>{for(let[o,c]of _)c.by?.id===t.pointerId&&(Ye(o,c),ae())};window.addEventListener("pointerup",kn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",kn,{passive:!0,capture:!0});let xn=()=>{we.moved=!0,ae()};window.addEventListener("pointermove",t=>{!pt.on||t.pointerId!==de.id||(de.x=t.clientX,de.y=t.clientY,de.over=t.target,xn())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{!pt.on||t.button!==0||Yn.has(t)||(de.x=t.clientX,de.y=t.clientY,de.over=t.target,de.id=t.pointerId,xn())},{passive:!0,capture:!0});let Nn=t=>{if(t.pointerId===de.id){de.id=-1;for(let o of he.values())o.press=!1;xn()}};window.addEventListener("pointerup",Nn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Nn,{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{if(t.button!==0||Yn.has(t)||!(t.target instanceof Node))return;let o=t.target instanceof Element?t.target.closest(Pt):null,c=o&&!o.matches('[data-disabled], [aria-disabled="true"]')?o:null,i=null,r=null;for(let h of ve){let M=tt(h);!M||M.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(h.button===!0?!(h.pressArea??M).contains(t.target):!c||h.choices===!1||!h.visible||!M.contains(c))||(!r||r.contains(M))&&(i=h,r=M)}let l=i&&P(i,t.clientX,t.clientY,i.button===!0?void 0:c??void 0);l&&(l.by=t.pointerId)},{passive:!0,capture:!0});let wn=t=>{for(let o of nt.values())o.by===t.pointerId&&(o.by=-1,ae())};window.addEventListener("pointerup",wn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",wn,{passive:!0,capture:!0});let yn=t=>{if(t.key!==" "&&t.key!=="Enter")return;let o=t.type==="keydown";if(o&&t.repeat)return;if(!o){for(let M of nt.values())M.key=!1;return ae()}let c=document.activeElement;if(!c)return;let i=c.closest(Pt),r=i&&!i.matches('[data-disabled], [aria-disabled="true"]')?i:null,l=null,h=null;for(let M of ve){let b=tt(M);if(!(!b||b.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(M.button===!0){if(!c.contains(M.canvas))continue;let B=P(M);B&&(B.key=!0)}else r&&M.choices!==!1&&M.visible&&b.contains(r)&&(!h||h.contains(b))&&(l=M,h=b)}if(l&&r){let M=r.getBoundingClientRect(),b=P(l,M.left+M.width/2,M.top+M.height/2,r);b&&(b.key=!0)}ae()};window.addEventListener("keydown",yn,!0),window.addEventListener("keyup",yn,!0),window.addEventListener("focusout",()=>{for(let t of nt.values())t.key=!1;ae()},!0);let hn=t=>{if(t.key!==" "&&t.key!=="Enter")return;let o=t.type==="keydown";if(o&&(!pt.on||t.repeat))return;let c=document.activeElement;for(let[i,r]of he){let l=o&&!r.free&&!!c&&c.contains(i.canvas);l&&!r.key&&!r.press&&(r.x=r.bodyX,r.y=0),r.key=l}ae()};return window.addEventListener("keydown",hn,!0),window.addEventListener("keyup",hn,!0),window.addEventListener("focusout",()=>{for(let t of he.values())t.key=!1;ae()},!0),new MutationObserver(He).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(He).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",He),window.addEventListener("resize",He,{passive:!0}),n.addEventListener("webglcontextlost",()=>{bt=!0;for(let t of ve)t.lost(),t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height);for(let[t,o]of _){let c=tt(t);t.held=!1,c&&o.moved&&(c.style.translate=""),c&&o.scaled&&(c.style.scale="")}_.clear(),cn(),zn=void 0}),{add:t=>{ve.add(t),un=!0,ae()},remove:t=>{ve.delete(t),he.delete(t),nt.delete(t),t.button===!0&&(un=!0,ae()),fe.delete(t),Gt.delete(t),t.near=void 0;let o=_.get(t);if(o){_.delete(t),t.held=!1;let r=tt(t);r&&o.moved&&(r.style.translate=""),r&&o.scaled&&(r.style.scale="")}let c=pe.get(t);c&&(pe.delete(t),clearTimeout(c.timer),e.deleteTexture(c.pic.tex));let i=T.get(t);i&&(T.delete(t),e.deleteTexture(i.back.tex),e.deleteTexture(i.front.tex))},wake:ae,light:(t,o)=>{t.button===!0||o?.press?P(t,void 0,void 0,void 0,o?.on,o?.press===!0&&t.button!==!0,o?.brief):P(t,void 0,void 0,o?.on??tt(t)??void 0,void 0,!1,o?.brief)},lit:t=>(nt.get(t)?.glow.x??0)>.004||(he.get(t)?.glow.x??0)>.004,drive:t=>(Ot.add(t),bt?cn():ae(),()=>void Ot.delete(t)),resolveColor:kt}}var zn;function Mn(){return typeof window>"u"?null:(zn===void 0&&(zn=$o()),zn)}var mo=Symbol.for("glass-shim.element"),Ln=Symbol.for("glass-shim.fragment"),rn=null;function po(n){if(!rn)throw new Error("hook fora de um componente");let e=rn,a=e.i++;return a in e.hooks||(e.hooks[a]=n(e)),e.hooks[a]}var Ho=(n,e)=>!!n&&!!e&&n.length===e.length&&n.every((a,s)=>Object.is(a,e[s]));function Lt(n){return po(()=>({current:n}))}function go(n){return(e,a)=>{let s=rn,d=po(()=>({deps:void 0,cleanup:void 0,first:!0}));(d.first||!a||!Ho(d.deps,a))&&s[n].push({h:d,fn:e,deps:a}),d.first=!1}}var an=go("effects"),_o=go("layoutEffects");var sn=(n,e)=>({$$typeof:mo,type:n,props:e||{}}),Wn=sn;var bo=n=>!!n&&n.$$typeof===mo;function Vo(n){let e=n.href||"glass-style";if(document.head.querySelector(`style[data-glass-style="${e}"]`))return;let a=document.createElement("style");a.dataset.glassStyle=e,a.textContent=[].concat(n.children??[]).join(""),document.head.append(a)}function Cn(n){if(n==null||n===!1||n===!0)return[];if(Array.isArray(n))return n.flatMap(Cn);if(typeof n=="string"||typeof n=="number")return[document.createTextNode(String(n))];if(!bo(n))return[];let{type:e,props:a}=n;if(e===Ln)return Cn(a.children);if(typeof e=="function"){let d=rn;rn=null;try{return Cn(e(a))}finally{rn=d}}if(e==="style"&&a.precedence)return Vo(a),[];let s=document.createElement(e);for(let[d,m]of Object.entries(a))if(!(d==="children"||d==="key"||m==null||m===!1)){if(d==="ref"){typeof m=="function"?m(s):m.current=s;continue}if(d==="style"){for(let[f,y]of Object.entries(m))s.style[f]=typeof y=="number"&&y!==0&&f!=="zIndex"&&f!=="opacity"?`${y}px`:String(y);continue}if(d==="className"){s.className=m;continue}s.setAttribute(d,m===!0?"true":String(m))}return s.append(...Cn(a.children)),[s]}function Xn(n,e,a={}){let s={hooks:[],i:0,effects:[],layoutEffects:[],cleanups:[],nodes:[],props:a,dead:!1,queued:!1,schedule(){s.queued||s.dead||(s.queued=!0,queueMicrotask(()=>{s.queued=!1,m()}))}},d=f=>{for(let{h:y,fn:k,deps:x}of f)typeof y.cleanup=="function"&&y.cleanup(),y.cleanup=k(),y.deps=x};function m(){if(s.dead)return;s.i=0,s.effects=[],s.layoutEffects=[],rn=s;let f;try{f=n(s.props)}finally{rn=null}s.nodes.length||(s.nodes=Cn(f),e.prepend(...s.nodes)),d(s.layoutEffects),d(s.effects)}return m(),{get canvas(){return s.nodes.find(f=>f.nodeName==="CANVAS")||null},update(f){s.props={...s.props,...f},m()},destroy(){if(!s.dead){s.dead=!0;for(let f of s.hooks)f&&typeof f.cleanup=="function"&&f.cleanup();for(let f of s.cleanups)f();for(let f of s.nodes)f.remove()}}}}var Bn=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function ln(n,e){let a=[],s=0,d=0;for(let m=0;m<n.length;m++){let f=n[m];f==="("?s++:f===")"?s--:f===e&&s===0&&(a.push(n.slice(d,m)),d=m+1)}return a.push(n.slice(d)),a.map(m=>m.trim()).filter(Boolean)}var An=(n,e)=>n.endsWith("%")?e*parseFloat(n)/100:parseFloat(n)||0;function Sn(n,e){if(!n)return e/2;let a=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(n);return a?e*Number(a[1])/100+(a[2]==="-"?-1:1)*Number(a[3]):/^-?[\d.]/.test(n)?An(n,e):n==="left"||n==="top"?0:n==="right"||n==="bottom"?e:e/2}function Zn(n,e,a){let[s,d,m,f]=ln(n," ");return f?[s==="right"?e-Sn(d,e):Sn(d,e),m==="bottom"?a-Sn(f,a):Sn(f,a)]:((s==="top"||s==="bottom"||d==="left"||d==="right")&&([s,d]=[d,s]),[Sn(s,e),Sn(d,a)])}var xo=new WeakMap;function En(n,e=""){let a=xo.get(n);if(a&&a.key===e)return a.ok;let s=!1;try{let d=document.createElement("canvas");d.width=d.height=1;let m=d.getContext("2d",{willReadFrequently:!0});m&&(m.drawImage(n,0,0,1,1),m.getImageData(0,0,1,1),s=!0)}catch{}return xo.set(n,{key:e,ok:s}),s}var Jn=new WeakMap;function eo(n,e){if(n.complete)return n.naturalWidth>0;if(!e)return!1;let a=Jn.get(n);if(!a){let s=a=new Set;Jn.set(n,s),n.addEventListener("load",()=>{Jn.delete(n),s.forEach(d=>d())},{once:!0})}return a.add(e),!1}var qo=n=>{try{let e=new URL(n,location.href);return e.protocol==="data:"||e.protocol==="blob:"||e.origin===location.origin}catch{return!1}},Un=new Map;function To(n){let e=Un.get(n);return e||(Un.size>200&&Un.clear(),e=new Image,qo(n)||(e.crossOrigin="anonymous"),e.decoding="async",e.src=n,Un.set(n,e)),e}function wo(n,e,a,s,d,m,f){let y=f.objectFit,k=d.w,x=d.h;if(y!=="fill"){let A=Math.min(d.w/a,d.h/s),N=y==="cover"?Math.max(d.w/a,d.h/s):y==="none"?1:y==="scale-down"?Math.min(1,A):A;k=a*N,x=s*N}let[u,p]=Zn(f.objectPosition,d.w-k,d.h-x),C=m>0||k>d.w+.5||x>d.h+.5;C&&(n.save(),n.beginPath(),n.roundRect(d.x,d.y,d.w,d.h,m),n.clip()),n.drawImage(e,d.x+u,d.y+p,k,x),C&&n.restore()}var yo=new WeakMap,vo=!1;function Yo(n,e,a,s,d,m){if(vo)return;let f=`${a}|${m}|${Math.round(s.w)}x${Math.round(s.h)}`,y=yo.get(e);if(!y||y.key!==f){let k=e.cloneNode(!0),x=[e,...e.querySelectorAll("*")],u=[k,...k.querySelectorAll("*")];x.forEach((C,A)=>{let N=getComputedStyle(C),O=u[A];O.removeAttribute("class"),O.style.fill=N.fill,O.style.stroke=N.stroke,O.style.animation="none"}),k.setAttribute("xmlns","http://www.w3.org/2000/svg"),k.setAttribute("width",String(s.w)),k.setAttribute("height",String(s.h)),k.style.color=a;let p=new Image;p.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(k))}`,y={key:f,image:p},yo.set(e,y)}eo(y.image,d)&&(En(y.image)?n.drawImage(y.image,s.x,s.y,s.w,s.h):vo=!0)}function Mo(n,e){let a=[];for(let s of n){let d=ln(s," "),m=[];for(;d.length&&/^-?[\d.]+(%|px)$/.test(d[d.length-1]);)m.unshift(d.pop());if(!d.length)continue;let f=d.join(" ").replace(/currentcolor/gi,e);m.length||a.push({color:f,at:null,px:!1});for(let y of m)a.push({color:f,at:parseFloat(y),px:y.endsWith("px")})}return a.length>1?a:null}function jo(n,e){let a=/^url\((['"]?)(.*)\1\)$/.exec(n);if(a)return{kind:"url",src:a[2]};let s=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(n);if(!s)return null;let d=!!s[1],m=ln(s[3],","),f=m[0]??"",y=f.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),k=y===""&&f!=="";if(s[2]==="linear"){let N=Math.PI,O="",ee=k;if(/^to\s/.test(y)){let w=/top/.test(y)?"t":/bottom/.test(y)?"b":"",F=/left/.test(y)?"l":/right/.test(y)?"r":"";w&&F?O=w+F:N={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[w||F]??Math.PI,ee=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(y)){let w=parseFloat(y);N=y.endsWith("turn")?w*Math.PI*2:y.endsWith("grad")?w*Math.PI/200:y.endsWith("rad")?w:w*Math.PI/180,ee=!0}let K=Mo(ee?m.slice(1):m,e);return K&&{kind:"linear",repeating:d,stops:K,angle:N,corner:O}}let x=k||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(y),[u="",p="center"]=x?y.split(/\s*\bat\s+/):[],C=u.match(/-?[\d.]+(px|%)/g)??[],A=Mo(x?m.slice(1):m,e);return A&&{kind:"radial",repeating:d,stops:A,circle:/circle/.test(u)||C.length===1,extent:/(closest|farthest)-(side|corner)/.exec(u)?.[0]??"farthest-corner",size:C,at:p}}var $n=new Map;function Ko(n){let e=n.backgroundImage,a=/currentcolor/i.test(e)?`${e}|${n.color}`:e,s=$n.get(a);return s||($n.size>300&&$n.clear(),s=ln(e,",").map(d=>jo(d,n.color)),$n.set(a,s)),s}function So(n){let e=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(n);if(e)return`rgba(${e[1]}, ${e[2]}, ${e[3]}, 0)`;let a=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(n);return a?`${a[1]} / 0)`:n}function Eo(n,e,a,s=1){let d=n.map(u=>u.at===null?null:u.px?u.at/Math.max(e,1e-6):u.at/100);d[0]===null&&(d[0]=0),d[d.length-1]===null&&(d[d.length-1]=1);for(let u=1;u<d.length;u++){if(d[u]===null){let p=u;for(;d[p]===null;)p++;let C=d[u-1],A=Math.max(d[p],C);for(let N=u;N<p;N++)d[N]=C+(A-C)*(N-u+1)/(p-u+1)}d[u]=Math.max(d[u],d[u-1])}let m=[];n.forEach((u,p)=>{let C=d[p],A=n[p-1],N=n[p+1],O=!Bn(u.color),ee=O&&!!A&&Bn(A.color),K=O&&!!N&&Bn(N.color);ee&&m.push([C,So(A.color)]),K&&m.push([C,So(N.color)]),!ee&&!K&&m.push([C,u.color])});let f=m[0][0],y=m[m.length-1][0],k=y-f;if(a&&k>1e-4){let u=Math.floor(-f/k),p=Math.ceil((s-f)/k)-u;if(p>200)return null;let C=m;m=[];for(let A=u;A<u+p;A++)for(let[N,O]of C)m.push([N+A*k,O]);f+=u*k,y=f+p*k}let x=Math.max(y-f,.02/Math.max(e,1e-6));return{from:f,to:f+x,stops:m.map(([u,p])=>[Math.min(1,Math.max(0,(u-f)/x)),p])}}function Jo(n,e,a,s){if(e.kind==="linear"){let N=e.angle;if(e.corner){let Z=Math.atan2(s,a);N={tr:Z,br:Math.PI-Z,bl:Math.PI+Z,tl:-Z}[e.corner]??Z}let O=Math.sin(N),ee=Math.cos(N),K=Math.abs(a*O)+Math.abs(s*ee),w=Eo(e.stops,K,e.repeating);if(!w)return;let F=Z=>a/2+O*K*(Z-.5),ue=Z=>s/2-ee*K*(Z-.5),T=n.createLinearGradient(F(w.from),ue(w.from),F(w.to),ue(w.to));for(let[Z,Ee]of w.stops)T.addColorStop(Z,Ee);n.fillStyle=T,n.fillRect(0,0,a,s);return}let[d,m]=Zn(e.at,a,s),f=[Math.abs(d),Math.abs(a-d)],y=[Math.abs(m),Math.abs(s-m)],k=e.extent.startsWith("closest")?Math.min:Math.max,x=k(...f),u=k(...y);if(e.size.length?(x=An(e.size[0],a),u=e.size[1]?An(e.size[1],s):x):e.circle?x=u=e.extent.endsWith("corner")?Math.hypot(x,u):k(x,u):e.extent.endsWith("corner")&&(x*=Math.SQRT2,u*=Math.SQRT2),x<.01||u<.01)return;let p=Eo(e.stops,x,e.repeating,Math.hypot(Math.max(...f)/x,Math.max(...y)/u));if(!p)return;let C=Math.max(0,x*p.from),A=n.createRadialGradient(0,0,C,0,0,Math.max(x*p.to,C+.001));for(let[N,O]of p.stops)A.addColorStop(N,O);n.save(),n.translate(d,m),n.scale(1,u/x),n.fillStyle=A,n.fillRect(-d,-m*x/u,a,s*x/u),n.restore()}function Qo(n,e,a,s,d){let m=Ko(e),f=ln(e.backgroundSize,","),y=ln(e.backgroundPosition,","),k=ln(e.backgroundRepeat,",");for(let x=m.length-1;x>=0;x--){let u=m[x];if(!u)continue;let p=null,C=a.w,A=a.h;if(u.kind==="url"){if(p=To(u.src),!eo(p,d)||!En(p))continue;C=p.naturalWidth,A=p.naturalHeight}let N=f[x%f.length]??"auto";if(N==="cover"||N==="contain"){let Y=(N==="cover"?Math.max:Math.min)(a.w/C,a.h/A);C*=Y,A*=Y}else{let[Y="auto",R="auto"]=ln(N," "),ce=C/A;Y!=="auto"&&(C=An(Y,a.w)),R!=="auto"&&(A=An(R,a.h)),p&&Y!=="auto"&&R==="auto"&&(A=C/ce),p&&Y==="auto"&&R!=="auto"&&(C=A*ce)}if(!(C>=.5&&A>=.5))continue;let[O,ee]=Zn(y[x%y.length]??"0% 0%",a.w-C,a.h-A),K=k[x%k.length]??"repeat",[w,F=w]=K.split(" "),ue=K!=="repeat-y"&&w!=="no-repeat",T=K!=="repeat-x"&&F!=="no-repeat",Z=a.x+O,Ee=a.y+ee,pe=ue?Math.floor((s.x-Z)/C):0,oe=ue?Math.floor((s.x+s.w-Z-.01)/C):0,Ze=T?Math.floor((s.y-Ee)/A):0,De=T?Math.floor((s.y+s.h-Ee-.01)/A):0;if(!((oe-pe+1)*(De-Ze+1)>400))try{for(let Y=Ze;Y<=De;Y++)for(let R=pe;R<=oe;R++)n.save(),n.translate(Z+R*C,Ee+Y*A),p?n.drawImage(p,0,0,C,A):Jo(n,u,C,A),n.restore()}catch{n.restore()}}}function Zo(n,e,a,s,d,m,f,y){let k=e.textContent??"",x=k.replace(/\s+/g," ").trim();if(!x)return;y.selectNodeContents(e);let u=[...y.getClientRects()].filter(F=>F.width>.5);if(!u.some(f))return;let p=a.textTransform;p==="uppercase"?x=x.toLocaleUpperCase(m):p==="lowercase"?x=x.toLocaleLowerCase(m):p==="capitalize"&&(x=x.replace(/(^|\s)(\S)/g,(F,ue,T)=>ue+T.toUpperCase()));let C=a.direction==="rtl";n.font=`${a.fontStyle} ${a.fontWeight} ${a.fontSize} ${a.fontFamily}`,"letterSpacing"in n&&(n.letterSpacing=a.letterSpacing==="normal"?"0px":a.letterSpacing),n.direction=C?"rtl":"ltr",n.textAlign="left",n.fillStyle=a.color,n.textBaseline="alphabetic";let A=n.measureText("Hg\u0130\u015F"),N=A.fontBoundingBoxAscent,O=A.fontBoundingBoxDescent,ee=n.measureText(" ").width,K=x.split(" "),w=0;u.forEach((F,ue)=>{let T="";if(ue===u.length-1)T=K.slice(w).join(" ");else for(;w<K.length;){let pe=T?`${T} ${K[w]}`:K[w];if(T&&n.measureText(pe).width>F.width+1)break;T=pe,w++}if(!T||!f(F))return;let Z=ue===0&&!C&&/^\s/.test(k)&&F.width-n.measureText(T).width>ee*.5?ee:0,Ee=F.top-d+(F.height-(N+O))/2+N;n.fillText(T,F.left-s+Z,Ee)})}var en;function er(n,e,a,s){let d=n.getTransform(),m=d.a,f=d.d,y=Math.max(0,Math.floor(e.x*m+d.e)),k=Math.max(0,Math.floor(e.y*f+d.f)),x=Math.min(n.canvas.width,Math.ceil((e.x+e.w)*m+d.e))-y,u=Math.min(n.canvas.height,Math.ceil((e.y+e.h)*f+d.f))-k;if(x<1||u<1)return;let p=Math.ceil(s*m*3);en??(en=document.createElement("canvas")),en.width=x+2*p,en.height=u+2*p;let C=en.getContext("2d");C&&(C.imageSmoothingEnabled=!1,C.drawImage(n.canvas,y,k,x,u,p,p,x,u),C.drawImage(en,p,p,1,u,0,p,p,u),C.drawImage(en,p+x-1,p,1,u,p+x,p,p,u),C.drawImage(en,0,p,x+2*p,1,0,0,x+2*p,p),C.drawImage(en,0,p+u-1,x+2*p,1,0,p+u,x+2*p,p),n.save(),n.beginPath(),n.roundRect(e.x,e.y,e.w,e.h,a),n.clip(),n.setTransform(1,0,0,1,0,0),n.globalAlpha=1,n.clearRect(y,k,x,u),n.filter=`blur(${s*m}px)`,n.drawImage(en,y-p,k-p),n.restore())}function tr(n,e){let a=n.position!=="static",s=(a||e)&&n.zIndex!=="auto"&&parseInt(n.zIndex,10)||0;return s?[s<0?0:3,s]:[a||n.opacity!=="1"||n.transform!=="none"||n.filter!=="none"||n.isolation==="isolate"||(n.backdropFilter||"none")!=="none"?2:1,0]}function nr(n,e){if(!n||n==="none")return null;let a=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(n);if(a){let O=new Path2D;return O.addPath(new Path2D(a[1]),new DOMMatrix().translate(e.x,e.y)),O}let s=/^inset\((.*)\)$/s.exec(n);if(!s)return null;let[d,m=""]=s[1].split(/\s+round\s+/),f=(O,ee)=>O.endsWith("%")?parseFloat(O)/100*ee:parseFloat(O)||0,y=d.trim().split(/\s+/),k=f(y[0],e.h),x=f(y[1]??y[0],e.w),u=f(y[2]??y[0],e.h),p=f(y[3]??y[1]??y[0],e.w),C=Math.max(0,e.w-p-x),A=Math.max(0,e.h-k-u),N=new Path2D;return N.roundRect(e.x+p,e.y+k,C,A,Math.min(m?f(m.trim().split(/\s+/)[0],Math.min(C,A)):0,C/2,A/2)),N}var ko=n=>n.width<=0||n.height<=0||n.width<=1&&n.height<=1,Qn;function or(n){if(Qn?.of===n)return Qn.is;let e;try{e=Intl.getCanonicalLocales(n)[0]}catch{}return Qn={of:n,is:e},e}function to(n,e,a){let{origin:s,region:d,pinnedIn:m,skip:f,onStale:y,cacheKey:k=document.documentElement.className,found:x}=a,u=s.left,p=s.top,C=[],A=w=>!d||w.right>d.left&&w.left<d.right&&w.bottom>d.top&&w.top<d.bottom,N=or(document.documentElement.lang),O=document.createRange(),ee=(w,F,ue=!1,T=getComputedStyle(w),Z)=>{if(f?.(w)||T.display==="none"||T.visibility==="hidden")return;let Ee=F*Number(T.opacity);if(Ee<.01)return;if(!ue&&w!==e&&(T.position==="fixed"||T.position==="sticky")){C.push({element:w,opacity:F}),x?.pinned.push(w);return}let pe=()=>{let Y=/flex|grid/.test(T.display),R=[];if(T.contentVisibility==="hidden")return;let ce=w instanceof HTMLDetailsElement&&!w.open?w.querySelector(":scope > summary"):void 0;for(let V of w.childNodes){if(ce!==void 0&&V!==ce)continue;if(!(V instanceof Element)){R.push({node:V,childStyle:null,layer:1,z:0});continue}let ge=getComputedStyle(V),H;if(ge.position!=="fixed"&&ge.position!=="sticky"&&ge.display!=="contents"&&(H=V.getBoundingClientRect(),ko(H)||!A(H)))continue;let[J,Q]=tr(ge,Y);R.push({node:V,childStyle:ge,layer:J,z:Q,rect:H})}R.sort((V,ge)=>V.layer-ge.layer||V.z-ge.z);for(let{node:V,childStyle:ge,rect:H}of R)ge?ee(V,Ee,!1,ge,H):V.nodeType===Node.TEXT_NODE&&(n.globalAlpha=Ee,Zo(n,V,T,u,p,N,A,O))};if(T.display==="contents"){pe();return}let oe=Z??w.getBoundingClientRect();if(ko(oe)||!A(oe))return;if(x){if(ue)x.touched=!0;else if(!x.loose){let Y=w.style;x.loose=T.animationName!=="none"||T.backgroundImage!=="none"&&T.backgroundAttachment.includes("fixed")||!!Y&&!!(Y.transform||Y.translate||Y.rotate||Y.scale)}}let Ze={x:oe.left-u,y:oe.top-p,w:oe.width,h:oe.height},De=nr(T.clipPath,Ze);De&&(n.save(),n.clip(De));try{K(w,T,oe,Ze,Ee,pe)}finally{De&&n.restore()}},K=(w,F,ue,T,Z,Ee)=>{let pe=Math.min(parseFloat(F.borderTopLeftRadius)||0,ue.width/2,ue.height/2),oe=/blur\(([\d.]+)px\)/.exec(F.backdropFilter);oe&&er(n,T,pe,Number(oe[1])),n.globalAlpha=Z;let Ze=F.backgroundClip!=="text";if(Ze&&Bn(F.backgroundColor)&&(n.beginPath(),n.roundRect(T.x,T.y,T.w,T.h,pe),n.fillStyle=F.backgroundColor,n.fill()),Ze&&F.backgroundImage!=="none"){let R={...T};d&&(R.x=Math.max(T.x,d.left-u),R.y=Math.max(T.y,d.top-p),R.w=Math.min(T.x+T.w,d.right-u)-R.x,R.h=Math.min(T.y+T.h,d.bottom-p)-R.y);let ce=F.backgroundAttachment.includes("fixed")?{x:-u,y:-p,w:innerWidth,h:innerHeight}:T;n.save(),n.beginPath(),n.roundRect(T.x,T.y,T.w,T.h,pe),n.clip(),Qo(n,F,ce,R,y),n.restore()}let De=parseFloat(F.borderTopWidth)||0;if(De>0&&F.borderTopStyle!=="none"&&Bn(F.borderTopColor)&&(n.beginPath(),n.roundRect(T.x+De/2,T.y+De/2,T.w-De,T.h-De,Math.max(0,pe-De/2)),n.lineWidth=De,n.strokeStyle=F.borderTopColor,n.setLineDash(F.borderTopStyle==="dashed"?[4,3]:[]),n.stroke(),n.setLineDash([])),w instanceof SVGSVGElement){Yo(n,w,F.color,T,y,k);return}if(w instanceof HTMLCanvasElement){w.width&&w.height&&En(w)&&n.drawImage(w,T.x,T.y,T.w,T.h);return}if(w instanceof HTMLImageElement){let R=w.currentSrc||w.src;if(!R)return;let ce=w.complete&&w.naturalWidth&&En(w,R)?w:To(R);eo(ce,y)&&En(ce,R)&&wo(n,ce,ce.naturalWidth,ce.naturalHeight,T,pe,F);return}if(w instanceof HTMLVideoElement){w.readyState>=2&&w.videoWidth&&En(w,w.currentSrc)&&wo(n,w,w.videoWidth,w.videoHeight,T,pe,F);return}let Y=w!==e&&F.overflow!=="visible"&&w!==document.body&&w!==document.documentElement;Y&&(n.save(),n.beginPath(),n.roundRect(T.x,T.y,T.w,T.h,pe),n.clip()),Ee(),Y&&n.restore()};ee(e,1);for(let w=0;w<C.length;w++){if(m){let F=C[w].element.getBoundingClientRect();if(!(F.right>m.left&&F.left<m.right&&F.bottom>m.top&&F.top<m.bottom))continue}ee(C[w].element,C[w].opacity,!0)}n.globalAlpha=1}function Hn(n,e,a,s,d){to(n,e,{...d,origin:a,region:{left:a.left-s,top:a.top-s,right:a.left+a.width+s,bottom:a.top+a.height+s}})}var Ro=1.08,rr=1.04,Co=.08,ar=6,sr=.25,Lo=new WeakMap;var Bo=.16,Ao=.15,_n={x:24,y:20},Dn={amount:.5,in:30,out:5,even:4,back:12},Vn={after:120,apart:50},Do=0,Go=0;function ir(n,e){let a=()=>{let s=Math.max(Do,Go+Vn.after)-performance.now();if(s>0)return n(window.setTimeout(a,s));Do=performance.now()+Vn.apart,n(0),e()};n(window.setTimeout(a,Vn.after))}var no=24,oo=128,lr=`
${ho}
/* Layered, so a utility class on the host (absolute, fixed) still wins over relative. */
@layer components{:where([data-glass-host]){position:relative;isolation:isolate}}
/* Unlayered on purpose: once the glass draws, it must beat the host's own fill utilities. */
/* No grey flash on a tap: the glass answers the press itself. */
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
@keyframes glass-marquee{to{transform:translateX(-50%)}}
[data-glass-marquee]{animation:glass-marquee var(--glass-marquee-duration,5s) linear infinite}
/* Swapped labels and icons rise from a soft blur; a check draws itself in. */
@keyframes glass-in{from{opacity:0;filter:blur(3px);transform:translateY(4px)}}
[data-glass-in]{animation:glass-in var(--glass-swap-time,.38s) var(--glass-swap-ease,cubic-bezier(.2,.8,.2,1)) both}
/* What a button says changes letter by letter, each letter out of a blur and the dark (GlassSwap). */
@keyframes glass-letter{from{opacity:0;filter:blur(10px) brightness(0)}}
[data-glass-letter]{animation:glass-letter var(--glass-letter-time,.4s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-c,0) * .01s)}
@keyframes glass-draw{from{stroke-dashoffset:25}}
[data-glass-draw]{stroke-dasharray:25;animation:glass-draw .42s cubic-bezier(.65,0,.35,1) .12s both}
@keyframes glass-spin{to{transform:rotate(1turn)}}
[data-glass-spin]{animation:glass-spin .8s linear infinite}
[data-glass-ready] [data-glass-fallback]{visibility:hidden}
/* A hidden fallback stops moving too. Its marquee ran on unseen, on the main thread, and made the browser work out the page's layers again on every frame of anything else on the page. */
[data-glass-ready] [data-glass-fallback] [data-glass-marquee]{animation:none}
/* Reduced motion keeps what is not movement: a swap fades, a spinner breathes instead of turning. */
@keyframes glass-fade{from{opacity:0}}
@keyframes glass-breathe{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){[data-glass-marquee],[data-glass-draw]{animation:none}[data-glass-in],[data-glass-letter]{animation:glass-fade .15s ease-out both}[data-glass-spin]{animation:glass-breathe 1.6s ease-in-out infinite}}
`;function ro(){return sn("style",{href:"liquid-glass",precedence:"default",children:lr})}function ao({material:n="clear",droplet:e="none",tint:a=.6,blur:s=0,backdrop:d,live:m=!1,slack:f=0,except:y,trigger:k,disabled:x=!1,swell:u=!0,pulse:p,pulseHold:C,pull:A=!0,restHeight:N,optics:O}){let ee=Lt(null),K=Lt(e);K.current=e;let w=Math.max(0,typeof f=="number"?f:f.x??0),F=Math.max(0,typeof f=="number"?f:f.y??0),ue=typeof f=="object"&&!!f.fixedWidth,T=Lt({tint:a,blur:s,optics:O,restHeight:N});T.current={tint:a,blur:s,optics:O,restHeight:N};let Z=Lt(null);an(()=>Z.current?.(),[e,a,s,O,N]);let Ee=Lt(null),pe=Lt(C);pe.current=C;let oe=Lt(null),Ze=Lt(e);an(()=>{let Y=Ze.current;Ze.current=e,Y!==e&&Y!=="none"&&e!=="none"&&oe.current?.()},[e]);let De=Lt(p);return an(()=>{Object.is(De.current,p)||(De.current=p,Ee.current?.())},[p]),an(()=>{let Y=ee.current,R=Y?.parentElement,ce=Y?.getContext("2d"),V=x?null:Mn();if(!Y||!R||!ce||!V)return;let ge=n==="clear",H=0,J=0,Q=!1,ut=null,Ft=null,vt=[1,1,1],qe=[[1,1,1],[1,1,1]],We=null,Nt=1,E=null,Et=!1,at=1,tn=!1,ve=!1,Xt=!1,bt=!1,Bt=!1,S={canvas:document.createElement("canvas"),ctx:null,key:"",at:0,stale:!0,fill:"",size:"",lx:0,ly:0,sx:0,sy:0,pinned:[],painted:[],pins:[],rigid:!1,ex:0,ey:0,a:1,d:1,e:0,f:0,box:{left:0,top:0,right:0,bottom:0},read:"",scrolled:!1,timer:0,near:void 0},At={x:0,v:0},et={x:0,v:0},kt={x:0,v:0},we={x:1,v:0},de={x:0,v:0},he=[],Mt=[],tt=(re,dt,je,Ke)=>{let Je=`${dt.toFixed(1)}|${je.toFixed(3)}|${Ke.toFixed(3)}`;if(Mt[re]===Je)return;Mt[re]=Je;let xt=he[re].el.style;xt.setProperty("--glass-drop-x",`${dt.toFixed(1)}px`),xt.setProperty("--glass-drop-size",je.toFixed(3)),xt.setProperty("--glass-drop-out",Ke.toFixed(3))},qt=0,Yt=0,jt=[],Ut=0,Pt=0,nt=0,v=!1,P=()=>{v=!1,bt?(et.v+=_n.x,kt.v+=_n.y):nt=Bo},D=0,z=0,_="",Te="",se="",Ye=re=>{_!==re&&(_=re,re?R.style.setProperty("--glass-bend",re):R.style.removeProperty("--glass-bend"))},st=()=>1+2*ar/Math.max(H,1),ie={canvas:Y,ctx:ce,dirty:!0,visible:!1,button:u,pull:A&&u,grow:1,step:(re,dt)=>{if(dt){At.x=et.x=kt.x=At.v=et.v=kt.v=0,de.x=Q&&K.current==="apart"?1:0,de.v=0;for(let ae of jt)ae.x=de.x,ae.v=0;return Ut=de.x?0:1,z=bt?1:0,Pt=nt=D=0,v=!1,Ye(""),we.x=1,ie.grow=1,at!==1&&(ie.dirty=!0),at=1,!1}let je=Pt>0;Pt=Math.max(0,Pt-re);let Ke=nt>0;nt=Math.max(0,nt-re);let Je=bt||je||Ke?1:0,xt=Xt||u&&ie.held===!0||je,Rt=xt?Math.min(Ro,st()):Je?Math.min(rr,st()):1,Ot=Ve(At,xt?1:0,gt.press,re),Ht=Ve(et,Je,gt.hoverX,re),wt=Ve(kt,Je,gt.hoverY,re),Jt=Ve(we,Rt,gt.press,re),Ct=K.current==="apart"&&ie.visible&&!Xt,cn=he.length>0,ht=Q?Ve(de,Ct?1:0,cn?Ct?gt.budBody:gt.budIn:Ct?gt.dropletOut:gt.dropletIn,re):!1;Yt=cn&&Ct?Yt+re:0;for(let ae=0;ae<he.length;ae++){let He=Ct&&Yt>=Wt.wait+(ae?Wt.lead+(ae-1)*Wt.stagger:0);(Ve(jt[ae]??(jt[ae]={x:0,v:0}),He?1:0,He?gt.budOut:gt.budIn,re)||Ct&&!He)&&(ht=!0)}Ut=X(Ut+(Ct?-1:1)*re*12),v&&(Ct||de.x<Ao)&&P(),D=X(D+((je?1:0)-D)*Math.min(1,re*(je?Dn.in:Dn.out))),!je&&D<.004&&(D=0),z=X(z+(Je-z)*Math.min(1,re*(Je>z?Dn.even:Dn.back)));let ft=D*Dn.amount*2*Co;Ye(D?`${(1+ft*(et.x-z)*J/Math.max(H,1)).toFixed(4)} ${(1+ft*(kt.x-z)).toFixed(4)}`:""),ie.grow=we.x;let dn=1-at>.004;return at=dn?at+(1-at)*Math.min(1,re*14):1,Ot||Ht||wt||Jt||ht||je||Ke||v||D>0||dn||ge&&m&&ie.visible},lens:re=>{if(re){H=R.offsetWidth,J=R.offsetHeight;let ne=getComputedStyle(R),Ae=j=>j.endsWith("%")?Math.min(H,J)*parseFloat(j)/100:parseFloat(j)||0,U=Ae(ne.borderTopLeftRadius);ut=U>=Math.min(H,J)/2-.5?null:U;let Fe=[U,Ae(ne.borderTopRightRadius),Ae(ne.borderBottomRightRadius),Ae(ne.borderBottomLeftRadius)];Ft=ut!==null&&Fe.some(j=>Math.abs(j-U)>.01)?Fe:null;let rt=Q,Ne=K.current==="none"?[]:[...R.children].filter(j=>j.hasAttribute("data-glass-drop"));Q=Ne.length>0,he=Ne.length>1?Ne.map(j=>({x:j.offsetLeft+R.clientLeft+j.offsetWidth/2-H/2,y:j.offsetTop+R.clientTop+j.offsetHeight/2-J/2,r:j.offsetWidth/2,el:j})).sort((j,yt)=>j.x-yt.x).slice(0,4):[],Mt.length=0,qt=he.length?Math.max(0,H/2-(he[0].x-he[0].r-Math.max(0,he[1].x-he[1].r-he[0].x-he[0].r))):0,Q!==rt&&V.wake();let it=V.resolveColor(In(R.parentElement));if(vt=[it[0],it[1],it[2]],ge){let j=T.current.optics,yt=.2126*vt[0]+.7152*vt[1]+.0722*vt[2],Ue=j?.tintColor||getComputedStyle(R).getPropertyValue("--glass-tint").trim()||(yt>.5?"":j?.dark?.tintColor??""),q=Ue?V.resolveColor(Ue):null,$e=q?[q[0],q[1],q[2]]:yt>.5?[1,1,1]:[0,0,0],te=.2126*$e[0]+.7152*$e[1]+.0722*$e[2]>.5?"light":"dark";R.dataset.glassTone!==te&&(R.dataset.glassTone=te),Et=te==="dark",qe=[$e,$e];let Se=Et?{...j,...j?.dark}:j,Pe=Se?.borderColor&&(Se.borderAlpha??0)>0?V.resolveColor(Se.borderColor):null;We=Pe?[[Pe[0],Pe[1],Pe[2]],[Pe[0],Pe[1],Pe[2]]]:null,Nt=Pe?X((Se?.borderAlpha??0)*Pe[3]):1;let ye=(Se?.outlineAlpha??0)>0?V.resolveColor(Se?.outlineColor||"#000000"):null;E=ye?{color:[ye[0],ye[1],ye[2]],alpha:X((Se?.outlineAlpha??0)*ye[3])}:null,at=1,ve=!0}else{let j="glassReady"in R.dataset,yt=R.style.transition;R.style.transition="none",j&&delete R.dataset.glassReady;let Ue=getComputedStyle(R),q=V.resolveColor(Ue.backgroundColor),$e=Ue.borderTopStyle==="solid"&&parseFloat(Ue.borderTopWidth)||0,te=V.resolveColor(Ue.borderTopColor),Se=Ue.backgroundImage!=="none"||Ue.borderTopStyle!=="solid"&&Ue.borderTopStyle!=="none";j&&(R.dataset.glassReady="",getComputedStyle(R).backgroundColor),R.style.transition=yt;let Pe=bn(vt,[q[0],q[1],q[2]],q[3]),ye=$e>0&&te[3]>.02?bn(Pe,[te[0],te[1],te[2]],te[3]):null;tn=Se||q[3]<.02&&!ye;let Oe=ve?bn(qe[0],qe[1],at):Pe,Tn=ve&&We?bn(We[0],We[1],at):ye??Pe,Qt=ve&&(Oe.some((nn,fn)=>Math.abs(nn-Pe[fn])>.004)||!!We!=!!ye);qe=[Oe,Pe],We=ye?[Tn,ye]:null,at=Qt?0:1,ve=!0,Qt&&V.wake()}}if(H<2||J<2)return null;if(tn)return Bt&&(Bt=!1,delete R.dataset.glassReady),null;let dt=X(At.x,-.12,1.15),je=Math.max(.5,we.x),Ke=be(1,Math.min(Ro,st()),dt)/je,Je=J*Co/je,xt=he.length>0,Rt=Q?X(de.x,0,xt?1.2:1.06):0,Ot=xt?qt*Rt:J*(1+sr)*Rt,Ht=Math.max(1,T.current.restHeight??J),wt=J/2*Ke+Je*kt.x,Jt=(H/2-J/2)*Ke+Je*be(et.x-kt.x,et.x*.5,It(0,.15,Rt)),Ct=xt?Math.ceil((he[he.length-1].x-(H/2-qt))*Wt.overshoot)+2:0,cn=Math.max(H/2*Ke+Je*et.x,!xt&&Rt>.001?Jt+wt:0),ht=ie.pulled?.sx??1,ft=ie.pulled?.sy??1,dn=ht===1&&ft===1?0:Math.max(H,J)<=Me.smallUntil?Me.smallStretchMax:Me.stretchMax,ae=u?Math.ceil(Kn(J)/4)+3:0,He=T.current.optics,kn=(He?.shadow??1)>0,xn=(u?34:34*.6)*Math.max(.05,He?.shadowSoftness??1)*1.5,Nn=((u?22:22*.5)*Math.max(0,He?.shadowOffset??1)*1.6+xn)/vn,wn=kn&&(He?.shadowSoftness??1)>1?Math.ceil(Ht*xn/vn)+8:0,yn=He?.bendMode!=="bezel"?0:He.bendDepth===void 0?Math.min(.3*Math.min(H,J),36):X(He.bendDepth)*Math.min(H,J)/2,hn=yn>0?{depth:yn,bend:(He?.refraction??2)*.5*yn,zoom:He?.zoom,split:.2*Math.max(0,He?.dispersion??.6),shine:He?.rimShine}:void 0,t=hn&&hn.bend<0?Math.ceil(-hn.bend)+2:0,o=Math.max(8,Math.ceil(cn*(1+dn)-H/2+2),ae,Ct,wn,t),c=Math.max(10,Math.ceil(wt*(1+dn)-J/2+2),ae,Math.ceil(wn/3),t),i=Math.max(kn?Math.round(Ht*Math.max(.8,Nn+.08)+4)+(wn?8:0):c,t),r=c+(w>0||F>0?(no-(Math.ceil(J)+c+i)%no)%no:0),l=w>0&&!ue?(oo-(Math.ceil(H)+2*o)%oo)%oo:0,h=`${o+H/2}px ${r+J/2}px`,M=ht===1&&ft===1?"":`${(1/ht).toFixed(6)} ${(1/ft).toFixed(6)}`;(M!==Te||M&&h!==se)&&(Y.style.transformOrigin=se=h,Y.style.scale=Te=M);let b=R.getBoundingClientRect(),B=X(At.x),g=Ht/vn,$=be(vn*.42,62,B),W=ut===null?999:ut*(wt/(J/2)),G=Ft?Ft.map(ne=>ne*(wt/(J/2))):void 0,{tint:le,blur:Le,optics:I}=T.current,_e=Math.max(X(I?.light??1,0,3),1e-4),Xe=J*.34*ft*It(0,.15,Rt)*(1-It(.8,1,Rt)),Be=Math.hypot(wt*ft,Ot*Ke*ht/2)-wt*ft,Ge=xt?he.flatMap((ne,Ae)=>{let U=Math.min(jt[Ae]?.x??0,1+Wt.overshoot),Fe=be(Wt.seed,1,It(0,Math.min(1,Wt.grown+Ae*Wt.grownStep),U)),rt=be(be(he[0].x,ne.x,X(Wt.from)),ne.x,U);if(tt(Ae,rt-ne.x,Fe,X(U)),U<=.001)return[];let Ne=Ht*Wt.softness*It(0,.15,U)*(1-It(.8,1,U));return[{x:rt,y:ne.y,r:ne.r*Fe,k:Ne*(1-.6*Ut)}]}):void 0;return{left:-o-R.clientLeft,top:-r-R.clientTop,width:H+2*o+l,height:J+r+i,unit:g,cx:o+H/2,cy:r+J/2,hx:((H/2-Ot/2)*Ke+Je*et.x)*ht,hy:wt*ft,radius:W,corners:G,bodyX:-Ot/2*Ke*ht,droplets:Ge,droplet:!xt&&Rt>.001?{x:Jt*ht,r:wt*ft,k:be(Xe,Math.min(Xe,4*Be),Ut)}:void 0,bevel:(ut===null?$:Math.min($,W/g*1.2))*Math.max(.05,I?.bevel??1),band:ut===null||Q?void 0:$*.35*Math.max(.05,I?.bendDepth??1),shadow:.12*be(.55,1,B)*Math.max(0,I?.shadow??1)/_e,shadowSoftness:34*be(.6,1,B)*Math.max(.05,I?.shadowSoftness??1),shadowOffset:22*be(.5,1,B)*Math.max(0,I?.shadowOffset??1),shadowFlush:I?.shadowFlush,strength:_e,tune:I&&{rim:I.rim,rimWidth:I.rimWidth,fresnel:I.fresnel,inner:I.inner,reflection:I.reflection,caustic:I.caustic,mirror:I.mirror,bendCurve:I.bendCurve,bendDepth:I.bendDepth,saturation:I.saturation,frostEdge:I.frostEdge},color:bn(qe[0],qe[1],at),border:We?bn(We[0],We[1],at):void 0,borderAlpha:ge?Nt:void 0,borderWidth:ge?I?.borderWidth:void 0,outline:ge&&E?{...E,width:Math.max(0,I?.outlineWidth??1)}:void 0,surface:vt,edgeClear:.2,cursorLight:I?.cursorLight??!0,pointerLight:!0,reflection:ge?{height:Ht,live:m,paint:(ne,Ae)=>{let U=R.getBoundingClientRect(),Fe={left:U.left+(U.width-H)/2-o,top:U.top+(U.height-J)/2-r,width:H+2*o+l,height:J+r+i};Hn(ne,(d?R.closest(d):null)??document.body,Fe,Ae,{skip:rt=>rt===R||rt.hasAttribute("data-glass-skip")||!!y&&rt.matches(y),onStale:Ce})}}:void 0,refraction:ge?{paint:ne=>{ne.translate(o,r);let Ae=fo(vt),U=Ae!==S.fill;S.fill=Ae,ne.fillStyle=Ae,ne.fillRect(-o,-r,H+2*o+l,J+r+i);let Fe=(d?R.closest(d):null)??document.body,rt=R.getBoundingClientRect(),Ne=rt.left+(rt.width-H)/2,it=rt.top+(rt.height-J)/2,j=ne.canvas,yt=`${j.width}:${j.height}:${Math.round(Ne*2)}:${Math.round(it*2)}:${Math.round(scrollX)}:${Math.round(scrollY)}`,Ue=performance.now();S.ctx||(S.ctx=S.canvas.getContext("2d"));let q={left:Ne-o,top:it-r,right:Ne+H+o,bottom:it+J+i},$e=Ne-S.lx+scrollX-S.sx,te=it-S.ly+scrollY-S.sy,Se=S.pinned.filter(Qe=>{let ze=Qe.getBoundingClientRect();return ze.width>0&&ze.height>0&&ze.right>q.left&&ze.left<q.right&&ze.bottom>q.top&&ze.top<q.bottom}),Pe=scrollX===S.sx&&scrollY===S.sy?Se.every(Qe=>S.painted.includes(Qe)):S.rigid&&!Se.length&&!S.pins.some(Qe=>Qe.right>$e-o&&Qe.left<$e+H+o&&Qe.bottom>te-r&&Qe.top<te+J+i),ye=!m&&Pe&&S.size===`${j.width}:${j.height}`&&Math.abs($e)<.05&&Math.abs(te)<.05,Oe=ne.getTransform(),Tn=yt!==S.key,Qt=!m&&S.ex+S.ey>0&&Pe&&Oe.a===S.a&&Oe.d===S.d&&$e-o>S.box.left-.05&&te-r>S.box.top-.05&&$e+H+o<S.box.right+.05&&te+J+i<S.box.bottom+.05,nn=S.scrolled;S.scrolled=!1,S.near!==ie.near&&(S.near=ie.near,S.stale=!0);let fn=Ue-S.at>(m?12:120),Pn=ye&&nn,St=!!S.ctx&&(S.stale||(Qt?U:Tn&&!ye||fn&&!Pn));if(clearTimeout(S.timer),S.timer=0,S.ctx&&St){S.stale=!1,S.key=yt,S.at=Ue,S.size=`${j.width}:${j.height}`,S.lx=Ne,S.ly=it,S.sx=scrollX,S.sy=scrollY;let Qe=m?0:w,ze=m?0:F,pn=Math.round(Qe*Oe.a),gn=Math.round(ze*Oe.d);S.ex=pn,S.ey=gn,S.a=Oe.a,S.d=Oe.d,S.e=Oe.e,S.f=Oe.f,S.box={left:-o-Qe,top:-r-ze,right:H+o+Qe,bottom:J+i+ze};let lt={left:q.left-Qe,top:q.top-ze,right:q.right+Qe,bottom:q.bottom+ze};(S.canvas.width!==j.width+2*pn||S.canvas.height!==j.height+2*gn)&&(S.canvas.width=j.width+2*pn,S.canvas.height=j.height+2*gn);let L=S.ctx;L.setTransform(1,0,0,1,0,0),L.clearRect(0,0,S.canvas.width,S.canvas.height),L.setTransform(Oe.a,Oe.b,Oe.c,Oe.d,Oe.e+pn,Oe.f+gn);let Ie={pinned:[],touched:!1,loose:!1};to(L,Fe,{origin:{left:Ne,top:it},region:lt,pinnedIn:q,skip:Re=>Re===R||Re.hasAttribute("data-glass-skip")||!!ie.near?.includes(Re)||!!y&&Re.matches(y),onStale:()=>{S.stale=!0,ie.dirty=!0,V.wake()},found:Ie}),S.pinned=Ie.pinned,S.rigid=!Ie.loose,S.painted=[],S.pins=[];for(let Re of Ie.touched?Ie.pinned:[]){let ke=Re.getBoundingClientRect();ke.width>0&&ke.height>0&&ke.right>q.left&&ke.left<q.right&&ke.bottom>q.top&&ke.top<q.bottom&&(S.painted.push(Re),S.pins.push({left:ke.left-Ne,top:ke.top-it,right:ke.right-Ne,bottom:ke.bottom-it}))}}ne.save(),ne.setTransform(1,0,0,1,0,0);let xe=Qt&&!St,_t=xe?-Math.round(S.ex+S.a*$e+S.e-Oe.e):-S.ex,on=xe?-Math.round(S.ey+S.d*te+S.f-Oe.f):-S.ey;ne.drawImage(S.canvas,_t,on),ne.restore(),(xe?!ye||!nn&&Ue-S.at>Vn.after:Pn&&fn&&!St)&&ir(Qe=>S.timer=Qe,()=>{S.stale=!0,ie.repaint=!0,V.wake()});let zt=`${j.width}:${j.height}:${_t}:${on}`,mn=zt!==S.read;return S.read=zt,xe&&mn&&(Go=Ue),St||U||mn},refract:be(44,37,B)*Math.max(0,I?.refraction??1),magnify:Math.max(0,I?.magnify??0),dispersion:Math.max(0,I?.dispersion??.12),blurCenter:Math.max(0,I?.clearBlur??.35),blurEdge:Math.max(0,I?.clearBlurEdge??2.2),frost:X(Et?I?.dark?.tint??le:le),blur:Le,blurMix:I?.frostMix,radial:I?.bendMode==="radial"?.065*Math.max(0,I?.refraction??1):void 0,bezel:hn}:void 0,screenX:b.left+b.width/2,screenY:b.top+b.height/2,scale:b.width/Math.max(H*ht,.001)}},drawn:()=>{Bt||(Bt=!0,R.dataset.glassReady="")},lost:()=>{delete R.dataset.glassReady,ie.grow=1}},ct=()=>R.matches(":disabled, [aria-disabled='true']"),Ce=()=>{ie.dirty=!0,V.wake()};Z.current=Ce,oe.current=()=>{!u||R.matches(":disabled")||(Q&&K.current==="merged"&&de.x>=Ao?v=!0:P(),Ce())},Ee.current=()=>{!u||R.matches(":disabled")||(bt&&(et.v+=_n.x,kt.v+=_n.y),Pt=Math.max(0,pe.current??Bo),V.light(ie),Ce())},Lo.set(R,()=>{V.light(ie),Ce()});let Kt=()=>Lo.delete(R),$t=()=>{!u||ct()||(Xt=!0,V.wake())},ot=()=>{Xt=!1,V.wake()},Tt=re=>{!u||re.pointerType!=="mouse"||ct()||(bt=!0,Ce())},Dt=()=>{Xt=!1,bt=!1,Ce()},fe=(k?R.closest(k):null)??R;fe!==R&&(ie.pressArea=fe),fe.addEventListener("pointerdown",$t),fe.addEventListener("pointerup",ot),fe.addEventListener("pointercancel",ot),fe.addEventListener("pointerenter",Tt),fe.addEventListener("pointerleave",Dt);let Gt=new IntersectionObserver(([re])=>{ie.visible=re.isIntersecting,Ce()});Gt.observe(R);let un=new ResizeObserver(Ce);un.observe(R),R.addEventListener("glass-measure",Ce);let Gn=new MutationObserver(Ce);Gn.observe(R,{childList:!0,attributes:!0,attributeFilter:["class","disabled","aria-pressed","aria-checked","aria-selected","aria-expanded","data-state"]});let Fn=re=>{let dt=re.target instanceof Element?re.target:null;if(!dt)S.scrolled=!0;else if(dt.contains(R))S.stale=!0;else{let je=dt.getBoundingClientRect(),Ke=Y.getBoundingClientRect();if(!(je.right>Ke.left&&je.left<Ke.right&&je.bottom>Ke.top&&je.top<Ke.bottom))return}ie.repaint=!0,V.wake()};return ge&&addEventListener("scroll",Fn,{passive:!0,capture:!0}),V.add(ie),()=>{V.remove(ie),clearTimeout(S.timer),ce.clearRect(0,0,Y.width,Y.height),Gt.disconnect(),un.disconnect(),R.removeEventListener("glass-measure",Ce),Gn.disconnect(),removeEventListener("scroll",Fn,{capture:!0}),fe.removeEventListener("pointerdown",$t),fe.removeEventListener("pointerup",ot),fe.removeEventListener("pointercancel",ot),fe.removeEventListener("pointerenter",Tt),fe.removeEventListener("pointerleave",Dt),delete R.dataset.glassReady,delete R.dataset.glassTone,R.style.removeProperty("--glass-bend");for(let re of he)for(let dt of["--glass-drop-x","--glass-drop-size","--glass-drop-out"])re.el.style.removeProperty(dt);Y.style.scale="",Z.current=null,Ee.current=null,oe.current=null,Kt()}},[n,d,m,w,F,ue,y,k,x,u,A]),Wn(Ln,{children:[sn(ro,{}),sn("canvas",{ref:ee,"aria-hidden":!0,style:{position:"absolute",zIndex:-1,maxWidth:"none",pointerEvents:"none",width:0,height:0}})]})}var so=80,qn=so*1.35/120,ur=.12,cr=.35,dr=100,hr=80;function Fo(n,e,a){let s=getComputedStyle(n).borderTopLeftRadius;return s.endsWith("%")?Math.min(e,a)*parseFloat(s)/100:parseFloat(s)||0}var No=new WeakMap;function Po(n,e,a,s,d,m,f,y){let k=No.get(e);k||No.set(e,k=new Map);let x=k.get(a);if(!x){let u=e.cloneNode(!0);u.removeAttribute("class"),u.setAttribute("xmlns","http://www.w3.org/2000/svg"),u.setAttribute("width",String(m)),u.setAttribute("height",String(f)),u.style.color=a,x=new Image,x.onload=y,x.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(u))}`,k.set(a,x)}x.complete&&x.naturalWidth&&n.drawImage(x,s,d,m,f)}var Oo=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function fr(n,e,a,s,d,m){let f=a.getBoundingClientRect(),y;try{y=Intl.getCanonicalLocales(document.documentElement.lang)[0]}catch{}let k=x=>{if(x instanceof HTMLCanvasElement||x.hasAttribute("data-glass-highlight"))return;let u=getComputedStyle(x);if(u.display==="none"||u.visibility==="hidden")return;let p=x.getBoundingClientRect(),C=p.left-f.left,A=p.top-f.top;if(x instanceof SVGSVGElement){if(p.width<1||p.height<1)return;Po(n,x,d(u.color),C,A,p.width,p.height,m),Po(e,x,s,C,A,p.width,p.height,m);return}if(u.display!=="contents"&&p.width>1&&p.height>1){let N=Math.min(parseFloat(u.borderTopLeftRadius)||0,p.width/2,p.height/2);Oo(u.backgroundColor)&&(n.beginPath(),n.roundRect(C,A,p.width,p.height,N),n.fillStyle=u.backgroundColor,n.fill());let O=parseFloat(u.borderTopWidth)||0;O>0&&u.borderTopStyle!=="none"&&Oo(u.borderTopColor)&&(n.beginPath(),n.roundRect(C+O/2,A+O/2,p.width-O,p.height-O,Math.max(0,N-O/2)),n.lineWidth=O,n.strokeStyle=u.borderTopColor,n.stroke())}for(let N of x.childNodes)if(N instanceof Element)k(N);else if(N.nodeType===Node.TEXT_NODE&&N.textContent?.trim()){let O=document.createRange();O.selectNodeContents(N);let ee=O.getBoundingClientRect();if(ee.width<1)continue;let K=N.textContent.trim(),w=u.textTransform==="uppercase"?K.toLocaleUpperCase(y):u.textTransform==="lowercase"?K.toLocaleLowerCase(y):K;for(let[F,ue]of[[n,d(u.color)],[e,s]]){F.font=`${u.fontStyle} ${u.fontWeight} ${u.fontSize} ${u.fontFamily}`,F.letterSpacing=u.letterSpacing==="normal"?"0px":u.letterSpacing,F.textAlign="left",F.textBaseline="alphabetic";let T=F.measureText(w);F.fillStyle=ue,F.fillText(w,ee.left-f.left,ee.top-f.top+(ee.height-T.fontBoundingBoxAscent-T.fontBoundingBoxDescent)/2+T.fontBoundingBoxAscent)}}};k(a)}function zo({value:n,orientation:e,disabled:a=!1}){let s=Lt(null),d=Lt(null);return an(()=>{let m=s.current,f=m?.parentElement,y=m?.getContext("2d"),k=a?null:Mn();if(!m||!f||!y||!k)return;let x=window.matchMedia("(prefers-reduced-motion: reduce)"),u=null,p=!1,C=!1,A=!1,N=-1,O=!1,ee=null,K=null,w=!1,F=!1,ue=0,T=0,Z=null,Ee=[0,0,0],pe=[1,1,1],oe="white",Ze=[1,1,1],De=v=>{let[P,D,z]=v.map(_=>_<=.04045?_/12.92:((_+.055)/1.055)**2.4);return .2126*P+.7152*D+.0722*z},Y=v=>{let P=k.resolveColor(v),D=De([0,1,2].map(_=>be(Ze[_],P[_],P[3]))),z=De(Ze);return(Math.max(D,z)+.05)/(Math.min(D,z)+.05)},R=v=>Y(oe)>=Y(v)?oe:v,ce={x:0,v:0},V={x:0,v:0},ge={x:0,v:0},H={x:0,v:0},J={x:0,v:0},Q={x:0,v:0},ut={x:1,v:0},Ft=v=>{ce.x=v.x,V.x=v.y,ge.x=v.w,H.x=v.h,J.x=v.r??Math.min(v.w,v.h)/2,ce.v=V.v=ge.v=H.v=J.v=0},vt=()=>[...f.querySelectorAll('[role="radio"], [role="tab"]')].map(v=>{let P=f.getBoundingClientRect(),D=v.getBoundingClientRect();return{el:v,x:D.left-P.left+D.width/2,y:D.top-P.top+D.height/2,w:D.width,h:D.height}}),qe=v=>v.length>=2&&Math.min(...v.map(P=>P.x+P.w/2))>Math.max(...v.map(P=>P.x-P.w/2))&&Math.max(...v.map(P=>P.y))-Math.min(...v.map(P=>P.y))>.5,We=()=>{if(e==="vertical"||e==="horizontal")C=e==="vertical";else{let v=f.getAttribute("aria-orientation")??f.getAttribute("data-orientation");C=v==="vertical"||v==="horizontal"?v==="vertical":qe(vt())}f.style.touchAction=C?"pan-x":"pan-y"},Nt=(v,P,D,z,_)=>{if(C){let se=D.map(Ye=>Ye.y);return{x:z.x,y:X(P,Math.min(...se),Math.max(...se)),w:z.w,h:z.h,r:_}}let Te=D.map(se=>se.x);return{x:X(v,Math.min(...Te),Math.max(...Te)),y:z.y,w:z.w,h:z.h,r:_}},E=(v,P,D=vt())=>{let z=C&&qe(D),_=null,Te=1/0;for(let se of D){let Ye=C?Math.abs(se.y-P)+(z?0:Math.max(0,Math.abs(se.x-v)-se.w/2)*4):Math.abs(se.x-v)+Math.abs(se.y-P)*4;Ye<Te&&(Te=Ye,_=se)}return _},Et=()=>{p=!1,Q.x=Q.v=0,w=F=!1,ut.x=1,ut.v=0,Z?.cancel(),Z=null,u&&Ft(u),delete f.dataset.glassMoving,delete f.dataset.glassTraveling,ve.dirty=!0,setTimeout(()=>{let v=f.querySelector("[data-glass-highlight]")?.parentElement;!p&&v&&(oe=getComputedStyle(v).color)},400)},at=!1,tn=()=>{p||!u||(Ft(u),p=!0)},ve={canvas:m,ctx:y,dirty:!1,visible:!1,step:(v,P)=>{if(!p||!u)return!1;if(P)return Et(),!1;let D=u,z=ee!==null||K!==null;if(z){let Tt=vt(),Dt=ee??ce.x,fe=K??V.x,Gt=E(Dt,fe,Tt);Gt&&Tt.length&&(D=Nt(Dt,fe,Tt,Gt,u.r))}else w&&(D={x:ce.x,y:V.x,w:ge.x,h:H.x,r:u.r});let _=z?gt.drag:gt.slide,Te=Ve(ce,D.x,_,v),se=Ve(V,D.y,_,v),Ye=Ve(ge,D.w,_,v),st=Ve(H,D.h,_,v),ie=D.r!==null&&Ve(J,D.r,_,v),ct=!z&&Math.hypot(ce.x-D.x,V.x-D.y)>(C?u.h:u.w)*.06;at&&!ct&&!A&&!w&&!F&&k.light(ve,{brief:!0}),at=ct;let Ce=A||ct||w;!Ce||F?delete f.dataset.glassTraveling:"glassMoving"in f.dataset&&(f.dataset.glassTraveling="");let Kt=Ve(Q,Ce?1:0,gt.press,v),$t=Ve(ut,F?0:1,gt.press,v);if(F&&ut.x<.02)return Et(),!1;let ot=Te||se||Ye||st||Kt||ie||$t;return!ot&&!A&&!w&&!k.lit(ve)&&Et(),ot},lens:()=>{if(!p||!u)return null;let v=X(ut.x,0,1.15);if(v<.02)return null;let P=X(Q.x,-.12,1.15),D=X(Q.x),z=1-D,_=16,Te=Math.max(u.h,H.x),se=Math.round(Te*.3+6),Ye=Math.round(Te*1.1+8),st=f.getBoundingClientRect(),ie=H.x/so*v,ct=1+cr*P,Ce=ge.x/2*(1+ur*P)*v,Kt=H.x/2*ct*v,$t=be(so*.42,62*qn,D),ot=u.r===null,Tt=ot?999:Math.min(J.x*ct*v,Ce,Kt);return{left:-_,top:-se,width:f.offsetWidth+2*_,height:f.offsetHeight+se+Ye,unit:ie,cx:_+ce.x,cy:se+V.x,hx:Ce,hy:Kt,radius:Tt,bodyX:0,bevel:ot?$t:Math.min($t,Tt/ie*1.2),band:ot?void 0:$t*.35,shadow:.12*be(.55,1,D),shadowSoftness:34*qn*be(.6,1,D),shadowOffset:22*qn*be(.5,1,D),strength:D,color:Ee,surface:pe,edgeClear:0,refraction:{paint:(Dt,fe)=>{Dt.translate(_,se),fe.translate(_,se),fr(Dt,fe,f,oe,R,()=>{ve.dirty=!0,k.wake()})},refract:be(6,37,D)*qn*be(.06,1,D),magnify:.12*D,dispersion:.12*D,blurCenter:be(.35,4,z),blurEdge:be(2.2,4,z),frost:z},cursorLight:!0,pointerLight:!0,reflection:{height:Te,paint:(Dt,fe)=>{Hn(Dt,document.body,{left:st.left-_,top:st.top-se,width:f.offsetWidth+2*_,height:f.offsetHeight+se+Ye},fe,{skip:Gt=>Gt===m||Gt.hasAttribute("data-glass-skip"),onStale:()=>{ve.dirty=!0,k.wake()}})}},screenX:st.left+ce.x,screenY:st.top+V.x}},drawn:()=>{!p||"glassMoving"in f.dataset||(f.dataset.glassMoving="",f.dataset.glassTraveling="")},lost:()=>{clearTimeout(ue),clearTimeout(T),A=!1,N=-1,ee=K=null,Et()}},Xt=()=>{let v=f.querySelector("[data-glass-highlight]"),P=v?.parentElement;if(!v||!P)return null;let D=f.getBoundingClientRect(),z=P.getBoundingClientRect();if(z.width<2||z.height<2)return null;let _=k.resolveColor(getComputedStyle(v).backgroundColor);Ee=[_[0],_[1],_[2]];let Te=k.resolveColor(In(f.parentElement));pe=[Te[0],Te[1],Te[2]];let se=k.resolveColor(getComputedStyle(f).backgroundColor);Ze=[be(Te[0],se[0],se[3]),be(Te[1],se[1],se[3]),be(Te[2],se[2],se[3])];let Ye=getComputedStyle(P);p||(oe=Ye.color);let st=Fo(v,z.width,z.height);(Ye.overflowX!=="visible"||Ye.overflowY!=="visible")&&(st=Math.max(st,Fo(P,z.width,z.height)));let ie=z.width,ct=z.height;return{x:z.left-D.left+ie/2,y:z.top-D.top+ct/2,w:ie,h:ct,r:st>=Math.min(ie,ct)/2-.5?null:st}},bt=v=>{let P=oe,D=u,z=Xt();if(!(z&&D&&Math.abs(z.x-D.x)<.5&&Math.abs(z.y-D.y)<.5&&Math.abs(z.w-D.w)<.5&&Math.abs(z.h-D.h)<.5&&z.r===D.r)){if(w&&(w=F=!1,clearTimeout(T),Z?.cancel(),Z=null),!v||O||!z||!D||!ve.visible||x.matches){u=z,p&&!A&&Et();return}oe=P,tn(),u=z,k.wake()}};d.current=bt,bt(!1);let Bt=0,S=0,At=!1,et=v=>v.clientX-f.getBoundingClientRect().left,kt=v=>v.clientY-f.getBoundingClientRect().top,we=()=>{if(ue=0,!A||p||!u||!ve.visible)return;let v=vt();if(!v.length)return;let P=ee??Bt,D=K??S,z=E(P,D,v);if(!z)return;Ft(Nt(P,D,v,z,u.r)),ut.x=ut.v=0,Q.x=1,Q.v=0,w=p=!0,ee=P,K=D;let _=f.querySelector("[data-glass-highlight]");Z=_?.animate([{opacity:getComputedStyle(_).opacity},{opacity:0}],{duration:140,easing:"ease-out",fill:"both"})??null,k.wake()},de=()=>{T=0,!(!w||A)&&(F=!0,Z?.reverse(),k.wake())},he=v=>{if(v.pointerId!==N)return;let P=et(v),D=kt(v);!At&&Math.abs(C?D-S:P-Bt)<4||(At=!0,C?K=D:ee=P,ue&&(clearTimeout(ue),we()),k.wake())},Mt=v=>{if(v.pointerId===N){if(N=-1,removeEventListener("pointermove",he),removeEventListener("pointerup",Mt),removeEventListener("pointercancel",Mt),clearTimeout(ue),ue=0,A=!1,At&&(ee!==null||K!==null)&&v.type==="pointerup"){let P=E(ee??ce.x,K??V.x);P&&!P.el.querySelector("[data-glass-highlight]")?(P.el.dispatchEvent(new MouseEvent("mousedown",{bubbles:!0,cancelable:!0,button:0})),P.el.click()):w=!1}w&&(v.type==="pointercancel"?de():T=window.setTimeout(de,hr)),ee=K=null,k.wake()}},tt=v=>{if(O=!1,v.button!==0||N!==-1||x.matches||!u||!ve.visible)return;let P=v.target instanceof Element?v.target.closest('[role="radio"], [role="tab"]'):null;if(!P)return;clearTimeout(ue),clearTimeout(T),F&&Et(),We(),A=!0,N=v.pointerId,At=!1,Bt=et(v),S=kt(v),!p&&!P.querySelector("[data-glass-highlight]")&&!P.matches(':disabled, [aria-disabled="true"], [data-disabled]')?ue=window.setTimeout(we,dr):tn(),addEventListener("pointermove",he),addEventListener("pointerup",Mt),addEventListener("pointercancel",Mt),k.wake()},qt=()=>{O=!0},Yt=v=>{N!==-1&&v.preventDefault()};f.addEventListener("pointerdown",tt),f.addEventListener("keydown",qt,{capture:!0}),f.addEventListener("dragstart",Yt);let jt=f.style.touchAction;We();let Ut=new MutationObserver(()=>We());Ut.observe(f,{attributes:!0,attributeFilter:["aria-orientation","data-orientation"]});let Pt=new IntersectionObserver(([v])=>{ve.visible=v.isIntersecting});Pt.observe(f);let nt=new ResizeObserver(()=>{We(),p||bt(!1)});return nt.observe(f),k.add(ve),()=>{k.remove(ve),y.clearRect(0,0,m.width,m.height),Pt.disconnect(),nt.disconnect(),Ut.disconnect(),f.removeEventListener("pointerdown",tt),f.removeEventListener("keydown",qt,{capture:!0}),f.removeEventListener("dragstart",Yt),removeEventListener("pointermove",he),removeEventListener("pointerup",Mt),removeEventListener("pointercancel",Mt),clearTimeout(ue),clearTimeout(T),Z?.cancel(),f.style.touchAction=jt,d.current=null,delete f.dataset.glassMoving,delete f.dataset.glassTraveling}},[a,e]),an(()=>{d.current?.(!0)},[n]),Wn(Ln,{children:[sn(ro,{}),sn("canvas",{ref:s,"aria-hidden":!0,style:{position:"absolute",zIndex:30,maxWidth:"none",pointerEvents:"none",width:0,height:0}})]})}var mr={bendMode:"radial",borderColor:"#000000",borderAlpha:0,borderWidth:.95,outlineColor:"#000000",outlineAlpha:0,outlineWidth:.1,frostMix:1,frostEdge:1,saturation:1.5,refraction:1,bendDepth:.7,bendCurve:12,dispersion:0,magnify:0,light:0,cursorLight:!1,shadow:0},io={tint:.85,blur:3,dark:{tintColor:"#282828",tint:.62,borderColor:"#ffffff",borderAlpha:.45,outlineColor:"#000000",outlineAlpha:.17}};window.LiquidGlass={card:(n,{tintColor:e,tint:a,darkTint:s}={})=>Xn(ao,n,{material:"clear",tint:a??io.tint,blur:io.blur,swell:!1,except:"[data-glass-host] > canvas",optics:{...mr,...e?{tintColor:e}:{},dark:{...io.dark,...e?{tintColor:e}:{},...s!=null?{tint:s}:{}}}}),supported:()=>!!Mn(),layer:(n,e)=>Xn(ao,n,e),lens:(n,e)=>Xn(zo,n,e)};})();
