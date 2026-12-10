# AI Virtual Assistant

A MERN voice and text assistant with Gemini intent processing, speech recognition, text-to-speech, authentication, assistant customization, and persistent conversation history.

## Development

Backend:

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Frontend:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Set the backend `MONGODB_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `GEMINI_API_URL`. Optional integrations:

- `CLOUDINARY_*` for uploaded avatars
- `NEWS_API_KEY` for live NewsAPI headlines
- `FRONTEND_URL` for CORS
- `VITE_API_URL` for the frontend API base URL

Live weather data is retrieved from Open-Meteo without an API key. Calculations are evaluated locally.

## Docker

Copy `backend/.env.example` to `backend/.env`, fill the secrets, then run:

```bash
docker compose up --build
```

The frontend uses `http://localhost:5173` and the backend uses `http://localhost:8000`.

## Validation

```bash
cd backend
npm test

cd ../frontend
npm run build
npm run lint
```
