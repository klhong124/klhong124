"use client";

import type { ReactNode } from "react";
import { Caret, Collapse, Prompt, Roll, Stage, Window, type Act } from "./stageshow/kit";
import type { SceneProps } from "./component-scenes";
import "./holiday-mode-scene.css";

type Check = "wait" | "pass";

type Scene = {
  shown: number;
  pass: string;
  passN: number;
  checks: [Check, Check, Check];
  needs: boolean;
  prompt: boolean;
};

const CHECKS = ["tests", "types", "lint"] as const;

const PASSES = ["Architecture", "Security", "Code review", "Docs", "User flows", "Edge cases", "Laws"] as const;

const finished: Scene = {
  shown: 8,
  pass: "Laws",
  passN: 7,
  checks: ["pass", "pass", "pass"],
  needs: true,
  prompt: true,
};

const mark = (check: Check) => (check === "pass" ? "✓" : "○");

async function script(a: Act<Scene>) {
  const last = a.layout === "compact" ? 6 : 8;
  await a.wait(900);

  await a.set({ needs: false });
  await a.wait(180);
  for (let shown = last - 1; shown >= 0; shown -= 1) {
    await a.set({ shown });
    await a.wait(55);
  }
  await a.snap({
    checks: ["wait", "wait", "wait"],
    prompt: true,
    shown: 0,
    needs: false,
    pass: PASSES[0],
    passN: 1,
  });
  await a.wait(420);

  for (let shown = 1; shown <= last; shown += 1) {
    await a.set({ shown });
    await a.wait(140);
  }

  await a.wait(240);
  for (const [index, pass] of PASSES.slice(1).entries()) {
    await a.set({ pass, passN: index + 2 });
    await a.wait(320);
  }

  await a.wait(160);
  await a.set((s) => ({ checks: ["pass", s.checks[1], s.checks[2]] }));
  await a.wait(220);
  await a.set((s) => ({ checks: [s.checks[0], "pass", s.checks[2]] }));
  await a.wait(220);
  await a.set((s) => ({ checks: [s.checks[0], s.checks[1], "pass"] }));
  await a.wait(360);
  await a.set({ needs: true, shown: finished.shown, pass: finished.pass, passN: finished.passN });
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
    <div className="hm-line" data-tone={tone} data-cols={label ? "kv" : "inline"}>
      <span className="hm-prefix">{prefix}</span>
      {label ? <span className="hm-label">{label}</span> : null}
      <span className="hm-value">{children}</span>
    </div>
  );
}

function Checks({ scene, names }: { scene: Scene; names: readonly string[] }) {
  return (
    <>
      {names.map((name, i) => (
        <span key={name} className="hm-check">
          <span className="hm-mark" data-state={scene.checks[i]}>
            <Roll>{mark(scene.checks[i])}</Roll>
          </span>
          {name}
          {i < names.length - 1 ? <span className="hm-dot"> · </span> : null}
        </span>
      ))}
    </>
  );
}

function Report({ scene, compact }: { scene: Scene; compact: boolean }) {
  const rows = compact
    ? [
        <Line key="file" prefix="╭─" tone="ticket">
          HOLIDAY-REPORT.md
        </Line>,
        <Line key="branch" prefix="│" label="Branch">
          holiday-mode/2026-12-24
        </Line>,
        <Line key="pass" prefix="│" label="Pass">
          <Roll>{scene.pass}</Roll>
        </Line>,
        <Line key="checks" prefix="│" label="Checks">
          <Checks scene={scene} names={CHECKS.slice(0, 2)} />
        </Line>,
        <Line key="needs-h" prefix="├─" tone="next">
          Needs your call
        </Line>,
        <Line key="needs" prefix="╰─" tone="ticket">
          {scene.needs ? "Cookie copy · legal review" : <span className="hm-pending">…</span>}
        </Line>,
      ]
    : [
        <Line key="file" prefix="╭─" tone="ticket">
          HOLIDAY-REPORT.md
        </Line>,
        <Line key="gap" prefix="│" />,
        <Line key="branch" prefix="│" label="Branch">
          holiday-mode/2026-12-24
        </Line>,
        <Line key="pass" prefix="│" label="Pass">
          <Roll>{`${scene.pass} · ${scene.passN} of 7`}</Roll>
        </Line>,
        <Line key="checks" prefix="│" label="Checks">
          <Checks scene={scene} names={CHECKS} />
        </Line>,
        <Line key="fixed" prefix="│" label="Fixed">
          3 commits on the branch
        </Line>,
        <Line key="needs-h" prefix="├─" tone="next">
          Needs your call
        </Line>,
        <Line key="needs" prefix="╰─" tone="ticket">
          {scene.needs ? "Cookie copy · legal review" : <span className="hm-pending">…</span>}
        </Line>,
      ];

  return (
    <div className="hm-report">
      {rows.map((row, index) => (
        <Collapse key={row.key} open={scene.shown > index}>
          {row}
        </Collapse>
      ))}
    </div>
  );
}

/** An overnight holiday-mode session writes the return report on its own branch. */
export function HolidayModeScene({ playing }: SceneProps) {
  return (
    <div className="hm-scene">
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
              title="claude — holiday-mode"
              className="hm-window"
              body={{ className: "hm-body" }}
            >
              {!compact && <Prompt path="~/klhong124">holiday-mode</Prompt>}
              <Report scene={scene} compact={compact} />
              {scene.prompt && scene.needs && scene.shown > 0 ? (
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
