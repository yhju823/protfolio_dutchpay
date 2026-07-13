import { describe, expect, it } from "vitest";
import { getTreasurerOptions } from "./treasurerOptions";

describe("treasurer options", () => {
  it("keeps the current treasurer visible when their name is empty", () => {
    const options = getTreasurerOptions(
      [
        { id: "a", name: "" },
        { id: "b", name: "영희" },
        { id: "c", name: "   " },
      ],
      "a",
    );

    expect(options).toEqual([
      { id: "b", name: "영희" },
      { id: "a", name: "" },
    ]);
  });

  it("still hides unnamed people who are not the current treasurer", () => {
    const options = getTreasurerOptions(
      [
        { id: "a", name: "민수" },
        { id: "b", name: "" },
      ],
      "a",
    );

    expect(options).toEqual([{ id: "a", name: "민수" }]);
  });
});
