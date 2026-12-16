import { useEffect, useRef } from "react";
import * as THREE from "three";

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isMobileViewport() {
  return window.matchMedia("(max-width: 768px)").matches;
}

function pixelRatioCap() {
  const cap = isMobileViewport() ? 1.25 : 1.75;
  return Math.min(window.devicePixelRatio || 1, cap);
}

export function webglAvailable() {
  try {
    const probe = document.createElement("canvas");
    return Boolean(probe.getContext("webgl2") || probe.getContext("webgl"));
  } catch (error) {
    console.error("WebGL probe failed", error);
    return false;
  }
}

// Ciclo de vida compartilhado pelas cenas das seções: pixel ratio limitado,
// pausa fora da tela e com a aba oculta, um quadro estático se o usuário
// prefere menos movimento, e dispose no unmount. O canvas não recebe cliques;
// o ponteiro é lido em window e convertido para a área do canvas.
export function useThreeCanvas(canvasRef, createScene, { onUnavailable } = {}) {
  const createRef = useRef(createScene);
  const unavailableRef = useRef(onUnavailable);
  createRef.current = createScene;
  unavailableRef.current = onUnavailable;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    if (!webglAvailable()) {
      unavailableRef.current?.();
      return undefined;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: true,
        powerPreference: "high-performance"
      });
    } catch (error) {
      console.error("WebGL renderer failed", error);
      unavailableRef.current?.();
      return undefined;
    }

    if (!renderer.getContext()) {
      console.error("WebGL renderer failed", new Error("WebGL context missing"));
      renderer.dispose();
      unavailableRef.current?.();
      return undefined;
    }

    renderer.setClearColor(0x000000, 0);

    let sceneApi;
    try {
      sceneApi = createRef.current({ renderer });
    } catch (error) {
      console.error("WebGL scene failed", error);
      renderer.dispose();
      unavailableRef.current?.();
      return undefined;
    }

    const pointer = { x: 0, y: 0, inside: false };
    let frameId = 0;
    let running = true;
    let onScreen = false;
    const startedAt = performance.now();

    const resize = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width < 2 || height < 2) return;
      renderer.setPixelRatio(pixelRatioCap());
      renderer.setSize(width, height, false);
      sceneApi.resize?.(width, height);
    };

    const frame = (now) => {
      if (!running) return;
      if (document.hidden || !onScreen) {
        frameId = 0;
        return;
      }
      sceneApi.update?.((now - startedAt) * 0.001, pointer);
      if (!running) return;
      frameId = requestAnimationFrame(frame);
    };

    const start = () => {
      if (!running || document.hidden || !onScreen) return;
      resize();
      if (prefersReducedMotion()) {
        if (frameId) cancelAnimationFrame(frameId);
        frameId = 0;
        sceneApi.update?.(0, pointer);
        return;
      }
      if (frameId) return;
      frameId = requestAnimationFrame(frame);
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (prefersReducedMotion() || !frameId) sceneApi.update?.(0, pointer);
    });
    resizeObserver.observe(canvas);

    const intersection = new IntersectionObserver(
      ([entry]) => {
        onScreen = Boolean(entry?.isIntersecting);
        if (onScreen) start();
        else if (frameId) {
          cancelAnimationFrame(frameId);
          frameId = 0;
        }
      },
      { threshold: 0.01 }
    );
    intersection.observe(canvas);

    const onPointerMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (frameId) cancelAnimationFrame(frameId);
        frameId = 0;
        return;
      }
      start();
    };

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => start();

    let cleaned = false;
    let onContextLost = () => {};
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      running = false;
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      resizeObserver.disconnect();
      intersection.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotion);
      try {
        sceneApi.dispose?.();
        renderer.dispose();
      } catch (error) {
        console.error("WebGL dispose failed", error);
      }
    };

    onContextLost = (event) => {
      event.preventDefault();
      console.error("WebGL context lost");
      cleanup();
      unavailableRef.current?.();
    };

    canvas.addEventListener("webglcontextlost", onContextLost);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    motionQuery.addEventListener("change", onMotion);

    return cleanup;
    // Nós, ligações e texto são constantes. Colocar o criador da cena nas
    // dependências recriaria o WebGL a cada render, então o efeito usa só canvasRef.
  }, [canvasRef]);
}
