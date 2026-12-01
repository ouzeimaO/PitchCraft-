import express from "express";
import { generatePitch } from "../services/aiService.js";
import { generatePresentation } from "../services/pptService.js";

const router = express.Router();

router.post("/generate", async (req, res) => {
  const project = req.body || {};
  if (typeof project.topic !== "string" || project.topic.trim().length < 20) {
    return res.status(400).json({ error: "Décris ton projet en au moins 20 caractères pour obtenir un discours pertinent." });
  }
  if (project.topic.length > 6000) {
    return res.status(400).json({ error: "La description est trop longue (6 000 caractères maximum)." });
  }

  try {
    const speech = await generatePitch({
      ...project,
      topic: project.topic.trim(),
    });
    return res.json({ speech });
  } catch (error) {
    console.error("Erreur génération discours :", error.message);
    return res.status(error.status || 502).json({ error: error.message || "La génération du discours a échoué." });
  }
});

router.post("/presentations", async (req, res) => {
  const { project, speech, theme } = req.body || {};
  const allowedThemes = ["elegance", "startup", "corporate"];

  if (!speech || !Array.isArray(speech.sections) || !speech.sections.length) {
    return res.status(400).json({ error: "Génère d'abord un discours avant de créer la présentation." });
  }
  if (!allowedThemes.includes(theme)) {
    return res.status(400).json({ error: "Choisis l'un des trois thèmes proposés." });
  }

  try {
    const fileName = await generatePresentation({ project: project || {}, speech, theme });
    return res.json({ fileName, downloadUrl: `/files/${fileName}` });
  } catch (error) {
    console.error("Erreur génération PowerPoint :", error.message);
    return res.status(500).json({ error: "La présentation PowerPoint n'a pas pu être créée. Réessaie." });
  }
});

export default router;
