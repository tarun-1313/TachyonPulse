const PRIVATE_IPV4_REGEX =
  /^(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})$/;

const LOCALHOST_HOSTS = new Set(["localhost", "127.0.0.1"]);

export const TARGET_TYPES = {
  PUBLIC: "public",
  LOCALHOST: "localhost",
  LOCAL_NETWORK: "local_network",
};

export const TARGET_TYPE_LABELS = {
  public: "Public Website",
  localhost: "Localhost",
  local_network: "Local Network",
};

export const INTERVAL_OPTIONS = [
  { value: 30, label: "Every 30s" },
  { value: 60, label: "Every 1m" },
  { value: 300, label: "Every 5m" },
  { value: 900, label: "Every 15m" },
];

function isPrivateOrLocalHost(hostname) {
  const host = hostname.toLowerCase();
  return (
    LOCALHOST_HOSTS.has(host) ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    PRIVATE_IPV4_REGEX.test(host)
  );
}

/**
 * Validate website name, targetType, URL, and monitoring interval.
 */
export function validateWebsiteInput({
  name,
  url,
  targetType = TARGET_TYPES.PUBLIC,
  intervalSeconds = 60,
}) {
  const errors = {};
  const trimmedName = (name || "").trim();
  const trimmedUrl = (url || "").trim();

  if (!trimmedName) {
    errors.name = "Target name is required.";
  } else if (trimmedName.length < 2) {
    errors.name = "Target name must be at least 2 characters.";
  }

  if (!trimmedUrl) {
    errors.url = "Target URL is required.";
  } else {
    try {
      const parsed = new URL(trimmedUrl);
      const hostname = parsed.hostname.toLowerCase();

      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        errors.url = "URL must start with http:// or https://.";
      } else if (targetType === TARGET_TYPES.PUBLIC) {
        if (isPrivateOrLocalHost(hostname)) {
          errors.url =
            "Public Website targets cannot use localhost or private network IPs. Choose Localhost or Local Network instead.";
        } else if (!hostname || !hostname.includes(".")) {
          errors.url = "Enter a valid public domain (e.g., https://example.com).";
        }
      } else if (targetType === TARGET_TYPES.LOCALHOST) {
        if (!LOCALHOST_HOSTS.has(hostname)) {
          errors.url =
            "Localhost targets must use localhost or 127.0.0.1 (e.g., http://localhost:5173).";
        }
      } else if (targetType === TARGET_TYPES.LOCAL_NETWORK) {
        const isLanIp = PRIVATE_IPV4_REGEX.test(hostname);
        const isDotLocal = hostname.endsWith(".local");
        if (!isLanIp && !isDotLocal) {
          errors.url =
            "Local Network targets must use a private IP (e.g., http://192.168.1.50:8000) or .local hostname.";
        }
      }
    } catch {
      errors.url =
        "Enter a valid URL including protocol (e.g., https://example.com or http://localhost:3000).";
    }
  }

  const intervalNum = Number(intervalSeconds);
  if (!Number.isFinite(intervalNum) || intervalNum < 10 || intervalNum > 3600) {
    errors.intervalSeconds = "Check interval must be between 10s and 3600s.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
