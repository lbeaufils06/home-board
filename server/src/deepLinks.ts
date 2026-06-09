export const DEEP_LINK_DEVICES = ["android", "ios", "desktop"] as const;

export type LinkDeviceScope = (typeof DEEP_LINK_DEVICES)[number];

export type LinkDeepLink = {
  url: string;
  devices: LinkDeviceScope[];
};

const DEVICE_SET = new Set<string>(DEEP_LINK_DEVICES);
const DANGEROUS_PROTOCOLS = new Set(["javascript:", "data:", "vbscript:"]);

export function isLinkDeviceScope(value: unknown): value is LinkDeviceScope {
  return typeof value === "string" && DEVICE_SET.has(value);
}

export function isDeepLinkUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const protocol = new URL(value).protocol;
    return protocol !== "http:" &&
      protocol !== "https:" &&
      !DANGEROUS_PROTOCOLS.has(protocol);
  } catch {
    return false;
  }
}

export function normalizeDeepLinks(value: unknown): LinkDeepLink[] {
  if (!Array.isArray(value)) return [];

  const result: LinkDeepLink[] = [];
  const claimedDevices = new Set<LinkDeviceScope>();
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const candidate = entry as { url?: unknown; devices?: unknown };
    if (!isDeepLinkUrl(candidate.url) || !Array.isArray(candidate.devices)) continue;
    const devices = [...new Set(candidate.devices.filter(isLinkDeviceScope))]
      .filter((device) => !claimedDevices.has(device));
    if (!devices.length) continue;
    devices.forEach((device) => claimedDevices.add(device));
    result.push({ url: candidate.url.trim(), devices });
  }
  return result;
}
