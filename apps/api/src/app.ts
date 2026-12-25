import express from "express";
import type { ErrorRequestHandler } from "express";
import { healthRouter } from "./routes/health.js";
import { endpointsRouter } from "./routes/endpoints.js";
import { eventsRouter } from "./routes/events.js";
import { requireApiKey } from "./middleware/auth.js";
import { merchantsRouter } from "./routes/merchants.js";
import { signupRouter } from "./routes/signup.js";
import { loginRouter } from "./routes/login.js";
import cookieParser from "cookie-parser";
import { sessionRouter } from "./routes/session.js";

export const app = express();
app.use(express.json());
app.use(cookieParser());

app.use("/health", healthRouter);
app.use("/endpoints", requireApiKey, endpointsRouter);
app.use("/events", requireApiKey, eventsRouter);
app.use("/merchants", requireApiKey, merchantsRouter);
app.use("/signup", signupRouter);
app.use("/login", loginRouter);
app.use(sessionRouter);

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const status =
    typeof err?.status === "number" && err.status >= 400 && err.status < 500
      ? err.status
      : 500;

  if (status === 500) {
    console.error("unhandled error:", err);
    res.status(500).json({ error: "internal server error" });
    return;
  }

  res.status(status).json({ error: "bad request" });
};

app.use(errorHandler);