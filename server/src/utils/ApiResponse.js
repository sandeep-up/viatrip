/**
 * Consistent success payload. Controllers should always resolve with
 * `res.json(ok(data, message))` so the client can rely on the envelope.
 */
export function ok(data = null, message = "OK") {
  return { success: true, message, data };
}
