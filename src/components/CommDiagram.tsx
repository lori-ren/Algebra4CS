import { useId } from "react";
import { InlineMarkdown } from "./InlineMarkdown";
import "./CommDiagram.scss";

export type DiagramTone = "default" | "accent" | "green" | "amber" | "sky" | "rose";

export interface DiagramNode {
  id: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  label: string;
  /** Optional second line rendered cleanly underneath `label` */
  sublabel?: string;
  tone?: DiagramTone;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  tone?: DiagramTone;
  dashed?: boolean;
  /** Offset midpoint perpendicular to the edge to bend or separate labels */
  curve?: number;
  /** Extra label offset [dx, dy] from edge midpoint */
  labelOffset?: [number, number];
  /** Override label box width in SVG user units */
  labelWidth?: number;
  /** Bidirectional arrow */
  bidirectional?: boolean;
  /** Hide arrowhead (e.g. undirected Hasse / lattice edges) */
  noArrow?: boolean;
}

export interface CommDiagramProps {
  width?: number;
  height?: number;
  ariaLabel: string;
  caption?: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

const DEFAULT_W = 92;
const DEFAULT_H = 38;

/** Trim a ray from box center (cx, cy) toward (tx, ty) to exit the rectangle perimeter cleanly. */
function clipToRect(
  cx: number,
  cy: number,
  w: number,
  h: number,
  tx: number,
  ty: number,
  pad = 4
): [number, number] {
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return [cx, cy];
  const hw = w / 2 + pad;
  const hh = h / 2 + pad;
  const sx = dx !== 0 ? hw / Math.abs(dx) : Number.POSITIVE_INFINITY;
  const sy = dy !== 0 ? hh / Math.abs(dy) : Number.POSITIVE_INFINITY;
  const t = Math.min(sx, sy);
  return [cx + dx * t, cy + dy * t];
}

const TONE_COLOR: Record<DiagramTone, string> = {
  default: "var(--text-muted)",
  accent: "var(--accent)",
  green: "var(--green)",
  amber: "var(--amber)",
  sky: "var(--sky)",
  rose: "var(--rose)",
};

/**
 * Declarative vector SVG commutative & algebraic structure diagram with KaTeX labels via foreignObject.
 * Replaces fragile ASCII art blocks across textbook prose and interactive labs.
 */
export function CommDiagram({
  width = 520,
  height = 200,
  ariaLabel,
  caption,
  nodes,
  edges,
}: CommDiagramProps) {
  const uid = useId().replace(/:/g, "");
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const tones: DiagramTone[] = ["default", "accent", "green", "amber", "sky", "rose"];

  return (
    <figure className="comm-diagram">
      <svg
        className="comm-diagram__svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          {tones.map((t) => (
            <marker
              key={t}
              id={`cd-arr-${uid}-${t}`}
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill={TONE_COLOR[t]} />
            </marker>
          ))}
        </defs>

        {edges.map((edge, idx) => {
          const src = nodeMap.get(edge.from);
          const dst = nodeMap.get(edge.to);
          if (!src || !dst) return null;

          const sw = src.w ?? DEFAULT_W;
          const sh = src.h ?? DEFAULT_H;
          const dw = dst.w ?? DEFAULT_W;
          const dh = dst.h ?? DEFAULT_H;
          const tone: DiagramTone = edge.tone ?? "default";
          const curve = edge.curve ?? 0;

          const mx = (src.x + dst.x) / 2;
          const my = (src.y + dst.y) / 2;
          const dx = dst.x - src.x;
          const dy = dst.y - src.y;
          const len = Math.hypot(dx, dy) || 1;
          // Perpendicular unit vector
          const nx = -dy / len;
          const ny = dx / len;
          const cpx = mx + nx * curve;
          const cpy = my + ny * curve;

          const [x1, y1] = clipToRect(src.x, src.y, sw, sh, cpx, cpy, 3);
          const [x2, y2] = clipToRect(dst.x, dst.y, dw, dh, cpx, cpy, edge.noArrow ? 3 : 6);

          const pathD =
            curve === 0
              ? `M ${x1} ${y1} L ${x2} ${y2}`
              : `M ${x1} ${y1} Q ${cpx} ${cpy} ${x2} ${y2}`;

          // Label anchor at quadratic Bezier t = 0.5
          const lx = 0.25 * x1 + 0.5 * cpx + 0.25 * x2 + (edge.labelOffset?.[0] ?? 0);
          const ly = 0.25 * y1 + 0.5 * cpy + 0.25 * y2 + (edge.labelOffset?.[1] ?? 0);
          const lw = edge.labelWidth ?? 130;
          const lh = 26;

          const edgeClasses = [
            "comm-diagram__edge",
            tone !== "default" ? `comm-diagram__edge--${tone}` : "",
            edge.dashed ? "comm-diagram__edge--dashed" : "",
          ]
            .filter(Boolean)
            .join(" ");

          const markerUrl = `url(#cd-arr-${uid}-${tone})`;

          return (
            <g key={`${edge.from}-${edge.to}-${idx}`}>
              <path
                className={edgeClasses}
                d={pathD}
                markerEnd={edge.noArrow ? undefined : markerUrl}
                markerStart={edge.bidirectional && !edge.noArrow ? markerUrl : undefined}
              />
              {edge.label && (
                <foreignObject x={lx - lw / 2} y={ly - lh / 2} width={lw} height={lh}>
                  <div className="comm-diagram__node-label">
                    <span
                      className={`comm-diagram__edge-label ${
                        tone !== "default" ? `comm-diagram__edge-label--${tone}` : ""
                      }`}
                    >
                      <InlineMarkdown text={edge.label} />
                    </span>
                  </div>
                </foreignObject>
              )}
            </g>
          );
        })}

        {nodes.map((node) => {
          const w = node.w ?? DEFAULT_W;
          const h = node.h ?? DEFAULT_H;
          const tone = node.tone ?? "default";
          return (
            <g key={node.id}>
              <rect
                className={`comm-diagram__node-box ${
                  tone !== "default" ? `comm-diagram__node-box--${tone}` : ""
                }`}
                x={node.x - w / 2}
                y={node.y - h / 2}
                width={w}
                height={h}
                rx={8}
              />
              <foreignObject x={node.x - w / 2} y={node.y - h / 2} width={w} height={h}>
                <div className="comm-diagram__node-label">
                  <span>
                    <InlineMarkdown text={node.label} />
                  </span>
                  {node.sublabel && (
                    <span className="comm-diagram__node-sublabel">
                      <InlineMarkdown text={node.sublabel} />
                    </span>
                  )}
                </div>
              </foreignObject>
            </g>
          );
        })}
      </svg>
      {caption && (
        <figcaption className="comm-diagram__caption">
          <InlineMarkdown text={caption} />
        </figcaption>
      )}
    </figure>
  );
}
