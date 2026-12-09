import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { loadUser } from "./middleware/auth.js";
import { generalLimit, handleErrors, unknownRoute } from "./middleware/common.js";
import { api } from "./routes/index.js";

export const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: "50kb" }));
app.use(cookieParser());
app.use("/api/v1", loadUser, generalLimit, api);
app.use(unknownRoute);
app.use(handleErrors);
