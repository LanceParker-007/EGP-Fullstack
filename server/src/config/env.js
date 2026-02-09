import dotenv from "dotenv";

// Load environment variables from the nearest .env file **before** we
// read from process.env. This ensures modules that import loadEnv early
// (like the Supabase client) still see the configured values.
dotenv.config();

export function loadEnv() {
  const {
    PORT,
    OPENAI_API_KEY,
    NODE_ENV,
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_JWT_SECRET,
  } = process.env;

  if (!SUPABASE_URL) {
    throw new Error("SUPABASE_URL is required");
  }

  if (!SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required");
  }

  return {
    PORT: PORT || 5000,
    OPENAI_API_KEY: OPENAI_API_KEY || "",
    NODE_ENV: NODE_ENV || "development",
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_JWT_SECRET: SUPABASE_JWT_SECRET || "",
  };
}
