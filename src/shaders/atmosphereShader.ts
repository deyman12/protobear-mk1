export const atmosphereVert = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const atmosphereFrag = /* glsl */ `
  uniform vec3 uColorCyan;
  uniform vec3 uColorAmber;
  uniform vec3 uHorizon;
  uniform float uIntensity;
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec3 vNormal;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float facing = dot(normalize(vNormal), -viewDir);
    // rim / fresnel glow toward the edges
    float rim = pow(1.0 - abs(facing), 2.4);

    // vertical gradient between deep horizon and upper haze
    float h = clamp(vWorldPos.y * 0.06 + 0.5, 0.0, 1.0);
    vec3 base = mix(uHorizon, mix(uColorAmber, uColorCyan, h), h);

    // slow drifting energy bands
    float band = 0.5 + 0.5 * sin(vWorldPos.x * 0.08 + uTime * 0.25)
                             * cos(vWorldPos.z * 0.07 - uTime * 0.19);
    vec3 color = mix(base, uColorCyan, band * 0.35);

    float alpha = rim * uIntensity;
    gl_FragColor = vec4(color, alpha);
  }
`;
