import { describe, expect, it } from "vitest";
import { defaultParams, pulseAge, simulateTransmission } from "./model";

describe("transmission pulse schedule", () => {
  it("creates deterministic presynaptic pulse markers", () => {
    const frame = simulateTransmission(defaultParams, 4);

    expect(frame.eventMarkers[0]).toBeCloseTo(0.86);
    expect(frame.eventMarkers.length).toBeGreaterThan(1);
  });

  it("uses pulse rate as the only timing control", () => {
    const slow = simulateTransmission({ ...defaultParams, pulseRate: 0.5 }, 4);
    const fast = simulateTransmission({ ...defaultParams, pulseRate: 1.2 }, 4);

    expect(fast.eventMarkers.length).toBeGreaterThan(slow.eventMarkers.length);
  });

  it.each([0.35, 0.6, 0.93, 1.2])(
    "keeps every beat evenly spaced at %s Hz across repeats",
    (pulseRate) => {
      const frame = simulateTransmission({ ...defaultParams, pulseRate });
      const last = frame.eventMarkers.at(-1)!;
      const first = frame.eventMarkers[0];
      const next = last + 1 / pulseRate;
      expect(pulseAge(frame, next, first)).toBeCloseTo(0);
      expect(pulseAge(frame, next - 0.01, first)).toBeGreaterThan(1);
      expect(
        pulseAge(frame, first + (100 * frame.eventMarkers.length) / pulseRate + 0.08, first)
      ).toBeCloseTo(0.08);
    }
  );
});
