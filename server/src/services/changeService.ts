export type ChangeScope = "dashboard" | "settings";

export type ChangeVersions = {
  dashboard: number;
  settings: number;
};

const versions: ChangeVersions = {
  dashboard: 0,
  settings: 0,
};

export function getChangeVersions(): ChangeVersions {
  return { ...versions };
}

export function markChanged(scope: ChangeScope): void {
  versions[scope] += 1;
}
