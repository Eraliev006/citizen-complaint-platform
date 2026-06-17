# Security

## JWT

The platform uses two token types with separate lifetimes and validation paths.

### Access token

- Short TTL (e.g. 15–30 minutes).
- Used to authenticate protected API calls.
- Claims: `sub` (user id), `type: access`, `exp`, `role`.
- Validated by the gateway middleware on every protected request.

### Refresh token

- Longer TTL (e.g. 7–30 days).
- Used only to obtain a new access token at `/api/v1/auth/refresh`.
- Claims: `sub`, `type: refresh`, `exp`.
- The gateway middleware rejects refresh tokens on protected routes by checking
  the `type` claim. A refresh token cannot be used as an access token.

### Secret key

- `JWT_SECRET_KEY` is required via environment variable.
- No hardcoded default is allowed. The service refuses to start if the variable
  is missing.
- The same secret must be set consistently across gateway-service and
  auth-service.

### Gateway enforcement

The gateway strips all incoming client headers and rebuilds a controlled header
set before forwarding to internal services. After token validation it injects:

- `X-User-Id` — extracted from the `sub` claim.
- `X-User-Role` — extracted from the `role` claim.

Internal services trust these headers and do not re-validate the JWT.

## OTP

One-time passwords are used during registration and sensitive flows.

### Storage

- OTP codes are stored in Redis with a short TTL (e.g. 5 minutes).
- Keys are namespaced per user: `otp:{email}`.

### Security properties

- OTP codes should be hashed before storage (HMAC or bcrypt) so that a Redis
  compromise does not expose raw codes.
- Resend cooldown prevents code cycling attacks: a new code cannot be requested
  until the cooldown period expires.
- Attempt limits prevent brute-force: after N failed verifications the code is
  invalidated and the user must request a new one.
- OTP values must never appear in application logs.

### Current state

The current implementation stores codes in plaintext and does not enforce
cooldowns or attempt limits. These are known gaps to be addressed before
production use.

## Headers

The gateway enforces header hygiene on both the request and the response.

**Stripped from requests to upstream:**
`host`, `connection`, `keep-alive`, `transfer-encoding`, `upgrade`, `te`,
`trailer`, `proxy-authenticate`, `proxy-authorization`

**Stripped from upstream responses:**
`connection`, `keep-alive`, `transfer-encoding`

This prevents hop-by-hop header leakage and avoids protocol-level corruption
when httpx buffers a full response body.

## Personal Data

- User passwords are hashed (bcrypt) before storage.
- Tokens do not contain personally identifiable data beyond the user ID.
- API responses do not expose password hashes, OTP codes, or internal IDs
  beyond what is needed by the caller.
- Role-based access control limits what each caller can read or modify.
