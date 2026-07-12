import { describe, expect, it } from "vitest";
import { calculateAll, calculateRound } from "./calculate";
import type { Round, Settings, SettlementState } from "@/types/settlement";

const settings = (treasurerId: string | null = "c", roundUnit: 0 | 10 | 1000 = 10): Settings => ({
  roundUnit,
  treasurerId,
  account: "",
});

const round = (patch: Partial<Round> = {}): Round => ({
  id: "r1",
  name: "1차",
  storeName: "테스트",
  total: 47000,
  servicePct: 0,
  members: [
    { id: "a", name: "A", weight: 1, extra: 0 },
    { id: "b", name: "B", weight: 1, extra: 0 },
    { id: "c", name: "C", weight: 1, extra: 0 },
  ],
  ...patch,
});

describe("settlement calculation", () => {
  it("keeps a 47,000 KRW split across 3 people exact with 10 KRW rounding", () => {
    const result = calculateRound(round(), settings("c", 10));

    expect(result.reduce((sum, member) => sum + member.finalAmount, 0)).toBe(47000);
    expect(result.find((member) => member.memberId === "c")?.isTreasurer).toBe(true);
  });

  it("applies weights", () => {
    const result = calculateRound(
      round({
        total: 40000,
        members: [
          { id: "a", name: "A", weight: 2, extra: 0 },
          { id: "b", name: "B", weight: 1, extra: 0 },
          { id: "c", name: "C", weight: 1, extra: 0 },
        ],
      }),
      settings("a", 0),
    );

    expect(result.find((member) => member.memberId === "a")?.finalAmount).toBe(20000);
    expect(result.find((member) => member.memberId === "b")?.finalAmount).toBe(10000);
    expect(result.find((member) => member.memberId === "c")?.finalAmount).toBe(10000);
  });

  it("adds member-specific extras", () => {
    const result = calculateRound(
      round({
        total: 40000,
        members: [
          { id: "a", name: "A", weight: 1, extra: 0 },
          { id: "b", name: "B", weight: 1, extra: 0 },
          { id: "c", name: "C", weight: 1, extra: 10000 },
        ],
      }),
      settings("a", 0),
    );

    expect(result.find((member) => member.memberId === "c")?.finalAmount).toBe(20000);
    expect(result.reduce((sum, member) => sum + member.finalAmount, 0)).toBe(40000);
  });

  it("applies service percentage", () => {
    const result = calculateRound(round({ total: 30000, servicePct: 10 }), settings("a", 0));

    expect(result.reduce((sum, member) => sum + member.finalAmount, 0)).toBe(33000);
  });

  it("reports rounded extra when there is no treasurer", () => {
    const state: SettlementState = {
      rounds: [round()],
      activeRoundId: "r1",
      settings: settings(null, 1000),
    };
    const result = calculateAll(state);

    expect(result.roundedExtra).toBeGreaterThan(0);
    expect(result.perMember.reduce((sum, member) => sum + member.finalAmount, 0)).toBeGreaterThan(
      result.grandTotal,
    );
  });

  it("combines multiple rounds by member", () => {
    const state: SettlementState = {
      rounds: [
        round({ id: "r1", total: 30000 }),
        round({
          id: "r2",
          total: 20000,
          members: [
            { id: "a", name: "A", weight: 1, extra: 0 },
            { id: "b", name: "B", weight: 1, extra: 0 },
          ],
        }),
      ],
      activeRoundId: "r1",
      settings: settings("a", 0),
    };
    const result = calculateAll(state);

    expect(result.grandTotal).toBe(50000);
    expect(result.perMember.find((member) => member.memberId === "a")?.finalAmount).toBe(20000);
    expect(result.perMember.find((member) => member.memberId === "b")?.finalAmount).toBe(20000);
    expect(result.perMember.find((member) => member.memberId === "c")?.finalAmount).toBe(10000);
    expect(result.rounds).toHaveLength(2);
  });

  it("returns per-round breakdown only for attended rounds and keeps member totals exact", () => {
    const state: SettlementState = {
      rounds: [
        round({ id: "r1", name: "1차", storeName: "주랑해", total: 30000 }),
        round({
          id: "r2",
          name: "2차",
          storeName: "할맥",
          total: 20000,
          members: [
            { id: "a", name: "A", weight: 1, extra: 0 },
            { id: "b", name: "B", weight: 1, extra: 0 },
            { id: "c", name: "C", weight: 0, extra: 0 },
          ],
        }),
      ],
      activeRoundId: "r1",
      settings: settings("a", 0),
    };

    const result = calculateAll(state);
    const a = result.perMember.find((member) => member.memberId === "a");
    const c = result.perMember.find((member) => member.memberId === "c");

    expect(a?.breakdown.map((share) => share.roundName)).toEqual(["주랑해", "할맥"]);
    expect(c?.breakdown.map((share) => share.roundName)).toEqual(["주랑해"]);
    result.perMember.forEach((member) => {
      expect(member.breakdown.reduce((sum, share) => sum + share.amount, 0)).toBe(member.finalAmount);
    });
    expect(result.perMember.reduce((sum, member) => sum + member.finalAmount, 0)).toBe(result.grandTotal);
  });

  it("handles one member, zero totals, and weight 0 participants", () => {
    const result = calculateRound(
      round({
        total: 0,
        members: [
          { id: "a", name: "A", weight: 1, extra: 0 },
          { id: "b", name: "B", weight: 0, extra: 0 },
        ],
      }),
      settings("a", 10),
    );

    expect(result).toHaveLength(1);
    expect(result[0].finalAmount).toBe(0);
  });

  it("rolls excess rounding adjustment to other members when treasurer share is too small", () => {
    const result = calculateRound(
      round({
        total: 104,
        members: [
          { id: "a", name: "A", weight: 100, extra: 0 },
          { id: "b", name: "B", weight: 100, extra: 0 },
          { id: "c", name: "C", weight: 1, extra: 0 },
        ],
      }),
      settings("c", 1000),
    );

    expect(result.find((member) => member.memberId === "c")?.finalAmount).toBe(0);
    expect(result.reduce((sum, member) => sum + member.finalAmount, 0)).toBe(104);
    expect(result.every((member) => member.finalAmount >= 0)).toBe(true);
  });
});
