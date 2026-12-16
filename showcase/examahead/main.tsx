import "./examahead-look.css";
import "./viewer.css";

import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { DiscoverAndTrack } from "./scenes/DiscoverAndTrack";
import { CalendarDeadlines } from "./scenes/CalendarDeadlines";
import { ApplicationTracker } from "./scenes/ApplicationTracker";

type SceneId = "discover" | "calendar" | "tracker";

const SCENES: { id: SceneId; label: string; summary: string }[] = [
  {
    id: "discover",
    label: "A. Discover & Track",
    summary:
      "Discover Jobs -> Details -> Save job. Shows official source, deadline, and honest Needs verification eligibility.",
  },
  {
    id: "calendar",
    label: "B. Never Miss a Deadline",
    summary:
      "Exam Calendar Month -> Agenda -> Read-only official deadline detail.",
  },
  {
    id: "tracker",
    label: "C. Personal Application Tracker",
    summary:
      "My Applications -> Stage selector -> Admit Card Ready (explicitly manual personal status).",
  },
];

function usePrefersDark() {
  const [dark, setDark] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : false
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setDark(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return dark;
}

function CaptureView({
  scene,
  themeOverride,
}: {
  scene: SceneId;
  themeOverride: "light" | "dark" | null;
}) {
  const prefersDark = usePrefersDark();
  const theme = themeOverride ?? (prefersDark ? "dark" : "light");

  return (
    <main className="ea-capture-root" data-theme={theme}>
      {scene === "discover" && <DiscoverAndTrack theme={theme} />}
      {scene === "calendar" && <CalendarDeadlines theme={theme} />}
      {scene === "tracker" && <ApplicationTracker theme={theme} />}
    </main>
  );
}

function HostViewer() {
  const prefersDark = usePrefersDark();
  const [scene, setScene] = useState<SceneId>("discover");
  const [theme, setTheme] = useState<"light" | "dark">(
    prefersDark ? "dark" : "light"
  );
  const [replayKey, setReplayKey] = useState(0);

  const activeMeta = SCENES.find((s) => s.id === scene)!;

  return (
    <div className="ea-viewer" data-theme={theme}>
      <header className="ea-viewer__header">
        <div>
          <h1 className="ea-viewer__title">
            ExamAhead — Product Walkthrough Showcase
          </h1>
          <p className="ea-viewer__subtitle">
            Independent Gujarat government exam companion · Fictional sample
            demonstration data · Isolated local preview
          </p>
        </div>

        <div className="ea-viewer__controls">
          <button
            type="button"
            className="ea-viewer__btn"
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
          >
            Theme: {theme === "light" ? "Light" : "Dark"}
          </button>
          <button
            type="button"
            className="ea-viewer__btn"
            onClick={() => setReplayKey((k) => k + 1)}
          >
            Replay scene
          </button>
        </div>
      </header>

      <nav className="ea-viewer__tabs" aria-label="Walkthrough scenes">
        {SCENES.map((item) => (
          <button
            key={item.id}
            type="button"
            className="ea-viewer__tab"
            aria-pressed={scene === item.id}
            onClick={() => setScene(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <p className="ea-viewer__desc">{activeMeta.summary}</p>

      <section className="ea-viewer__stage-wrap" aria-label={activeMeta.label}>
        {scene === "discover" && (
          <DiscoverAndTrack key={`d-${replayKey}`} theme={theme} />
        )}
        {scene === "calendar" && (
          <CalendarDeadlines key={`c-${replayKey}`} theme={theme} />
        )}
        {scene === "tracker" && (
          <ApplicationTracker key={`t-${replayKey}`} theme={theme} />
        )}
      </section>
    </div>
  );
}

function App() {
  const params = new URLSearchParams(window.location.search);
  const capture = params.get("capture") as SceneId | null;
  const themeParam = params.get("theme") as "light" | "dark" | null;

  if (
    capture === "discover" ||
    capture === "calendar" ||
    capture === "tracker"
  ) {
    return <CaptureView scene={capture} themeOverride={themeParam} />;
  }

  return <HostViewer />;
}

createRoot(document.getElementById("root")!).render(<App />);
