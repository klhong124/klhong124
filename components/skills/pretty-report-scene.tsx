"use client";

import type { ReactNode } from "react";
import { Caret, Collapse, Prompt, Roll, Stage, Window, type Act } from "./stageshow/kit";
import type { SceneProps } from "./component-scenes";
import "./pretty-report-scene.css";

type Check = "wait" | "pass";

type Scene = {
  shown: number;
  checks: [Check, Check, Check];
  next: boolean;
  prompt: boolean;
};

const CHECKS = ["build", "tests", "lint"] as const;

const finished: Scene = {
  shown: 8,
  checks: ["pass", "pass", "pass"],
  next: true,
  prompt: true,
};

const mark = (check: Check) => (check === "pass" ? "✓" : "○");

async function script(a: Act<Scene>) {
  const last = a.layout === "compact" ? 5 : 8;
  await a.wait(900);

  await a.set({ next: false });
  await a.wait(180);
  for (let shown = last - 1; shown >= 0; shown -= 1) {
    await a.set({ shown });
    await a.wait(55);
  }
  await a.snap({ checks: ["wait", "wait", "wait"], prompt: true, shown: 0, next: false });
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
  await a.set({ next: true, shown: finished.shown });
  await a.wait(2400);
}

function Line({
  prefix,
  label,
  children,
  tone,
}: {
  prefix: string;
  label?: string;
  children?: ReactNode;
  tone?: "ticket" | "next";
}) {
  return (
    <div className="pr-line" data-tone={tone} data-cols={label ? "kv" : "inline"}>
      <span className="pr-prefix">{prefix}</span>
      {label ? <span className="pr-label">{label}</span> : null}
      <span className="pr-value">{children}</span>
    </div>
  );
}

function Report({ scene, compact }: { scene: Scene; compact: boolean }) {
  const rows = compact
    ? [
        <Line key="ticket" prefix="╭─" tone="ticket">
          ABC-124 · S
        </Line>,
        <Line key="status" prefix="│" label="Status">
          <span className="pr-mark">●</span> In Review
        </Line>,
        <Line key="checks" prefix="│" label="Checks">
          {CHECKS.map((name, i) => (
            <span key={name} className="pr-check">
              <span className="pr-mark" data-state={scene.checks[i]}>
                <Roll>{mark(scene.checks[i])}</Roll>
              </span>
              {name}
              {i < CHECKS.length - 1 ? <span className="pr-dot"> · </span> : null}
            </span>
          ))}
        </Line>,
        <Line key="next-h" prefix="├─" tone="next">
          Next
        </Line>,
        <Line key="next" prefix="╰─" tone="ticket">
          {scene.next ? (
            <>
              <span className="pr-mark">★</span> ABC-125 (S)
            </>
          ) : (
            <span className="pr-pending">…</span>
          )}
        </Line>,
      ]
    : [
        <Line key="ticket" prefix="╭─" tone="ticket">
          ABC-124 · S
        </Line>,
        <Line key="gap" prefix="│" />,
        <Line key="status" prefix="│" label="Status">
          <span className="pr-mark">●</span> In Review
        </Line>,
        <Line key="result" prefix="│" label="Result">
          Each reply is one short report
        </Line>,
        <Line key="checks" prefix="│" label="Checks">
          {CHECKS.map((name, i) => (
            <span key={name} className="pr-check">
              <span className="pr-mark" data-state={scene.checks[i]}>
                <Roll>{mark(scene.checks[i])}</Roll>
              </span>
              {name}
              {i < CHECKS.length - 1 ? <span className="pr-dot"> · </span> : null}
            </span>
          ))}
        </Line>,
        <Line key="commit" prefix="│" label="Commit">
          a1b2c3d <span className="pr-arrow">→</span> feat/report
        </Line>,
        <Line key="next-h" prefix="├─" tone="next">
          Next
        </Line>,
        <Line key="next" prefix="╰─" tone="ticket">
          {scene.next ? (
            <>
              <span className="pr-mark">★</span> ABC-125 (S)
            </>
          ) : (
            <span className="pr-pending">…</span>
          )}
        </Line>,
      ];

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

/** A Claude-style terminal writes the pretty-report, checks resolve, and Next lands. */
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
