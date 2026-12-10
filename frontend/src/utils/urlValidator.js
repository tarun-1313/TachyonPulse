/**
 * Validate website name and URL before adding to the Week 1 list.
 */
export function validateWebsiteInput({ name, url }) {
  const errors = {};
  const trimmedName = (name || "").trim();
  const trimmedUrl = (url || "").trim();

  if (!trimmedName) {
    errors.name = "Website name is required.";
  } else if (trimmedName.length < 2) {
    errors.name = "Website name must be at least 2 characters.";
  }

  if (!trimmedUrl) {
    errors.url = "Website URL is required.";
  } else {
    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        errors.url = "URL must start with http:// or https://.";
      } else if (!parsed.hostname || !parsed.hostname.includes(".")) {
        // Allow localhost explicitly for local testing
        if (parsed.hostname !== "localhost") {
          errors.url = "Enter a valid domain name (e.g., https://example.com).";
        }
      }
    } catch {
      errors.url =
        "Enter a valid URL including protocol (e.g., https://example.com).";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
