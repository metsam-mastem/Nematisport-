# Telegram Product Media Recovery

## Purpose
Recover media references for catalogue reconciliation. Media files are evidence inputs and do not establish current price, stock, product identity or commercial usage rights.

## Controls
- Require an exact catalogue code and expected brand in the source caption.
- Validate downloaded content type and image signature.
- Store SHA-256 metadata and preserve source message identifiers.
- Do not infer a product mapping from image appearance alone.
- Keep recovered media in a review state until product ownership and usage rights are confirmed.

## Authentication and storage
Use an authorized Telegram client session in a secured local operator environment. Do not commit session files, phone numbers, login codes or credentials. Restrict access to recovered media and remove temporary downloads after verification.

## Publication gate
No recovered image or associated product data may be published until a reviewer confirms product identity, variant mapping, image rights and current commercial data.
