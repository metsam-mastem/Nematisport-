# Security Policy

## Reporting a vulnerability
Do not disclose suspected vulnerabilities in public issues, discussions, pull requests, screenshots or social posts.

Use GitHub Private Vulnerability Reporting for this repository. If it is unavailable, contact the repository owner privately through a verified project channel. Do not include exploit payloads or personal data in an initial report.

Include the affected version/commit/route, realistic preconditions, impact, minimal sanitized reproduction steps and suggested mitigation where safe. Remove credentials, tokens, cookies and customer data from logs.

Do not access, modify, exfiltrate or destroy data; do not disrupt services; and do not test systems or accounts without explicit permission.

## Project security posture
- The default branch is the release source of truth.
- Open pull requests and feature branches are not production evidence.
- Passing CI is not proof that a deployed service is secure.
- Security-sensitive changes require review, tests and an auditable decision.
- Never commit secrets, production data, private keys, session cookies or unredacted incident artifacts.

## Response
The maintainer should reproduce the issue safely, assess severity and exposure, track remediation, verify the fix and coordinate disclosure. Follow docs/SECURITY-OPERATIONS.md for incident response.
