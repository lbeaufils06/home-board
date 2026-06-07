import express from "express";
import { errorHandler } from "./middlewares/errorHandler";
import { notFoundHandler } from "./middlewares/notFoundHandler";
import categoryRoutes from "./routes/categoryRoutes";
import linkRoutes from "./routes/linkRoutes";
import pageRoutes from "./routes/pageRoutes";
import settingsRoutes from "./routes/settingsRoutes";

const app = express();

app.use(express.json());

app.use("/api/pages", pageRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/links", linkRoutes);
app.use("/api/settings", settingsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
