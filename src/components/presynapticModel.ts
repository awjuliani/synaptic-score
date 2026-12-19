import type { SimulationFrame } from "../simulation/types";
import type { CaptureCandidate } from "./synapseVisualModel";

export interface PulsePath {
  capture: CaptureCandidate;
  uptake?: { age: number; slot: number };
}

interface Pulse {
  at: number;
  marker: number;
  count: number;
  recycled: number;
  spared: number;
  reserveAfterLoading: number;
  captures: (CaptureCandidate | null)[];
}

interface Route {
  start: number;
  source: "synthesis" | "uptake";
  slot: number;
  fate: "degraded" | "recycled" | "spared";
}

export interface PresynapticState {
  pulses: Pulse[];
  routes: Route[];
  reserve: number;
  enzymes: { bound: boolean; drugAge: number; duration: number }[];
}

export const approachSeconds = 0.63;
export const packingSeconds = 0.58;
export const drugTravelSeconds = 0.32;
const reserveCapacity = 18;

// Time is absolute. A repeating pulse pattern does not reset the intracellular supply.
export function createPresynapticSampler(options: {
  frame: SimulationFrame;
  base: number;
  strength: number;
  duration: number;
  releaseDelay: number;
  activeSeconds: number;
  historySeconds: number;
  trace: (marker: number, index: number) => PulsePath | null;
}) {
  const { frame, base, strength, duration, releaseDelay, activeSeconds, historySeconds, trace } =
    options;
  const enzymeAt = (time: number, slot: number) => {
    if (!strength || !duration) return { bound: false, drugAge: -Infinity, duration: 0 };
    // Stronger intervention shortens the gap between visits. Travel never
    // consumes part of the selected residence time, even at full strength.
    const gap = (0.44 * (1 - strength)) / strength;
    const period = duration + drugTravelSeconds + gap;
    const elapsed = time - 0.17 - gap * 0.25 - slot * period * 0.5;
    const drugAge = elapsed >= 0 ? (elapsed % period) - drugTravelSeconds : -Infinity;
    return { bound: drugAge >= 0 && drugAge < duration, drugAge, duration };
  };

  const paths = new Map<number, (PulsePath | null)[]>();
  const occupiedUntil = new Map<string, number>();
  const pending: { at: number; path: PulsePath; pulse: Pulse; index: number }[] = [];
  let pulses: Pulse[] = [];
  let routes: Route[] = [];
  let pulseIndex = 0;
  let uptakeIndex = 0;
  let previousTime = -Infinity;
  let recycled = 0;
  let spared = 0;

  function route(start: number, source: Route["source"], slot: number, bypass = false) {
    const inhibited = enzymeAt(start + approachSeconds, slot).bound;
    routes.push({
      start,
      source,
      slot,
      fate: bypass ? "recycled" : inhibited ? "spared" : "degraded"
    });
  }

  function advanceTo(time: number) {
    // Resolve competing captures in encounter order, even for overlapping pulses.
    while (pending.length && pending[0].at <= time) {
      const { at, path, pulse, index } = pending.shift()!;
      const { kind, slotIndex } = path.capture.target;
      const key = kind + slotIndex;
      if (at < (occupiedUntil.get(key) ?? -Infinity)) continue;
      occupiedUntil.set(key, at + activeSeconds);
      pulse.captures[index] = path.capture;
      if (path.uptake) {
        // Alternate direct repackaging and encounters with MAO-A.
        route(
          pulse.at + releaseDelay + path.uptake.age,
          "uptake",
          path.uptake.slot,
          uptakeIndex++ % 2 === 0
        );
      }
    }
    routes = routes
      .sort((a, b) => a.start - b.start)
      .filter((particle) => {
        if (particle.start + approachSeconds + packingSeconds > time) return true;
        // Only the finite pool available to these vesicles is represented.
        if (recycled + spared < reserveCapacity) {
          if (particle.fate === "recycled") recycled++;
          if (particle.fate === "spared") spared++;
        }
        return false;
      });
    pulses = pulses.filter((pulse) => time - pulse.at <= historySeconds);
  }

  const pulseTime = (index: number) =>
    frame.eventMarkers[index % frame.eventMarkers.length] +
    Math.floor(index / frame.eventMarkers.length) * (frame.pulseCycleSeconds ?? frame.duration);

  return (time: number): PresynapticState => {
    if (time < previousTime) {
      pending.length = 0;
      occupiedUntil.clear();
      pulses = [];
      routes = [];
      pulseIndex = uptakeIndex = recycled = spared = 0;
    }
    previousTime = time;

    while (frame.duration > 0 && frame.eventMarkers.length && pulseTime(pulseIndex) <= time) {
      const at = pulseTime(pulseIndex);
      const marker = frame.eventMarkers[pulseIndex % frame.eventMarkers.length];
      advanceTo(at);
      // Recycling offsets fresh synthesis. A fraction of spared transmitter
      // supplements the usual load, with six extra spaces across three vesicles.
      const reused = Math.min(recycled, base);
      const extra = Math.min(6, Math.ceil(spared / 2));
      recycled -= reused;
      spared -= extra;
      const count = base + extra;
      const pulse: Pulse = {
        at,
        marker,
        count,
        recycled: reused,
        spared: extra,
        reserveAfterLoading: recycled + spared,
        captures: Array(count).fill(null)
      };
      pulses.push(pulse);
      const candidates = paths.get(marker) ?? [];
      paths.set(marker, candidates);
      for (let index = 0; index < count; index++) {
        if (index >= candidates.length) candidates.push(trace(marker, index));
        const path = candidates[index];
        if (path) pending.push({ at: at + releaseDelay + path.capture.age, pulse, path, index });
      }
      pending.sort((a, b) => a.at - b.at);

      // Visualize the portion of newly synthesized transmitter exposed to MAO-A.
      // These particles can only contribute after a full trip to a vesicle.
      const supply = Math.min(4, Math.ceil(base / 2));
      const interval = (pulseTime(pulseIndex + 1) - at) / supply;
      for (let i = 0; i < supply; i++) {
        route(at + i * interval, "synthesis", (pulseIndex + i) % 2);
      }
      pulseIndex++;
    }
    advanceTo(time);
    return {
      enzymes: [enzymeAt(time, 0), enzymeAt(time, 1)],
      pulses: pulses.map((pulse) => ({ ...pulse, captures: pulse.captures.slice() })),
      routes: routes.filter(({ start }) => start <= time),
      reserve: recycled + spared
    };
  };
}
