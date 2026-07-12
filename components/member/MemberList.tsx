"use client";

import { Button } from "@/components/ui/Button";
import { NumberInput } from "@/components/ui/NumberInput";
import { Sheet } from "@/components/ui/Sheet";
import { TextInput } from "@/components/ui/TextInput";
import { useSettlementStore } from "@/store/useSettlementStore";

const weightOptions = [
  { label: "불참", value: 0 },
  { label: "조금", value: 0.5 },
  { label: "기본", value: 1 },
  { label: "많이", value: 1.5 },
];

export function MemberList() {
  const { rounds, activeRoundId, addMember, removeMember, updateMember } = useSettlementStore();
  const round = rounds.find((item) => item.id === activeRoundId) ?? rounds[0];
  const activeCount = round.members.filter((member) => member.weight > 0).length;

  return (
    <Sheet title={`people / ${activeCount}`}>
      <div className="space-y-3">
        {round.members.map((member) => (
          <div key={member.id} className="rounded-[var(--radius)] border border-dashed border-[color:var(--line)] bg-[rgba(255,255,255,.18)] p-3">
            <div className="mb-3 grid grid-cols-[minmax(0,1fr)_44px] gap-2">
              <TextInput
                value={member.name}
                placeholder="🧑 이름"
                onChange={(event) => updateMember(round.id, member.id, { name: event.target.value })}
              />
              <Button
                variant="danger"
                className="px-0 text-lg"
                onClick={() => removeMember(round.id, member.id)}
                aria-label="참석자 삭제"
              >
                ×
              </Button>
            </div>
            <div className="grid gap-3">
              <label>
                <span className="mb-2 block text-xs font-semibold text-[color:var(--ink-dim)]">먹은 정도</span>
                <div className="grid grid-cols-4 gap-1">
                  {weightOptions.map((option) => (
                    <button
                      key={option.value}
                      className={`focus-ring rounded-full border px-1 text-xs font-bold ${
                        member.weight === option.value
                          ? "border-[color:var(--ink)] bg-[color:var(--ink)] text-[color:var(--paper)]"
                          : "border-[color:var(--line)] text-[color:var(--ink-dim)]"
                      }`}
                      onClick={() => updateMember(round.id, member.id, { weight: option.value })}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </label>
              <NumberInput
                label="이 사람만 낼 금액"
                value={member.extra}
                suffix="원"
                placeholder="예: 안주, 택시비"
                onChange={(extra) => updateMember(round.id, member.id, { extra })}
              />
            </div>
          </div>
        ))}
        <Button variant="ghost" className="w-full border-dashed" onClick={() => addMember(round.id)}>
          + 참석자 칩 추가
        </Button>
      </div>
    </Sheet>
  );
}
