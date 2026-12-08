// BTC Tomorrow: Sharpest Price Call Wins — entry writer for the make.fun
// bounty u-hamsyh-btc-tomorrow-sharpest-price-call-wins-b4066a94.
// Writes one two-sentence BTC call for 9 December 2026 to entry.txt in the
// output directory (MAKEFUN_OUTPUT_DIR, else /output), mode 0644. The call
// is assembled from computed retracement levels, then validated against the
// bounty gate (1-400 characters, single line, no control characters) before
// anything is written.
//
// Call thesis (short): the 7 December high at $48,767 failed $21 above the
// 61.8% retracement of the 4 December flush, the bounce off the 5 December
// low is short covering rather than spot demand, and the 19:00 UTC FOMC
// dot plot for 2027 hits that hollow bid. Target is the 38.2% retracement.
// Invalidation is an hourly close above $48,767.
//
// Verified market arithmetic (Binance BTC/USDT daily candles):
//   4 December leg: high $53,638 down to the 5 December low $40,833.
//   Range = 53,638 - 40,833 = 12,805.
//   38.2% retracement = 40,833 + 0.382 * 12,805 = 45,724.51, quoted $45,724.
//   61.8% retracement = 40,833 + 0.618 * 12,805 = 48,746.49, quoted $48,746.
//   7 December high $48,767 sits 48,767 - 48,746 = $21 above that level.
//   Positioning on 7 December: open interest in coin terms down 2.9% while
//   price rose (covering, not fresh longs); US spot BTC ETFs lost $1.8B in
//   the week to 4 December, so no ETF bid underwrites the bounce.
//   Catalyst: FOMC decision and 2027 dot plot at 19:00 UTC on 9 December,
//   with a 25bp hike to 4.00-4.25% already priced and officials expected to
//   pencil in higher 2027 rates.

import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LEG_HIGH = 53638;
const LEG_LOW = 40833;
const HIGH_7_DEC = 48767;

function retracement(fraction: number): number {
  return LEG_LOW + fraction * (LEG_HIGH - LEG_LOW);
}

function dollars(value: number): string {
  return "$" + Math.floor(value).toLocaleString("en-US");
}

const TARGET_382 = retracement(0.382);
const LEVEL_618 = retracement(0.618);
const GAP_ABOVE_618 = HIGH_7_DEC - Math.floor(LEVEL_618);

const ENTRY =
  `BTC rejects ${dollars(HIGH_7_DEC)} a second time and closes 9 December at ${dollars(TARGET_382)}, ` +
  `the 38.2% retracement of the 4 December flush: the 7 December high failed $${GAP_ABOVE_618} above ` +
  `the 61.8% retracement (${dollars(LEVEL_618)}), the bounce is covering with open interest in coin ` +
  `terms down 2.9% and no ETF bid after a $1.8B outflow week, and hawkish 2027 dots at 19:00 UTC ` +
  `hit that hollow bid. Dead on an hourly close above ${dollars(HIGH_7_DEC)}.`;

function outputDirectory(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.length > 0) return fromEnv;
  return "/output";
}

function validateEntry(text: string): void {
  if (text.length < 1 || text.length > 400) {
    console.error(`entry length ${text.length} outside the 1-400 character gate`);
    process.exit(1);
  }
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) {
      console.error(
        `entry contains control character U+${code.toString(16).toUpperCase().padStart(4, "0")}`,
      );
      process.exit(1);
    }
  }
}

function main(): void {
  validateEntry(ENTRY);
  if (!ENTRY.includes("Dead on an hourly close above")) {
    console.error("entry is missing its exact invalidation condition");
    process.exit(1);
  }
  if (GAP_ABOVE_618 !== 21) {
    console.error(`confluence gap drifted: expected $21, computed $${GAP_ABOVE_618}`);
    process.exit(1);
  }
  const dir = outputDirectory();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  writeFileSync(target, ENTRY + "\n", "utf8");
  chmodSync(target, 0o644);
}

main();
