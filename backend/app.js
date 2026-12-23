
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { env } from "./config/env.js";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";

import {
  routeIntrouvable,
  gestionErreurs
} from "./middlewares/errorMiddleware.js";

const app = express();

app.use(helmet());

app.use(cors({
  origin: env.clientUrl,
  credentials: true
}));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Test API
app.get("/api/health", (req, res) => {
  res.json({
    statut: "ok",
    message: "MediDoc AI API fonctionne"
  });
});

// TEST TEMPORAIRE : vérifier que le bon app.js est utilisé
app.get("/test-chat", (req, res) => {
  res.json({ message: "APP.JS CORRECT" });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/documents", documentRoutes);

// Chat
console.log("CHAT ROUTES CHARGÉES");

app.use("/api/chat", (req, res, next) => {
  console.log("REQUÊTE CHAT :", req.method, req.originalUrl);
  next();
});

app.use("/api/chat", chatRoutes);

// 404
app.use(routeIntrouvable);

// Gestion erreurs
app.use(gestionErreurs);

export default app;
