import React from 'react';

function normalizeStr(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function highlightText(text: string, query: string): React.ReactNode {
  if (!text) return text;
  const tokens = query
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .map(normalizeStr);

  if (tokens.length === 0) return text;

  const normText = normalizeStr(text);
  const ranges: [number, number][] = [];

  for (const token of tokens) {
    let idx = normText.indexOf(token);
    while (idx !== -1) {
      ranges.push([idx, idx + token.length]);
      idx = normText.indexOf(token, idx + token.length);
    }
  }

  if (ranges.length === 0) return text;

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [ranges[0]];
  for (let i = 1; i < ranges.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = ranges[i];
    if (curr[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push(curr);
    }
  }

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  merged.forEach(([start, end], i) => {
    if (start > cursor) {
      nodes.push(text.slice(cursor, start));
    }
    nodes.push(
      <mark
        key={i}
        className="bg-[#00C2FF]/25 text-[#00C2FF] font-bold px-0.5 rounded-sm"
      >
        {text.slice(start, end)}
      </mark>
    );
    cursor = end;
  });
  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return <>{nodes}</>;
}
