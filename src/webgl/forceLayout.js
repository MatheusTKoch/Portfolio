// Simulação pequena o bastante para caber na seção: molas nas ligações,
// repulsão entre todos os nós, atração ao centro e um limite nas bordas.
// Com um nó arrastado, as arestas que o tocam usam uma mola mais forte.
export function createForceLayout(nodeDefs, linkDefs, width, height) {
  const degree = new Map(nodeDefs.map((node) => [node.id, 0]));
  linkDefs.forEach(([from, to]) => {
    degree.set(from, (degree.get(from) || 0) + 1);
    degree.set(to, (degree.get(to) || 0) + 1);
  });

  const bodies = nodeDefs.map((node, index) => {
    const angle = (index / nodeDefs.length) * Math.PI * 2 - Math.PI / 2;
    const ring = Math.min(width, height) * 0.3;
    const links = degree.get(node.id) || 0;
    return {
      id: node.id,
      kind: node.kind,
      x: width / 2 + Math.cos(angle) * ring,
      y: height / 2 + Math.sin(angle) * ring * 0.82,
      vx: 0,
      vy: 0,
      pinned: false,
      radius: node.kind === "topic" ? 8 + Math.min(links, 8) * 1.15 : 15
    };
  });

  const indexById = new Map(bodies.map((body, index) => [body.id, index]));
  const edges = linkDefs
    .map(([from, to]) => [indexById.get(from), indexById.get(to)])
    .filter(([from, to]) => from !== undefined && to !== undefined && from !== to);

  let viewWidth = width;
  let viewHeight = height;

  function edgePadding() {
    return Math.max(72, Math.min(viewWidth, viewHeight) * 0.12);
  }

  function step(time, { drift = true } = {}) {
    const count = bodies.length;
    const narrow = viewWidth < 520;
    const repulsion = Math.min(viewWidth, viewHeight) * (narrow ? 78 : 42);
    const restSpring = 0.018;
    const dragSpring = 0.08;
    const rest = Math.min(viewWidth, viewHeight) * (narrow ? 0.22 : 0.2);
    const centering = 0.01;
    const damping = 0.78;
    const originX = viewWidth / 2;
    const originY = viewHeight / 2;

    for (let i = 0; i < count; i += 1) {
      for (let j = i + 1; j < count; j += 1) {
        let dx = bodies[j].x - bodies[i].x;
        let dy = bodies[j].y - bodies[i].y;
        let dist2 = dx * dx + dy * dy;
        if (dist2 < 16) dist2 = 16;
        const dist = Math.sqrt(dist2);
        const force = repulsion / dist2;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        if (!bodies[i].pinned) {
          bodies[i].vx -= fx;
          bodies[i].vy -= fy;
        }
        if (!bodies[j].pinned) {
          bodies[j].vx += fx;
          bodies[j].vy += fy;
        }
      }
    }

    edges.forEach(([from, to]) => {
      const start = bodies[from];
      const end = bodies[to];
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const dist = Math.hypot(dx, dy) || 1;
      const spring = start.pinned || end.pinned ? dragSpring : restSpring;
      const magnitude = (dist - rest) * spring;
      const fx = (dx / dist) * magnitude;
      const fy = (dy / dist) * magnitude;
      if (!start.pinned) {
        start.vx += fx;
        start.vy += fy;
      }
      if (!end.pinned) {
        end.vx -= fx;
        end.vy -= fy;
      }
    });

    const pad = edgePadding();
    bodies.forEach((body, index) => {
      if (body.pinned) {
        body.vx = 0;
        body.vy = 0;
        return;
      }
      body.vx += (originX - body.x) * centering;
      body.vy += (originY - body.y) * centering;
      if (drift) {
        body.vx += Math.sin(time * 0.37 + index * 1.7) * 0.012;
        body.vy += Math.cos(time * 0.29 + index * 1.15) * 0.012;
      }
      body.vx *= damping;
      body.vy *= damping;
      body.x += body.vx;
      body.y += body.vy;
      if (body.x < pad) {
        body.x = pad;
        body.vx *= -0.35;
      } else if (body.x > viewWidth - pad) {
        body.x = viewWidth - pad;
        body.vx *= -0.35;
      }
      if (body.y < pad) {
        body.y = pad;
        body.vy *= -0.35;
      } else if (body.y > viewHeight - pad) {
        body.y = viewHeight - pad;
        body.vy *= -0.35;
      }
    });
  }

  // Um passo de integração corresponde a 1/60 s, para o movimento não depender do Hz da tela.
  const STEP_SECONDS = 1 / 60;
  const MAX_STEPS = 4;
  let leftover = 0;

  function advance(elapsedSeconds, time, options) {
    const elapsed = Number(elapsedSeconds);
    if (!Number.isFinite(elapsed) || elapsed <= 0) return;
    leftover += Math.min(elapsed, STEP_SECONDS * MAX_STEPS);
    let steps = 0;
    while (leftover >= STEP_SECONDS && steps < MAX_STEPS) {
      step(time, options);
      leftover -= STEP_SECONDS;
      steps += 1;
    }
  }

  function preheat(iterations = 320) {
    for (let index = 0; index < iterations; index += 1) step(0, { drift: false });
    bodies.forEach((body) => {
      body.vx = 0;
      body.vy = 0;
    });
  }

  function resize(nextWidth, nextHeight) {
    if (nextWidth < 2 || nextHeight < 2) return;
    const scaleX = nextWidth / viewWidth;
    const scaleY = nextHeight / viewHeight;
    bodies.forEach((body) => {
      body.x *= scaleX;
      body.y *= scaleY;
    });
    viewWidth = nextWidth;
    viewHeight = nextHeight;
  }

  let dragging = false;

  function dragTo(id, x, y) {
    dragging = true;
    bodies.forEach((body) => {
      const held = body.id === id;
      body.pinned = held;
      if (!held) return;
      body.x = x;
      body.y = y;
      body.vx = 0;
      body.vy = 0;
    });
  }

  function releaseDrag() {
    if (!dragging) return;
    dragging = false;
    bodies.forEach((body) => {
      body.pinned = false;
    });
  }

  return { bodies, edges, step, advance, preheat, resize, dragTo, releaseDrag };
}
