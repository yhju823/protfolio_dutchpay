import type {
  MemberResult,
  Person,
  Round,
  Settings,
  SettlementResult,
  SettlementState,
} from "@/types/settlement";
import { ceilTo } from "./rounding";

function serviceTotal(round: Round): number {
  return Math.round(round.total * (1 + round.servicePct / 100));
}

function displayRoundName(round: Round): string {
  return round.storeName.trim() || round.name;
}

interface CalculationMember {
  id: string;
  name: string;
  extra: number;
}

function allocateCommon(total: number, members: CalculationMember[], treasurerId: string | null): Map<string, number> {
  const allocations = new Map<string, number>();

  if (members.length === 0 || total <= 0) {
    members.forEach((member) => allocations.set(member.id, 0));
    return allocations;
  }

  let allocated = 0;
  members.forEach((member) => {
    const share = Math.round(total / members.length);
    allocations.set(member.id, share);
    allocated += share;
  });

  const delta = total - allocated;
  if (delta !== 0) {
    const target = members.find((member) => member.id === treasurerId) ?? members[0];
    allocations.set(target.id, (allocations.get(target.id) ?? 0) + delta);
  }

  return allocations;
}

function subtractAdjustment(results: MemberResult[], treasurerId: string, adjustment: number): MemberResult[] {
  if (adjustment <= 0) return results;

  const adjusted = results.map((result) => ({ ...result }));
  const treasurer = adjusted.find((result) => result.memberId === treasurerId);
  let remaining = adjustment;

  if (treasurer) {
    const treasurerShare = Math.min(treasurer.finalAmount, remaining);
    treasurer.finalAmount -= treasurerShare;
    remaining -= treasurerShare;
  }

  if (remaining <= 0) return adjusted;

  const candidates = adjusted
    .filter((result) => result.memberId !== treasurerId)
    .sort((a, b) => b.finalAmount - a.finalAmount);

  for (const candidate of candidates) {
    if (remaining <= 0) break;
    const share = Math.min(candidate.finalAmount, remaining);
    candidate.finalAmount -= share;
    remaining -= share;
  }

  return adjusted;
}

export function calculateRound(round: Round, people: Person[], settings: Settings): MemberResult[] {
  const total = serviceTotal(round);
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const members = round.participants
    .filter((participant) => participant.present)
    .map((participant) => ({
      id: participant.personId,
      name: peopleById.get(participant.personId)?.name ?? "",
      extra: participant.extra,
    }));
  const extraSum = members.reduce((sum, member) => sum + Math.max(0, Math.round(member.extra)), 0);
  const commonTotal = Math.max(0, total - extraSum);
  const common = allocateCommon(commonTotal, members, settings.treasurerId);
  const rawResults = members.map((member) => ({
    memberId: member.id,
    name: member.name.trim() || "이름 없음",
    rawAmount: (common.get(member.id) ?? 0) + Math.max(0, Math.round(member.extra)),
    finalAmount: 0,
    isTreasurer: member.id === settings.treasurerId,
    breakdown: [],
  }));

  if (settings.roundUnit === 0) {
    return rawResults.map((result) => ({ ...result, finalAmount: result.rawAmount }));
  }

  const treasurer = rawResults.find((result) => result.isTreasurer);

  if (!treasurer) {
    return rawResults.map((result) => ({
      ...result,
      finalAmount: ceilTo(result.rawAmount, settings.roundUnit),
    }));
  }

  const roundedResults = rawResults.map((result) => ({
    ...result,
    finalAmount: result.isTreasurer ? result.rawAmount : ceilTo(result.rawAmount, settings.roundUnit),
  }));
  const receivedTotal = roundedResults.reduce((sum, result) => sum + result.finalAmount, 0);
  const extra = receivedTotal - total;

  return subtractAdjustment(roundedResults, treasurer.memberId, extra);
}

export function calculateAll(state: SettlementState): SettlementResult {
  const perMember = new Map<string, MemberResult>();
  const rounds: SettlementResult["rounds"] = [];
  let grandTotal = 0;
  let collectedTotal = 0;

  state.rounds.forEach((round) => {
    const total = serviceTotal(round);
    grandTotal += total;
    rounds.push({
      roundId: round.id,
      roundName: round.name,
      storeName: round.storeName,
      total,
    });

    calculateRound(round, state.people, state.settings).forEach((result) => {
      collectedTotal += result.finalAmount;
      const breakdown = {
        roundId: round.id,
        roundName: displayRoundName(round),
        amount: result.finalAmount,
      };
      const existing = perMember.get(result.memberId);
      if (existing) {
        existing.rawAmount += result.rawAmount;
        existing.finalAmount += result.finalAmount;
        existing.isTreasurer = existing.isTreasurer || result.isTreasurer;
        existing.breakdown.push(breakdown);
      } else {
        perMember.set(result.memberId, { ...result, breakdown: [breakdown] });
      }
    });
  });

  return {
    grandTotal,
    perMember: Array.from(perMember.values()).sort((a, b) => b.finalAmount - a.finalAmount),
    roundedExtra: Math.max(0, collectedTotal - grandTotal),
    shortfall: Math.max(0, grandTotal - collectedTotal),
    rounds,
  };
}
