"use client";

import { Sheet } from "@/components/ui/Sheet";
import { TextInput } from "@/components/ui/TextInput";
import { useSettlementStore } from "@/store/useSettlementStore";
import { getTreasurerOptions } from "./treasurerOptions";

export function SettleOptions() {
  const { people, settings, setTreasurer, setAccount } = useSettlementStore();
  const treasurerOptions = getTreasurerOptions(people, settings.treasurerId);
  const selectedTreasurerId = people.some((person) => person.id === settings.treasurerId)
    ? settings.treasurerId
    : "";

  return (
    <Sheet title="transfer">
      <div className="grid gap-3">
        <label className="grid gap-2">
          <span className="text-xs font-semibold text-[color:var(--ink-dim)]">
            총무
          </span>
          <select
            className="focus-ring w-full border-0 border-b border-dashed border-[color:var(--line)] bg-transparent px-1 text-[color:var(--ink)]"
            value={selectedTreasurerId ?? ""}
            onChange={(event) => setTreasurer(event.target.value || null)}
          >
            <option value="">지정 안 함</option>
            {treasurerOptions.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name.trim() || "이름 없음"}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2">
          <span className="text-xs font-semibold text-[color:var(--ink-dim)]">
            입금 계좌
          </span>
          <TextInput
            value={settings.account}
            placeholder="예: 카카오뱅크 3333-01-..."
            onChange={(event) => setAccount(event.target.value)}
          />
        </label>
      </div>
    </Sheet>
  );
}
