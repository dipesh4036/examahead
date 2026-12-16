import { Calendar, Clock, Lock } from "lucide-react";
import { Badge, Bar, Segmented, Stage, Text, Window, type Act } from "../kit";
import "./calendar.css";

type CalendarState = {
  view: "Month" | "Agenda";
  selectedEvent: boolean;
};

const initial: CalendarState = {
  view: "Month",
  selectedEvent: false,
};

const POSTER: CalendarState = {
  view: "Agenda",
  selectedEvent: true,
};

async function script(a: Act<CalendarState>) {
  await a.wait(700);
  await a.mark("overview");

  // 1. Switch to Agenda view
  await a.move("agenda");
  await a.wait(220);
  await a.click();
  await a.set({ view: "Agenda" });
  await a.mark("agenda");
  await a.wait(650);

  // 2. Select priority deadline event
  await a.move("event");
  await a.wait(220);
  await a.click();
  await a.set({ selectedEvent: true });
  await a.mark("event");

  // 3. Hold read-only official event payoff
  await a.wait(2200);
  await a.mark("payoff");

  // 4. Reset cleanly
  await a.set({ selectedEvent: false });
  await a.wait(120);
  await a.set({ view: "Month" });
  await a.move(
    a.layout === "compact" ? { x: 220, y: 180 } : { x: 340, y: 200 }
  );
  await a.wait(300);
}

export function CalendarDeadlines({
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
        at: { wide: { x: 340, y: 200 }, compact: { x: 220, y: 180 } },
        style: "arrow",
        ripple: true,
      }}
      className="look-examahead ea-cal"
    >
      {(s, _rect, layout) => {
        const isCompact = layout === "compact";

        return (
          <Window
            url="examahead.app/exams/calendar"
            className="ea-cal__win"
            style={
              isCompact
                ? { left: 16, top: 16, width: 368, height: 316 }
                : { left: 24, top: 24, width: 720, height: 350 }
            }
          >
            <div className="ea-cal__body">
              <div className="ea-cal__head">
                <Text className="ea-cal__title">Exam Calendar</Text>
                <Segmented
                  items={["Month", "Agenda"]}
                  value={s.view === "Month" ? 0 : 1}
                  targets={[undefined, "agenda"]}
                />
              </div>

              <div className="ea-cal__columns">
                <div className="ea-cal__panel">
                  <Text className="ea-cal__panel-label">
                    {s.view === "Agenda" ? "Agenda — Jan / Feb" : "Upcoming Deadlines"}
                  </Text>
                  <div
                    className="ea-cal__deadline-row"
                    data-target="event"
                    data-selected={s.selectedEvent || undefined}
                  >
                    <Text className="ea-cal__deadline-name">
                      GPSC Prelims Fee (Demo)
                    </Text>
                    <Text className="ea-cal__deadline-date">28 Jan</Text>
                  </div>
                  <div className="ea-cal__deadline-row">
                    <Text className="ea-cal__deadline-name">
                      GSSSB Clerk Last Date
                    </Text>
                    <Text className="ea-cal__deadline-date">04 Feb</Text>
                  </div>
                  {!isCompact && (
                    <div className="ea-cal__deadline-row">
                      <Bar w={120} h={10} tone={3} />
                      <Bar w={42} h={10} tone={2} />
                    </div>
                  )}
                </div>

                {!isCompact || s.selectedEvent ? (
                  <div
                    className="ea-cal__detail"
                    data-open={s.selectedEvent ? "true" : "false"}
                  >
                    <div className="ea-cal__head">
                      <Text className="ea-cal__detail-title">
                        GPSC Prelims — Fee Deadline
                      </Text>
                      <Badge tone="neutral" icon={<Lock size={12} />}>
                        Read-only
                      </Badge>
                    </div>
                    <div className="ea-cal__detail-meta">
                      <Clock size={12} />
                      <Text>28 Jan 2027 · 11:59 PM IST</Text>
                    </div>
                    <div className="ea-cal__detail-meta">
                      <Calendar size={12} />
                      <Text>Official source · Sample demo</Text>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </Window>
        );
      }}
    </Stage>
  );
}
