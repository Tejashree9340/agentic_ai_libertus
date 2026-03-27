# PGCheck — Bangalore Rental Scam Detector

## Quick Start
1. npm install
2. Edit .env — add your n8n webhook URL
3. npm run dev  →  open http://localhost:5173

## Build & Deploy
npm run build
# Upload dist/ folder to Vercel (free)

## n8n Agent Setup
Webhook POST → AI Agent → Google Sheets → Gmail → Respond to Webhook

AI Agent prompt: Analyze listing for scam signals, return JSON with score (0-100), verdict, summary, and flags array.
