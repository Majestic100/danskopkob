# Review instructions

Failure in this repo means the Cloudflare worker or the site goes down or returns wrong prices or vehicle data, the MotorAPI token or another secret is exposed (for example baked into the client bundle), or a deploy changes production unexpectedly. Those are always Important.

- A claim about behavior needs a file and a line as evidence.
- If a bug is part of a pattern, say so, so every case gets fixed.
- When `worker/`, `wrangler.toml` or `api/` changes, check error handling for upstream API failures, rate limits, and that secrets are only read from worker bindings.
- Flag missing or weakened input validation on the number-plate lookup.
- Skip lockfiles, generated code and build output, and anything CI already checks (typecheck, tests, build).
- Style and naming are a Nit. Report five of those at most.
