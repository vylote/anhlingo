export function isValidEmail(value) {
  if (typeof value !== "string" || !value || value.length > 254 || /\s/.test(value)) return false;
  const parts = value.split("@");
  if (parts.length !== 2 || !parts[0]) return false;
  const labels = parts[1].split(".");
  return labels.length >= 2 && labels.every(Boolean);
}
