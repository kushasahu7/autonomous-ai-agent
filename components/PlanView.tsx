'use client';

import styled from 'styled-components';
import { ExecutionPlan, Task, TaskStatus } from '@/lib/types';

interface PlanViewProps {
  plan: ExecutionPlan | null;
}

const Container = styled.div`
  color: var(--foreground);
  overflow: scroll;

  max-height: 500px;
`;

const Goal = styled.div`
  margin-bottom: 0.75rem;
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.85);
`;

function statusColor(s: TaskStatus) {
  switch (s) {
    case 'succeeded':
      return '#22c55e';
    case 'failed':
      return '#ef4444';
    case 'running':
      return '#3b82f6';
    default:
      return '#94a3b8';
  }
}

function wrapText(text: string, maxCharsPerLine = 42, maxLines = 3) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let current = '';
  let idx = 0;

  while (idx < words.length) {
    const word = words[idx];
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxCharsPerLine) {
      current = next;
      idx += 1;
      continue;
    }

    if (current) {
      lines.push(current);
      current = '';
    } else {
      lines.push(word);
      idx += 1;
    }

    if (lines.length === maxLines) break;
  }

  if (lines.length < maxLines && current) {
    lines.push(current);
  }

  if (idx < words.length) {
    lines[lines.length - 1] = `${lines[lines.length - 1]}…`;
  }

  return lines;
}

function computeDepth(task: Task, byId: Record<string, Task>, memo: Record<string, number>): number {
  if (memo[task.id] !== undefined) return memo[task.id];
  if (!task.dependencies || task.dependencies.length === 0) return (memo[task.id] = 0);
  const d = 1 + Math.max(
    0,
    ...task.dependencies.map((id) => (byId[id] ? computeDepth(byId[id], byId, memo) : 0))
  );
  memo[task.id] = d;
  return d;
}

export function PlanView({ plan }: PlanViewProps) {
  if (!plan) return null;

  const tasks = plan.tasks;
  const byId: Record<string, Task> = Object.fromEntries(tasks.map((t) => [t.id, t]));
  const memo: Record<string, number> = {};
  const depths = tasks.map((t) => computeDepth(t, byId, memo));
  const maxDepth = Math.max(0, ...depths);

  const nodeWidth = 340;
  const nodeHeight = 56;
  const colGap = 80;
  const rowGap = 22;
  const padding = 16;

  const cols = maxDepth + 1;
  const width = padding * 2 + cols * nodeWidth + (cols - 1) * colGap;
  const height = padding * 2 + tasks.length * (nodeHeight + rowGap) - rowGap;

  const positions = tasks.map((t, i) => {
    const depth = computeDepth(t, byId, memo);
    const x = padding + depth * (nodeWidth + colGap);
    const y = padding + i * (nodeHeight + rowGap);
    return { id: t.id, x, y, depth };
  });
  const posById: Record<string, { x: number; y: number; depth: number }> = Object.fromEntries(
    positions.map((p) => [p.id, p])
  );

  return (
    <Container>
      <Goal>Goal: {plan.goal}</Goal>
      <svg width={width} height={height}>
        {/* Edges */}
        {tasks.flatMap((t) =>
          (t.dependencies || []).map((depId) => {
            const from = posById[depId];
            const to = posById[t.id];
            if (!from || !to) return null;
            const x1 = from.x + nodeWidth;
            const y1 = from.y + nodeHeight / 2;
            const x2 = to.x;
            const y2 = to.y + nodeHeight / 2;
            // Simple elbow path
            const midX = (x1 + x2) / 2;
            const d = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
            return <path key={`${depId}->${t.id}`} d={d} stroke="#94a3b8" fill="none" strokeWidth={1.5} />;
          })
        )}

        {/* Nodes */}
        {tasks.map((t, i) => {
          const p = positions[i];
          const fill = 'rgba(15,23,42,0.4)';
          const stroke = statusColor(t.status);
          const lines = wrapText(t.description);
          return (
            <g key={t.id} transform={`translate(${p.x}, ${p.y})`}>
              <rect width={nodeWidth} height={nodeHeight} rx={10} ry={10} fill={fill} stroke={stroke} strokeWidth={1.5} />
              <text x={16} y={22} fill="#e5e7eb" fontSize={12} fontWeight={600}>
                {lines.map((line, lineIndex) => (
                  <tspan key={lineIndex} x={16} dy={lineIndex === 0 ? 0 : 16}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      </svg>
    </Container>
  );
}
