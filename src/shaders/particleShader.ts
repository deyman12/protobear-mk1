export const particleVert = /* glsl */ `
  attribute float aScale;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform float uMode; // 0 grid hover · 1 frost fall · 2 shadow flicker · 3 forge rise
  varying float vTwinkle;
  varying float vDepth;

  void main() {
    vec3 p = position;
    float seed2 = aSeed * 7.31;
    if (uMode < 0.5) {
      // CYBER GRID: gentle organic drift — signal motes
      p.x += sin(uTime * 0.35 + aSeed * 6.283) * 0.22;
      p.y += cos(uTime * 0.27 + aSeed * 4.1) * 0.18;
      p.z += sin(uTime * 0.19 + aSeed * 2.7) * 0.22;
    } else if (uMode < 1.5) {
      // FROST ZONE: slow crystalline fall with lateral sway
      float fall = mod(uTime * (0.25 + aSeed * 0.35) + aSeed * 9.0, 16.0);
      p.y = 8.0 - fall;
      p.x += sin(uTime * 0.5 + seed2) * 0.5;
    } else if (uMode < 2.5) {
      // SHADOW DOMAIN: heavy flicker, near-static, jitter pockets
      p.x += sin(uTime * 2.2 + seed2) * 0.06 * step(0.93, fract(aSeed * 3.7));
      p.y += cos(uTime * 1.8 + aSeed * 4.1) * 0.05;
    } else {
      // TITAN FORGE: embers rising, fading with height
      float rise = mod(uTime * (0.4 + aSeed * 0.5) + aSeed * 9.0, 14.0);
      p.y = -6.0 + rise;
      p.x += sin(uTime * 0.8 + seed2) * 0.35;
    }

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float size = aScale * uSize * uPixelRatio;
    gl_PointSize = size * (1.0 / -mv.z);
    vDepth = -mv.z;
    vTwinkle = 0.55 + 0.45 * sin(uTime * 2.0 + aSeed * 12.9898);
  }
`;

export const particleFrag = /* glsl */ `
  uniform vec3 uColorCyan;
  uniform vec3 uColorAmber;
  varying float vTwinkle;
  varying float vDepth;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float alpha = smoothstep(0.5, 0.0, d);
    // mix colors by pseudo-random depth
    float t = fract(sin(vDepth * 12.9898) * 43758.5453);
    vec3 color = mix(uColorCyan, uColorAmber, step(0.72, t));
    gl_FragColor = vec4(color, alpha * vTwinkle * 0.9);
  }
`;
