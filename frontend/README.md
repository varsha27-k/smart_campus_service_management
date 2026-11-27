# Smart Campus Frontend

The Next.js frontend connects to the Smart Campus API using
`NEXT_PUBLIC_API_URL`.

## Run locally

1. Install dependencies with `npm install`.
2. Set `NEXT_PUBLIC_API_URL=http://localhost:5000/api` in `.env.local`.
3. Start the frontend with `npm run dev`.
4. Open `http://localhost:3000`.

The dashboard, requests, approvals, notifications, user management, and
profile pages load records from the backend API. The frontend does not contain
sample account or request data.
