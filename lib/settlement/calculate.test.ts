import { describe, expect, it } from "vitest";
import { calculateAll, calculateRound } from "./calculate";
import type { Person, Round, Settings, SettlementState } from "@/types/settlement";

const people: Person[] = [
  { id: "a", name: "A" },
  { id: "b", name: "B" },
  { id: "c", name: "C" },
];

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
  participants: people.map((person) => ({ personId: person.id, present: true, extra: 0 })),
  ...patch,
});

const state = (rounds: Round[], patch: Partial<SettlementState> = {}): SettlementState => ({
  people,
  rounds,
  activeRoundId: rounds[0].id,
  settings: settings("a", 0),
  ...patch,
});

describe("settlement calculation", () => {
  it("keeps a 47,000 KRW split across 3 people exact with 10 KRW rounding", () => {
    const result = calculateRound(round(), people, settings("c", 10));

    expect(result.reduce((sum, member) => sum + member.finalAmount, 0)).toBe(47000);
    expect(result.find((member) => member.memberId === "c")?.isTreasurer).toBe(true);
  });

  it("splits the common amount equally between present people", () => {
    const fourPeople = [...people, { id: "d", name: "D" }];
    const result = calculateRound(
      round({
        total: 40000,
        participants: fourPeople.map((person) => ({ personId: person.id, present: true, extra: 0 })),
      }),
      fourPeople,
      settings("a", 0),
    );

    expect(result.map((member) => member.finalAmount)).toEqual([10000, 10000, 10000, 10000]);
  });

  it("adds participant-specific extras", () => {
    const result = calculateRound(
      round({
        total: 40000,
        participants: [
          { personId: "a", present: true, extra: 0 },
          { personId: "b", present: true, extra: 0 },
          { personId: "c", present: true, extra: 10000 },
        ],
      }),
      people,
      settings("a", 0),
    );

    expect(result.find((member) => member.memberId === "c")?.finalAmount).toBe(20000);
    expect(result.reduce((sum, member) => sum + member.finalAmount, 0)).toBe(40000);
  });

  it("applies service percentage", () => {
    const result = calculateRound(round({ total: 30000, servicePct: 10 }), people, settings("a", 0));

    expect(result.reduce((sum, member) => sum + member.finalAmount, 0)).toBe(33000);
  });

  it("reports rounded extra when there is no treasurer", () => {
    const result = calculateAll(
      state([round()], { settings: settings(null, 1000) }),
    );

    expect(result.roundedExtra).toBeGreaterThan(0);
    expect(result.perMember.reduce((sum, member) => sum + member.finalAmount, 0)).toBeGreaterThan(
      result.grandTotal,
    );
  });

  it("excludes absent people from a round", () => {
    const result = calculateRound(
      round({
        total: 20000,
        participants: [
          { personId: "a", present: true, extra: 0 },
          { personId: "b", present: true, extra: 0 },
          { personId: "c", present: false, extra: 0 },
        ],
      }),
      people,
      settings("a", 0),
    );

    expect(result.map((member) => member.memberId)).toEqual(["a", "b"]);
    expect(result.map((member) => member.finalAmount)).toEqual([10000, 10000]);
  });

  it("combines the same person across attended rounds by personId", () => {
    const result = calculateAll(
      state([
        round({ id: "r1", name: "1차", storeName: "주랑해", total: 30000 }),
        round({
          id: "r2",
          name: "2차",
          storeName: "할맥",
          total: 20000,
          participants: [
            { personId: "a", present: true, extra: 0 },
            { personId: "b", present: true, extra: 0 },
            { personId: "c", present: false, extra: 0 },
          ],
        }),
      ]),
    );
    const a = result.perMember.find((member) => member.memberId === "a");
    const c = result.perMember.find((member) => member.memberId === "c");

    expect(result.perMember).toHaveLength(3);
    expect(a?.breakdown.map((share) => share.roundName)).toEqual(["주랑해", "할맥"]);
    expect(c?.breakdown.map((share) => share.roundName)).toEqual(["주랑해"]);
    result.perMember.forEach((member) => {
      expect(member.breakdown.reduce((sum, share) => sum + share.amount, 0)).toBe(member.finalAmount);
    });
    expect(result.perMember.reduce((sum, member) => sum + member.finalAmount, 0)).toBe(result.grandTotal);
  });

  it("uses the current shared-list name in results", () => {
    const renamedPeople = people.map((person) =>
      person.id === "a" ? { ...person, name: "민수" } : person,
    );
    const result = calculateAll(state([round()], { people: renamedPeople }));

    expect(result.perMember.find((member) => member.memberId === "a")?.name).toBe("민수");
  });

  it("handles zero totals and rounds with no attendees", () => {
    const result = calculateRound(
      round({
        total: 0,
        participants: people.map((person) => ({ personId: person.id, present: false, extra: 0 })),
      }),
      people,
      settings("a", 10),
    );

    expect(result).toEqual([]);
  });

  it("reports a shortfall when a paid round has no attendees", () => {
    const result = calculateAll(
      state([
        round({ id: "r1", total: 30000 }),
        round({
          id: "r2",
          total: 20000,
          participants: people.map((person) => ({ personId: person.id, present: false, extra: 0 })),
        }),
      ]),
    );

    expect(result.shortfall).toBe(20000);
    expect(result.roundedExtra).toBe(0);
  });

  it("rolls excess rounding adjustment to other people when treasurer share is too small", () => {
    const result = calculateRound(round({ total: 104 }), people, settings("c", 1000));

    expect(result.find((member) => member.memberId === "c")?.finalAmount).toBe(0);
    expect(result.reduce((sum, member) => sum + member.finalAmount, 0)).toBe(104);
    expect(result.every((member) => member.finalAmount >= 0)).toBe(true);
  });
});
