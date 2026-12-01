import { describe, it, expect } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("merges classes", () => {
    expect(cn("p-2", "p-4", "text-sm")).toContain("p-4");
  });
});
