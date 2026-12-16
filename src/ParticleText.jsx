import { useEffect, useRef, useState } from "react";
import { Box, Text } from "@chakra-ui/react";
import * as THREE from "three";
import PropTypes from "prop-types";
import { prefersReducedMotion, useThreeCanvas, webglAvailable } from "./webgl/useThreeCanvas";

const vertexShader = `
  attribute float aSeed;
  attribute float aLetter;
  uniform float uScatter;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uPixelRatio;
  uniform float uActiveLetter;
  varying float vActive;

  void main() {
    float shown = 1.0 - step(0.5, abs(aLetter - uActiveLetter));
    vActive = shown;
    vec3 pos = position;
    float scatter = uScatter * uScatter * (3.0 - 2.0 * uScatter) * shown;
    vec2 delta = pos.xy - uMouse;
    float influence = exp(-dot(delta, delta) / 1100.0) * scatter;
    pos.xy += delta * influence * 0.72;
    float angle = aSeed * 6.2831853;
    pos.x += cos(angle) * 2.2 * scatter;
    pos.y += sin(angle * 1.7) * 2.2 * scatter;
    pos.x += sin(uTime * 1.35 + aSeed * 6.2831853) * 0.7 * scatter;
    pos.y += cos(uTime * 1.05 + aSeed * 4.1) * 0.7 * scatter;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = 2.05 * max(uPixelRatio, 1.0);
  }
`;

const fragmentShader = `
  precision highp float;
  varying float vActive;

  void main() {
    if (vActive < 0.5) discard;
    vec2 point = gl_PointCoord * 2.0 - 1.0;
    float dist = dot(point, point);
    if (dist > 1.0) discard;
    float alpha = smoothstep(1.0, 0.2, dist);
    gl_FragColor = vec4(0.961, 0.961, 0.961, alpha * 0.95);
  }
`;

function letterIndexAt(clientX, clientY, heading) {
  const node = document.elementFromPoint(clientX, clientY);
  const letter = node?.closest?.(".particle-letter");
  if (!letter || !heading?.contains(letter)) return -1;
  const index = Number(letter.dataset.letter);
  return Number.isFinite(index) ? index : -1;
}

function sampleLetters(heading, canvasEl, width, height) {
  const letters = [...heading.querySelectorAll(".particle-letter")];
  if (!letters.length || width < 2 || height < 2) return null;

  const ratio = 2;
  const stamp = document.createElement("canvas");
  stamp.width = Math.max(2, Math.floor(width * ratio));
  stamp.height = Math.max(2, Math.floor(height * ratio));
  const context = stamp.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  const canvasRect = canvasEl.getBoundingClientRect();
  const canvasCenterX = canvasRect.left + canvasRect.width / 2;
  const canvasCenterY = canvasRect.top + canvasRect.height / 2;
  const pixels = [];
  const ready = new Set();

  letters.forEach((letterEl) => {
    const letterIndex = Number(letterEl.dataset.letter);
    if (!Number.isFinite(letterIndex)) return;
    const style = getComputedStyle(letterEl);
    const fontSize = parseFloat(style.fontSize);
    if (!fontSize) return;
    const rect = letterEl.getBoundingClientRect();
    if (rect.width < 0.5 || rect.height < 0.5) return;

    const offsetX = (rect.left + rect.width / 2) - canvasCenterX;
    const offsetY = canvasCenterY - (rect.top + rect.height / 2);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, stamp.width, stamp.height);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.fillStyle = "#ffffff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
    if ("letterSpacing" in context) context.letterSpacing = style.letterSpacing;
    context.fillText(letterEl.textContent || "", width / 2 + offsetX, height / 2 - offsetY);

    const image = context.getImageData(0, 0, stamp.width, stamp.height);
    const step = 2;
    let hits = 0;
    for (let y = 0; y < stamp.height; y += step) {
      for (let x = 0; x < stamp.width; x += step) {
        const alpha = image.data[(y * stamp.width + x) * 4 + 3];
        if (alpha < 140) continue;
        const worldX = (x / ratio) - width / 2;
        const worldY = height / 2 - (y / ratio);
        if (worldX < -width / 2 || worldX > width / 2 || worldY < -height / 2 || worldY > height / 2) continue;
        pixels.push(worldX, worldY, letterIndex);
        hits += 1;
      }
    }
    if (hits > 0) ready.add(letterIndex);
  });

  const available = Math.floor(pixels.length / 3);
  if (!available) return { position: null, seed: null, letter: null, ready };
  const count = Math.max(2200, Math.min(5200, available));
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const letter = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    const source = available > count
      ? Math.min(available - 1, Math.floor(((index + Math.random()) * available) / count))
      : index % available;
    const origin = source * 3;
    position[index * 3] = pixels[origin] + (Math.random() - 0.5) * 0.6;
    position[index * 3 + 1] = pixels[origin + 1] + (Math.random() - 0.5) * 0.6;
    letter[index] = pixels[origin + 2];
    seed[index] = Math.random();
  }

  const present = new Set(letter);
  ready.forEach((letterIndex) => {
    if (!present.has(letterIndex)) ready.delete(letterIndex);
  });

  return { position, seed, letter, ready };
}

function ParticleText({ text }) {
  const canvasRef = useRef(null);
  const headingRef = useRef(null);
  const activeRef = useRef(-1);
  const suppressUntilRef = useRef(0);
  const reportSamplesRef = useRef(() => {});
  const [active, setActive] = useState(-1);
  const [sampleKey, setSampleKey] = useState("");
  const [failed, setFailed] = useState(() => !webglAvailable());
  reportSamplesRef.current = (key) => {
    setSampleKey((current) => (current === key ? current : key));
  };

  useThreeCanvas(canvasRef, ({ renderer }) => {
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
    let geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(new Float32Array([0]), 1));
    geometry.setAttribute("aLetter", new THREE.BufferAttribute(new Float32Array([-2]), 1));
    geometry.setDrawRange(0, 0);
    const uniforms = {
      uScatter: { value: 0 },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(9999, 9999) },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uActiveLetter: { value: -1 }
    };
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);

    let width = 0;
    let height = 0;
    let scatter = 0;
    let lastLetter = -1;
    let lastTime = 0;
    let disposed = false;
    let publishedKey = "";
    let rebuildTimer = 0;

    const publish = (ready) => {
      const key = [...ready].sort((a, b) => a - b).map((index) => `,${index},`).join("");
      if (key === publishedKey) return;
      publishedKey = key;
      reportSamplesRef.current(key);
    };

    const rebuildNow = () => {
      if (disposed) return;
      const heading = headingRef.current;
      const canvas = canvasRef.current;
      if (!heading || !canvas || width < 2 || height < 2) return;
      const sampled = sampleLetters(heading, canvas, width, height);
      if (disposed) return;
      if (!sampled?.position) {
        geometry.setDrawRange(0, 0);
        publish(sampled?.ready || new Set());
        return;
      }
      const nextGeometry = new THREE.BufferGeometry();
      nextGeometry.setAttribute("position", new THREE.BufferAttribute(sampled.position, 3));
      nextGeometry.setAttribute("aSeed", new THREE.BufferAttribute(sampled.seed, 1));
      nextGeometry.setAttribute("aLetter", new THREE.BufferAttribute(sampled.letter, 1));
      nextGeometry.setDrawRange(0, sampled.position.length / 3);
      points.geometry = nextGeometry;
      geometry.dispose();
      geometry = nextGeometry;
      publish(sampled.ready);
    };

    const scheduleRebuild = () => {
      if (rebuildTimer) window.clearTimeout(rebuildTimer);
      rebuildTimer = window.setTimeout(() => {
        rebuildTimer = 0;
        rebuildNow();
      }, 120);
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (disposed) return;
        scheduleRebuild();
      });
    }

    return {
      resize(nextWidth, nextHeight) {
        width = nextWidth;
        height = nextHeight;
        camera.left = -width / 2;
        camera.right = width / 2;
        camera.top = height / 2;
        camera.bottom = -height / 2;
        camera.updateProjectionMatrix();
        uniforms.uPixelRatio.value = renderer.getPixelRatio();
        scheduleRebuild();
      },
      update(time, pointer) {
        if (width < 2 || height < 2) return;
        const reduced = prefersReducedMotion();
        const letterAttr = geometry.getAttribute("aLetter");
        const hasLetters = Boolean(letterAttr) && geometry.drawRange.count > 1;
        const letter = !reduced && hasLetters && activeRef.current >= 0 ? activeRef.current : -1;
        if (letter !== lastLetter) {
          if (letter >= 0) scatter = 0;
          lastLetter = letter;
        }
        const target = letter >= 0 ? 1 : 0;
        const dt = lastTime ? Math.min(0.05, Math.max(0, time - lastTime)) : 0.016;
        lastTime = time;
        scatter += (target - scatter) * (1 - Math.exp(-dt * 7));
        if (scatter < 0.001) scatter = 0;
        if (target === 1 && scatter > 0.999) scatter = 1;
        uniforms.uScatter.value = scatter;
        uniforms.uActiveLetter.value = letter;
        uniforms.uTime.value = time;
        uniforms.uMouse.value.set(pointer.x - width / 2, height / 2 - pointer.y);
        if (!pointer.inside && letter < 0) {
          uniforms.uMouse.value.set(9999, 9999);
        }
        renderer.render(scene, camera);
      },
      dispose() {
        disposed = true;
        if (rebuildTimer) window.clearTimeout(rebuildTimer);
        geometry.dispose();
        material.dispose();
      }
    };
  }, { onUnavailable: () => setFailed(true) });

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      if (!query.matches || activeRef.current < 0) return;
      activeRef.current = -1;
      setActive(-1);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const setActiveLetter = (index) => {
    if (failed || prefersReducedMotion()) return;
    if (activeRef.current === index) return;
    activeRef.current = index;
    setActive(index);
  };

  const clearLetter = () => {
    if (activeRef.current < 0) return;
    activeRef.current = -1;
    setActive(-1);
  };

  const syncFromPointer = (event) => {
    if (failed || prefersReducedMotion()) return;
    if (event.pointerType === "mouse" && performance.now() < suppressUntilRef.current) return;
    setActiveLetter(letterIndexAt(event.clientX, event.clientY, headingRef.current));
  };

  const releaseTouch = (event) => {
    if (event.pointerType !== "touch") return;
    suppressUntilRef.current = performance.now() + 500;
    clearLetter();
  };

  const cancelPointer = (event) => {
    if (event.pointerType === "touch") {
      suppressUntilRef.current = performance.now() + 500;
    }
    clearLetter();
  };

  const chars = Array.from(text);

  return (
    <Box
      className={!failed && active >= 0 && sampleKey.includes(`,${active},`) ? "particle-heading is-hot" : "particle-heading"}
      display="inline-block"
      position="relative"
      maxW="100%"
      px="8px"
      py="6px"
      mx="-8px"
      my="-6px"
      onPointerDown={syncFromPointer}
      onPointerMove={syncFromPointer}
      onPointerUp={releaseTouch}
      onPointerCancel={cancelPointer}
      onPointerLeave={clearLetter}
    >
      <Text
        ref={headingRef}
        as="h2"
        className="particle-solid"
        m={0}
        fontSize={{ base: "xl", sm: "2xl", md: "3xl", lg: "4xl" }}
        fontWeight="bold"
        lineHeight="1"
        letterSpacing="tight"
        textAlign="center"
        color="whitesmoke"
      >
        {chars.map((char, index) => (
          /\S/.test(char) ? (
            <span
              key={index}
              className={!failed && active === index && sampleKey.includes(`,${index},`) ? "particle-letter is-active" : "particle-letter"}
              data-letter={index}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse" && performance.now() < suppressUntilRef.current) return;
                setActiveLetter(index);
              }}
            >{char}</span>
          ) : (
            <span key={index} className="particle-space">{char}</span>
          )
        ))}
      </Text>
      {failed ? null : (
        <Box
          as="canvas"
          ref={canvasRef}
          aria-hidden="true"
          className="particle-canvas"
        />
      )}
    </Box>
  );
}

ParticleText.propTypes = {
  text: PropTypes.string.isRequired
};

export default ParticleText;
