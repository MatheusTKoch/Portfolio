import test from "node:test";
import assert from "node:assert/strict";
import { createForceLayout } from "./forceLayout.js";

const nodes = [
  { id: "a", kind: "tech" },
  { id: "b", kind: "topic" },
  { id: "c", kind: "tech" },
  { id: "d", kind: "topic" }
];

const links = [
  ["a", "b"],
  ["b", "c"],
  ["c", "d"],
  ["d", "a"],
  ["a", "c"],
  ["missing", "a"]
];

function layout() {
  return createForceLayout(nodes, links, 800, 500);
}

function place(sim) {
  return sim.bodies.map((body) => [body.id, body.x, body.y, body.vx, body.vy]);
}

function assertClose(actual, expected) {
  assert.equal(actual.length, expected.length);
  actual.forEach((body, index) => {
    assert.equal(body[0], expected[index][0]);
    for (let axis = 1; axis < body.length; axis += 1) {
      assert.ok(
        Math.abs(body[axis] - expected[index][axis]) < 1e-6,
        `${body[0]} axis ${axis}: ${body[axis]} vs ${expected[index][axis]}`
      );
    }
  });
}

test("preheat keeps every node inside the padded view", () => {
  const sim = layout();
  sim.preheat();
  const pad = 72;
  sim.bodies.forEach((body) => {
    assert.ok(body.x >= pad && body.x <= 800 - pad);
    assert.ok(body.y >= pad && body.y <= 500 - pad);
    assert.equal(body.vx, 0);
    assert.equal(body.vy, 0);
  });
});

test("links to unknown nodes are dropped", () => {
  const sim = layout();
  assert.equal(sim.bodies.length, 4);
  assert.equal(sim.edges.length, 5);
});

test("one 60 Hz frame matches a single integration step", () => {
  const timed = layout();
  const stepped = layout();
  timed.preheat();
  stepped.preheat();
  timed.advance(1 / 60, 0.5, { drift: true });
  stepped.step(0.5, { drift: true });
  assertClose(place(timed), place(stepped));
});

test("two 120 Hz frames match one integration step", () => {
  const fast = layout();
  const stepped = layout();
  fast.preheat();
  stepped.preheat();
  fast.advance(1 / 120, 0.5, { drift: true });
  fast.advance(1 / 120, 0.5, { drift: true });
  stepped.step(0.5, { drift: true });
  assertClose(place(fast), place(stepped));
});

test("a single 144 Hz frame does not advance the simulation", () => {
  const fast = layout();
  fast.preheat();
  const before = place(fast);
  fast.advance(1 / 144, 1, { drift: true });
  assertClose(place(fast), before);
});

test("three 144 Hz frames match one integration step", () => {
  const fast = layout();
  const stepped = layout();
  fast.preheat();
  stepped.preheat();
  fast.advance(1 / 144, 1, { drift: true });
  fast.advance(1 / 144, 1, { drift: true });
  fast.advance(1 / 144, 1, { drift: true });
  stepped.step(1, { drift: true });
  assertClose(place(fast), place(stepped));
});

test("a long frame is capped at four integration steps", () => {
  const capped = layout();
  const four = layout();
  const eight = layout();
  capped.preheat();
  four.preheat();
  eight.preheat();
  capped.advance(1, 0.5, { drift: true });
  for (let index = 0; index < 4; index += 1) four.step(0.5, { drift: true });
  for (let index = 0; index < 8; index += 1) eight.step(0.5, { drift: true });
  assertClose(place(capped), place(four));
  const movedFurther = place(eight).some((body, index) => (
    Math.abs(body[1] - place(four)[index][1]) > 1e-4
    || Math.abs(body[2] - place(four)[index][2]) > 1e-4
  ));
  assert.equal(movedFurther, true);
});

test("a dragged node stays pinned during a step", () => {
  const sim = layout();
  sim.preheat();
  sim.dragTo("b", 100, 120);
  const body = sim.bodies.find((item) => item.id === "b");
  assert.equal(body.pinned, true);
  assert.equal(body.x, 100);
  assert.equal(body.y, 120);
  sim.step(0.5, { drift: true });
  assert.equal(body.x, 100);
  assert.equal(body.y, 120);
  sim.releaseDrag();
  assert.equal(body.pinned, false);
});
