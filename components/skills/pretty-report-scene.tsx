"use client";

import type { ReactNode } from "react";
import { Caret, Collapse, Prompt, Roll, Stage, Window, type Act } from "./stageshow/kit";
import type { SceneProps } from "./component-scenes";
import "./pretty-report-scene.css";

type Check = "wait" | "pass";

type Scene = {
  shown: number;
  /** Tasks done in the session, out of TASKS. */
  done: number;
  checks: [Check, Check, Check];
  next: boolean;
  prompt: boolean;
};

const CHECKS = ["build", "tests", "lint"] as const;
const TASKS = 3;

const finished: Scene = {
  shown: 7,
  done: 2,
  checks: ["pass", "pass", "pass"],
  next: true,
  prompt: true,
};

const mark = (check: Check) => (check === "pass" ? "✅" : "⚪");

async function script(a: Act<Scene>) {
  const last = a.layout === "compact" ? 5 : 7;
  await a.wait(900);

  await a.set({ next: false });
  await a.wait(180);
  for (let shown = last - 1; shown >= 0; shown -= 1) {
    await a.set({ shown });
    await a.wait(55);
  }
  await a.snap({ checks: ["wait", "wait", "wait"], prompt: true, shown: 0, done: 1, next: false });
  await a.wait(420);

  for (let shown = 1; shown <= last; shown += 1) {
    await a.set({ shown });
    await a.wait(140);
  }

  await a.wait(280);
  await a.set((s) => ({ checks: ["pass", s.checks[1], s.checks[2]] }));
  await a.wait(220);
  await a.set((s) => ({ checks: [s.checks[0], "pass", s.checks[2]] }));
  await a.wait(220);
  await a.set((s) => ({ checks: [s.checks[0], s.checks[1], "pass"] }));
  await a.wait(360);
  await a.set({ done: finished.done });
  await a.wait(420);
  await a.set({ next: true, shown: finished.shown });
  await a.wait(2400);
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="pr-item">
      <span className="pr-label">{label}:</span> {children}
    </div>
  );
}

/** Ten blocks and a percentage, rounded down as the skill says. */
function Progress({ done }: { done: number }) {
  const percent = Math.floor((done / TASKS) * 100);
  const full = Math.floor(percent / 10);
  return (
    <div>
      <span className="pr-bar">
        {"█".repeat(full)}
        <span className="pr-rest">{"░".repeat(10 - full)}</span>
      </span>{" "}
      <span className="pr-label">{percent}%</span> · {done} done · {TASKS - done} pending
    </div>
  );
}

function Report({ scene, compact }: { scene: Scene; compact: boolean }) {
  const rows = [
    <div key="ticket">
      <span className="pr-link pr-label">ABC-124</span> · S
    </div>,
    <Progress key="progress" done={scene.done} />,
    <Item key="result" label="Result">
      Each reply is one short report
    </Item>,
    <Item key="checks" label="Checks">
      {CHECKS.map((name, i) => (
        <span key={name}>
          <span className="pr-mark">
            <Roll>{mark(scene.checks[i])}</Roll>
          </span>{" "}
          {name}
          {i < CHECKS.length - 1 ? " · " : null}
        </span>
      ))}
    </Item>,
    compact ? null : (
      <Item key="commit" label="Commit">
        <span className="pr-code">a1b2c3d</span> → <span className="pr-code">feat/report</span>
      </Item>
    ),
    compact ? null : (
      <Item key="blockers" label="Blockers">
        None
      </Item>
    ),
    <Item key="next" label="Next">
      {scene.next ? (
        <>
          ⭐ <span className="pr-link">ABC-125</span> (S)
        </>
      ) : (
        "…"
      )}
    </Item>,
  ].filter((row) => row !== null);

  return (
    <div className="pr-report">
      {rows.map((row, index) => (
        <Collapse key={row.key} open={scene.shown > index}>
          {row}
        </Collapse>
      ))}
    </div>
  );
}

/** A Claude-style terminal writes the pretty-report, checks resolve, the bar fills, and Next lands. */
export function PrettyReportScene({ playing }: SceneProps) {
  return (
    <div className="pr-scene">
      <Stage<Scene>
        width={640}
        height={360}
        compact={{ below: 480, width: 358, height: 201 }}
        theme="dark"
        accent="#a78bfa"
        fill
        initial={finished}
        poster={finished}
        play="loop"
        script={playing ? script : undefined}
      >
        {(scene, _rect, layout) => {
          const compact = layout === "compact";
          return (
            <Window
              chrome="terminal"
              title="claude — pretty-report"
              className="pr-window"
              body={{ className: "pr-body" }}
            >
              {!compact && (
                <Prompt path="~/klhong124">
                  pretty-report
                </Prompt>
              )}
              <Report scene={scene} compact={compact} />
              {scene.prompt && scene.next && scene.shown > 0 ? (
                <Prompt path="~/klhong124">
                  <Caret />
                </Prompt>
              ) : null}
            </Window>
          );
        }}
      </Stage>
    </div>
  );
}
