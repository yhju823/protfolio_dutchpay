import { formatKRW } from "@/lib/format";
import type { SettlementResult, SettlementState } from "@/types/settlement";

export function createShareText(state: SettlementState, result: SettlementResult): string {
  const names = state.rounds.map((round) => round.storeName.trim()).filter(Boolean);
  const title = names.length > 0 ? names.join(" + ") : "모임";
  const account = state.settings.account.trim();
  const lines = [
    `🍺 ${title} 정산`,
    `총 ${formatKRW(result.grandTotal)} / ${result.perMember.length}명`,
    "─",
    ...result.perMember.map(
      (member) => `${member.name} ${formatKRW(member.finalAmount)}${member.isTreasurer ? " (총무)" : ""}`,
    ),
  ];

  if (account) {
    lines.push(`👉 ${account}`);
  }

  return lines.join("\n");
}
