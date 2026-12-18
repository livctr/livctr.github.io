import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A COCO-17 pose skeleton, the kind a 2D pose estimator would draw over a
 * photo — here over three of them, cycled by dragging.
 *
 * The figure is static: nothing moves until a pointer touches it. Grab a
 * keypoint and it follows the cursor while the bones it belongs to stretch to
 * keep up. Let go and the target pose advances, so instead of springing back
 * where it came from every joint travels to the next pose as an underdamped
 * oscillator, overshooting a few times before it settles. Once the whole
 * skeleton is within a hair of that pose, the joints are snapped exactly onto
 * it and the animation frame loop is cancelled, so an untouched page costs
 * nothing and shows no motion at all.
 *
 * A mouse passing near the figure, within HOVER_RADIUS of any joint or bone,
 * draws the nearby joints toward it, so a keypoint leans out to meet a cursor
 * reaching for it and the skeleton wobbles as the cursor sweeps through.
 * Hovering never changes the pose; a cursor that stops still leaves the figure
 * held a little off its rest pose, and the frame loop stops there too until
 * the cursor moves again.
 */

// --- COCO-17 ---------------------------------------------------------------

const N = 17;

const EDGES: [number, number][] = [
  [15, 13], [13, 11], [16, 14], [14, 12], [11, 12],
  [5, 11], [6, 12], [5, 6], [5, 7], [6, 8],
  [7, 9], [8, 10], [1, 2], [0, 1], [0, 2],
  [1, 3], [2, 4], [3, 5], [4, 6],
];

const JOINT_NAMES = [
  "nose", "left eye", "right eye", "left ear", "right ear",
  "left shoulder", "right shoulder", "left elbow", "right elbow",
  "left wrist", "right wrist", "left hip", "right hip",
  "left knee", "right knee", "left ankle", "right ankle",
];

type Vec = [number, number];

/**
 * The three poses the figure cycles through, all COCO-17, all facing left, all
 * lifted off photographs with a 2D pose estimator (yolo11x-pose) and then
 * scaled to a common torso length so the skeleton keeps one body size as it
 * moves between them. Nose and both eyes carry the same averaged point, so the
 * nose-eye and eye-eye bones collapse to nothing and the head reads as a single
 * joint.
 */
/** Tennis serve, trophy position: tossing arm straight up, racket arm
 * cocked, weight loaded on the back leg. */
const TENNIS: Vec[] = [
  [3.9, 56.9],      // nose
  [3.9, 56.9],      // l eye
  [3.9, 56.9],      // r eye
  [11.8, 64.1],     // l ear
  [2.0, 59.8],      // r ear
  [12.2, 81.9],     // l shoulder
  [-5.9, 67.0],     // r shoulder
  [28.4, 98.1],     // l elbow
  [-7.1, 47.3],     // r elbow
  [31.3, 78.3],     // l wrist
  [-0.8, 29.8],     // r wrist
  [-3.6, 116.7],    // l hip
  [-19.4, 111.0],   // r hip
  [4.3, 140.7],     // l knee
  [-31.3, 137.9],   // r knee
  [22.9, 164.2],    // l ankle
  [-24.3, 160.9],   // r ankle
];

/** Mid-stride sprint: deep forward lean, arms driving, stride fully open. */
const RUNNING: Vec[] = [
  [-33.3, 41.2],    // nose
  [-33.3, 41.2],    // l eye
  [-33.3, 41.2],    // r eye
  [-24.8, 40.3],    // l ear
  [-28.0, 40.9],    // r ear
  [-16.4, 49.9],    // l shoulder
  [-23.0, 57.0],    // r shoulder
  [4.6, 59.5],      // l elbow
  [-23.6, 76.0],    // r elbow
  [-1.4, 78.9],     // l wrist
  [-39.0, 80.0],    // r wrist
  [-11.7, 92.8],    // l hip
  [-6.7, 95.5],     // r hip
  [-39.7, 119.0],   // l knee
  [10.0, 123.2],    // r knee
  [-35.3, 153.7],   // l ankle
  [39.7, 148.0],    // r ankle
];

/** Seated at a desk: torso upright, thighs level, arms forward on the keys. */
const SITTING: Vec[] = [
  [11.8, 39.1],     // nose
  [11.8, 39.1],     // l eye
  [11.8, 39.1],     // r eye
  [23.9, 40.9],     // l ear
  [18.0, 40.4],     // r ear
  [26.2, 61.0],     // l shoulder
  [20.6, 59.9],     // r shoulder
  [9.6, 85.2],      // l elbow
  [7.5, 84.3],      // r elbow
  [-13.6, 88.7],    // l wrist
  [-12.2, 88.4],    // r wrist
  [16.8, 103.7],    // l hip
  [13.8, 99.6],     // r hip
  [-26.2, 113.1],   // l knee
  [-24.6, 110.4],   // r knee
  [-22.6, 154.9],   // l ankle
  [-23.9, 148.3],   // r ankle
];

/** Cycled in order on every release: tennis -> running -> sitting -> tennis. */
const POSES: Vec[][] = [TENNIS, RUNNING, SITTING];

// --- Springs ---------------------------------------------------------------
// Every joint is tied to its rest position by a spring, and every bone by a
// second spring on the *offset* between its endpoints, so pulling one keypoint
// drags its neighbours part of the way with it. Damping is well under critical
// (2*sqrt(STIFFNESS) ≈ 28) so the return visibly oscillates.

const STIFFNESS = 200;
const BONE_STIFFNESS = 45;
const DAMPING = 7;
const REDUCED_DAMPING = 30; // effectively critical: return without the wobble
const DT = 1 / 120;
const MAX_FRAME = 1 / 20;
const SETTLED_POS = 0.05;
const SETTLED_VEL = 0.05;
// Net force left on a joint at a held (hovered) equilibrium; the same slack in
// position as SETTLED_POS.
const SETTLED_FORCE = STIFFNESS * SETTLED_POS;
const MAX_RELEASE_VEL = 900;

// --- Hover -----------------------------------------------------------------
// A cursor within HOVER_RADIUS of a bone pulls the nearest point on that bone
// toward it, by a force of HOVER_PULL * gap * (1 - gap/R)^2: like a spring to
// the cursor up close, fading to zero at the edge of the radius so the figure
// never pops as the cursor crosses it. Over the middle half of the bone both
// ends take the full pull, so the bone bows over as a whole; toward one end
// the far joint's share tapers to nothing, and at a joint it is that joint
// alone that reaches out. A wrist closes about half the gap to a still cursor
// up to 10 units off, and is drawn into grabbing range from 12 (~26px, nearly
// twice its 6.5-unit hit disc). HOVER_PULL stays under 3 * STIFFNESS, as steep
// as the pull ever gets against a joint's own spring, so the dot leans smoothly
// rather than snapping onto the cursor.

const HOVER_RADIUS = 18; // figure units, ~39px at the default width
const HOVER_PULL = 500;

export default function PoseFigure() {
  const svgRef = useRef<SVGSVGElement>(null);
  const jointRefs = useRef<(SVGGElement | null)[]>([]);
  const boneRefs = useRef<(SVGLineElement | null)[]>([]);

  // Which pose the springs are currently pulling toward. Advanced on every
  // release, so letting go of a keypoint retargets the whole skeleton at the
  // next pose and the same underdamped springs carry it there.
  const poseRef = useRef(0);
  const restRef = useRef<Vec[]>(POSES[0]);

  const posRef = useRef<Vec[]>(POSES[0].map((p) => [p[0], p[1]] as Vec));
  const velRef = useRef<Vec[]>(Array.from({ length: N }, () => [0, 0] as Vec));

  const dragRef = useRef<{ index: number; pointerId: number } | null>(null);
  const dragVelRef = useRef<Vec>([0, 0]);
  const lastMoveRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const dampingRef = useRef(DAMPING);
  // The mouse, in client pixels, and the same point in figure units as of the
  // current frame. Kept in client pixels between frames so the figure still
  // reacts correctly if the page scrolls under a cursor that has not moved.
  const hoverClientRef = useRef<{ x: number; y: number } | null>(null);
  const hoverRef = useRef<Vec | null>(null);
  const hoverActiveRef = useRef(false);
  const residualRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const prevRef = useRef(0);
  const accRef = useRef(0);

  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      dampingRef.current = mq.matches ? REDUCED_DAMPING : DAMPING;
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const integrate = useCallback((dt: number) => {
    const pos = posRef.current;
    const vel = velRef.current;
    const rest = restRef.current;
    const dragIndex = dragRef.current?.index ?? -1;
    const damping = dampingRef.current;

    const fx = new Float64Array(N);
    const fy = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      fx[i] = -STIFFNESS * (pos[i][0] - rest[i][0]) - damping * vel[i][0];
      fy[i] = -STIFFNESS * (pos[i][1] - rest[i][1]) - damping * vel[i][1];
    }
    for (let e = 0; e < EDGES.length; e++) {
      const [a, b] = EDGES[e];
      const dx = pos[b][0] - pos[a][0] - (rest[b][0] - rest[a][0]);
      const dy = pos[b][1] - pos[a][1] - (rest[b][1] - rest[a][1]);
      fx[a] += BONE_STIFFNESS * dx;
      fy[a] += BONE_STIFFNESS * dy;
      fx[b] -= BONE_STIFFNESS * dx;
      fy[b] -= BONE_STIFFNESS * dy;
    }

    // Each joint takes the strongest pull of the bones it belongs to, not the
    // sum, so a joint where four bones meet is pulled no harder than the
    // middle of a single bone.
    const hover = dragIndex < 0 ? hoverRef.current : null;
    let hovered = false;
    if (hover) {
      const [cx, cy] = hover;
      const pull = new Float64Array(N);
      const px = new Float64Array(N);
      const py = new Float64Array(N);
      for (let e = 0; e < EDGES.length; e++) {
        const [a, b] = EDGES[e];
        const ex = pos[b][0] - pos[a][0];
        const ey = pos[b][1] - pos[a][1];
        const len2 = ex * ex + ey * ey;
        const t =
          len2 > 1e-9
            ? Math.max(
                0,
                Math.min(1, ((cx - pos[a][0]) * ex + (cy - pos[a][1]) * ey) / len2),
              )
            : 0;
        // From the nearest point on the bone to the cursor.
        const dx = cx - (pos[a][0] + t * ex);
        const dy = cy - (pos[a][1] + t * ey);
        const d = Math.hypot(dx, dy);
        if (d >= HOVER_RADIUS) continue;
        hovered = true;
        const k = 1 - d / HOVER_RADIUS;
        const s = HOVER_PULL * k * k; // times the gap vector: zero at the cursor
        const sa = s * Math.min(1, 2 * (1 - t));
        const sb = s * Math.min(1, 2 * t);
        if (sa * d > pull[a]) {
          pull[a] = sa * d;
          px[a] = sa * dx;
          py[a] = sa * dy;
        }
        if (sb * d > pull[b]) {
          pull[b] = sb * d;
          px[b] = sb * dx;
          py[b] = sb * dy;
        }
      }
      for (let i = 0; i < N; i++) {
        fx[i] += px[i];
        fy[i] += py[i];
      }
    }
    hoverActiveRef.current = hovered;

    let residual = 0;
    for (let i = 0; i < N; i++) {
      if (i === dragIndex) {
        vel[i][0] = 0;
        vel[i][1] = 0;
        continue;
      }
      residual = Math.max(residual, Math.hypot(fx[i], fy[i]));
      vel[i][0] += fx[i] * dt;
      vel[i][1] += fy[i] * dt;
      pos[i][0] += vel[i][0] * dt;
      pos[i][1] += vel[i][1] * dt;
    }
    residualRef.current = residual;
  }, []);

  const settled = useCallback(() => {
    const pos = posRef.current;
    const vel = velRef.current;
    const rest = restRef.current;
    for (let i = 0; i < N; i++) {
      if (Math.abs(pos[i][0] - rest[i][0]) > SETTLED_POS) return false;
      if (Math.abs(pos[i][1] - rest[i][1]) > SETTLED_POS) return false;
      if (Math.abs(vel[i][0]) > SETTLED_VEL) return false;
      if (Math.abs(vel[i][1]) > SETTLED_VEL) return false;
    }
    return true;
  }, []);

  /** At rest under a still cursor: nothing moving, every force balanced, but
   *  the balance point is off the rest pose, so it must not be snapped to. */
  const held = useCallback(() => {
    if (residualRef.current > SETTLED_FORCE) return false;
    const vel = velRef.current;
    for (let i = 0; i < N; i++) {
      if (Math.abs(vel[i][0]) > SETTLED_VEL) return false;
      if (Math.abs(vel[i][1]) > SETTLED_VEL) return false;
    }
    return true;
  }, []);

  const paint = useCallback(() => {
    const pos = posRef.current;
    for (let i = 0; i < N; i++) {
      const g = jointRefs.current[i];
      if (g) {
        g.setAttribute(
          "transform",
          `translate(${pos[i][0].toFixed(2)} ${pos[i][1].toFixed(2)})`,
        );
      }
    }
    for (let e = 0; e < EDGES.length; e++) {
      const l = boneRefs.current[e];
      if (!l) continue;
      const [a, b] = EDGES[e];
      l.setAttribute("x1", pos[a][0].toFixed(2));
      l.setAttribute("y1", pos[a][1].toFixed(2));
      l.setAttribute("x2", pos[b][0].toFixed(2));
      l.setAttribute("y2", pos[b][1].toFixed(2));
    }
  }, []);

  const stop = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }, []);

  /** Cursor position in figure units. Unbounded — a keypoint can be pulled
   *  anywhere on screen, well outside the figure's own box. */
  const toSvg = useCallback((clientX: number, clientY: number): Vec | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return [pt.x, pt.y];
  }, []);

  const tick = useCallback(
    (time: number) => {
      const prev = prevRef.current || time;
      prevRef.current = time;
      const frame = Math.min((time - prev) / 1000, MAX_FRAME);

      const client = hoverClientRef.current;
      hoverRef.current = client ? toSvg(client.x, client.y) : null;

      accRef.current += frame;
      let stepped = false;
      while (accRef.current >= DT) {
        integrate(DT);
        accRef.current -= DT;
        stepped = true;
      }

      // The first frame after start() has no elapsed time and so no step. A
      // cursor that has just arrived has not pulled anything yet, so the
      // figure would read as settled and the loop would quit before the
      // hover force ever ran: only judge settling after a step.
      if (stepped && dragRef.current === null) {
        // Nothing is being held and the wobble has died out: land exactly on
        // the rest pose and give the frame loop back.
        if (!hoverActiveRef.current && settled()) {
          const rest = restRef.current;
          for (let i = 0; i < N; i++) {
            posRef.current[i] = [rest[i][0], rest[i][1]];
            velRef.current[i] = [0, 0];
          }
          paint();
          rafRef.current = null;
          return;
        }
        // Drawn aside by a cursor that has stopped moving: stay where the
        // pull balances the springs, and wait for the next pointermove.
        if (hoverActiveRef.current && held()) {
          paint();
          rafRef.current = null;
          return;
        }
      }

      paint();
      rafRef.current = requestAnimationFrame(tick);
    },
    [integrate, settled, held, paint, toSvg],
  );

  const start = useCallback(() => {
    if (rafRef.current !== null) return;
    prevRef.current = 0;
    accRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => stop, [stop]);

  const onPointerDown = (index: number) => (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as Element).setPointerCapture(e.pointerId);
    dragRef.current = { index, pointerId: e.pointerId };
    dragVelRef.current = [0, 0];
    lastMoveRef.current = null;
    setActive(index);
    const p = toSvg(e.clientX, e.clientY);
    if (p) posRef.current[index] = p;
    velRef.current[index] = [0, 0];
    start();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const p = toSvg(e.clientX, e.clientY);
    if (!p) return;
    const now = performance.now();
    const last = lastMoveRef.current;
    if (last) {
      const dt = (now - last.t) / 1000;
      if (dt > 0.001) {
        // Smoothed, so a single jittery sample can't fling the joint.
        dragVelRef.current = [
          dragVelRef.current[0] * 0.6 + ((p[0] - last.x) / dt) * 0.4,
          dragVelRef.current[1] * 0.6 + ((p[1] - last.y) / dt) * 0.4,
        ];
      }
    }
    lastMoveRef.current = { x: p[0], y: p[1], t: now };
    posRef.current[drag.index] = p;
  };

  const release = useCallback(
    (pointerId?: number) => {
      const drag = dragRef.current;
      if (!drag) return;
      if (pointerId !== undefined && drag.pointerId !== pointerId) return;
      const clamp = (v: number) =>
        Math.max(-MAX_RELEASE_VEL, Math.min(MAX_RELEASE_VEL, v));
      velRef.current[drag.index] = [
        clamp(dragVelRef.current[0]),
        clamp(dragVelRef.current[1]),
      ];
      dragRef.current = null;
      lastMoveRef.current = null;
      setActive(null);
      // Retarget before the loop resumes: the springs now pull every joint
      // toward the next pose instead of back to the one it came from.
      poseRef.current = (poseRef.current + 1) % POSES.length;
      restRef.current = POSES[poseRef.current];
      start();
    },
    [start],
  );

  // A pointerup that never reaches the SVG — released over another window,
  // cancelled by the OS — would otherwise pin the joint and hold the skeleton
  // in its lifted, dragged-out state forever.
  useEffect(() => {
    const drop = (e: PointerEvent) => release(e.pointerId);
    const blur = () => release();
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      window.removeEventListener("blur", blur);
    };
  }, [release]);

  // Hover is tracked on the whole window, not the SVG: the pull reaches past
  // the figure's own box, and the arms already overhang it. The loop is only
  // woken when the cursor is within reach of the skeleton's bounding box, or
  // when it is leaving a pull behind. Touch has no hover, and a finger
  // scrolling past the figure should not tug at it.
  useEffect(() => {
    const wake = () => {
      const client = hoverClientRef.current;
      if (hoverActiveRef.current) {
        start();
        return;
      }
      if (!client) return;
      const p = toSvg(client.x, client.y);
      if (!p) return;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const [x, y] of posRef.current) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
      if (
        p[0] > minX - HOVER_RADIUS &&
        p[0] < maxX + HOVER_RADIUS &&
        p[1] > minY - HOVER_RADIUS &&
        p[1] < maxY + HOVER_RADIUS
      ) {
        start();
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hoverClientRef.current = { x: e.clientX, y: e.clientY };
      wake();
    };
    const leave = () => {
      hoverClientRef.current = null;
      wake();
    };
    const root = document.documentElement;
    window.addEventListener("pointermove", move);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("blur", leave);
    root.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("blur", leave);
      root.removeEventListener("pointerleave", leave);
    };
  }, [start, toSvg]);

  const endDrag = (e: React.PointerEvent) => release(e.pointerId);

  return (
    <div className="pose--track">
      <svg
        ref={svgRef}
        className="pose--svg"
        viewBox="-36 -6 72 202"
        role="img"
        aria-label="A 2D pose skeleton with 17 COCO keypoints, mid tennis serve. Drag a keypoint and let go: it springs into the next pose, cycling through a tennis serve, a sprint and sitting at a desk."
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {EDGES.map(([a, b], e) => (
          <line
            key={`${a}-${b}`}
            ref={(el) => {
              boneRefs.current[e] = el;
            }}
            className="pose--bone"
            x1={POSES[0][a][0]}
            y1={POSES[0][a][1]}
            x2={POSES[0][b][0]}
            y2={POSES[0][b][1]}
          />
        ))}
        {Array.from({ length: N }, (_, i) => (
          <g
            key={i}
            ref={(el) => {
              jointRefs.current[i] = el;
            }}
            className={
              active === i ? "pose--joint pose--joint-active" : "pose--joint"
            }
            transform={`translate(${POSES[0][i][0]} ${POSES[0][i][1]})`}
            onPointerDown={onPointerDown(i)}
          >
            {/* The visible dot is small enough that it is a poor target on
                its own; this invisible disc is what the pointer actually
                hits. */}
            <circle className="pose--hit" r={6.5} />
            <circle className="pose--dot" r={1.8} />
            <title>{JOINT_NAMES[i]}</title>
          </g>
        ))}
      </svg>
    </div>
  );
}
