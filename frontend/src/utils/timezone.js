export function getBackendTimezoneOffset() {
  return -new Date().getTimezoneOffset();
}

export function getLocalDateString() {
  const localMillis = Date.now() + getBackendTimezoneOffset() * 60 * 1000;
  const localDate = new Date(localMillis);
  const year = localDate.getUTCFullYear();
  const month = String(localDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(localDate.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
