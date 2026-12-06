export function getBackendTimezoneOffset() {
  return -new Date().getTimezoneOffset();
}
