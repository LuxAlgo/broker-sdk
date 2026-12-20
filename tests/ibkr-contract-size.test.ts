import { describe, expect, it } from "vitest";
import { parseFlexStatement } from "../src/adapters/ibkr-flex.js";

const trade = (attributes: string) =>
  parseFlexStatement(
    `<FlexQueryResponse><FlexStatement accountId="U_TEST"><Trade symbol="TEST" buySell="BUY" quantity="1" tradePrice="10" ${attributes} /></FlexStatement></FlexQueryResponse>`,
  ).trades[0];

describe("IBKR Flex trade asset class and contract size", () => {
  it.each([
    ["STK", "1", "equity", 1],
    ["OPT", "100", "option", 100],
    ["FOP", "50", "option", 50],
    ["FUT", "2", "futures", 2],
    ["FUT", "0.5", "futures", 0.5],
  ])("reads %s with multiplier %s", (category, size, assetClass, multiplier) =>
    expect(trade(`assetCategory="${category}" multiplier="${size}"`)).toMatchObject({ assetClass, multiplier }),
  );

  it.each([
    ["absent", ""],
    ["empty", 'assetCategory="" multiplier=""'],
    ["unreadable", 'assetCategory="NEW" multiplier="n/a"'],
    ["zero", 'multiplier="0"'],
  ])("omits both when %s", (_case, attributes) => {
    expect(trade(attributes)).not.toHaveProperty("assetClass");
    expect(trade(attributes)).not.toHaveProperty("multiplier");
  });
});
