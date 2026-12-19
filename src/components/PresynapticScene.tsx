import { LigandGlyph } from "./SynapseGlyphs";
import {
  approachSeconds,
  drugTravelSeconds,
  packingSeconds,
  type PresynapticState
} from "./presynapticModel";
import {
  internalizationDistance,
  reserveCenter,
  smoothStep,
  ligandColors,
  transporterSlots,
  boutonCenter,
  boutonRadius
} from "./synapseVisualModel";

const enzymeSites = [
  { x: 97, y: 241 },
  { x: 97, y: 319 }
];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function Mitochondrion({ enzymes }: { enzymes?: PresynapticState["enzymes"] }) {
  return (
    <g className="mitochondrion">
      <path
        d="M88 224 C106 248 77 264 82 289 S108 330 82 345 C57 359 36 325 35 292 S42 216 64 211 Q79 207 88 224Z"
        fill="currentColor"
        fillOpacity=".12"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        d="M71 224 C55 226 50 247 57 247 S80 237 79 246 S46 261 48 272 S70 263 70 273 S46 290 50 299 S68 290 71 299 S55 316 61 323 Q68 336 78 333"
        fill="none"
        stroke="currentColor"
        strokeOpacity=".72"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {enzymeSites.map(({ x, y }, slot) => (
        <g
          className="mao-enzyme"
          key={slot}
          data-bound={enzymes?.[slot].bound ?? false}
          transform={`translate(${x} ${y})`}
        >
          <path
            d="M8 -12 Q-4 -20 -11 -10 Q-16 0 -11 10 Q-4 20 8 12 L1 2 Q-1 0 1 -2Z"
            fill="var(--anatomy-axon-fill)"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </g>
      ))}
    </g>
  );
}

export function reservePosition(index: number, time: number) {
  const angle = index * 2.4 + time * 0.24;
  const radius = Math.sqrt(index) * 7.2;
  return {
    x: reserveCenter.x + Math.cos(angle) * radius,
    y: reserveCenter.y + Math.sin(angle) * radius * 1.35
  };
}

export function PresynapticScene({ state, time }: { state: PresynapticState; time: number }) {
  return (
    <g className="intracellular" aria-hidden="true">
      <Mitochondrion enzymes={state.enzymes} />
      {state.enzymes.map(({ bound, drugAge, duration }, slot) => {
        if (drugAge < -drugTravelSeconds || drugAge > duration + 0.22) return null;
        const travel = bound
          ? 0
          : drugAge < 0
            ? -drugAge / drugTravelSeconds
            : (drugAge - duration) / 0.22;
        return (
          <LigandGlyph
            key={slot}
            ligandKind="maoi"
            radius={8.7}
            alpha={1 - travel ** 2}
            x={108 + 34 * travel}
            y={enzymeSites[slot].y + (slot ? 1 : -1) * travel * 75}
          />
        );
      })}
      {state.routes.map(({ source, start, slot, fate }, index) => {
        const port = transporterSlots[slot];
        const fromPort = source === "uptake";
        const direction = slot ? 1 : -1;
        const x0 = fromPort
          ? mix(port.x, boutonCenter.x, internalizationDistance / boutonRadius)
          : 62;
        const y0 = fromPort
          ? mix(port.y, boutonCenter.y, internalizationDistance / boutonRadius)
          : 280 + direction * 106;
        const age = time - start;
        const t = smoothStep(age / approachSeconds);
        const u = smoothStep((age - approachSeconds) / packingSeconds);
        const contact = fate === "recycled" ? 154 : fate === "spared" ? 124 : 108;
        const destination = reservePosition(state.reserve, time);
        const x = mix(
          mix(x0, contact, t) + Math.sin(t * Math.PI) * (fromPort ? -10 : 17),
          destination.x,
          u
        );
        const y = mix(mix(y0, enzymeSites[slot].y, t), destination.y, u);
        if (fate === "degraded" && u > 0) {
          return (
            <g key={index} className="metabolites" opacity={1 - u}>
              {[-1, 0, 1].map((i) => (
                <circle
                  key={i}
                  cx={contact + u * (12 + i * 14)}
                  cy={enzymeSites[slot].y + direction * u * (24 - 19 * Math.abs(i))}
                  fill={ligandColors.transmitter}
                  r={3.8 - 2.6 * u}
                />
              ))}
            </g>
          );
        }
        return (
          <LigandGlyph
            key={index}
            className={`intracellular-transmitter ${fate}`}
            ligandKind="transmitter"
            alpha={fromPort ? 0.84 : Math.min(0.9, t * 4)}
            radius={6.7 - u * 1.9}
            x={x}
            y={y}
          />
        );
      })}
      <g className="transmitter-reserve">
        {Array.from({ length: state.reserve }, (_, i) => {
          const { x, y } = reservePosition(i, time);
          return (
            <LigandGlyph key={i} ligandKind="transmitter" alpha={0.76} radius={5.6} x={x} y={y} />
          );
        })}
      </g>
    </g>
  );
}

export function intracellularTooltip(x: number, y: number, state?: PresynapticState) {
  const slot = enzymeSites.findIndex((site) => Math.hypot(x - site.x - 5, y - site.y) <= 22);
  if (slot >= 0) {
    if (!state)
      return {
        title: "MAO-A",
        body: "This enzyme breaks down serotonin inside the axon. Select Baseline or MAOI to follow that process."
      };
    return state?.enzymes[slot].bound
      ? {
          title: "Inhibited MAO-A",
          body: "Moclobemide temporarily occupies this enzyme. Serotonin that escapes breakdown can be packaged into a vesicle."
        }
      : {
          title: "MAO-A",
          body: "This enzyme breaks down free serotonin inside the axon. Watch the purple particles split into smaller fragments."
        };
  }
  if (x >= 32 && x <= 93 && Math.abs(y - 280) < 71) {
    return {
      title: "Mitochondrion",
      body: "MAO-A sits on the outer membrane of this mitochondrion, where it encounters serotonin inside the axon."
    };
  }
  if (state?.reserve && Math.hypot(x - reserveCenter.x, y - reserveCenter.y) < 40) {
    return {
      title: "Transmitter reserve",
      body: "Serotonin collected here can refill vesicles for a later pulse. Some returns through reuptake and some is newly made."
    };
  }
}
