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

      if (!["http:", "https:"].includes(parsed.protocol)) {
        errors.url = "Invalid URL";
      }
    } catch {
      errors.url = "Enter a valid URL.";
    }
  }

  return errors;
}