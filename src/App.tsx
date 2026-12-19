import { useEffect, useMemo, useState } from "react";
import { ControlsPanel } from "./components/ControlsPanel";
import { IntroPanel } from "./components/IntroPanel";
import { KeyConcepts } from "./components/KeyConcepts";
import { SynapseScene } from "./components/SynapseScene";
import { VisualGlossary } from "./components/VisualGlossary";
import { defaultParams, simulateTransmission } from "./simulation/model";
import type { InterventionId, SimulationParams } from "./simulation/types";

const SIMULATION_DURATION_SECONDS = 12;
type ThemeMode = "light" | "dark";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Only the live scene subscribes to animation frames. Pause the clock and audio
// in background tabs so returning to the page never skips a stretch of music.
function LiveSynapse({
  params,
  selected,
  run,
  themeMode,
  onToggleTheme
}: {
  params: SimulationParams;
  selected: InterventionId;
  run: number;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
}) {
  const [clock, setClock] = useState({ run, time: 0 });
  const [isPaused, setIsPaused] = useState(prefersReducedMotion);
  const [hidden, setHidden] = useState(document.hidden);
  const [playbackRate, setPlaybackRate] = useState(1);
  const frame = useMemo(() => simulateTransmission(params, SIMULATION_DURATION_SECONDS), [params]);

  useEffect(() => {
    const update = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (isPaused || hidden) return;
    let lastTime = performance.now();
    let animationId: number;
    const animate = (now: number) => {
      const delta = Math.max(0, now - lastTime) / 1000;
      lastTime = now;
      setClock((previous) => ({
        run,
        time: (previous.run === run ? previous.time : 0) + delta * playbackRate
      }));
      animationId = requestAnimationFrame(animate);
    };
    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, [isPaused, hidden, playbackRate, run]);

  return (
    <SynapseScene
      currentTime={clock.run === run ? clock.time : 0}
      run={run}
      drugBindingSeconds={params.drugBindingSeconds}
      drugStrength={params.drugStrength}
      frame={frame}
      isPaused={isPaused || hidden}
      moleculesPerPulse={params.moleculesPerPulse}
      onTogglePaused={() => setIsPaused((paused) => !paused)}
      onTogglePlaybackRate={() => setPlaybackRate((rate) => (rate === 1 ? 0.5 : 1))}
      onToggleTheme={onToggleTheme}
      playbackRate={playbackRate}
      selected={selected}
      themeMode={themeMode}
    />
  );
}

function App() {
  const [selected, setSelected] = useState<InterventionId>("baseline");
  const [params, setParams] = useState<SimulationParams>(defaultParams);
  const [run, setRun] = useState(0);
  const [themeMode, setThemeMode] = useState<ThemeMode>("light");
  const [showIntro, setShowIntro] = useState(true);
  const handleSelectIntervention = (nextIntervention: InterventionId) => {
    setSelected(nextIntervention);
    setRun((value) => value + 1);
  };

  useEffect(() => {
    document.documentElement.dataset.theme = themeMode;

    return () => {
      document.documentElement.removeAttribute("data-theme");
    };
  }, [themeMode]);

  return (
    <main className="app-shell" data-theme={themeMode}>
      {showIntro && (
        <div className="intro-host">
          <IntroPanel onDismiss={() => setShowIntro(false)} />
        </div>
      )}
      <div className="app-grid">
        <LiveSynapse
          params={params}
          selected={selected}
          run={run}
          themeMode={themeMode}
          onToggleTheme={() => setThemeMode((mode) => (mode === "dark" ? "light" : "dark"))}
        />
        <ControlsPanel
          onChange={setParams}
          onSelectIntervention={handleSelectIntervention}
          params={params}
          selected={selected}
        />
      </div>
      <div className="reference-grid">
        <KeyConcepts />
        <VisualGlossary />
      </div>
      <footer className="app-footer">
        Developed by{" "}
        <a href="https://awjuliani.github.io/" rel="noreferrer" target="_blank">
          Arthur Juliani
        </a>
      </footer>
    </main>
  );
}

export default App;
