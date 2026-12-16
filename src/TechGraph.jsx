import { useRef } from "react";
import { Box, Text } from "@chakra-ui/react";
import * as THREE from "three";
import PropTypes from "prop-types";
import { createForceLayout } from "./webgl/forceLayout";
import { prefersReducedMotion, useThreeCanvas } from "./webgl/useThreeCanvas";

const lineVertexShader = `
  attribute float aAlpha;
  attribute float aHot;
  varying float vAlpha;
  varying float vHot;

  void main() {
    vAlpha = aAlpha;
    vHot = aHot;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const lineFragmentShader = `
  precision highp float;
  varying float vAlpha;
  varying float vHot;

  void main() {
    vec3 color = mix(vec3(0.74, 0.8, 0.88), vec3(0.96, 0.98, 1.0), vHot);
    gl_FragColor = vec4(color, vAlpha);
  }
`;

const pointVertexShader = `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aHot;
  attribute vec3 aColor;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying float vHot;
  varying vec3 vColor;

  void main() {
    vAlpha = aAlpha;
    vHot = aHot;
    vColor = aColor;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio;
  }
`;

const pointFragmentShader = `
  precision highp float;
  varying float vAlpha;
  varying float vHot;
  varying vec3 vColor;

  void main() {
    vec2 point = gl_PointCoord * 2.0 - 1.0;
    float dist = length(point);
    if (dist > 1.0) discard;
    float halo = pow(smoothstep(1.0, 0.02, dist), 1.4);
    float ring = smoothstep(0.76, 0.5, dist) * smoothstep(0.16, 0.4, dist);
    float core = smoothstep(0.32, 0.0, dist);
    vec3 color = mix(vColor, vec3(0.97, 0.98, 1.0), core * 0.7);
    color = mix(color, vec3(1.0), vHot * 0.1);
    float alpha = (halo * 0.46 + ring * 0.4 + core * 0.92) * vAlpha;
    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
  }
`;

function colorOf(node) {
  const fallback = node.kind === "topic" ? "#c5d0dc" : "#d5dde6";
  const hex = String(node.color || fallback).replace("#", "");
  const value = hex.length === 3 ? hex.split("").map((char) => char + char).join("") : hex;
  const rgb = Number.parseInt(value, 16);
  if (!Number.isFinite(rgb) || value.length !== 6) return [0.77, 0.82, 0.86];
  return [((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255];
}

function adjacencyOf(links) {
  const map = new Map();
  const add = (from, to) => {
    if (!map.has(from)) map.set(from, new Set());
    map.get(from).add(to);
  };
  links.forEach(([from, to]) => {
    add(from, to);
    add(to, from);
  });
  return map;
}

const nodeShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  kind: PropTypes.oneOf(["tech", "topic"]).isRequired,
  icon: PropTypes.elementType,
  color: PropTypes.string
});

function TechGraph({ nodes, links, onUnavailable }) {
  const canvasRef = useRef(null);
  const nodeEls = useRef({});
  const cardRef = useRef(null);
  const cardTitleRef = useRef(null);
  const cardBodyRef = useRef(null);
  const activeRef = useRef(null);
  const pointerKind = useRef("mouse");
  const touchWasActive = useRef(false);
  const dragRef = useRef(null);
  const placeRef = useRef({});

  useThreeCanvas(canvasRef, ({ renderer }) => {
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, 1, 0, 1, -10, 10);
    const adjacency = adjacencyOf(links);
    const byId = new Map(nodes.map((node) => [node.id, node]));
    let sim = null;
    let width = 0;
    let height = 0;

    const lineGeometry = new THREE.BufferGeometry();
    const linePositions = new Float32Array(Math.max(links.length, 1) * 6);
    const lineAlpha = new Float32Array(Math.max(links.length, 1) * 2);
    const lineHot = new Float32Array(Math.max(links.length, 1) * 2);
    lineGeometry.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
    lineGeometry.setAttribute("aAlpha", new THREE.BufferAttribute(lineAlpha, 1));
    lineGeometry.setAttribute("aHot", new THREE.BufferAttribute(lineHot, 1));
    const lineMaterial = new THREE.ShaderMaterial({
      vertexShader: lineVertexShader,
      fragmentShader: lineFragmentShader,
      transparent: true,
      depthWrite: false
    });
    scene.add(new THREE.LineSegments(lineGeometry, lineMaterial));

    const pointGeometry = new THREE.BufferGeometry();
    const pointPositions = new Float32Array(Math.max(nodes.length, 1) * 3);
    const pointSize = new Float32Array(Math.max(nodes.length, 1));
    const pointAlpha = new Float32Array(Math.max(nodes.length, 1));
    const pointHot = new Float32Array(Math.max(nodes.length, 1));
    pointGeometry.setAttribute("position", new THREE.BufferAttribute(pointPositions, 3));
    pointGeometry.setAttribute("aSize", new THREE.BufferAttribute(pointSize, 1));
    pointGeometry.setAttribute("aAlpha", new THREE.BufferAttribute(pointAlpha, 1));
    const pointColors = new Float32Array(Math.max(nodes.length, 1) * 3);
    nodes.forEach((node, index) => {
      const [red, green, blue] = colorOf(node);
      pointColors[index * 3] = red;
      pointColors[index * 3 + 1] = green;
      pointColors[index * 3 + 2] = blue;
    });
    pointGeometry.setAttribute("aHot", new THREE.BufferAttribute(pointHot, 1));
    pointGeometry.setAttribute("aColor", new THREE.BufferAttribute(pointColors, 3));
    const pointMaterial = new THREE.ShaderMaterial({
      vertexShader: pointVertexShader,
      fragmentShader: pointFragmentShader,
      uniforms: { uPixelRatio: { value: renderer.getPixelRatio() } },
      transparent: true,
      depthWrite: false
    });
    const pointCloud = new THREE.Points(pointGeometry, pointMaterial);
    pointCloud.frustumCulled = false;
    scene.add(pointCloud);

    const scales = new Map();
    const paintedStyle = new Map();
    let bodyById = new Map();
    let lastTime = -1;

    const paint = () => {
      if (!sim) return;
      const active = activeRef.current;
      const neighbors = active ? adjacency.get(active) : null;

      sim.edges.forEach(([from, to], index) => {
        const start = sim.bodies[from];
        const end = sim.bodies[to];
        const hot = Boolean(active && (start.id === active || end.id === active));
        const alpha = !active ? 0.28 : hot ? 0.82 : 0.06;
        const offset = index * 6;
        linePositions[offset] = start.x;
        linePositions[offset + 1] = start.y;
        linePositions[offset + 2] = 0;
        linePositions[offset + 3] = end.x;
        linePositions[offset + 4] = end.y;
        linePositions[offset + 5] = 0;
        lineAlpha[index * 2] = alpha;
        lineAlpha[index * 2 + 1] = alpha;
        lineHot[index * 2] = hot ? 1 : 0;
        lineHot[index * 2 + 1] = hot ? 1 : 0;
      });
      lineGeometry.attributes.position.needsUpdate = true;
      lineGeometry.attributes.aAlpha.needsUpdate = true;
      lineGeometry.attributes.aHot.needsUpdate = true;
      lineGeometry.setDrawRange(0, sim.edges.length * 2);

      sim.bodies.forEach((body, index) => {
        const hot = Boolean(active && (body.id === active || neighbors?.has(body.id)));
        const dim = Boolean(active) && !hot;
        pointPositions[index * 3] = body.x;
        pointPositions[index * 3 + 1] = body.y;
        const base = body.kind === "topic" ? 28 + body.radius * 0.7 : 52;
        pointSize[index] = base * (body.id === active ? 1.16 : 1);
        pointAlpha[index] = dim ? 0.2 : hot ? 0.98 : 0.8;
        pointHot[index] = hot ? 1 : 0;

        placeRef.current[body.id] = { x: body.x, y: body.y };
        const element = nodeEls.current[body.id];
        if (!element) return;
        const targetScale = body.id === active ? 1.25 : 1;
        const currentScale = scales.get(body.id) ?? 1;
        let scale = currentScale + (targetScale - currentScale) * 0.22;
        if (Math.abs(targetScale - scale) < 0.001) scale = targetScale;
        scales.set(body.id, scale);
        const transform = `translate3d(${body.x}px, ${body.y}px, 0) translate(-50%, -50%) scale(${scale})`;
        const opacity = dim ? "0.34" : "1";
        const previous = paintedStyle.get(body.id);
        if (previous && previous.transform === transform && previous.opacity === opacity) return;
        element.style.transform = transform;
        element.style.opacity = opacity;
        paintedStyle.set(body.id, { transform, opacity });
      });
      pointGeometry.attributes.position.needsUpdate = true;
      pointGeometry.attributes.aSize.needsUpdate = true;
      pointGeometry.attributes.aAlpha.needsUpdate = true;
      pointGeometry.attributes.aHot.needsUpdate = true;
      pointGeometry.setDrawRange(0, sim.bodies.length);

      const card = cardRef.current;
      if (!card) return;
      const node = active ? byId.get(active) : null;
      const body = node ? bodyById.get(active) : null;
      if (!node || !body) {
        if (card.style.opacity !== "0") card.style.opacity = "0";
        return;
      }
      if (cardTitleRef.current && cardTitleRef.current.textContent !== node.label) {
        cardTitleRef.current.textContent = node.label;
      }
      if (cardBodyRef.current && cardBodyRef.current.textContent !== node.description) {
        cardBodyRef.current.textContent = node.description;
      }
      const cardWidth = card.offsetWidth || 230;
      const cardHeight = card.offsetHeight || 88;
      let x = body.x + 34;
      let y = body.y - cardHeight / 2;
      if (x + cardWidth > width - 10) x = body.x - cardWidth - 34;
      if (x < 10) x = 10;
      y = Math.max(10, Math.min(height - cardHeight - 10, y));
      const cardTransform = `translate3d(${x}px, ${y}px, 0)`;
      if (card.style.opacity !== "1") card.style.opacity = "1";
      if (card.style.transform !== cardTransform) card.style.transform = cardTransform;
    };

    return {
      resize(nextWidth, nextHeight) {
        camera.right = nextWidth;
        camera.bottom = nextHeight;
        camera.updateProjectionMatrix();
        pointMaterial.uniforms.uPixelRatio.value = renderer.getPixelRatio();
        if (!sim) {
          sim = createForceLayout(nodes, links, nextWidth, nextHeight);
          sim.preheat();
          bodyById = new Map(sim.bodies.map((body) => [body.id, body]));
        } else {
          sim.resize(nextWidth, nextHeight);
        }
        width = nextWidth;
        height = nextHeight;
      },
      update(time) {
        if (!sim) return;
        const drag = dragRef.current;
        if (drag?.moved) sim.dragTo(drag.id, drag.x, drag.y);
        else sim.releaseDrag();
        if (!prefersReducedMotion()) {
          const elapsed = lastTime < 0 ? 1 / 60 : time - lastTime;
          lastTime = time;
          sim.advance(elapsed, time, { drift: true });
        } else {
          lastTime = -1;
        }
        paint();
        renderer.render(scene, camera);
      },
      dispose() {
        lineGeometry.dispose();
        lineMaterial.dispose();
        pointGeometry.dispose();
        pointMaterial.dispose();
      }
    };
  }, { onUnavailable });

  const activate = (id, kind) => {
    pointerKind.current = kind;
    if (kind === "touch") return;
    activeRef.current = id;
  };

  const clear = (id, kind) => {
    if (kind === "touch") return;
    if (activeRef.current === id) activeRef.current = null;
  };

  const localPoint = (event) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  };

  const finishDrag = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.suppressClick || drag.pointerId !== event.pointerId) return;
    dragRef.current = drag.moved ? { suppressClick: true } : null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <Box
      position="relative"
      w="100%"
      maxW="960px"
      mx="auto"
      h={{ base: "760px", md: "540px" }}
      onPointerDown={(event) => {
        if (event.target.closest(".graph-node")) return;
        activeRef.current = null;
      }}
    >
      <Box as="canvas" ref={canvasRef} aria-hidden="true" className="particle-canvas" />
      {nodes.map((node) => {
        const Icon = node.icon;
        return (
          <Box
            as="button"
            type="button"
            key={node.id}
            ref={(element) => {
              nodeEls.current[node.id] = element;
            }}
            className="graph-node"
            aria-label={node.label}
            position="absolute"
            top="0"
            left="0"
            zIndex="1"
            color={node.color || "#c5d0dc"}
            style={{ touchAction: "none" }}
            onPointerEnter={(event) => activate(node.id, event.pointerType)}
            onPointerLeave={(event) => clear(node.id, event.pointerType)}
            onFocus={() => {
              activeRef.current = node.id;
            }}
            onBlur={() => clear(node.id, "mouse")}
            onPointerDown={(event) => {
              pointerKind.current = event.pointerType;
              touchWasActive.current = event.pointerType === "touch" && activeRef.current === node.id;
              event.stopPropagation();
              if (event.button !== 0) return;
              const point = localPoint(event);
              if (!point) return;
              const place = placeRef.current[node.id];
              dragRef.current = {
                id: node.id,
                pointerId: event.pointerId,
                originX: point.x,
                originY: point.y,
                x: place?.x ?? point.x,
                y: place?.y ?? point.y,
                offsetX: place ? point.x - place.x : 0,
                offsetY: place ? point.y - place.y : 0,
                moved: false
              };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              const drag = dragRef.current;
              if (!drag || drag.suppressClick || drag.pointerId !== event.pointerId) return;
              const point = localPoint(event);
              if (!point) return;
              if (!drag.moved && Math.hypot(point.x - drag.originX, point.y - drag.originY) < 6) return;
              drag.moved = true;
              drag.x = point.x - drag.offsetX;
              drag.y = point.y - drag.offsetY;
            }}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onLostPointerCapture={(event) => {
              const drag = dragRef.current;
              if (!drag || drag.suppressClick || drag.pointerId !== event.pointerId) return;
              dragRef.current = drag.moved ? { suppressClick: true } : null;
            }}
            onClick={() => {
              if (dragRef.current?.suppressClick) {
                dragRef.current = null;
                return;
              }
              if (pointerKind.current !== "touch") return;
              activeRef.current = touchWasActive.current ? null : node.id;
            }}
          >
            {Icon ? <Icon /> : <span className="graph-topic-hit" />}
            {node.kind === "topic" ? <span className="graph-label">{node.label}</span> : null}
          </Box>
        );
      })}
      <Box ref={cardRef} className="graph-card" aria-hidden="true">
        <Text ref={cardTitleRef} fontSize="sm" fontWeight="semibold" color="whitesmoke" />
        <Text ref={cardBodyRef} mt={1} fontSize="xs" color="gray.300" lineHeight="1.5" />
      </Box>
    </Box>
  );
}

TechGraph.propTypes = {
  nodes: PropTypes.arrayOf(nodeShape).isRequired,
  links: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.string)).isRequired,
  onUnavailable: PropTypes.func
};

export default TechGraph;
