import express from "express";
import { errorHandler } from "./middlewares/errorHandler";
import { notFoundHandler } from "./middlewares/notFoundHandler";
import pageRoutes from "./routes/pageRoutes";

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

app.use("/api/pages", pageRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
