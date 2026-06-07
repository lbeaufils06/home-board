import express from "express";
import { errorHandler } from "./middlewares/errorHandler";
import { env } from "./config/env";

const app = express();

app.use(express.json());

// Route de test
app.get("/", (_req, res) => {
  res.json({
    success: true,
    data: {
      status: "UP",
    },
  });
});

app.use(errorHandler);

export default app;