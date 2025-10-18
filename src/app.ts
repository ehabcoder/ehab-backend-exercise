import express from "express";
import { json } from "body-parser";
import dotenv from "dotenv";
import routes from "@/routes";
import { errorHandler } from "@/utils/errorHandler";

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(json());

// Routes
app.use("/api", routes);

// Error handling middleware (must be last)
app.use(errorHandler);

export default app;
