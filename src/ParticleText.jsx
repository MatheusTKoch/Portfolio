import { useRef, useState } from "react";
import { Box, Text } from "@chakra-ui/react";
import * as THREE from "three";
import PropTypes from "prop-types";
import { prefersReducedMotion, useThreeCanvas, webglAvailable } from "./webgl/useThreeCanvas";

const vertexShader = `
  attribute float aSeed;
  uniform float uScatter;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uPixelRatio;

  void main() {
    vec3 pos = position;
    float scatter = uScatter * uScatter * (3.0 - 2.0 * uScatter);
    vec2 delta = pos.xy - uMouse;
    float influence = exp(-dot(delta, delta) / 1100.0) * scatter;
    pos.xy += delta * influence * 0.72;
    float angle = aSeed * 6.2831853;
    pos.x += cos(angle) * 2.2 * scatter;
    pos.y += sin(angle * 1.7) * 2.2 * scatter;
    pos.x += sin(uTime * 1.35 + aSeed * 6.2831853) * 0.7 * scatter;
    pos.y += cos(uTime * 1.05 + aSeed * 4.1) * 0.7 * scatter;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = (2.05 + scatter * 0.35) * uPixelRatio;
  }
`;

const fragmentShader = `
  precision highp float;

  void main() {
    vec2 point = gl_PointCoord * 2.0 - 1.0;
    float dist = dot(point, point);
    if (dist > 1.0) discard;
    float alpha = smoothstep(1.0, 0.2, dist);
    gl_FragColor = vec4(0.961, 0.961, 0.961, alpha * 0.95);
  }
`;

function finePointer() {
  return window.matchMedia("(pointer: fine)").matches;
}

function sampleText(text, width, height, heading, offsetX, offsetY) {
  const ratio = 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.floor(width * ratio));
  canvas.height = Math.max(2, Math.floor(height * ratio));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  const style = getComputedStyle(heading);
  const fontSize = parseFloat(style.fontSize);
  if (!fontSize) return null;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
  if ("letterSpacing" in context) context.letterSpacing = style.letterSpacing;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.fillText(text, width / 2 + offsetX, height / 2 - offsetY);

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = [];
  const step = 2;
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const alpha = image.data[(y * canvas.width + x) * 4 + 3];
      if (alpha < 140) continue;
      pixels.push((x / ratio) - width / 2, height / 2 - (y / ratio));
    }
  }

  const available = pixels.length / 2;
  if (!available) return null;
  const count = Math.max(2200, Math.min(5200, available));
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    const source = available > count
      ? Math.min(available - 1, Math.floor(((index + Math.random()) * available) / count))
      : index % available;
    position[index * 3] = pixels[source * 2] + (Math.random() - 0.5) * 0.6;
    position[index * 3 + 1] = pixels[source * 2 + 1] + (Math.random() - 0.5) * 0.6;
    seed[index] = Math.random();
  }

  return { position, seed };
}

function ParticleText({ text }) {
  const canvasRef = useRef(null);
  const headingRef = useRef(null);
  const hotRef = useRef(false);
  const [hot, setHot] = useState(false);
  const [failed, setFailed] = useState(() => !webglAvailable());

  useThreeCanvas(canvasRef, ({ renderer }) => {
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
    const geometry = new THREE.BufferGeometry();
    const uniforms = {
      uScatter: { value: 0 },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(9999, 9999) },
      uPixelRatio: { value: renderer.getPixelRatio() }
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
    let lastTime = 0;
    let fontToken = 0;
    let disposed = false;

    const rebuild = () => {
      const heading = headingRef.current;
      const canvas = canvasRef.current;
      if (!heading || !canvas || width < 2 || height < 2) return;
      const headingRect = heading.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      const offsetX = (headingRect.left + headingRect.width / 2) - (canvasRect.left + canvasRect.width / 2);
      const offsetY = (canvasRect.top + canvasRect.height / 2) - (headingRect.top + headingRect.height / 2);
      const sampled = sampleText(text, width, height, heading, offsetX, offsetY);
      if (!sampled) return;
      geometry.setAttribute("position", new THREE.BufferAttribute(sampled.position, 3));
      geometry.setAttribute("aSeed", new THREE.BufferAttribute(sampled.seed, 1));
    };

    if (document.fonts?.ready) {
      const token = fontToken;
      document.fonts.ready.then(() => {
        if (disposed || token !== fontToken || width < 2) return;
        rebuild();
      });
    }

    return {
      resize(nextWidth, nextHeight) {
        width = nextWidth;
        height = nextHeight;
        fontToken += 1;
        camera.left = -width / 2;
        camera.right = width / 2;
        camera.top = height / 2;
        camera.bottom = -height / 2;
        camera.updateProjectionMatrix();
        uniforms.uPixelRatio.value = renderer.getPixelRatio();
        rebuild();
      },
      update(time, pointer) {
        if (width < 2 || height < 2) return;
        const reduced = prefersReducedMotion();
        const target = !reduced && hotRef.current ? 1 : 0;
        const dt = lastTime ? Math.min(0.05, Math.max(0, time - lastTime)) : 0.016;
        lastTime = time;
        scatter += (target - scatter) * (1 - Math.exp(-dt * 7));
        if (scatter < 0.001) scatter = 0;
        uniforms.uScatter.value = scatter;
        uniforms.uTime.value = time;
        uniforms.uMouse.value.set(pointer.x - width / 2, height / 2 - pointer.y);
        if (!pointer.inside && scatter === 0) {
          uniforms.uMouse.value.set(9999, 9999);
        }
        renderer.render(scene, camera);
      },
      dispose() {
        disposed = true;
        geometry.dispose();
        material.dispose();
      }
    };
  }, { onUnavailable: () => setFailed(true) });

  const armHover = (next) => {
    if (failed || prefersReducedMotion() || !finePointer()) return;
    hotRef.current = next;
    setHot(next);
  };

  return (
    <Box
      className={!failed && hot ? "particle-heading is-hot" : "particle-heading"}
      display="inline-block"
      position="relative"
      maxW="100%"
      px="8px"
      py="6px"
      mx="-8px"
      my="-6px"
      onPointerEnter={() => armHover(true)}
      onPointerLeave={() => armHover(false)}
    >
      <Text
        ref={headingRef}
        as="h2"
        className="particle-solid"
        m={0}
        fontSize={{ base: "2xl", sm: "3xl", md: "4xl", lg: "5xl" }}
        fontWeight="bold"
        lineHeight="1"
        letterSpacing="tight"
        textAlign="center"
        color="whitesmoke"
      >
        {text}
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
