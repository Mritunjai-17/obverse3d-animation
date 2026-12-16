# OBVERSE Local API Server

Zero-dependency Node HTTP API with JSON persistence (`server/data/db.json`) for inventory stock, user sessions, order creation, and virtual try-on endpoints.

## Commands

```bash
# Run API server (default port 8787)
npm run server

# Run Vite frontend with /api proxy enabled
npm run dev
```

## Optional Cloud Environment Variables

- `OPENAI_API_KEY`: Enable server-side Vision LLM styling analysis.
- `REPLICATE_API_TOKEN`: Enable diffusion virtual try-on generation (e.g. `cuuupid/idm-vton`).
- `STRIPE_SECRET_KEY`: Enable live Stripe PaymentIntent creation in `/api/orders`.
