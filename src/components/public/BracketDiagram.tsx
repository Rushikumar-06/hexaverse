'use client';

import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowDown, Route } from 'lucide-react';
import { cn } from 'cn';
import { chipClass } from '@/components/fest/Poster';

export type BracketEdge = { from: string; to: string; side: 1 | 2; take: 'winner' | 'loser'; skipsColumn: boolean; houseId?: string };
const HousePath = createContext('');

export function BracketHouseRow({ houseId, port, children }: { houseId?: string; port: string; children: ReactNode }) {
  const selected = useContext(HousePath);
  const highlighted = !!selected && selected === houseId;
  return (
    <div data-bracket-port={port} data-house-path={highlighted || undefined}
      className={cn('flex min-h-11 items-center gap-2 border-t border-white/8 px-3 py-2', highlighted && 'bg-gold/15 shadow-[inset_3px_0_0_var(--gold)]')}>
      {children}
      {highlighted && <><Route aria-hidden className="size-4 shrink-0 text-gold" /><span className="sr-only">On selected house path</span></>}
    </div>
  );
}

export function BracketDiagram({ label, columns, edges, houses, selectedHouse, finalId, children }: {
  label: string; columns: number; edges: BracketEdge[]; houses: { id: string; name: string }[];
  selectedHouse?: string; finalId?: string; children: ReactNode;
}) {
  const id = useId();
  const [picked, setPicked] = useState<string>();
  const selected = houses.find((house) => house.id === (picked ?? selectedHouse))?.id ?? '';
  const diagram = useRef<HTMLDivElement>(null);
  const lines = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const board = diagram.current;
    const svg = lines.current;
    if (!board || !svg || !edges.length) return;
    const desktop = matchMedia('(min-width: 48rem)');
    const ports = new Map(
      Array.from(board.querySelectorAll<HTMLElement>('[data-bracket-port]'), (el) => [el.dataset.bracketPort, el]),
    );
    const paths = svg.querySelectorAll<SVGPathElement>('path[data-connector]');
    const draw = () => {
      const bounds = board.getBoundingClientRect();
      if (!bounds.width) return;
      const horizontal = desktop.matches;
      const connections = edges.flatMap(({ from, to, side, take, skipsColumn }, index) => {
        const source = ports.get(from)?.getBoundingClientRect();
        const target = ports.get(`${to}:${side}`)?.getBoundingClientRect();
        if (!source || !target) return [];
        return [{
          index, take, skipsColumn, startX: source.right - bounds.left,
          startY: source.top - bounds.top + source.height / 2,
          endX: (horizontal ? target.left : target.right) - bounds.left,
          endY: target.top - bounds.top + target.height / 2,
        }];
      });
      if (!horizontal) connections.sort((a, b) => a.startY - b.startY || b.endY - a.endY);
      const laneEnds: number[] = [];
      for (const { index, take, skipsColumn, startX, startY, endX, endY } of connections) {
        if (!horizontal) {
          // Give overlapping routes different tracks in the right-hand gutter.
          const available = laneEnds.findIndex((lastY) => lastY < startY);
          const track = available < 0 ? laneEnds.length : available;
          laneEnds[track] = endY;
          const turn = startX + 9 + track * 6;
          paths[index].setAttribute('d', `M ${startX} ${startY} H ${turn} V ${endY} L ${endX} ${endY}`);
          continue;
        }
        const lane = take === 'winner' ? 12 : 23;
        const turn = startX + lane;
        const path = skipsColumn
          ? `M ${startX} ${startY} H ${turn} V ${lane} H ${endX - lane} V ${endY} L ${endX} ${endY}`
          : `M ${startX} ${startY} H ${turn} V ${endY} L ${endX} ${endY}`;
        paths[index].setAttribute('d', path);
      }
    };
    const observer = new ResizeObserver(draw);
    observer.observe(board);
    for (const port of ports.values()) observer.observe(port);
    desktop.addEventListener('change', draw);
    draw();
    return () => {
      observer.disconnect();
      desktop.removeEventListener('change', draw);
    };
  }, [edges]);

  const sizing = {
    '--bracket-columns': columns,
    '--bracket-width': `${columns * 12 + (columns - 1) * 3 + 2}rem`,
  } as CSSProperties;
  return (
    <>
      {(houses.length > 0 || finalId) && (
        <div className="mb-4 flex flex-wrap items-end gap-3">
          {houses.length > 0 && (
            <label className="grid min-w-0 max-w-full gap-1.5 text-sm font-bold">
              <span>Highlight a house path</span>
              <select value={selected} onChange={(event) => setPicked(event.target.value)}
                className="h-11 min-w-0 rounded-md border border-white/15 bg-raised px-3 text-base font-normal text-white">
                <option value="">All houses</option>
                {houses.map((house) => <option key={house.id} value={house.id}>{house.name}</option>)}
              </select>
            </label>
          )}
          {finalId && <a href={`#${finalId}`} className={`${chipClass(false)} md:hidden`}>Jump to Final <ArrowDown aria-hidden className="size-4 text-gold" /></a>}
        </div>
      )}
      <div role="region" aria-label={label} tabIndex={columns > 1 ? 0 : undefined} className="min-w-0 overflow-x-auto rounded-lg bg-ground ring-1 ring-white/10 focus-visible:outline-2 focus-visible:outline-gold">
        <div ref={diagram} style={sizing} className="relative grid gap-5 py-4 pr-10 pl-4 md:min-w-[var(--bracket-width)] md:grid-cols-[repeat(var(--bracket-columns),minmax(0,1fr))] md:grid-rows-[auto_1fr] md:gap-x-12 md:gap-y-3 md:px-4 md:pt-9">
          <svg ref={lines} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
            <defs>
              {(['winner', 'loser'] as const).map((take) => (
                <marker key={take} id={`${id}-${take}`} markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" viewBox="0 0 8 8">
                  <path d="M 0 0 L 8 4 L 0 8 Z" className={take === 'winner' ? 'fill-gold' : 'fill-muted'} />
                </marker>
              ))}
            </defs>
            {edges.map((edge) => (
              <path
                key={`${edge.to}:${edge.side}`} data-connector fill="none"
                strokeWidth={selected && edge.houseId === selected ? 4 : 2}
                opacity={!selected || edge.houseId === selected ? 1 : 0.3}
                className={edge.take === 'winner' ? 'stroke-gold' : 'stroke-muted'}
                strokeDasharray={edge.take === 'loser' ? '5 4' : undefined}
                markerEnd={`url(#${id}-${edge.take})`}
              />
            ))}
          </svg>
          <HousePath.Provider value={selected}>{children}</HousePath.Provider>
        </div>
      </div>
    </>
  );
}
