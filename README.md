# DealCore

Where anybody can find anybody for work.

DealCore is a marketplace matching app for Ethiopia.

- A seller or worker posts a listing: a product or a service, with price, category, location and photos.
- A buyer saves what they are looking for: category, budget, location and keywords.
- The system matches buyers to listings, scores how good each match is, and the two people can chat.

## Tech

- Frontend: React + Vite (`frontend/`)
- Backend: Node + Express (`backend/`) — AI matching service only
- Database and auth: Supabase
- AI matching: Groq
- Image uploads: Cloudinary

## Run locally

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Backend:

```bash
cd backend
npm install
npm start
```

Copy the `.env.example` files to `.env` in `frontend/` and `backend/` and fill in your own values. Never commit a real `.env` file.

## Database

See `database/schema.sql`. Run it in the Supabase SQL Editor to create the tables the code uses. Check Row Level Security policies in Supabase before going live — they are not in this repo yet.
