import { useEffect, useRef } from 'react';
import * as THREE from 'three';

type LiquidFieldProps = {
  className?: string;
};

export function LiquidField({ className }: LiquidFieldProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || reducedMotion) return;

    let alive = true;
    let raf = 0;

    try {
      const glRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      glRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      glRenderer.setClearColor(0x000000, 0);
      host.appendChild(glRenderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
      camera.position.set(0, 0.35, 2.2);
      camera.lookAt(0, 0, 0);

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const material = new THREE.ShaderMaterial({
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uAccent: { value: new THREE.Color(isDark ? 0x10b981 : 0x047857) },
          uInk: { value: new THREE.Color(isDark ? 0x0b1512 : 0xe8ffef) },
        },
        vertexShader: `
          uniform float uTime;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vUv = uv;
            vec3 pos = position;
            float wave = sin(pos.x * 3.0 + uTime * 0.9) * 0.08
              + cos(pos.y * 2.5 + uTime * 0.7) * 0.06;
            pos.z += wave;
            vWave = wave;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uAccent;
          uniform vec3 uInk;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            float glow = smoothstep(0.0, 0.55, vUv.y + vWave * 2.0);
            vec3 col = mix(uInk, uAccent, glow * 0.35);
            float alpha = 0.28 + glow * 0.22;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });

      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.4, 64, 48), material);
      mesh.rotation.x = -0.35;
      scene.add(mesh);

      const timer = new THREE.Timer();
      timer.connect(document);

      const resize = () => {
        if (!glRenderer || !host) return;
        const w = host.clientWidth;
        const h = host.clientHeight;
        glRenderer.setSize(w, h, false);
        camera.aspect = w / h || 1;
        camera.updateProjectionMatrix();
      };

      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      const onVis = () => {
        if (document.hidden) timer.disconnect();
        else timer.connect(document);
      };
      document.addEventListener('visibilitychange', onVis);

      const loop = () => {
        if (!alive) return;
        timer.update();
        material.uniforms.uTime.value = timer.getElapsed();
        glRenderer.render(scene, camera);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        document.removeEventListener('visibilitychange', onVis);
        ro.disconnect();
        timer.disconnect();
        mesh.geometry.dispose();
        material.dispose();
        glRenderer.dispose();
        glRenderer.domElement.remove();
      };
    } catch {
      return undefined;
    }
  }, [reducedMotion]);

  if (reducedMotion) {
    return <div className={`auth-screen__fallback ${className ?? ''}`} aria-hidden />;
  }

  return <div ref={hostRef} className={`auth-screen__canvas ${className ?? ''}`} aria-hidden />;
}