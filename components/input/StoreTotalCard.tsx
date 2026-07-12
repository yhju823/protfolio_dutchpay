"use client";

import { NumberInput } from "@/components/ui/NumberInput";
import { Sheet } from "@/components/ui/Sheet";
import { TextInput } from "@/components/ui/TextInput";
import { useSettlementStore } from "@/store/useSettlementStore";

export function StoreTotalCard() {
  const { rounds, activeRoundId, updateRound } = useSettlementStore();
  const round = rounds.find((item) => item.id === activeRoundId) ?? rounds[0];

  return (
    <Sheet title="store / amount">
      <div className="space-y-3">
        <label className="grid gap-2">
          <span className="text-xs font-semibold text-[color:var(--ink-dim)]">상호</span>
          <TextInput
            value={round.storeName}
            placeholder="예: 주랑해"
            onChange={(event) => updateRound(round.id, { storeName: event.target.value })}
          />
        </label>
        <div className="grid grid-cols-[minmax(0,1fr)_88px] gap-3">
          <NumberInput
            label="총 결제금액"
            value={round.total}
            suffix="원"
            onChange={(total) => updateRound(round.id, { total })}
          />
          <NumberInput
            label="팁"
            value={round.servicePct}
            suffix="%"
            onChange={(servicePct) => updateRound(round.id, { servicePct })}
          />
        </div>
      </div>
    </Sheet>
  );
}
