import * as THREE from 'three';

/**
 * Custom GLSL animated water shader for cascading waterfalls and shimmering island streams.
 */
export function createWaterfallShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color('#38bdf8') },
      uFoamColor: { value: new THREE.Color('#e0f2fe') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(uv.y * 12.0) * 0.03;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uFoamColor;
      varying vec2 vUv;

      void main() {
        float scroll = vUv.y * 5.0 + uTime * 2.6;
        float streak1 = sin(vUv.x * 22.0 + sin(scroll) * 1.4) * 0.5 + 0.5;
        float streak2 = sin(vUv.x * 38.0 - uTime * 3.1 + vUv.y * 10.0) * 0.5 + 0.5;
        float foam = smoothstep(0.62, 0.95, streak1 * 0.6 + streak2 * 0.4);

        // Extra foam at crest (top) and splash (bottom)
        float edgeFoam = smoothstep(0.82, 1.0, vUv.y) + smoothstep(0.22, 0.0, vUv.y);
        float alpha = clamp(0.76 + edgeFoam * 0.22, 0.0, 0.96);

        vec3 col = mix(uTopColor, uFoamColor, clamp(foam * 0.65 + edgeFoam * 0.8, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export function createStreamWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color('#0284c7') },
      uCrestColor: { value: new THREE.Color('#bae6fd') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uCrestColor;
      varying vec2 vUv;

      void main() {
        float ripple = sin(vUv.x * 18.0 + uTime * 2.2) * cos(vUv.y * 18.0 - uTime * 1.8);
        float highlight = smoothstep(0.35, 0.85, ripple * 0.5 + 0.5);
        vec3 col = mix(uDeepColor, uCrestColor, highlight * 0.55);
        gl_FragColor = vec4(col, 0.86);
      }
    `,
  });
}
