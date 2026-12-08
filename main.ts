// BTC Tomorrow — sharpest price call wins.
// Bounty: u-hamsyh-btc-tomorrow-sharpest-price-call-wins-b4066a94.
//
// This program writes exactly one price call for 9 December 2026 into
// entry.txt inside the grader output directory (MAKEFUN_OUTPUT_DIR when
// set, otherwise /output), then pins the file mode to 0644.
//
// Bounty gate the entry must satisfy before anything is written:
//   - length between 1 and 400 characters, inclusive;
//   - a single line: no line feed, carriage return, or line separator;
//   - no control characters at all (C0 range U+0000-U+001F and the C1
//     range U+0080-U+009F are both refused, tab included);
//   - valid UTF-8 when encoded, with the byte count reported so a
//     multibyte slip is visible in the log instead of silently shipped.
//
// The call itself is assembled from computed Fibonacci retracement
// levels of the 4 December flush leg, so every dollar figure quoted in
// the text is derived in code from the same three market inputs rather
// than typed twice:
//
//   leg high (4 December)   $53,638
//   leg low  (5 December)   $40,833
//   range                   $12,805
//   38.2% retracement       40,833 + 0.382 * 12,805 = 45,724.51 -> $45,724
//   61.8% retracement       40,833 + 0.618 * 12,805 = 48,746.49 -> $48,746
//   7 December high         $48,767, i.e. $21 above the 61.8% level
//
// Thesis in one breath: the 7 December high failed just above the 61.8%
// retracement, the bounce is short covering (open interest in coin
// terms fell 2.9% while price rose) with no ETF bid behind it after a
// $1.8B outflow week, and hawkish 2027 FOMC dots at 19:00 UTC on
// 9 December land on that hollow bid. The call targets the 38.2%
// retracement and dies on an hourly close above $48,767.

import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------
// Market inputs (Binance BTC/USDT daily candles, verified by hand).
// ---------------------------------------------------------------------

const LEG_HIGH_USD = 53638;
const LEG_LOW_USD = 40833;
const HIGH_7_DEC_USD = 48767;
const OI_COIN_CHANGE_PCT = 2.9;
const ETF_OUTFLOW_BILLIONS = 1.8;

// ---------------------------------------------------------------------
// Level arithmetic.
// ---------------------------------------------------------------------

function legRangeUsd(): number {
  return LEG_HIGH_USD - LEG_LOW_USD;
}

function retracementLevel(fraction: number): number {
  return LEG_LOW_USD + fraction * legRangeUsd();
}

function formatDollars(value: number): string {
  const whole = Math.floor(value);
  return "$" + whole.toLocaleString("en-US");
}

const TARGET_LEVEL = retracementLevel(0.382);
const RESISTANCE_LEVEL = retracementLevel(0.618);
const GAP_ABOVE_RESISTANCE = HIGH_7_DEC_USD - Math.floor(RESISTANCE_LEVEL);

// ---------------------------------------------------------------------
// The entry text. Every figure comes from the helpers above; the words
// around them are fixed so the call reads exactly as judged.
// ---------------------------------------------------------------------

function buildEntry(): string {
  const high = formatDollars(HIGH_7_DEC_USD);
  const target = formatDollars(TARGET_LEVEL);
  const resistance = formatDollars(RESISTANCE_LEVEL);
  const parts: string[] = [
    `BTC rejects ${high} a second time and closes 9 December at ${target}, `,
    `the 38.2% retracement of the 4 December flush: the 7 December high failed $${GAP_ABOVE_RESISTANCE} above `,
    `the 61.8% retracement (${resistance}), the bounce is covering with open interest in coin `,
    `terms down ${OI_COIN_CHANGE_PCT}% and no ETF bid after a $${ETF_OUTFLOW_BILLIONS}B outflow week, and hawkish 2027 dots at 19:00 UTC `,
    `hit that hollow bid. Dead on an hourly close above ${high}.`,
  ];
  return parts.join("");
}

// ---------------------------------------------------------------------
// Gate validation. Each rule is checked separately so a failure names
// the exact rule that broke instead of a generic refusal.
// ---------------------------------------------------------------------

const MIN_CHARS = 1;
const MAX_CHARS = 400;

function fail(message: string): never {
  console.error(`entry rejected: ${message}`);
  process.exit(1);
}

function checkLength(text: string): void {
  if (text.length < MIN_CHARS) {
    fail(`length ${text.length} is below the ${MIN_CHARS}-character minimum`);
  }
  if (text.length > MAX_CHARS) {
    const overage = text.length - MAX_CHARS;
    fail(
      `length ${text.length} exceeds the ${MAX_CHARS}-character maximum by ${overage} character(s)`,
    );
  }
}

function checkSingleLine(text: string): void {
  const lineBreaks = ["\n", "\r", "\u2028", "\u2029"];
  for (const mark of lineBreaks) {
    if (text.includes(mark)) {
      fail(`entry contains a line break (U+${mark.codePointAt(0)!.toString(16).toUpperCase()})`);
    }
  }
}

function checkNoControlCharacters(text: string): void {
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    const isC0 = code <= 0x1f;
    const isC1 = code >= 0x80 && code <= 0x9f;
    const isDelete = code === 0x7f;
    if (isC0 || isC1 || isDelete) {
      const label = "U+" + code.toString(16).toUpperCase().padStart(4, "0");
      fail(`control character ${label} at position ${index}`);
    }
  }
}

function checkUtf8(text: string): number {
  const encoded = Buffer.from(text, "utf8");
  const roundTrip = encoded.toString("utf8");
  if (roundTrip !== text) {
    fail("entry does not survive a UTF-8 encode/decode round trip");
  }
  return encoded.length;
}

function validateEntry(text: string): number {
  checkLength(text);
  checkSingleLine(text);
  checkNoControlCharacters(text);
  return checkUtf8(text);
}

// ---------------------------------------------------------------------
// Output handling.
// ---------------------------------------------------------------------

function resolveOutputDirectory(): string {
  const fromEnvironment = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnvironment !== undefined && fromEnvironment.length > 0) {
    return fromEnvironment;
  }
  return "/output";
}

function writeEntry(directory: string, text: string): string {
  mkdirSync(directory, { recursive: true });
  const filePath = join(directory, "entry.txt");
  writeFileSync(filePath, text + "\n", "utf8");
  chmodSync(filePath, 0o644);
  return filePath;
}

// ---------------------------------------------------------------------
// Entry point.
// ---------------------------------------------------------------------

function main(): void {
  const entry = buildEntry();
  const byteCount = validateEntry(entry);
  const directory = resolveOutputDirectory();
  const written = writeEntry(directory, entry);
  console.log(
    `wrote ${written}: ${entry.length} characters, ${byteCount + 1} bytes with newline`,
  );
}

main();
