# Order Inquiry Data Contract

## Endpoint
- Method: POST
- Path: /api/inquiries
- Content type: application/json
- Success: 201 Created
- Validation failure: 422
- Local storage unavailable: 503

## Inquiry types
- apparel_custom: custom sports/combat apparel manufacturing
- print_job: commercial or garment printing
- wholesale: wholesale product enquiry

## Required fields
- name: 2–120 characters
- phone: 8–24 characters
- type: one of the inquiry types above
- quantity: integer, 1–100000
- details: 10–5000 characters
- email: optional, valid email address

## Persistence
Validated inquiries are written to the local SQLite `order_inquiries` table. With the Termux launcher, the database resides at `~/.local/share/nematisport/nematisport.sqlite`.

The API exposes no public read, update or delete operation. A honeypot field and persistent hashed-key rate limit provide basic abuse controls. This MVP targets a single-device workflow; remote multi-user access requires authentication and a separate threat review.
