import { detectProviderFromApiKey, providerSupportsAsr } from "../../../server/config/provider-detect.js";

export const BYOK_STORAGE_PREFIX = "koma-byok";
export const BYOK_CONFIG_VERSION = 1 as const;

export interface ByokConfig {
  version: 1;
  apiKey: string;
  provider: string;
  visionModel: string;
  baseUrl: string;
  model: string;
  asrProvider: string;
  asrModel: string;
  asrApiKey: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function byokStorageKey(accountId: string): string {
  return `${BYOK_STORAGE_PREFIX}:github:${accountId}`;
}

export function createEmptyByokConfig(): ByokConfig {
  return {
    version: BYOK_CONFIG_VERSION,
    apiKey: "",
    provider: "",
    visionModel: "",
    baseUrl: "",
    model: "",
    asrProvider: "",
    asrModel: "",
    asrApiKey: ""
  };
}

export function loadByokConfig(storage: StorageLike, accountId: string): ByokConfig {
  try {
    const raw = storage.getItem(byokStorageKey(accountId));
    if (!raw) return createEmptyByokConfig();
    return normalizeByokConfig(JSON.parse(raw) as unknown);
  } catch {
    return createEmptyByokConfig();
  }
}

export function saveByokConfig(storage: StorageLike, accountId: string, value: ByokConfig): boolean {
  try {
    storage.setItem(byokStorageKey(accountId), JSON.stringify(normalizeByokConfig(value)));
    return true;
  } catch {
    return false;
  }
}

export function clearByokConfig(storage: StorageLike, accountId: string): void {
  try {
    storage.removeItem(byokStorageKey(accountId));
  } catch {
    // Browser storage failures must not break the workspace.
  }
}

export function byokRequestPayload(config: ByokConfig): ByokConfig | undefined {
  const normalized = normalizeByokConfig(config);
  return normalized.apiKey ? normalized : undefined;
}

export function byokVisionConfigured(config: ByokConfig): boolean {
  return Boolean(config.apiKey && (config.provider || detectProviderFromApiKey(config.apiKey).provider));
}

export function resolveByokProvider(config: ByokConfig): string {
  return config.provider || detectProviderFromApiKey(config.apiKey).provider || "";
}

export function byokUsesOwnAsr(config: ByokConfig): boolean {
  return Boolean(config.asrProvider || providerSupportsAsr(resolveByokProvider(config)));
}

function normalizeByokConfig(value: unknown): ByokConfig {
  if (!isRecord(value) || value.version !== BYOK_CONFIG_VERSION) return createEmptyByokConfig();
  return {
    version: BYOK_CONFIG_VERSION,
    apiKey: clip(value.apiKey, 2048),
    provider: clip(value.provider, 64).toLowerCase(),
    visionModel: clip(value.visionModel, 300),
    baseUrl: clip(value.baseUrl, 1000),
    model: clip(value.model, 300),
    asrProvider: clip(value.asrProvider, 64).toLowerCase(),
    asrModel: clip(value.asrModel, 300),
    asrApiKey: clip(value.asrApiKey, 2048)
  };
}

function clip(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
