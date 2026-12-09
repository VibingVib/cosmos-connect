import express from "express";
import { app } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { handleErrors } from "./middleware/common.js";

/** The API's starting point on Vercel, where it runs only while requests arrive. On your own computer, server.ts starts it instead.
    The built-in courses, missions and objects are saved during each deployment. See vercel.json. */
let database: Promise<unknown> | undefined;
const live = express();
live.disable("x-powered-by");
live.use((_req, _res, next) => {
  database ??= connectDatabase().catch((error: unknown) => { database = undefined; throw error; });
  database.then(() => next(), next);
});
live.use(app);
live.use(handleErrors);
export default live;
