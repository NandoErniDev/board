import { TEMPLATES, type TemplateDefinition } from "../lib/templates";
import type { Preview } from "../lib/scene";
import { Dialog } from "./Dialog";

export function TemplatePreview({ preview }: { preview: Preview }) {
  return (
    <svg
      viewBox={`0 0 ${preview.width} ${preview.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="presentation"
    >
      {preview.edges.map((edge, index) => (
        <line
          key={`edge-${index}`}
          x1={edge.x1}
          y1={edge.y1}
          x2={edge.x2}
          y2={edge.y2}
          stroke="#8a8f9c"
          strokeWidth={2}
          strokeDasharray={edge.dashed ? "4 4" : undefined}
        />
      ))}
      {preview.shapes.map((shape, index) => {
        if (shape.kind === "ellipse") {
          return (
            <ellipse
              key={`shape-${index}`}
              cx={shape.x + shape.w / 2}
              cy={shape.y + shape.h / 2}
              rx={shape.w / 2}
              ry={shape.h / 2}
              fill={shape.fill}
              stroke={shape.stroke}
              strokeWidth={2}
            />
          );
        }
        if (shape.kind === "diamond") {
          const points = [
            `${shape.x + shape.w / 2},${shape.y}`,
            `${shape.x + shape.w},${shape.y + shape.h / 2}`,
            `${shape.x + shape.w / 2},${shape.y + shape.h}`,
            `${shape.x},${shape.y + shape.h / 2}`,
          ].join(" ");
          return (
            <polygon
              key={`shape-${index}`}
              points={points}
              fill={shape.fill}
              stroke={shape.stroke}
              strokeWidth={2}
            />
          );
        }
        return (
          <rect
            key={`shape-${index}`}
            x={shape.x}
            y={shape.y}
            width={shape.w}
            height={shape.h}
            rx={6}
            fill={shape.fill}
            stroke={shape.stroke}
            strokeWidth={2}
          />
        );
      })}
    </svg>
  );
}

export function TemplateDialog({
  onSelect,
  onClose,
}: {
  onSelect: (template: TemplateDefinition) => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      title="Start from a template"
      description="Six starters for the diagrams people actually draw. Loading one replaces what is on the canvas."
      onClose={onClose}
    >
      <div className="template-grid">
        {TEMPLATES.map((template) => (
          <button
            key={template.id}
            type="button"
            className="template-card"
            onClick={() => onSelect(template)}
          >
            <span className="template-thumb" aria-hidden="true">
              <TemplatePreview preview={template.preview} />
            </span>
            <span className="template-copy">
              <span className="template-name">{template.name}</span>
              <span className="template-category">{template.category}</span>
              <span className="template-desc">{template.description}</span>
            </span>
          </button>
        ))}
      </div>
    </Dialog>
  );
}
