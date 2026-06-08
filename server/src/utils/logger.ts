import { env } from "../config/env";

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
} as const;

type LogLevel = keyof typeof levels;

const currentLevel =
  levels[(env.logLevel as LogLevel) ?? "info"] ?? levels.info;
let currentTimeZone = "Europe/Paris";

function shouldLog(level: LogLevel): boolean {
  return levels[level] <= currentLevel;
}

function timestamp(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: currentTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    timeZoneName: "shortOffset",
  }).formatToParts(new Date());
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const rawOffset = value("timeZoneName").replace("GMT", "") || "+0";
  const match = rawOffset.match(/^([+-])(\d{1,2})(?::(\d{2}))?$/);
  const offset = match
    ? `${match[1]}${match[2].padStart(2, "0")}:${match[3] ?? "00"}`
    : "+00:00";
  return `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}:${value("second")}${offset}`;
}

export function setLoggerTimeZone(timeZone: string): void {
  currentTimeZone = timeZone;
}

export const logger = {
  error(message: string, error?: unknown) {
    if (!shouldLog("error")) return;

    console.error(
      `${timestamp()} ERROR ${message}`,
      error ?? "",
    );
  },

  warn(message: string) {
    if (!shouldLog("warn")) return;

    console.warn(
      `${timestamp()} WARN  ${message}`,
    );
  },

  info(message: string) {
    if (!shouldLog("info")) return;

    console.log(
      `${timestamp()} INFO  ${message}`,
    );
  },

  debug(message: string) {
    if (!shouldLog("debug")) return;

    console.debug(
      `${timestamp()} DEBUG ${message}`,
    );
  },
};
