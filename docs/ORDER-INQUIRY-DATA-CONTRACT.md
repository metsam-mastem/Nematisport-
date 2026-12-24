# Order Inquiry Data Contract

## Endpoint
- Method: POST
- Path: /api/inquiries
- Content type: application/json
- Success: 201 Created
- Validation failure: 422
- Storage unavailable or not configured: 503 / 502

## Inquiry types
- apparel_custom: custom sports/combat apparel manufacturing
- print_job: commercial or garment printing
- wholesale: wholesale product enquiry

## Required fields
- name: 2–120 characters
- phone: 8–24 characters, digits and common phone punctuation
- type: one of the inquiry types above
- quantity: integer, 1–100000
- details: 10–5000 characters
- email: optional, valid email address

## Security model
- The browser sends no privileged credential.
- The API uses only the Supabase publishable key.
- Database RLS allows INSERT only for anonymous and authenticated roles.
- Public SELECT, UPDATE and DELETE grants are revoked.
- A honeypot field filters basic automated submissions.
- No payment details or card data are collected by this endpoint.

## Operational prerequisite
Apply `supabase/migrations/202612240001_create_order_inquiries.sql` to the selected Supabase project and configure the two public environment variables in Vercel. Until then the API returns a controlled 503 response; it does not pretend that an enquiry was stored.
