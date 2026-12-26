# Security Policy

## Reporting a vulnerability

Please do not disclose suspected vulnerabilities in public issues, discussions, pull requests, screenshots, or social posts.

Use GitHub's **Private vulnerability reporting** feature for this repository (Security → Advisories → Report a vulnerability). If private reporting is unavailable, contact the repository owner privately through a verified channel already associated with this project. Do not include exploit payloads or personal data in an initial report.

Include, where safe:

- affected version, commit, branch, route, or component;
- impact and realistic preconditions;
- minimal reproduction steps or a sanitized proof of concept;
- logs with credentials, tokens, cookies, personal data, and customer data removed;
- suggested mitigation, if known.

Allow the maintainer reasonable time to investigate and coordinate a fix before public disclosure. Do not access, modify, exfiltrate, or destroy data; do not disrupt services; and do not test systems or accounts that you do not own or have explicit permission to assess.

## Project security posture

- The default branch is the release source of truth unless a release record explicitly states otherwise.
- Open pull requests and feature branches are not production evidence.
- A passing CI run is not proof that the deployed service is secure.
- Security-sensitive changes require review, tests, and an auditable decision.
- Never commit secrets, production data, private keys, session cookies, or unredacted incident artifacts.

## Supported versions

Security fixes are applied to the maintained default branch. Other branches are development work and may not receive fixes independently.

## Response

The maintainer should acknowledge a private report, reproduce it safely, assess severity and exposure, create a tracked remediation, verify the fix, and coordinate disclosure. If exploitation is suspected, follow the incident-response procedure in [docs/SECURITY-OPERATIONS.md](docs/SECURITY-OPERATIONS.md).
