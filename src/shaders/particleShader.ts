export const particleVert = /* glsl */ `
  attribute float aScale;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  varying float vTwinkle;
  varying float vDepth;

  void main() {
    vec3 p = position;
    // gentle organic drift
    p.x += sin(uTime * 0.35 + aSeed * 6.283) * 0.22;
    p.y += cos(uTime * 0.27 + aSeed * 4.1) * 0.18;
    p.z += sin(uTime * 0.19 + aSeed * 2.7) * 0.22;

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
