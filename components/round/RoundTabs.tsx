"use client";

import { Button } from "@/components/ui/Button";
import { useSettlementStore } from "@/store/useSettlementStore";

export function RoundTabs() {
  const { rounds, activeRoundId, addRound, removeRound, setActiveRound } = useSettlementStore();

  return (
    <div className="flex gap-2 overflow-x-auto pb-2">
      {rounds.map((round) => (
        <div key={round.id} className="flex shrink-0 gap-1">
          <button
            className={`focus-ring rounded-[var(--radius-card)] border border-[color:var(--ink)] px-3 text-xs font-black ${
              activeRoundId === round.id
                ? "bg-[color:var(--ink)] text-[color:var(--paper)]"
                : "bg-transparent text-[color:var(--ink)]"
            }`}
            onClick={() => setActiveRound(round.id)}
          >
            {round.name} {round.storeName ? round.storeName : ""}
          </button>
          {rounds.length > 1 ? (
            <button
              className="focus-ring rounded-[var(--radius-card)] px-3 text-[color:var(--stamp)]"
              onClick={() => removeRound(round.id)}
              aria-label={`${round.name} 삭제`}
            >
              ×
            </button>
          ) : null}
        </div>
      ))}
      <Button variant="ghost" className="shrink-0" onClick={addRound}>
        + STUB
      </Button>
    </div>
  );
}
