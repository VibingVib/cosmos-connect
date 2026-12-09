import { app } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import { seed } from "./data/seed.js";
import { aiReady } from "./services/ai.js";
import { warmUp } from "./services/spaceData.js";

try {
  const kind = await connectDatabase();
  await seed();
  const server = app.listen(env.PORT, (error?: Error) => {
    if (error) {
      console.error((error as NodeJS.ErrnoException).code === "EADDRINUSE" ? `Port ${env.PORT} is busy. Is the backend already running in another window?` : error.message);
      return void disconnectDatabase().finally(() => process.exit(1));
    }
    console.log(`Cosmos Connect API: http://localhost:${env.PORT}/api/v1/health`);
    console.log(kind === "local" ? "Database: local copy in backend/.local-db. Set MONGODB_URI to use Atlas." : "Database: connected to MONGODB_URI.");
    console.log(aiReady() ? "COSMO AI: key found." : "COSMO AI: not connected. Set AI_API_KEY to turn it on.");
    void warmUp();
  });
  // Browsers hold connections open, so close them instead of waiting. Otherwise the local database stays locked.
  const stop = () => { server.close(); server.closeAllConnections(); void disconnectDatabase().finally(() => process.exit(0)); };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
} catch (error) {
  console.error("The backend couldn't start:", (error as Error).message);
  if (env.MONGODB_URI) console.error("Check MONGODB_URI in backend/.env, the database user's password, and that Atlas Network Access allows your current IP address.");
  process.exit(1);
}
