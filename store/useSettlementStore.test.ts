import { describe, expect, it } from "vitest";
import { migratePersistedState } from "./useSettlementStore";

describe("settlement store migration", () => {
  it("migrates legacy round members into a shared people list and mirrored participants", () => {
    const migrated = migratePersistedState({
      activeRoundId: "r2",
      settings: { roundUnit: 1000, treasurerId: "a", account: "테스트 계좌" },
      rounds: [
        {
          id: "r1",
          name: "첫째",
          storeName: "주랑해",
          total: 30000,
          servicePct: 0,
          members: [
            { id: "a", name: "민수", weight: 1, extra: 1200.4 },
            { id: "b", name: "영희", weight: 1, extra: -100 },
          ],
        },
        {
          id: "r2",
          name: "둘째",
          storeName: "할맥",
          total: 20000,
          servicePct: 0,
          members: [
            { id: "a", name: "다른 이름은 무시", weight: 1, extra: 0 },
            { id: "c", name: "철수", weight: 1, extra: 0 },
          ],
        },
      ],
    });

    expect(migrated.people).toEqual([
      { id: "a", name: "민수" },
      { id: "b", name: "영희" },
      { id: "c", name: "철수" },
    ]);
    expect(migrated.rounds[0].participants).toEqual([
      { personId: "a", present: true, extra: 1200 },
      { personId: "b", present: true, extra: 0 },
      { personId: "c", present: false, extra: 0 },
    ]);
    expect(migrated.rounds[1].participants).toEqual([
      { personId: "a", present: true, extra: 0 },
      { personId: "b", present: false, extra: 0 },
      { personId: "c", present: true, extra: 0 },
    ]);
    expect(migrated.activeRoundId).toBe("r2");
    expect(migrated.settings).toEqual({
      roundUnit: 10,
      treasurerId: "a",
      account: "테스트 계좌",
    });
  });

  it("repairs modern participant lists so every person appears exactly once per round", () => {
    const migrated = migratePersistedState({
      people: [
        { id: "a", name: "민수" },
        { id: "b", name: "영희" },
      ],
      activeRoundId: "r1",
      rounds: [
        {
          id: "r1",
          storeName: "",
          total: 10000,
          servicePct: 0,
          participants: [
            { personId: "a", present: false, extra: 500 },
            { personId: "a", present: true, extra: 900 },
          ],
        },
      ],
      settings: { treasurerId: null, account: "" },
    });

    expect(migrated.rounds[0].participants).toEqual([
      { personId: "a", present: false, extra: 500 },
      { personId: "b", present: true, extra: 0 },
    ]);
  });

  it("falls back to a safe initial state for unknown data", () => {
    const migrated = migratePersistedState({ broken: true });

    expect(migrated.people.map((person) => person.name)).toEqual(["민수", "영희", "철수"]);
    expect(migrated.rounds).toHaveLength(1);
    expect(migrated.rounds[0].participants).toHaveLength(3);
  });
});
