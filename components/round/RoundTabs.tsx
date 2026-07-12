"use client";

import { Button } from "@/components/ui/Button";
import { useSettlementStore } from "@/store/useSettlementStore";

export function RoundTabs() {
  const { rounds, activeRoundId, addRound, removeRound, setActiveRound } = useSettlementStore();

  return (
    <div className="grid grid-cols-2 gap-2">
      {rounds.map((round) => (
        <div
          key={round.id}
          className={`grid min-w-0 grid-cols-[minmax(0,1fr)_36px] items-stretch border border-dashed ${
            activeRoundId === round.id
              ? "border-[color:var(--ink)] bg-[color:var(--ink)] text-[color:var(--paper)]"
              : "border-[color:var(--line)] bg-[rgba(255,255,255,.16)] text-[color:var(--ink)]"
          }`}
        >
          <button
            className="focus-ring min-w-0 px-2 py-2 text-left"
            onClick={() => setActiveRound(round.id)}
          >
            <span className="display-font block text-[10px] leading-none opacity-70">{round.name}</span>
            <span className="mt-1 block truncate text-xs font-black leading-tight">
              {round.storeName.trim() || "새 전표"}
            </span>
          </button>
          {rounds.length > 1 ? (
            <button
              className={`focus-ring border-l border-dashed px-0 text-lg ${
                activeRoundId === round.id
                  ? "border-[rgba(243,234,214,.28)] text-[color:var(--paper)]"
                  : "border-[color:var(--line)] text-[color:var(--stamp)]"
              }`}
              onClick={() => removeRound(round.id)}
              aria-label={`${round.name} 삭제`}
            >
              ×
            </button>
          ) : (
            <span
              className={`border-l border-dashed ${
                activeRoundId === round.id ? "border-[rgba(243,234,214,.28)]" : "border-[color:var(--line)]"
              }`}
              aria-hidden="true"
            />
          )}
        </div>
      ))}
      <Button variant="ghost" className="min-w-0 border-dashed px-2 text-xs" onClick={addRound}>
        + 차수 추가
      </Button>
    </div>
  );
}
