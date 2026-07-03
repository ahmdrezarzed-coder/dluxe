// Vercel serverless entry point
// Imports the pre-built Express app configured for webhook mode
import app from "../artifacts/api-server/dist/server.mjs";
export default app;
