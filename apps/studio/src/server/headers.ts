/** The fixed text of every refusal (FR-023): no project name, path, version, credential hint or check that failed. */
export const REFUSAL_BODY = 'This request was refused. Open the address printed by "rdd studio" in the project.\n';

/**
 * The hardening headers of every response (FR-021). `port` is the instance's port: the content
 * security policy admits only the instance's own origin. No `Access-Control-*` header exists.
 */
export function hardeningHeaders(port: number): Record<string, string> {
  return {
    "Content-Security-Policy": `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; connect-src 'self' ws://127.0.0.1:${port}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cache-Control": "no-store",
  };
}
