import {
  AlertCircle,
  Bookmark,
  Calendar,
  Compass,
  FileText,
  FolderCheck,
  Layers,
} from "lucide-react";
import {
  Badge,
  Bar,
  Button,
  Count,
  Row,
  Stage,
  Text,
  Window,
  type Act,
} from "../kit";
import "./discover.css";

type DiscoverState = {
  selected: boolean;
  detailOpen: boolean;
  saved: boolean;
  savedCount: number;
};

const initial: DiscoverState = {
  selected: false,
  detailOpen: false,
  saved: false,
  savedCount: 2,
};

const POSTER: DiscoverState = {
  selected: true,
  detailOpen: true,
  saved: true,
  savedCount: 3,
};

const FILLER_ROWS = [
  { titleW: 168, metaW: 96, pillW: 54 },
  { titleW: 142, metaW: 84, pillW: 48 },
  { titleW: 176, metaW: 102, pillW: 54 },
  { titleW: 132, metaW: 88, pillW: 46 },
];

async function script(a: Act<DiscoverState>) {
  await a.wait(700);
  await a.mark("list");

  // 1. Move to Details button on focal recruitment row (off label) and click
  await a.move({ at: "details", x: 0.85, y: 0.78 });
  await a.wait(220);
  await a.click();
  await a.set({ selected: true, detailOpen: true });
  await a.mark("detail");
  await a.wait(900);

  // 2. Move to Save job button inside the opened detail card (off label) and click
  await a.move({ at: "save", x: 0.85, y: 0.78 });
  await a.wait(240);
  await a.click();
  await a.set({ saved: true, savedCount: 3 });
  await a.mark("save");

  // 3. Hold the saved payoff long enough to read cleanly
  await a.wait(2200);
  await a.mark("payoff");

  // 4. Clean reverse-stagger reset back to opening frame
  await a.set({ saved: false, savedCount: 2 });
  await a.wait(120);
  await a.set({ detailOpen: false, selected: false });
  await a.move(
    a.layout === "compact" ? { x: 250, y: 230 } : { x: 460, y: 310 }
  );
  await a.wait(300);
}

export function DiscoverAndTrack({
  theme = "light",
  play = "loop",
}: {
  theme?: "light" | "dark";
  play?: "loop" | "once" | "hover";
}) {
  return (
    <Stage
      width={1000}
      height={520}
      compact={{ below: 560, width: 358, height: 320 }}
      initial={initial}
      poster={POSTER}
      script={script}
      play={play}
      theme={theme}
      cursor={{
        at: { wide: { x: 460, y: 310 }, compact: { x: 250, y: 230 } },
        style: "arrow",
        ripple: true,
      }}
      className="look-examahead ea-discover"
    >
      {(s, _rect, layout) => {
        const isCompact = layout === "compact";

        return (
          <>
            <Window
              url="examahead.app/jobs"
              nav
              sidebar={
                isCompact ? undefined : (
                  <div className="ea-discover__sidebar">
                    <div className="ea-discover__brand">
                      <Compass size={15} strokeWidth={2} />
                      <Text>ExamAhead</Text>
                    </div>
                    <div className="ea-discover__nav-item" data-active="true">
                      <Layers size={14} />
                      <Text>Discover Jobs</Text>
                    </div>
                    <div className="ea-discover__nav-item">
                      <FileText size={14} />
                      <Text>Latest Updates</Text>
                    </div>
                    <div className="ea-discover__nav-item">
                      <Calendar size={14} />
                      <Text>Exam Calendar</Text>
                    </div>
                    <div className="ea-discover__nav-item">
                      <FolderCheck size={14} />
                      <Text>My Applications</Text>
                    </div>
                  </div>
                )
              }
              className="ea-discover__win"
              style={
                isCompact
                  ? { left: 16, top: 16, width: 372, height: 340 }
                  : { left: 24, top: 24, width: 780, height: 530 }
              }
            >
              <div className="ea-discover__body">
                <div className="ea-discover__head">
                  <Text className="ea-discover__title">Discover Jobs</Text>
                  <div className="ea-discover__saved-pill">
                    <Bookmark size={12} />
                    <Text>Saved:</Text>
                    <Count value={s.savedCount} />
                  </div>
                </div>

                <div className="ea-discover__list">
                  <div
                    className="ea-discover__row"
                    data-selected={s.selected || undefined}
                  >
                    <div className="ea-discover__row-main">
                      <Text className="ea-discover__row-title">
                        GPSC Class 1–2 Prelims (Demo)
                      </Text>
                      <div className="ea-discover__row-meta">
                        <Text>ADVT. 42/2026-27</Text>
                        <Text>Last date: 28 Jan</Text>
                      </div>
                    </div>
                    <div className="ea-discover__row-actions">
                      {!isCompact && (
                        <Badge tone="warning">Needs verification</Badge>
                      )}
                      <Button
                        data-target="details"
                        variant={s.selected ? "primary" : "secondary"}
                        size="small"
                      >
                        Details
                      </Button>
                    </div>
                  </div>

                  <div className="ea-discover__row">
                    <div className="ea-discover__row-main">
                      <Text className="ea-discover__row-title">
                        GSSSB Clerk (Demo)
                      </Text>
                      <div className="ea-discover__row-meta">
                        <Text>ADVT. 18/2026-27</Text>
                        <Text>Last date: 04 Feb</Text>
                      </div>
                    </div>
                    <div className="ea-discover__row-actions">
                      <Bar w={isCompact ? 48 : 64} h={22} r={6} tone={2} />
                    </div>
                  </div>

                  {(isCompact ? FILLER_ROWS.slice(0, 1) : FILLER_ROWS).map((row, idx) => (
                    <Row
                      key={idx}
                      pad={8}
                      title={<Bar w={row.titleW} h={10} tone={3} />}
                      subtitle={<Bar w={row.metaW} h={8} tone={2} />}
                    >
                      <Bar w={row.pillW} h={20} r={6} tone={2} />
                    </Row>
                  ))}
                </div>
              </div>
            </Window>

            {/* Satellite detail card — straddles right edge on wide, fits inside compact */}
            <div
              className="ea-discover__satellite"
              data-open={s.detailOpen ? "true" : "false"}
              style={
                isCompact
                  ? { left: 16, top: 72, width: 326 }
                  : { left: 610, top: 64, width: 366 }
              }
            >
              <div className="ea-discover__sat-head">
                <div>
                  <Text className="ea-discover__sat-title">
                    GPSC Class 1–2 Prelims (Demo)
                  </Text>
                  <div className="ea-discover__sat-ad">
                    ADVT. 42/2026-27 · Official source
                  </div>
                </div>
                <Badge tone="accent">Open</Badge>
              </div>

              <div className="ea-discover__sat-grid">
                <div>
                  <div className="ea-discover__sat-label">Last date</div>
                  <div className="ea-discover__sat-val">28 Jan 2027</div>
                </div>
                <div>
                  <div className="ea-discover__sat-label">Official source</div>
                  <div className="ea-discover__sat-val">gpsc-ojas.gujarat</div>
                </div>
              </div>

              <div className="ea-discover__sat-elig">
                <div className="ea-discover__sat-elig-title">
                  <AlertCircle size={14} />
                  <Text>Eligibility: Needs verification</Text>
                </div>
                <Text className="ea-discover__sat-elig-note">
                  Confirm category &amp; domicile against official PDF.
                </Text>
              </div>

              <div className="ea-discover__sat-foot">
                <Text className="ea-discover__demo-note">Sample demo notice</Text>
                <Button
                  data-target="save"
                  variant={s.saved ? "primary" : "secondary"}
                  size="small"
                  icon={<Bookmark size={14} />}
                >
                  {s.saved ? "Saved" : "Save job"}
                </Button>
              </div>
            </div>
          </>
        );
      }}
    </Stage>
  );
}
