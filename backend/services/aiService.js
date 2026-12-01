import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.DEEPSEEK_API_KEY;
const client = apiKey
  ? new OpenAI({
      apiKey,
      baseURL: process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com",
      timeout: 60000,
      maxRetries: 2,
    })
  : null;

const MODEL = process.env.DEEPSEEK_MODEL || "deepseek-flash";

function normalizeSpeech(data) {
  const sections = Array.isArray(data?.sections)
    ? data.sections
        .filter((section) => section && typeof section.heading === "string" && typeof section.content === "string")
        .map((section) => ({ heading: section.heading.trim(), content: section.content.trim() }))
        .filter((section) => section.heading && section.content)
    : [];

  if (!sections.length) {
    throw new Error("Le modèle IA a renvoyé un discours incomplet. Réessaie avec une description plus précise.");
  }

  return {
    title: typeof data.title === "string" && data.title.trim() ? data.title.trim() : "Présentation du projet",
    sections,
    fullText: sections.map((section) => `${section.heading}\n\n${section.content}`).join("\n\n"),
  };
}

async function generatePitch(project) {
  if (!client) {
    const error = new Error("La clé DEEPSEEK_API_KEY est absente. Ajoute-la dans le fichier backend/.env puis redémarre le serveur.");
    error.status = 503;
    throw error;
  }

  const prompt = `
Crée un discours de présentation de projet en français, naturel, humain, professionnel et convaincant.
Durée souhaitée : ${project.duration || "3"} minute(s).
Nom du projet : ${project.name || "Non précisé"}.
Secteur : ${project.sector || "Non précisé"}.
Description : ${project.topic}
Problème : ${project.problem || "Non précisé"}.
Solution : ${project.solution || "Non précisée"}.
Public cible : ${project.audience || "Non précisé"}.
Informations complémentaires : ${project.additionalInfo || "Aucune"}.

Réponds exclusivement avec un objet JSON valide comportant :
{
  "title": "Titre court du pitch",
  "sections": [
    {"heading": "Introduction et accroche", "content": "..."},
    {"heading": "Problématique", "content": "..."},
    {"heading": "Solution proposée", "content": "..."},
    {"heading": "Public cible", "content": "..."},
    {"heading": "Proposition de valeur", "content": "..."},
    {"heading": "Modèle économique et perspectives", "content": "..."},
    {"heading": "Conclusion et appel à l'action", "content": "..."}
  ]
}
Règles impératives :
- N'invente aucune statistique, étude, clientèle, vente, revenu, partenariat ou performance.
- Si une donnée manque, reste général ou formule une possibilité au conditionnel.
- Adapte le vocabulaire au secteur fourni.
- Écris un discours oral fluide, avec des transitions, pas une simple fiche.
- Respecte autant que possible la durée demandée.
- N'ajoute aucun texte en dehors du JSON.
`;

  try {
    const response = await client.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: "Tu es un expert francophone en prise de parole, entrepreneuriat et communication. Tu produis des discours crédibles, clairs et adaptés à l'oral." },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 5000,
    });

    const raw = response.choices?.[0]?.message?.content;
    if (!raw) throw new Error("Le fournisseur IA a renvoyé une réponse vide.");
    return normalizeSpeech(JSON.parse(raw));
  } catch (error) {
    if (error.status) throw error;
    const wrapped = new Error(
      error.statusCode === 401
        ? "La clé DeepSeek est invalide. Vérifie DEEPSEEK_API_KEY."
        : error.statusCode === 402
          ? "Le solde de ton compte DeepSeek est insuffisant."
          : error.statusCode === 429
            ? "Le service IA est momentanément trop sollicité. Réessaie dans un instant."
            : `Impossible de générer le discours : ${error.message || "erreur du fournisseur IA"}`
    );
    wrapped.status = error.statusCode || 502;
    throw wrapped;
  }
}

export { generatePitch };
