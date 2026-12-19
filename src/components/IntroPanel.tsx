import { X } from "lucide-react";

export function IntroPanel({ onDismiss }: { onDismiss: () => void }) {
  return (
    <section aria-labelledby="intro-panel-title" className="panel intro-panel">
      <button
        aria-label="Dismiss introduction"
        className="intro-dismiss"
        onClick={onDismiss}
        type="button"
      >
        <X aria-hidden="true" size={18} />
      </button>
      <h2 id="intro-panel-title">How to read this synapse</h2>
      <p className="intro-lede">
        Follow the purple dots to the receptors on the right. Each receptor has a line on the staff.
        Turn on sound to hear how interventions change the pattern.
      </p>
      <p className="intro-scope">
        <strong>Educational scope.</strong> This qualitative, not-to-scale teaching model
        illustrates receptor signaling. Its controls shape the animation only. Do not use it for
        medical guidance.
      </p>
    </section>
  );
}
