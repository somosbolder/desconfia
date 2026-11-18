import { renderHook } from "@testing-library/react";
import {
  dateRangeToQuery,
  isDateRangeValid,
  useFilterBarProps,
} from "./useFilterBarProps";

const TODAY = new Date(2026, 10, 18);

describe("dateRangeToQuery", () => {
  it("counts today in the last N days", () => {
    expect(dateRangeToQuery({ type: "7d" }, TODAY)).toEqual({
      from: "2026-11-12",
      to: "2026-11-18",
    });
    expect(dateRangeToQuery({ type: "30d" }, TODAY)).toEqual({
      from: "2026-10-20",
      to: "2026-11-18",
    });
    expect(dateRangeToQuery({ type: "90d" }, TODAY)).toEqual({
      from: "2026-08-21",
      to: "2026-11-18",
    });
  });

  it("passes a custom range through", () => {
    expect(
      dateRangeToQuery(
        { type: "custom", start: "2026-11-01", end: "2026-11-10" },
        TODAY,
      ),
    ).toEqual({ from: "2026-11-01", to: "2026-11-10" });
  });
});

describe("isDateRangeValid", () => {
  it("rejects an incomplete or inverted custom range", () => {
    expect(isDateRangeValid({ type: "custom", start: "", end: "" })).toBe(
      false,
    );
    expect(
      isDateRangeValid({
        type: "custom",
        start: "2026-11-10",
        end: "2026-11-01",
      }),
    ).toBe(false);
    expect(isDateRangeValid({ type: "7d" })).toBe(true);
  });
});

describe("useFilterBarProps", () => {
  it("maps the filter bar values to date ranges", () => {
    const setDateRange = jest.fn();
    const { result } = renderHook(() =>
      useFilterBarProps({ type: "30d" }, setDateRange),
    );

    expect(result.current.dateRange).toBe("last-30-days");
    result.current.onDateRangeChange("last-90-days");
    expect(setDateRange).toHaveBeenLastCalledWith({ type: "90d" });
    result.current.onDateRangeChange("custom");
    expect(setDateRange).toHaveBeenLastCalledWith({
      type: "custom",
      start: "",
      end: "",
    });
  });

  it("flags an inverted custom range", () => {
    const { result } = renderHook(() =>
      useFilterBarProps(
        { type: "custom", start: "2026-11-10", end: "2026-11-01" },
        jest.fn(),
      ),
    );
    expect(result.current.customRangeError).toMatch(/anterior ou igual/);
  });
});
