import type { ReactNode } from "react";
import { MousePointer2 } from "lucide-react";
import { cn } from "@/utils/cn";
import type { SceneProps } from "./component-scenes";
import styles from "./workflow-scenes.module.scss";

/**
 * Drawn scenes for the skills that have no component to run, and for the two
 * components that can't run in a cover: every toast lands in one shared stack,
 * and a breadcrumb trail describes its links to search engines.
 *
 * What is drawn here is the finished picture. The stylesheet plays how it came
 * about, and leaves the picture alone while the scene is paused, off screen or
 * under reduced motion.
 */
function Scene({ playing, children }: { playing: boolean; children: ReactNode }) {
  return (
    <svg viewBox="0 0 320 180" className={cn("absolute inset-0 size-full", styles.scene, playing && styles.playing)}>
      {children}
    </svg>
  );
}

/** A line of text too small to read, drawn as a bar. */
const Bar = ({ x, y, width, className }: { x: number; y: number; width: number; className?: string }) => (
  <rect x={x} y={y} width={width} height={3.5} rx={1.75} className={cn("fill-white/20", className)} />
);

const Tick = ({ x, y, className }: { x: number; y: number; className: string }) => (
  <g className={className}>
    <circle cx={x} cy={y} r={8} className="fill-accent" />
    <path d={`M${x - 3.4} ${y + 0.2}l2.4 2.5 4.6-5`} fill="none" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="stroke-bg" />
  </g>
);

const LINKED_NOTES = [
  { title: "Website", x: 18, y: 22, link: "M108 72C94 72 98 43 84 43" },
  { title: "People", x: 18, y: 116, link: "M108 110C94 110 98 137 84 137" },
  { title: "Daily", x: 236, y: 22, link: "M212 72C226 72 222 43 236 43" },
  { title: "Profile", x: 236, y: 116, link: "M212 110C226 110 222 137 236 137" },
];

/** A decision is written down, and the notes it belongs to link up with it. */
export function VaultMemoryScene({ playing }: SceneProps) {
  return (
    <Scene playing={playing}>
      {LINKED_NOTES.map(({ title, x, y, link }, index) => (
        <g key={title}>
          <path d={link} pathLength={1} fill="none" strokeWidth={1.5} className={cn("stroke-accent", styles[`link${index}`])} />
          <rect x={x} y={y} width={66} height={42} rx={7} className="fill-white/[0.04] stroke-white/10" />
          <rect x={x} y={y} width={66} height={42} rx={7} className={cn("fill-accent/10 stroke-accent/70", styles[`note${index}`])} />
          <text x={x + 9} y={y + 17} className="fill-fg text-[9.5px] font-medium">
            {title}
          </text>
          <Bar x={x + 9} y={y + 25} width={46} />
          <Bar x={x + 9} y={y + 32} width={32} />
        </g>
      ))}
      <rect x={108} y={42} width={104} height={96} rx={9} className="fill-[#17171d] stroke-white/20" />
      <text x={120} y={63} className="fill-fg text-[12px] font-semibold">
        Decision
      </text>
      {[80, 62, 72].map((width, index) => (
        <Bar key={width} x={120} y={76 + index * 11} width={width} className={cn("fill-white/40", styles[`line${index}`])} />
      ))}
      <text x={120} y={122} className={cn("fill-accent font-mono text-[9.5px]", styles.wikilink)}>
        [[Website]]
      </text>
    </Scene>
  );
}

const COLUMNS = [
  { title: "Todo", x: 14, waiting: [92, 130] },
  { title: "In progress", x: 113, waiting: [] },
  { title: "In review", x: 212, waiting: [92] },
];

/** A ticket is picked up, worked on, and arrives in review with its checks passed. */
export function TicketToReviewScene({ playing }: SceneProps) {
  return (
    <Scene playing={playing}>
      {COLUMNS.map(({ title, x, waiting }) => (
        <g key={title}>
          <rect x={x} y={14} width={94} height={152} rx={9} className="fill-white/[0.03] stroke-white/[0.08]" />
          <circle cx={x + 13} cy={29} r={2.8} className="fill-accent/70" />
          <text x={x + 21} y={32.2} className="fill-muted text-[9.5px]">
            {title}
          </text>
          {waiting.map((y) => (
            <g key={y}>
              <rect x={x + 8} y={y} width={78} height={30} rx={6} className="fill-white/[0.04] stroke-white/[0.08]" />
              <Bar x={x + 16} y={y + 9} width={54} className="fill-white/15" />
              <Bar x={x + 16} y={y + 17} width={36} className="fill-white/15" />
            </g>
          ))}
        </g>
      ))}
      <g className={styles.ticket}>
        <rect x={22} y={42} width={78} height={44} rx={7} className="fill-[#1b1729] stroke-accent/80" />
        <Bar x={30} y={51} width={24} className="fill-accent" />
        <Bar x={30} y={60} width={56} className="fill-white/40" />
        <Bar x={30} y={67.5} width={40} className="fill-white/25" />
        <Bar x={30} y={76} width={62} className="fill-white/10" />
        <Bar x={30} y={76} width={62} className={cn("fill-accent", styles.progress)} />
        <Tick x={97} y={45} className={styles.passed} />
      </g>
    </Scene>
  );
}

const LONG_REPLY = [196, 184, 200, 138, 192, 202, 178, 198, 189, 114];
const REPORT = [
  {
    prefix: "╭─",
    parts: [
      { text: "ABC-124", className: "fill-accent" },
      { text: " · S", className: "fill-muted" },
    ],
  },
  {
    prefix: "│ ",
    label: "Status",
    parts: [
      { text: "● ", className: "fill-accent" },
      { text: "In Review", className: "fill-fg" },
    ],
  },
  {
    prefix: "│ ",
    label: "Checks",
    parts: [
      { text: "✓ ", className: "fill-accent" },
      { text: "build · ", className: "fill-fg" },
      { text: "✓ ", className: "fill-accent" },
      { text: "tests", className: "fill-fg" },
    ],
  },
  {
    prefix: "│ ",
    label: "Commit",
    parts: [
      { text: "a1b2c3d", className: "fill-fg" },
      { text: " → ", className: "fill-muted" },
      { text: "feat", className: "fill-fg" },
    ],
  },
  { prefix: "├─", parts: [{ text: "Next", className: "fill-muted" }] },
  {
    prefix: "╰─",
    parts: [
      { text: "★ ", className: "fill-accent" },
      { text: "ABC-125", className: "fill-accent" },
      { text: " (S)", className: "fill-muted" },
    ],
  },
];

/** A long reply becomes a terminal-styled report, and every line of it is checked. */
export function PrettyReportScene({ playing }: SceneProps) {
  return (
    <Scene playing={playing}>
      <rect x={22} y={12} width={276} height={156} rx={10} className="fill-[#0c0c10] stroke-white/15" />
      <rect x={22} y={12} width={276} height={22} rx={10} className="fill-white/[0.04]" />
      <rect x={22} y={24} width={276} height={10} className="fill-white/[0.04]" />
      <circle cx={36} cy={23} r={3.2} className="fill-[#ff5f57]" />
      <circle cx={47} cy={23} r={3.2} className="fill-[#febc2e]" />
      <circle cx={58} cy={23} r={3.2} className="fill-[#28c840]" />
      <text x={160} y={26.6} textAnchor="middle" className="fill-muted font-mono text-[8.5px]">
        pretty-report
      </text>
      <g className={styles.longReply}>
        {LONG_REPLY.map((width, index) => (
          <Bar key={width} x={38} y={46 + index * 11} width={width} className="fill-white/30" />
        ))}
        {/* Covers the lines, and gives way to one after another as they are written. */}
        <rect x={36} y={42} width={248} height={116} className={cn("fill-[#0c0c10]", styles.unwritten)} />
      </g>
      <rect x={32} y={40} width={256} height={18} rx={4} className={cn("fill-accent/15", styles.reading)} />
      <g className="font-mono text-[11px]">
        {REPORT.map(({ prefix, label, parts }, index) => (
          <g key={`${prefix}-${index}`} className={styles[`row${index}`]}>
            <text x={38} y={53.4 + index * 18} className="fill-muted">
              {prefix}
            </text>
            {label && (
              <text x={62} y={53.4 + index * 18} className="fill-muted">
                {label}
              </text>
            )}
            <text x={label ? 118 : 62} y={53.4 + index * 18}>
              {parts.map(({ text, className }) => (
                <tspan key={text} className={className}>
                  {text}
                </tspan>
              ))}
            </text>
            <g className={styles[`checked${index}`]}>
              <path
                d={`M268 ${49.2 + index * 18}l2.2 2.3 4.4-4.8`}
                fill="none"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-accent"
              />
            </g>
          </g>
        ))}
      </g>
    </Scene>
  );
}

/** You ask for something, and the skill you forgot about offers itself. */
export function SkillsReminderScene({ playing }: SceneProps) {
  return (
    <Scene playing={playing}>
      <rect x={140} y={18} width={162} height={34} rx={17} className="fill-[#1f1f23] stroke-white/[0.08]" />
      <text x={157} y={39.5} className={cn("fill-fg text-[12.5px]", styles.typed)}>
        Make this number roll
      </text>
      {/* Covers the words, and shrinks away as they are typed. */}
      <rect x={156} y={25} width={132} height={20} className={cn("fill-[#1f1f23]", styles.untyped)} />
      <g className={styles.offer}>
        <rect x={18} y={66} width={214} height={96} rx={12} className="fill-[#17171d] stroke-accent/50" />
        <text x={34} y={88} className="fill-muted text-[10.5px]">
          You have a skill for this. Use it?
        </text>
        <text x={34} y={111} className="fill-fg text-[16px] font-semibold">
          <tspan className="fill-muted">/</tspan>odometer
        </text>
        <g className={styles.yes}>
          <rect x={34} y={124} width={50} height={25} rx={12.5} className="fill-accent" />
          <text x={59} y={140.2} textAnchor="middle" className="fill-bg text-[10.5px] font-semibold">
            Yes
          </text>
        </g>
        <rect x={91} y={124} width={64} height={25} rx={12.5} className="fill-transparent stroke-white/15" />
        <text x={123} y={140.2} textAnchor="middle" className="fill-muted text-[10.5px]">
          Not now
        </text>
        <Tick x={214} y={84} className={styles.accepted} />
      </g>
      <g className={styles.cursor}>
        <MousePointer2 x={60} y={134} width={21} height={21} strokeWidth={1.5} className="fill-white text-black" />
      </g>
    </Scene>
  );
}

const TILES = [23, 71, 119].flatMap((y) => [21, 93, 165, 237].map((x) => ({ x, y })));
const FIRST = { x: 93, y: 23 };
const SECOND = { x: 165, y: 119 };
const isPair = ({ x, y }: { x: number; y: number }) =>
  [FIRST, SECOND].some((tile) => tile.x === x && tile.y === y);

const Tile = ({ x, y, chosen }: { x: number; y: number; chosen?: boolean }) => (
  <>
    <rect x={x} y={y} width={62} height={38} rx={7} className={chosen ? "fill-[#1b1729] stroke-accent/80" : "fill-white/[0.04] stroke-white/10"} />
    <rect x={x + 8} y={y + 8} width={10} height={10} rx={3} className={chosen ? "fill-accent" : "fill-white/20"} />
    <Bar x={x + 23} y={y + 11.2} width={29} className={chosen ? "fill-white/50" : undefined} />
    <Bar x={x + 8} y={y + 25.5} width={42} className={chosen ? "fill-white/25" : "fill-white/10"} />
  </>
);

/** All your skills on one page. Two that do the same job become one. */
export function SkillsMergerScene({ playing }: SceneProps) {
  return (
    <Scene playing={playing}>
      <g className={styles.others}>
        {TILES.filter((tile) => !isPair(tile)).map((tile) => (
          <Tile key={`${tile.x}-${tile.y}`} {...tile} />
        ))}
      </g>
      {[FIRST, SECOND].map(({ x, y }) => (
        <rect key={x} x={x} y={y} width={62} height={38} rx={7} strokeDasharray="3 3" className="fill-transparent stroke-white/15" />
      ))}
      <g className={styles.first}>
        <Tile {...FIRST} chosen />
      </g>
      <g className={styles.second}>
        <Tile {...SECOND} chosen />
      </g>
      <g className={styles.merged}>
        {/* In front of the page, and wide enough to cover the two tiles behind it. */}
        <rect x={83} y={52} width={154} height={76} rx={16} className="fill-accent/15" />
        <rect x={88} y={57} width={144} height={66} rx={11} className="fill-[#1b1729] stroke-accent" />
        <rect x={102} y={71} width={15} height={15} rx={4.5} className="fill-accent" />
        <text x={125} y={83.6} className="fill-fg text-[15px] font-semibold">
          <tspan className="fill-muted">/</tspan>toasts
        </text>
        <Bar x={102} y={97} width={116} className="fill-white/35" />
        <Bar x={102} y={106} width={78} className="fill-white/20" />
      </g>
    </Scene>
  );
}

const TOASTS = [
  { text: "Comment posted", styles: styles.toast0 },
  { text: "Invite sent", styles: styles.toast1 },
  { text: "File deleted", styles: styles.toast2 },
];

/** Three toasts arrive. Each one pushes the others back. */
export function ToastStackScene({ playing }: SceneProps) {
  return (
    <Scene playing={playing}>
      {TOASTS.map(({ text, styles: arrival }) => (
        <g key={text} className={arrival}>
          <rect x={48} y={82} width={224} height={50} rx={12} className="fill-[#1b1b21] stroke-white/20" />
          <Tick x={71} y={107} className="" />
          <text x={88} y={111.4} className="fill-fg text-[12.5px] font-medium">
            {text}
          </text>
          <rect x={214} y={95} width={46} height={24} rx={12} className="fill-white/10" />
          <text x={237} y={110.6} textAnchor="middle" className="fill-fg text-[10.5px]">
            Undo
          </text>
        </g>
      ))}
    </Scene>
  );
}

/** The middle of a long trail is folded away. One press brings it back. */
export function BreadcrumbTrailsScene({ playing }: SceneProps) {
  return (
    <Scene playing={playing}>
      <rect x={22} y={24} width={276} height={132} rx={11} className="fill-white/[0.03] stroke-white/10" />
      <g className="text-[12.5px]">
        <text x={38} y={54} className="fill-muted">
          Studio
        </text>
        <rect x={95} y={39} width={26} height={22} rx={6} className="fill-white/[0.08]" />
        <rect x={95} y={39} width={26} height={22} rx={6} className={cn("fill-accent/30 stroke-accent", styles.unfolded)} />
        <text x={108} y={52} textAnchor="middle" className="fill-fg font-semibold">
          …
        </text>
        <text x={137} y={54} className="fill-muted">
          Drawings
        </text>
        <text x={208} y={54} className="fill-fg font-medium">
          Ground floor
        </text>
        {[84, 126, 197].map((x) => (
          <path key={x} d={`M${x} 55l4-10`} strokeWidth={1.3} strokeLinecap="round" className="stroke-white/25" />
        ))}
      </g>
      <Bar x={38} y={82} width={220} />
      <Bar x={38} y={96} width={244} className="fill-white/10" />
      <Bar x={38} y={109} width={206} className="fill-white/10" />
      <Bar x={38} y={122} width={232} className="fill-white/10" />
      <g className={styles.menu}>
        <rect x={95} y={67} width={112} height={62} rx={9} className="fill-[#1b1b21] stroke-white/20" />
        <rect x={100} y={72} width={102} height={25} rx={6} className="fill-white/[0.07]" />
        <text x={109} y={88.8} className="fill-fg text-[12px]">
          Clients
        </text>
        <text x={109} y={114.5} className="fill-fg text-[12px]">
          Kyoto House
        </text>
      </g>
      <g className={styles.press}>
        <MousePointer2 x={106} y={49} width={21} height={21} strokeWidth={1.5} className="fill-white text-black" />
      </g>
    </Scene>
  );
}
