import {
  findSettings,
  type Settings,
  updateSettings,
} from "../repositories/settingsRepository";

export function getSettings(): Settings {
  return findSettings();
}

export function editSettings(settings: Settings): Settings {
  return updateSettings(settings);
}
