import { describe, expect, it } from "vitest";
import { defaultParams, simulateTransmission } from "../simulation/model";
import { approachSeconds, packingSeconds } from "./presynapticModel";
import {
  buildVisualState,
  synapseVisualTiming,
  type InterventionVisualConfig
} from "./synapseVisualModel";

const baseline: InterventionVisualConfig = { id: "baseline", strength: 0 };
const maoi: InterventionVisualConfig = { id: "maoi", strength: 0.5, drugBindingSeconds: 1 };
const frame = simulateTransmission(defaultParams);
const sample = (time: number, config = maoi) => buildVisualState(frame, time, 6, config);

describe("intracellular metabolism and recycling", () => {
  it("matches baseline when there is no inhibition", () => {
    for (const time of [1.6, 4, 8.2, 13, 25]) {
      const expected = sample(time, baseline);
      expect(sample(time, { ...maoi, strength: 0 })).toEqual(expected);
      expect(sample(time, { ...maoi, drugBindingSeconds: 0 })).toEqual(expected);
    }
  });

  it("spares transmitter only at inhibited enzymes, after uptake or synthesis", () => {
    const seen = new Set<string>();
    const state = sample(7).presynaptic!;
    expect(state.pulses[0].spared).toBe(0);
    expect(state.pulses.some((pulse) => pulse.spared > 0)).toBe(true);
    const starts = new Set<number>();
    for (let step = 0; step < 300; step++) {
      const time = step * 0.04;
      for (const route of sample(time).presynaptic!.routes) {
        if (starts.has(route.start) || route.fate === "recycled") continue;
        starts.add(route.start);
        const atContact = sample(route.start + approachSeconds).presynaptic!;
        expect(atContact.enzymes[route.slot].bound).toBe(route.fate === "spared");
        seen.add(route.source + "-" + route.fate);
      }
    }
    expect(seen).toContain("uptake-spared");
    expect(seen).toContain("synthesis-degraded");
  });

  it("recycles an actual transporter capture after internalization and packing", () => {
    const first = sample(2.2, baseline).presynaptic!;
    const uptake = first.routes.find((r) => r.source === "uptake")!;
    expect(uptake.fate).toBe("recycled");
    expect(
      sample(uptake.start - 0.01, baseline).molecules.some((m) => m.phase === "internalizing")
    ).toBe(true);
    const ready = uptake.start + approachSeconds + packingSeconds;
    expect(sample(ready - 0.01, baseline).presynaptic?.reserve).toBe(0);
    expect(sample(ready + 0.01, baseline).presynaptic?.reserve).toBe(1);
    const next = sample(frame.eventMarkers[2], baseline).presynaptic!;
    expect(next.pulses[2].recycled).toBeGreaterThan(0);
    expect(next.pulses.every((p) => p.count === 6)).toBe(true);
  });

  it("honors binding time even at full strength and never drives receptors directly", () => {
    const noPulse = { ...frame, eventMarkers: [] };
    for (const duration of [0.5, 1, 2]) {
      const at = (time: number) =>
        buildVisualState(noPulse, time, 6, { ...maoi, strength: 1, drugBindingSeconds: duration });
      const bound = at(0.62).presynaptic!.enzymes[0];
      expect(bound.bound).toBe(true);
      const end = 0.62 - bound.drugAge + duration;
      expect(at(end - 0.01).presynaptic!.enzymes[0].bound).toBe(true);
      expect(at(end + 0.01).presynaptic!.enzymes[0].bound).toBe(false);
      const state = at(7);
      expect(state.signalNotes).toHaveLength(0);
      expect(state.signalSustains).toHaveLength(0);
      expect(state.dockedLigands).toHaveLength(0);
      expect(state.molecules).toHaveLength(0);
    }
  });

  it("carries reserves across the loop and can seek without depending on frame rate", () => {
    const time = frame.pulseCycleSeconds! + frame.eventMarkers[0] + 0.1;
    const direct = sample(time);
    const pulse = direct.presynaptic!.pulses.at(-1)!;
    expect(pulse.count).toBeGreaterThan(6);
    expect(pulse.count).toBe(6 + pulse.spared);
    for (let step = 0; step < time; step += 0.13) sample(step);
    expect(sample(time)).toEqual(direct);
    expect(sample(time + 60).presynaptic!.reserve).toBeLessThanOrEqual(18);
    expect(sample(time)).toEqual(direct);
    const released = sample(pulse.at + synapseVisualTiming.releaseDelaySeconds + 0.15);
    expect(released.molecules.filter((m) => m.id.includes("@" + pulse.at.toFixed(3)))).toHaveLength(
      pulse.count
    );
  });

  it("keeps reuptake open while later pulses can produce more receptor notes", () => {
    const notes = [new Set<string>(), new Set<string>()];
    [baseline, maoi].forEach((config, index) => {
      for (let step = 0; step < 240; step++) {
        const state = sample(step / 10, config);
        expect(state.transporterOccupancies.every((t) => !t.ligand && !t.leaking)).toBe(true);
        state.signalNotes.forEach((note) => {
          expect(note.intensity).toBe(1);
          notes[index].add(note.id);
        });
      }
    });
    expect(notes[1].size).toBeGreaterThan(notes[0].size);
  });
});
