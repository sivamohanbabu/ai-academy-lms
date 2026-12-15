import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function NeuralHeroThree({ username, stats }) {
  const containerRef = useRef(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    let scene;
    let camera;
    let animationFrameId = null;
    let pointsGeo = null;
    let pointsMat = null;
    let linesGeo = null;
    let linesMat = null;
    let group = null;
    let disposed = false;

    try {
      scene = new THREE.Scene();
      const width = container.clientWidth || 960;
      const height = container.clientHeight || 300;

      camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 100);
      camera.position.z = 11;

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      container.appendChild(renderer.domElement);

      group = new THREE.Group();
      scene.add(group);

      // Neural nodes
      const nodeCount = 72;
      const positions = new Float32Array(nodeCount * 3);
      const colors = new Float32Array(nodeCount * 3);
      const palette = [
        new THREE.Color('#38bdf8'),
        new THREE.Color('#818cf8'),
        new THREE.Color('#34d399'),
      ];

      for (let i = 0; i < nodeCount; i += 1) {
        const x = (Math.random() - 0.5) * 18;
        const y = (Math.random() - 0.5) * 7.2;
        const z = (Math.random() - 0.5) * 6.5;
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        const c = palette[i % palette.length];
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      pointsGeo = new THREE.BufferGeometry();
      pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      pointsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      pointsMat = new THREE.PointsMaterial({
        size: 0.17,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
      });

      const pointsMesh = new THREE.Points(pointsGeo, pointsMat);
      group.add(pointsMesh);

      // Synaptic edges between nearby nodes
      const linePositions = [];
      const maxDistSq = 3.2 * 3.2;
      for (let i = 0; i < nodeCount; i += 1) {
        for (let j = i + 1; j < nodeCount; j += 1) {
          const dx = positions[i * 3] - positions[j * 3];
          const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
          const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
          if (dx * dx + dy * dy + dz * dz < maxDistSq) {
            linePositions.push(
              positions[i * 3],
              positions[i * 3 + 1],
              positions[i * 3 + 2],
              positions[j * 3],
              positions[j * 3 + 1],
              positions[j * 3 + 2]
            );
          }
        }
      }

      linesGeo = new THREE.BufferGeometry();
      linesGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
      linesMat = new THREE.LineBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.22,
      });
      const linesMesh = new THREE.LineSegments(linesGeo, linesMat);
      group.add(linesMesh);

      let targetRotX = 0;
      let targetRotY = 0;

      const handlePointerMove = (e) => {
        const rect = container.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
        const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
        targetRotY = nx * 0.24;
        targetRotX = -ny * 0.14;
      };

      const handleResize = () => {
        if (!container || !renderer || !camera) return;
        const w = container.clientWidth || 960;
        const h = container.clientHeight || 300;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      container.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('resize', handleResize);

      const animate = () => {
        if (disposed) return;
        animationFrameId = window.requestAnimationFrame(animate);
        group.rotation.y += 0.0018 + (targetRotY - group.rotation.y) * 0.04;
        group.rotation.x += (targetRotX - group.rotation.x) * 0.04;
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        disposed = true;
        if (animationFrameId !== null) {
          window.cancelAnimationFrame(animationFrameId);
        }
        container.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('resize', handleResize);

        if (pointsGeo) pointsGeo.dispose();
        if (pointsMat) pointsMat.dispose();
        if (linesGeo) linesGeo.dispose();
        if (linesMat) linesMat.dispose();

        if (renderer) {
          renderer.dispose();
          if (renderer.domElement && renderer.domElement.parentNode === container) {
            container.removeChild(renderer.domElement);
          }
        }
      };
    } catch {
      setWebglReady(false);
      return undefined;
    }
  }, []);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-gradient-to-br from-[#081226] via-[#0a132c] to-[#0f172a] shadow-2xl shadow-sky-950/30">
      {/* Three.js r181 Canvas Mount */}
      <div
        ref={containerRef}
        className="absolute inset-0 pointer-events-auto opacity-85"
        aria-hidden="true"
      />
      {!webglReady && (
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.18),transparent_55%)]"
          aria-hidden="true"
        />
      )}

      {/* Hero Foreground Overlay */}
      <div className="relative z-10 pointer-events-none px-6 py-8 sm:px-10 sm:py-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 bg-gradient-to-r from-[#060913]/85 via-[#060913]/55 to-transparent">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>THREE.JS r181 NEURAL GRAPH • AUTHENTICATED WORKSPACE</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            Welcome back, <span className="text-sky-400">{username}</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Master production AI systems across Python &amp; Scikit-Learn, PyTorch &amp; CUDA,
            Hugging Face LoRA, LangChain Vector RAG, Agentic MCP, and vLLM on NVIDIA DGX.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
          <div className="rounded-xl bg-slate-950/80 backdrop-blur border border-slate-800 px-4 py-3 text-center">
            <div className="text-xl sm:text-2xl font-bold text-white">{stats.moduleCount}</div>
            <div className="text-[11px] font-mono text-slate-400 uppercase">AI Modules</div>
          </div>
          <div className="rounded-xl bg-slate-950/80 backdrop-blur border border-slate-800 px-4 py-3 text-center">
            <div className="text-xl sm:text-2xl font-bold text-sky-400">{stats.lessonCount}</div>
            <div className="text-[11px] font-mono text-slate-400 uppercase">PDF Lessons</div>
          </div>
          <div className="rounded-xl bg-slate-950/80 backdrop-blur border border-slate-800 px-4 py-3 text-center">
            <div className="text-xl sm:text-2xl font-bold text-emerald-400">
              {stats.avgProgress}%
            </div>
            <div className="text-[11px] font-mono text-slate-400 uppercase">Completed</div>
          </div>
        </div>
      </div>
    </section>
  );
}
