# Security Threat Model — Nematisport

## Assets
- Customer contact and enquiry records.
- Catalogue, variant, price and inventory data.
- Purchase requests and order records.
- Administrative identities, sessions and role bindings.
- Database backups, deployment secrets and release artifacts.
- Telegram-derived source references and media files.

## Trust boundaries
1. Public browser to web application.
2. Web application to SQLite persistence.
3. Application to Telegram media CDN.
4. Hosting ingress/proxy to application request metadata.
5. CI workflows and dependency supply chain.
6. Administrative operator to privileged workflows.

## Threats and controls
| Threat | Control | Residual state |
|---|---|---|
| Forged client IP headers | Do not trust caller-supplied forwarding headers | Trusted ingress verification pending |
| Oversized or malformed JSON | Bounded streaming parser and strict media-type validation | CI and staging verification required |
| Cross-origin state changes | Origin validation and CSRF controls for authenticated operations | Full authenticated workflow not enabled |
| Malicious media redirect | Manual redirect validation and host/protocol/port restrictions | Monitor CDN behavior |
| Oversized or disguised media | Streaming byte ceiling and magic-byte validation | Periodic regression tests |
| Unauthorized administration | Deny-by-default server-side role and ownership checks | Production identity lifecycle incomplete |
| Dependency compromise | Lockfile, npm audit, CodeQL and Dependabot | Ongoing maintenance required |
| Data loss | Verified backup and restore process | Hosted restore drill pending |

## Release decision
Production exposure remains blocked until high-severity security and operational findings in docs/REMEDIATION-REGISTER.md are closed with evidence.
