"use client";

import type { ReactNode } from "react";
import { Badge, Check, Collapse, Stage, Window, type Act } from "./stageshow/kit";
import type { SceneProps } from "./component-scenes";
import "./pretty-pr-scene.css";

type CheckState = "wait" | "pass";

type Scene = {
  shown: number;
  checks: [CheckState, CheckState, CheckState, CheckState];
};

const CHECKS = ["npm test", "lint", "typecheck", "build"] as const;

const finished: Scene = {
  shown: 5,
  checks: ["pass", "pass", "pass", "pass"],
};

async function script(a: Act<Scene>) {
  await a.wait(900);

  for (let shown = 4; shown >= 0; shown -= 1) {
    await a.set({ shown });
    await a.wait(55);
  }
  await a.snap({ checks: ["wait", "wait", "wait", "wait"], shown: 0 });
  await a.wait(420);

  for (let shown = 1; shown <= 5; shown += 1) {
    await a.set({ shown });
    await a.wait(160);
  }

  await a.wait(220);
  await a.set((s) => ({ checks: ["pass", s.checks[1], s.checks[2], s.checks[3]] }));
  await a.wait(200);
  await a.set((s) => ({ checks: [s.checks[0], "pass", s.checks[2], s.checks[3]] }));
  await a.wait(200);
  await a.set((s) => ({ checks: [s.checks[0], s.checks[1], "pass", s.checks[3]] }));
  await a.wait(200);
  await a.set((s) => ({ checks: [s.checks[0], s.checks[1], s.checks[2], "pass"] }));
  await a.wait(2400);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="pp-section">
      <h3 className="pp-heading">{title}</h3>
      {children}
    </section>
  );
}

function Shot({ kind }: { kind: "desktop" | "mobile" }) {
  return (
    <div className="pp-shot" data-kind={kind}>
      <span className="pp-shot-bar" />
      <span className="pp-shot-grid">
        <span />
        <span />
        {kind === "desktop" ? <span /> : null}
      </span>
    </div>
  );
}

function Body({ scene, compact }: { scene: Scene; compact: boolean }) {
  const rows = [
    <div key="title" className="pp-title-row">
      <span className="pp-title">Add live previews for two skills</span>
      <Badge tone="success">Open</Badge>
    </div>,
    <Section key="summary" title="Summary">
      {compact ? null : (
        <p className="pp-copy">Two new skills now have pages a reviewer can scan without leaving the pull request.</p>
      )}
    </Section>,
    <Section key="changed" title="What Changed">
      <ul className="pp-list">
        <li>Synced pretty-pr and create-ask-ai</li>
        {compact ? null : <li>Built stageshow covers for both skills</li>}
      </ul>
    </Section>,
    <Section key="preview" title="Visual Preview">
      <div className="pp-table">
        <div className="pp-table-head">
          <span>Desktop</span>
          <span>Mobile</span>
        </div>
        <div className="pp-table-body">
          <Shot kind="desktop" />
          <Shot kind="mobile" />
        </div>
      </div>
    </Section>,
    compact ? (
      <div key="test" className="pp-test-row">
        <span className="pp-heading">How to Test</span>
        <div className="pp-checks">
          {CHECKS.map((name, i) => (
            <span key={name} className="pp-check" data-state={scene.checks[i]}>
              <Check on={scene.checks[i] === "pass"} pending={scene.checks[i] === "wait"} size={12} />
              {name}
            </span>
          ))}
        </div>
      </div>
    ) : (
      <Section key="test" title="How to Test">
        <div className="pp-checks">
          {CHECKS.map((name, i) => (
            <span key={name} className="pp-check" data-state={scene.checks[i]}>
              <Check on={scene.checks[i] === "pass"} pending={scene.checks[i] === "wait"} size={14} />
              {name}
            </span>
          ))}
        </div>
      </Section>
    ),
  ];

  return (
    <div className="pp-body-inner">
      {rows.map((row, index) => (
        <Collapse key={row.key} open={scene.shown > index}>
          {row}
        </Collapse>
      ))}
    </div>
  );
}

/** A GitHub-style pull request writes its four sections, then the checks resolve. */
export function PrettyPrScene({ playing }: SceneProps) {
  return (
    <div className="pp-scene">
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
              url={compact ? "github.com/…/pull" : "github.com/klhong124/klhong124/pull"}
              urlShape="pill"
              className="pp-window"
              body={{ className: "pp-body" }}
            >
              <Body scene={scene} compact={compact} />
            </Window>
          );
        }}
      </Stage>
    </div>
  );
}
