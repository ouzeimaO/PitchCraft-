import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import generateRoute from "./routes/generate.js";

const app = express();
const backendDir = path.dirname(fileURLToPath(import.meta.url));
const filesDir = path.join(backendDir, "files");

fs.mkdirSync(filesDir, { recursive: true });

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN ? process.env.FRONTEND_ORIGIN.split(",") : true,
}));
app.use(express.json({ limit: "1mb" }));
app.use("/files", express.static(filesDir, {
  setHeaders(res) {
    res.setHeader("Content-Disposition", "attachment");
  },
}));

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "PitchCraft API" }));
app.use("/api", generateRoute);

app.use((error, _req, res, _next) => {
  console.error("Erreur serveur :", error.message);
  res.status(error.status || 500).json({ error: "Une erreur serveur est survenue." });
});

const PORT = Number(process.env.PORT) || 5000;
app.listen(PORT, () => {
  console.log(`PitchCraft API disponible sur http://localhost:${PORT}`);
});
