import { BadRequestException } from "@nestjs/common";
import {
  resolvePeriod,
  todayIn,
} from "../../../src/modules/dashboard/dashboard-period";

// 2026-11-18 at 01:30 UTC is still 2026-11-17 in Brasília.
const now = new Date("2026-11-18T01:30:00Z");

describe("resolvePeriod", () => {
  it("takes today in Brasília time, not in UTC", () => {
    expect(todayIn(now)).toBe("2026-11-17");
  });

  it("defaults to the last 30 days up to today, both inclusive", () => {
    expect(resolvePeriod({}, now)).toEqual({
      from: "2026-10-19",
      to: "2026-11-17",
    });
  });

  it("counts the 30 days back from the given to", () => {
    expect(resolvePeriod({ to: "2026-03-01" }, now)).toEqual({
      from: "2026-01-31",
      to: "2026-03-01",
    });
  });

  it("keeps today as to when only from is given", () => {
    expect(resolvePeriod({ from: "2026-01-01" }, now)).toEqual({
      from: "2026-01-01",
      to: "2026-11-17",
    });
  });

  it("accepts a single day", () => {
    expect(
      resolvePeriod({ from: "2026-11-10", to: "2026-11-10" }, now),
    ).toEqual({ from: "2026-11-10", to: "2026-11-10" });
  });

  it("refuses a date that does not exist", () => {
    expect(() => resolvePeriod({ from: "2026-02-30" }, now)).toThrow(
      BadRequestException,
    );
  });

  it("refuses from after to", () => {
    expect(() =>
      resolvePeriod({ from: "2026-11-10", to: "2026-11-09" }, now),
    ).toThrow(BadRequestException);
  });
});
