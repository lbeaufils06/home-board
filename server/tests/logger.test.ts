import { afterEach, describe, expect, it, vi } from "vitest";
import { logger, setLoggerTimeZone } from "../src/utils/logger";

describe("logger timezone", () => {
  afterEach(() => {
    setLoggerTimeZone("Europe/Paris");
    vi.restoreAllMocks();
  });

  it("formate les logs dans le fuseau configuré", () => {
    const output: string[] = [];
    vi.spyOn(console, "error").mockImplementation((message) => {
      output.push(String(message));
    });

    setLoggerTimeZone("Asia/Tokyo");
    logger.error("test");

    expect(output[0]).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+09:00 ERROR test$/);
  });
});
