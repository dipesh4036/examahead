import { Check, ChevronDown } from "lucide-react";
import { Bar, Button, Row, Stage, Text, Window, type Act } from "../kit";
import "./tracker.css";

type TrackerStage = "Applied" | "Fee Paid" | "Admit Card Ready" | "Exam Upcoming";

type TrackerState = {
  menuOpen: boolean;
  stage: TrackerStage;
};

const STAGES: TrackerStage[] = [
  "Applied",
  "Fee Paid",
  "Admit Card Ready",
  "Exam Upcoming",
];

const initial: TrackerState = {
  menuOpen: false,
  stage: "Applied",
};

const POSTER: TrackerState = {
  menuOpen: false,
  stage: "Admit Card Ready",
};

async function script(a: Act<TrackerState>) {
  await a.wait(700);
  await a.mark("start");

  // 1. Open personal stage selector
  await a.move("stage-btn");
  await a.wait(220);
  await a.click();
  await a.set({ menuOpen: true });
  await a.mark("open-stage");
  await a.wait(450);

  // 2. Choose Admit Card Ready (from src/config/applications.ts)
  await a.move("stage-admit");
  await a.wait(220);
  await a.click();
  await a.set({ menuOpen: false, stage: "Admit Card Ready" });
  await a.mark("select-stage");

  // 3. Hold updated personal status
  await a.wait(2200);
  await a.mark("payoff");

  // 4. Clean reset
  await a.set({ stage: "Applied" });
  await a.move(
    a.layout === "compact" ? { x: 240, y: 190 } : { x: 420, y: 200 }
  );
  await a.wait(300);
}

export function ApplicationTracker({
  theme = "light",
  play = "loop",
}: {
  theme?: "light" | "dark";
  play?: "loop" | "once" | "hover";
}) {
  return (
    <Stage
      width={720}
      height={340}
      compact={{ below: 560, width: 358, height: 300 }}
      initial={initial}
      poster={POSTER}
      script={script}
      play={play}
      theme={theme}
      cursor={{
        at: { wide: { x: 420, y: 200 }, compact: { x: 240, y: 190 } },
        style: "arrow",
        ripple: true,
      }}
      className="look-examahead ea-tracker"
    >
      {(s, _rect, layout) => {
        const isCompact = layout === "compact";

        return (
          <Window
            url="examahead.app/me/applications"
            className="ea-tracker__win"
            style={
              isCompact
                ? { left: 16, top: 16, width: 368, height: 316 }
                : { left: 24, top: 24, width: 720, height: 350 }
            }
          >
            <div className="ea-tracker__body">
              <div className="ea-tracker__head">
                <Text className="ea-tracker__title">My Applications</Text>
                <Text className="ea-tracker__note">
                  {isCompact ? "Personal status" : "Personal status — not official result"}
                </Text>
              </div>

              <div className="ea-tracker__row">
                <div>
                  <Text className="ea-tracker__row-title">
                    GSSSB Clerk (Demo)
                  </Text>
                  <div className="ea-tracker__row-sub">
                    ADVT. 18/2026-27 · Updated manually
                  </div>
                </div>

                <div className="ea-tracker__stage-wrap">
                  <Button
                    data-target="stage-btn"
                    variant={s.stage === "Admit Card Ready" ? "primary" : "secondary"}
                    size="small"
                    trailingIcon={<ChevronDown size={14} />}
                  >
                    {s.stage}
                  </Button>

                  <div
                    className="ea-tracker__menu"
                    data-open={s.menuOpen ? "true" : "false"}
                  >
                    {STAGES.map((item) => (
                      <div
                        key={item}
                        className="ea-tracker__menu-item"
                        data-active={s.stage === item || undefined}
                        data-target={
                          item === "Admit Card Ready" ? "stage-admit" : undefined
                        }
                      >
                        <Text>{item}</Text>
                        {s.stage === item && <Check size={12} />}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {!isCompact && (
                <Row
                  pad={8}
                  title={<Bar w={160} h={10} tone={3} />}
                  subtitle={<Bar w={96} h={8} tone={2} />}
                >
                  <Bar w={72} h={22} r={6} tone={2} />
                </Row>
              )}

              <div
                className="ea-tracker__payoff-bar"
                data-show={
                  s.stage === "Admit Card Ready" && !s.menuOpen
                    ? "true"
                    : "false"
                }
              >
                <Text>Saved personal stage: Admit Card Ready</Text>
                <Text>{isCompact ? "Demo" : "Sample demo"}</Text>
              </div>
            </div>
          </Window>
        );
      }}
    </Stage>
  );
}
