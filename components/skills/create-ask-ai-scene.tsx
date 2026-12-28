"use client";

import { Badge, Bubble, Card, Check, Collapse, Spinner, Stage, Stream, Thread, type Act } from "./stageshow/kit";
import type { SceneProps } from "./component-scenes";
import "./create-ask-ai-scene.css";

type Tool = "idle" | "search" | "read" | "done";

type Scene = {
  asked: boolean;
  tool: Tool;
  words: number;
  pills: boolean;
};

const QUESTION = "How does Ask AI stay safe?";
const REPLY =
  "Keys stay on the server. The model looks up wiki pages with read-only tools, then answers from those files.";
const COMPACT_REPLY = "Keys stay on the server. Wiki tools ground the answer.";
const REPLY_WORDS = REPLY.split(" ").length;
const COMPACT_REPLY_WORDS = COMPACT_REPLY.split(" ").length;
const PILLS = ["Where do the keys live?", "Which tools can it call?", "How many follow-ups show?"] as const;
const COMPACT_PILLS = ["Where do keys live?", "Which tools?", "How many pills?"] as const;

const finished: Scene = {
  asked: true,
  tool: "done",
  words: 99,
  pills: true,
};

async function script(a: Act<Scene>) {
  await a.wait(900);

  await a.set({ pills: false });
  await a.wait(160);
  await a.set({ words: 0 });
  await a.wait(140);
  await a.set({ tool: "idle" });
  await a.wait(140);
  await a.snap({ asked: false, tool: "idle", words: 0, pills: false });
  await a.wait(420);

  await a.set({ asked: true });
  await a.wait(380);
  await a.set({ tool: "search" });
  await a.wait(520);
  await a.set({ tool: "read" });
  await a.wait(520);
  await a.set({ tool: "done" });
  await a.wait(240);

  const lastWord = a.layout === "compact" ? COMPACT_REPLY_WORDS : REPLY_WORDS;
  for (let words = 1; words <= lastWord; words += 1) {
    await a.set({ words });
    await a.wait(55);
  }

  await a.wait(280);
  await a.set({ pills: true });
  await a.wait(2400);
}

function ToolRow({ tool, compact }: { tool: Tool; compact: boolean }) {
  const searchOn = tool === "search" || tool === "read" || tool === "done";
  const readOn = tool === "read" || tool === "done";
  const searchDone = tool === "read" || tool === "done";
  const readDone = tool === "done";

  return (
    <div className="aa-tools">
      <span className="aa-tool" data-on={searchOn || undefined}>
        {searchDone ? <Check on size={compact ? 11 : 13} /> : searchOn ? <Spinner size={compact ? 11 : 13} /> : null}
        wiki_search_files
      </span>
      <span className="aa-tool" data-on={readOn || undefined}>
        {readDone ? <Check on size={compact ? 11 : 13} /> : readOn ? <Spinner size={compact ? 11 : 13} /> : null}
        wiki_read_file
      </span>
      {compact ? null : <Badge tone="accent">read-only</Badge>}
    </div>
  );
}

function Panel({ scene, compact }: { scene: Scene; compact: boolean }) {
  return (
    <Card className="aa-card" pad={compact ? "small" : "medium"} gap={compact ? 8 : 10} lift>
      <header className="aa-head">
        <span className="aa-mark" />
        <span className="aa-name">Ask AI</span>
        <span className="aa-sub">{compact ? "wiki tools" : "keys stay on the server"}</span>
      </header>

      <div className="aa-log">
        <Collapse open={scene.asked} reveal="drop" from="below">
          <Thread app="chat" className="aa-thread">
            <Bubble from="me">{QUESTION}</Bubble>
          </Thread>
        </Collapse>

        <Collapse open={scene.tool !== "idle"}>
          <ToolRow tool={scene.tool} compact={compact} />
        </Collapse>

        <Collapse open={scene.words > 0} reveal="drop" from="below">
          <p className="aa-reply">
            <Stream text={compact ? COMPACT_REPLY : REPLY} count={scene.words} />
          </p>
        </Collapse>
      </div>

      <Collapse open={scene.pills} reveal="drop" from="below">
        <div className="aa-pills">
          {(compact ? COMPACT_PILLS : PILLS).map((pill) => (
            <span key={pill} className="aa-pill">
              {pill}
            </span>
          ))}
        </div>
      </Collapse>

      <div className="aa-composer">
        <span className="aa-field">Ask a follow-up</span>
        <span className="aa-send" />
      </div>
    </Card>
  );
}

/** An Ask AI card asks a question, looks the wiki up with read-only tools, then offers three follow-ups. */
export function CreateAskAiScene({ playing }: SceneProps) {
  return (
    <div className="aa-scene">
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
            <div className="aa-stage">
              <Panel scene={scene} compact={compact} />
            </div>
          );
        }}
      </Stage>
    </div>
  );
}
