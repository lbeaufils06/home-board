import {
  findSettings,
  type Settings,
  updateSettings,
} from "../repositories/settingsRepository";
import { setLoggerTimeZone } from "../utils/logger";

export function getSettings(): Settings {
  const settings = findSettings();
  setLoggerTimeZone(settings.timeZone);
  return settings;
}

export function editSettings(settings: Settings): Settings {
  const saved = updateSettings(settings);
  setLoggerTimeZone(saved.timeZone);
  return saved;
}
