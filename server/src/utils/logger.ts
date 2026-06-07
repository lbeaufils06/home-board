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

function shouldLog(level: LogLevel): boolean {
  return levels[level] <= currentLevel;
}

function timestamp(): string {
  return new Date().toISOString();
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