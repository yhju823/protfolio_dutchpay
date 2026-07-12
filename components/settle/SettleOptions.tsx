"use client";

import { Sheet } from "@/components/ui/Sheet";
import { TextInput } from "@/components/ui/TextInput";
import { useSettlementStore } from "@/store/useSettlementStore";

export function SettleOptions() {
  const { rounds, settings, setTreasurer, setAccount } = useSettlementStore();
  const members = rounds.flatMap((round) => round.members);
  const uniqueMembers = Array.from(new Map(members.map((member) => [member.id, member])).values());

  return (
    <Sheet title="transfer">
      <div className="grid gap-3">
        <label className="grid gap-2">
          <span className="text-xs font-semibold text-[color:var(--ink-dim)]">총무</span>
          <select
            className="focus-ring w-full border-0 border-b border-dashed border-[color:var(--line)] bg-transparent px-1 text-[color:var(--ink)]"
            value={settings.treasurerId ?? ""}
            onChange={(event) => setTreasurer(event.target.value || null)}
          >
            <option value="">지정 안 함</option>
            {uniqueMembers.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name || "이름 없음"}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2">
          <span className="text-xs font-semibold text-[color:var(--ink-dim)]">입금 계좌</span>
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
