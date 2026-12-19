import type { ReactNode } from "react";
import {
  AllostericSiteOutline,
  DockedTransporterDrug,
  LigandGlyph,
  ReceptorGlyph,
  TransporterGlyph
} from "./SynapseGlyphs";
import { Mitochondrion } from "./PresynapticScene";
import { interventionProfiles } from "../simulation/profiles";
import type { InterventionId } from "../simulation/types";
import {
  ligandColors,
  reuptakeActiveColor,
  reuptakeBaseColor,
  type LigandKind
} from "./synapseVisualModel";

interface GlossaryEntry {
  description: string;
  id: string;
  name: string;
  renderGlyph: () => ReactNode;
}

interface GlossaryGroup {
  entries: GlossaryEntry[];
  id: string;
  title: string;
}

const withRepresentativeExample = (description: string, interventionId: InterventionId) => {
  const example = interventionProfiles[interventionId].representativeExample;

  return `${description} Representative example: ${example.name}`;
};

const ligandEntry = (
  ligandKind: LigandKind,
  name: string,
  description: string,
  interventionId: InterventionId
): GlossaryEntry => ({
  description: withRepresentativeExample(description, interventionId),
  id: `molecule-${ligandKind}`,
  name,
  renderGlyph: () => (
    <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
      <LigandGlyph
        className="glossary-ligand"
        ligandKind={ligandKind}
        radius={ligandKind === "transmitter" ? 10 : 9.5}
        x={60}
        y={41}
      />
    </svg>
  )
});

const antagonistDockedLigand = {
  age: 0,
  alpha: 1,
  id: "glossary-antagonist-bound",
  ligandKind: "antagonist" as const,
  position: { x: 31, y: 0 },
  target: { kind: "receptor_orthosteric" as const, slotIndex: 0 }
};

const glossaryGroups = [
  {
    id: "anatomy",
    title: "Anatomy",
    entries: [
      {
        description:
          "The bouton is the end of the sending axon. An electrical pulse triggers vesicles to release transmitter here.",
        id: "axon-bouton",
        name: "Axon bouton",
        renderGlyph: () => (
          <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
            <path
              d="M-12 29 C2 29 16 27 24 21 C31 15 27 14 34 14 A27 27 0 0 1 34 68 C27 68 31 67 24 61 C16 55 2 53 -12 53 Z"
              fill="var(--anatomy-axon-fill)"
              stroke="var(--anatomy-axon-stroke)"
              strokeWidth="3"
            />
            <circle className="vesicle-core" cx="30" cy="32" r="10" />
            <circle className="vesicle-rim" cx="30" cy="32" r="10" />
            <circle cx="52" cy="41" fill={ligandColors.transmitter} opacity="0.76" r="5.4" />
          </svg>
        )
      },
      {
        description:
          "The cleft is the gap between the two cells. Real molecules move by diffusion. The animation simplifies their paths so you can follow them.",
        id: "synaptic-cleft",
        name: "Synaptic cleft",
        renderGlyph: () => (
          <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
            <path
              d="M-10 30 C2 30 14 28 21 22 C27 17 22 16 26 16 A25 25 0 0 1 26 66 C22 66 27 65 21 60 C14 54 2 52 -10 52 Z"
              fill="var(--anatomy-axon-fill)"
              stroke="var(--anatomy-axon-stroke)"
              strokeWidth="3"
            />
            <path
              d="M130 30 C118 30 106 28 99 22 C93 17 98 16 94 16 A25 25 0 0 0 94 66 C98 66 93 65 99 60 C106 54 118 52 130 52 Z"
              fill="var(--anatomy-dendrite-fill)"
              stroke="var(--anatomy-dendrite-stroke)"
              strokeWidth="3"
            />
            <circle cx="50" cy="31" fill={ligandColors.transmitter} opacity="0.74" r="4.8" />
            <circle cx="65" cy="45" fill={ligandColors.transmitter} opacity="0.56" r="5.4" />
            <circle cx="42" cy="55" fill={ligandColors.transmitter} opacity="0.38" r="3.8" />
          </svg>
        )
      },
      {
        description:
          "A dendrite receives signals from other neurons. Receptors on its surface respond to molecules in the cleft.",
        id: "dendrite",
        name: "Dendrite",
        renderGlyph: () => (
          <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
            <path
              d="M132 29 C118 29 104 27 96 21 C89 15 93 14 86 14 A27 27 0 0 0 86 68 C93 68 89 67 96 61 C104 55 118 53 132 53 Z"
              fill="var(--anatomy-dendrite-fill)"
              stroke="var(--anatomy-dendrite-stroke)"
              strokeWidth="3.4"
            />
            <g
              className="glossary-dendrite-receptor"
              transform="translate(62 30) rotate(24) scale(0.34)"
            >
              <ReceptorGlyph active={false} noteIntensity={1} />
            </g>
            <g
              className="glossary-dendrite-receptor"
              transform="translate(62 52) rotate(-24) scale(0.34)"
            >
              <ReceptorGlyph active={false} noteIntensity={1} />
            </g>
          </svg>
        )
      },
      {
        description:
          "Vesicles store transmitter inside the axon. Each pulse brings them to the membrane, where they fuse and release their contents.",
        id: "release-vesicle",
        name: "Synaptic vesicle",
        renderGlyph: () => (
          <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
            <circle className="vesicle-core" cx="56" cy="41" r="20" />
            <circle cx="50" cy="37" fill={ligandColors.transmitter} opacity="0.58" r="5.2" />
            <circle cx="62" cy="35" fill={ligandColors.transmitter} opacity="0.48" r="4.4" />
            <circle cx="59" cy="49" fill={ligandColors.transmitter} opacity="0.5" r="5" />
            <circle className="vesicle-rim" cx="56" cy="41" r="20" />
          </svg>
        )
      },
      {
        id: "mao-a",
        name: "Mitochondrion and MAO-A",
        description:
          "Monoamine oxidase A (MAO-A) breaks down serotonin on the outer mitochondrial membrane. In Baseline and MAOI modes, watch for purple dots splitting into fragments.",
        renderGlyph: () => (
          <svg className="glossary-svg" aria-hidden="true" viewBox="0 0 120 82">
            <g transform="translate(20 -110) scale(.54)">
              <Mitochondrion />
            </g>
          </svg>
        )
      },
      {
        id: "reserve",
        name: "Transmitter reserve",
        description:
          "Purple dots inside the axon form the reserve for later pulses. It holds recycled serotonin and newly made serotonin that escaped breakdown.",
        renderGlyph: () => (
          <svg className="glossary-svg" aria-hidden="true" viewBox="0 0 120 82">
            {[
              [44, 34],
              [63, 29],
              [77, 42],
              [57, 46],
              [44, 57],
              [66, 60]
            ].map(([x, y]) => (
              <LigandGlyph key={x + y} x={x} y={y} ligandKind="transmitter" alpha={0.76} />
            ))}
          </svg>
        )
      }
    ]
  },
  {
    id: "receptors",
    title: "Receptors",
    entries: [
      {
        description:
          "The main, or orthosteric, binding site is free. The receptor stays silent until an activating molecule binds.",
        id: "open-receptor",
        name: "Open receptor",
        renderGlyph: () => (
          <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
            <g className="glossary-receptor" transform="translate(48 41)">
              <ReceptorGlyph active={false} noteIntensity={1} />
            </g>
          </svg>
        )
      },
      {
        description:
          "An activating molecule has bound to this receptor. Its glow and the note on its staff line mark the same signal.",
        id: "active-receptor",
        name: "Active receptor",
        renderGlyph: () => (
          <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
            <g className="glossary-receptor" transform="translate(48 41)">
              <ReceptorGlyph active={true} noteIntensity={1} />
              <LigandGlyph ligandKind="transmitter" radius={5.8} x={31} y={0} />
            </g>
          </svg>
        )
      },
      {
        description:
          "An antagonist occupies the main site without activating it. Transmitter must wait for that site to reopen.",
        id: "antagonist-bound-receptor",
        name: "Antagonist-bound receptor",
        renderGlyph: () => (
          <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
            <g className="glossary-receptor" transform="translate(48 41)">
              <ReceptorGlyph
                active={false}
                noteIntensity={1}
                orthosteric={antagonistDockedLigand}
              />
              <LigandGlyph ligandKind="antagonist" radius={5.8} x={31} y={0} />
            </g>
          </svg>
        )
      },
      {
        description:
          "This second site regulates the receptor. A molecule bound here can change the response to transmitter at the main site.",
        id: "allosteric-site",
        name: "Allosteric site",
        renderGlyph: () => (
          <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
            <g className="glossary-receptor" transform="translate(38 48)">
              <ReceptorGlyph active={false} noteIntensity={1} />
            </g>
            <AllostericSiteOutline active={true} x={84} y={28} />
            <LigandGlyph ligandKind="pam" radius={5.4} x={84} y={28} />
          </svg>
        )
      }
    ]
  },
  {
    id: "transporters",
    title: "Transporters",
    entries: [
      {
        description:
          "An open transporter brings transmitter back into the axon. This clears it from the cleft.",
        id: "open-transporter",
        name: "Open transporter",
        renderGlyph: () => (
          <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
            <g className="glossary-transporter" transform="translate(60 41)">
              <TransporterGlyph color={reuptakeBaseColor} mode="in" railHeight={7.5} />
            </g>
          </svg>
        )
      },
      {
        description:
          "An inhibitor occupies the transporter. Transmitter stays in the cleft and may reach a receptor again.",
        id: "blocked-transporter",
        name: "Blocked transporter",
        renderGlyph: () => (
          <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
            <g className="glossary-transporter" transform="translate(60 41)">
              <TransporterGlyph color={reuptakeBaseColor} mode="blocked" railHeight={7.5} />
              <DockedTransporterDrug fill={ligandColors.reuptake_inhibitor} />
            </g>
          </svg>
        )
      },
      {
        description:
          "A releaser can drive transporter-mediated transmitter efflux. The open end faces outward as transmitter enters the cleft.",
        id: "reversed-transporter",
        name: "Reversed transporter",
        renderGlyph: () => (
          <svg aria-hidden="true" className="glossary-svg" focusable="false" viewBox="0 0 120 82">
            <g className="glossary-transporter" transform="translate(60 41)">
              <TransporterGlyph color={reuptakeActiveColor} mode="out" railHeight={8.8} />
              <DockedTransporterDrug fill={ligandColors.releaser} />
            </g>
          </svg>
        )
      }
    ]
  },
  {
    id: "molecules",
    title: "Molecules",
    entries: [
      ligandEntry(
        "transmitter",
        "Transmitter",
        "A neuron releases these chemical messengers into the cleft. They can bind receptors, return through transporters, or drift away.",
        "baseline"
      ),
      ligandEntry(
        "reuptake_inhibitor",
        "Reuptake inhibitor",
        "An inhibitor blocks a transporter. This leaves more transmitter in the cleft for further receptor encounters.",
        "reuptake_inhibitor"
      ),
      ligandEntry(
        "maoi",
        "Monoamine oxidase inhibitor (MAOI)",
        "The gold diamonds temporarily block MAO-A inside the axon. Reuptake continues. More serotonin can reach vesicles, so later pulses can release more particles at the same rhythm.",
        "maoi"
      ),
      ligandEntry(
        "releaser",
        "Releaser",
        "A releaser drives transmitter out through a transporter and reduces reuptake. In this mode, intracellular and vesicular steps are omitted from the efflux model.",
        "releaser"
      ),
      ligandEntry(
        "agonist",
        "Agonist",
        "An agonist activates a receptor directly. It can sustain a signal between pulses.",
        "agonist"
      ),
      ligandEntry(
        "antagonist",
        "Antagonist",
        "An antagonist blocks the orthosteric binding site. It produces no signal of its own.",
        "antagonist"
      ),
      ligandEntry(
        "pam",
        "PAM",
        "A positive allosteric modulator strengthens the response to transmitter. A teal note marks that stronger signal.",
        "pam"
      )
    ]
  }
] satisfies GlossaryGroup[];

export function VisualGlossary() {
  return (
    <section aria-labelledby="visual-glossary-title" className="visual-glossary">
      <div className="glossary-heading">
        <h2 id="visual-glossary-title">Visual Glossary</h2>
        <p className="glossary-scope">
          This scene shows one synapse. Serotonin can also signal outside tightly defined synaptic
          junctions.
        </p>
      </div>
      <div className="glossary-groups">
        {glossaryGroups.map((group) => (
          <section className="glossary-group" data-glossary-group={group.id} key={group.id}>
            <h3>{group.title}</h3>
            <div className="glossary-grid">
              {group.entries.map((entry) => (
                <article className="glossary-entry" data-glossary-entry={entry.id} key={entry.id}>
                  <div className="glossary-visual">{entry.renderGlyph()}</div>
                  <div className="glossary-copy">
                    <h4>{entry.name}</h4>
                    <p>{entry.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
