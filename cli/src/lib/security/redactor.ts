/**
 * Automatic Secret Redactor for Knowly AI CLI.
 * 
 * Ensures credentials, tokens, and API keys are never leaked to:
 * - Terminal error messages
 * - Debug logs (--debug)
 * - Process arguments
 * - Crash traces
 */

const SECRET_PATTERNS = [
  // 1. Authorization Bearer Tokens (JWT or raw tokens)
  {
    regex: /(Bearer\s+)[A-Za-z0-9_\-\.]{15,}/gi,
    replacement: "$1[REDACTED:BEARER_TOKEN]",
  },
  // 2. OpenAI / 9Router / Generic API Keys (e.g. sk-..., sk-6c73...)
  {
    regex: /(sk-[a-zA-Z0-9_\-]{16,})/gi,
    replacement: "[REDACTED:API_KEY]",
  },
  // 3. JWT Tokens in general (header.payload.signature)
  {
    regex: /\beyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_\-]+\b/g,
    replacement: "[REDACTED:JWT_TOKEN]",
  },
  // 4. OAuth Refresh Tokens / Access Tokens in JSON / Query / Key-Value
  {
    regex: /("(?:access_token|refresh_token|client_secret|code|code_verifier)":\s*")[^"]+(")/gi,
    replacement: "$1[REDACTED]$2",
  },
  // 5. Query string tokens (?code=... or &token=...)
  {
    regex: /([?&](?:code|token|access_token|refresh_token|state)=)[^&\s]+/gi,
    replacement: "$1[REDACTED]",
  },
  // 6. Generic password / secret fields in key=value
  {
    regex: /((?:password|secret|api_key|token)\s*[:=]\s*)[^\s,;&]+/gi,
    replacement: "$1[REDACTED]",
  },
];

/**
 * Scans an input string or object and masks any sensitive tokens.
 */
export function redactSecrets(input: unknown): string {
  if (input === null || input === undefined) return "";
  let text = typeof input === "string" ? input : JSON.stringify(input, null, 2);

  for (const pattern of SECRET_PATTERNS) {
    text = text.replace(pattern.regex, pattern.replacement);
  }

  return text;
}
