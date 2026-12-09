import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  FRONTEND_URL: z.string().default("http://localhost:3000"),
  MONGODB_URI: z.string().default(""),
  JWT_SECRET: z.string().min(32, "JWT_SECRET needs at least 32 characters. Run: openssl rand -hex 32"),
  NASA_API_KEY: z.string().default("DEMO_KEY"),
  AI_BASE_URL: z.string().default("https://api.groq.com/openai/v1"),
  AI_MODEL: z.string().default("openai/gpt-oss-120b"),
  AI_API_KEY: z.string().default(""),
  AI_DAILY_LIMIT: z.coerce.number().default(30),
  APP_TIMEZONE: z.string().default("Asia/Kolkata"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Settings problem in backend/.env:");
  for (const issue of parsed.error.issues) console.error(`  ${issue.path.join(".")}: ${issue.message}`);
  process.exit(1);
}
export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
