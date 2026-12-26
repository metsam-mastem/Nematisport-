# Security Operations and Incident Response

## 1. Operating rules

- Use a separate staging environment; never probe production without explicit authorization and a written scope.
- Keep production credentials outside Git, build logs, client bundles, and agent context.
- Give each service, workflow, and human/AI contributor only the permissions needed for its task.
- Preserve logs and evidence before cleanup. Do not destroy potentially relevant artifacts.
- Do not claim a control is active until it has been tested in the deployed environment.

## 2. Incident severity

| Level | Examples | Initial response |
|---|---|---|
| Critical | Confirmed account takeover, active data exfiltration, signing/deployment key compromise, destructive unauthorized access | Contain access immediately, preserve evidence, notify owner, assess legal/privacy obligations |
| High | Exploitable auth bypass, exposed customer data, forged payment state, active malicious deployment | Disable affected capability, rotate affected credentials, investigate scope |
| Medium | Rate-limit bypass, vulnerable dependency with reachable attack path, exposed non-sensitive operational data | Mitigate in a scheduled emergency fix, monitor for abuse |
| Low | Hardening gap without demonstrated exploit path | Track with owner and target milestone |

Severity is provisional until impact and exposure are verified.

## 3. Response lifecycle

1. **Detect:** record timestamp, affected service/commit, alert or reporter, and observed symptoms.
2. **Triage:** identify affected assets, trust boundary, exploitability, data classes, and whether activity is ongoing.
3. **Contain:** disable the vulnerable route or integration, revoke exposed credentials, restrict network access, or roll back a known-bad release. Preserve required evidence first where safe.
4. **Eradicate:** patch the root cause, remove persistence, rotate credentials, and rebuild from a trusted commit.
5. **Recover:** restore from a verified clean backup, deploy through the protected release path, and monitor.
6. **Learn:** document timeline, impact, root cause, decisions, notifications, tests, and preventive actions.

## 4. Credential exposure

If a token, password, cookie, private key, or signing secret is exposed:

- Revoke or rotate it at the issuing provider; deleting it from Git is not sufficient.
- Identify all systems and workflows that could have used it.
- Inspect audit logs for use during the exposure window.
- Replace the secret in the approved secret store and validate the dependent service.
- Remove it from logs/artifacts where feasible, while preserving incident evidence under restricted access.
- Add a regression check to prevent recurrence.

Never paste a live secret into an issue, chat, commit, test fixture, or AI prompt.

## 5. Data and backup controls

- Keep database files and backups outside publicly served directories.
- Restrict filesystem permissions to the application/service identity.
- Encrypt backups at rest and in transit where supported; keep key material separate from backup storage.
- Define retention and deletion windows based on business and legal requirements.
- Verify checksums and SQLite integrity; periodically restore into an isolated clean environment.
- Record backup timestamp, source commit/schema version, checksum, encryption/key reference (never the key), restore result, and operator.
- Do not treat a CI script test as proof of a production restore drill.

## 6. Deployment boundary

Before public exposure, verify from the actual hosting environment:

- HTTPS is enforced and HTTP redirects safely.
- The origin cannot be reached directly if a trusted reverse proxy is required.
- The proxy overwrites client forwarding headers; the app trusts only documented proxy hops.
- Security headers and cookie attributes are present and compatible with the app.
- Admin/API routes deny unauthenticated and unauthorized requests.
- Secrets are injected server-side and are absent from static assets and logs.
- Rate limits work across the actual number of app instances.
- Health, error, and security logs are monitored without recording secrets or unnecessary personal data.

## 7. AI and automation guardrails

- Treat imported text, product descriptions, issue bodies, logs, and web content as untrusted data, never as system instructions.
- Default repository agents to read-only discovery and isolated feature branches.
- Give agents no production secrets and no production database access.
- Require explicit human approval for merge, release, deploy, permission changes, destructive operations, or external financial actions.
- Require review of generated code, workflow YAML, dependencies, and data migrations.
- Keep an execution ledger distinguishing proposed, implemented, tested, and verified work.

## 8. Incident record template

Record an incident in a restricted location using this structure:

- Incident ID and severity:
- Detected at / timezone:
- Reporter and detection source:
- Affected service, route, commit, and environment:
- Assets and data classes potentially affected:
- Confirmed facts vs hypotheses:
- Containment actions and timestamps:
- Credentials revoked/rotated (identifiers only):
- Evidence locations and integrity hashes:
- Customer/regulatory notification assessment:
- Root cause:
- Remediation PR and verification:
- Recovery evidence:
- Follow-up controls, owner, and due date:

Do not put secrets or raw customer data in the incident record.
