import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Box } from "@chakra-ui/react";
import PropTypes from "prop-types";

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform float uReduced;

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * 2.0;

    vec2 mouse = mix(vec2(0.5), uMouse, 1.0 - uReduced);
    vec2 m = (mouse - 0.5) * vec2(aspect, 1.0) * 2.0;
    vec2 delta = p - m;
    float influence = exp(-dot(delta, delta) * 0.4) * (1.0 - uReduced);
    p += delta * influence * 0.22;

    float t = uTime * 0.65;
    float distortion = 0.05 + influence * 0.06;
    float d = length(p) * distortion;
    float xScale = 1.15;
    float yScale = 0.42;
    float y = p.y + (mouse.y - 0.5) * 0.45 * (1.0 - uReduced);

    float rx = p.x * (1.0 + d);
    float gx = p.x;
    float bx = p.x * (1.0 - d);

    float r = 0.032 / abs(y + sin((rx + t) * xScale) * yScale);
    float g = 0.032 / abs(y + sin((gx + t) * xScale) * yScale);
    float b = 0.032 / abs(y + sin((bx + t) * xScale) * yScale);

    vec3 color = vec3(r, g, b);
    color = color / (1.0 + color * 1.35);

    float vignette = smoothstep(1.55, 0.25, length(p));
    color *= mix(0.28, 1.0, vignette);

    gl_FragColor = vec4(color, 1.0);
  }
`;

function isMobileViewport() {
  return window.matchMedia("(max-width: 768px)").matches;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function pixelRatioCap() {
  const cap = isMobileViewport() ? 1.25 : 1.75;
  return Math.min(window.devicePixelRatio || 1, cap);
}

function Background({ children }) {
  const canvasRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        powerPreference: "high-performance"
      });
    } catch (error) {
      console.error("WebGL background unavailable", error);
      setFallback(true);
      return undefined;
    }
    renderer.setClearColor(0x0a0a0a, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new THREE.PlaneGeometry(2, 2);
    const uniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uReduced: { value: prefersReducedMotion() ? 1 : 0 }
    };
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);

    const pointer = { x: 0.5, y: 0.5 };
    const current = { x: 0.5, y: 0.5 };
    let frameId = 0;
    let running = true;
    const startedAt = performance.now();

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      renderer.setPixelRatio(pixelRatioCap());
      renderer.setSize(width, height, false);
      uniforms.uResolution.value.set(width, height);
      uniforms.uReduced.value = prefersReducedMotion() ? 1 : 0;
      renderer.render(scene, camera);
    };

    const renderFrame = (now) => {
      if (!running) return;
      if (document.hidden) {
        frameId = 0;
        return;
      }

      const reduced = prefersReducedMotion();
      uniforms.uReduced.value = reduced ? 1 : 0;
      if (!reduced) {
        uniforms.uTime.value = (now - startedAt) * 0.001;
        current.x += (pointer.x - current.x) * 0.06;
        current.y += (pointer.y - current.y) * 0.06;
        uniforms.uMouse.value.set(current.x, current.y);
      }

      renderer.render(scene, camera);
      if (!running) return;
      frameId = requestAnimationFrame(renderFrame);
    };

    const startLoop = () => {
      if (frameId || !running || document.hidden) return;
      if (prefersReducedMotion()) {
        renderer.render(scene, camera);
        return;
      }
      frameId = requestAnimationFrame(renderFrame);
    };

    const onPointerMove = (event) => {
      if (prefersReducedMotion()) return;
      pointer.x = event.clientX / Math.max(window.innerWidth, 1);
      pointer.y = 1 - event.clientY / Math.max(window.innerHeight, 1);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (frameId) cancelAnimationFrame(frameId);
        frameId = 0;
        return;
      }
      startLoop();
    };

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      running = false;
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      canvas.removeEventListener("webglcontextlost", onContextLost);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
      try {
        geometry.dispose();
        material.dispose();
        renderer.dispose();
      } catch (error) {
        console.error("WebGL background dispose failed", error);
      }
    };

    const onContextLost = (event) => {
      event.preventDefault();
      console.error("WebGL background context lost");
      cleanup();
      setFallback(true);
    };

    resize();
    startLoop();

    canvas.addEventListener("webglcontextlost", onContextLost);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return cleanup;
  }, []);

  return (
    <Box
      className={fallback ? "site-background-fallback" : undefined}
      position="relative"
      minH="100vh"
      width="100%"
      overflow="hidden"
    >
      <Box
        as="canvas"
        ref={canvasRef}
        aria-hidden="true"
        position="fixed"
        top="0"
        left="0"
        width="100vw"
        height="100vh"
        zIndex="0"
        pointerEvents="none"
        display={fallback ? "none" : "block"}
      />
      <Box
        position="relative"
        zIndex="1"
        overflow="visible"
        minH="100vh"
        width="100%"
        bg="rgba(0, 0, 0, 0.42)"
      >
        {children}
      </Box>
    </Box>
  );
}

Background.propTypes = {
  children: PropTypes.node
};

export default Background;
