# Order Inquiry Data Contract

## Persistence
Validated enquiries are written to the application-managed SQLite `order_inquiries` table. The database path is supplied by the deployment environment and must resolve to persistent storage.

## Validation
- Invalid payload: HTTP 422.
- Storage unavailable: HTTP 503.
- Details: 10–5000 characters.
- Email: optional, valid email address.
- Browser-provided prices and stock are never trusted.

## Operational requirements
- Keep customer contact data private and out of logs.
- Apply retention and deletion policies approved for the deployment jurisdiction.
- Back up persistent records and test restoration.
