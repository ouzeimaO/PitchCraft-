import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

// PitchCraft conserve le fournisseur OpenAI déjà utilisé dans le projet.
// La clé reste exclusivement côté serveur.
const apiKey = process.env.OPENAI_API_KEY;
const client = apiKey
  ? new OpenAI({
      apiKey,
      timeout: 60000,
      maxRetries: 2,
    })
  : null;

const MODEL = process.env.OPENAI_MODEL || "gpt-5-nano";

function normalizeSpeech(data) {
  const sections = Array.isArray(data?.sections)
    ? data.sections
        .filter((section) => section && typeof section.heading === "string" && typeof section.content === "string")
        .map((section) => ({ heading: section.heading.trim(), content: section.content.trim() }))
        .filter((section) => section.heading && section.content)
    : [];

  if (!sections.length) {
    throw new Error("OpenAI a renvoyé un discours incomplet. Réessaie avec une description plus précise.");
  }

  return {
    title: typeof data.title === "string" && data.title.trim() ? data.title.trim() : "Présentation du projet",
    sections,
    fullText: sections.map((section) => `${section.heading}\n\n${section.content}`).join("\n\n"),
  };
}

async function generatePitch(project) {
  if (!client) {
    const error = new Error("La clé OPENAI_API_KEY est absente. Ajoute-la dans le fichier backend/.env puis redémarre le serveur.");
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
    const response = await client.responses.create({
      model: MODEL,
      input: [
        { role: "system", content: "Tu es un expert francophone en prise de parole, entrepreneuriat et communication. Tu produis des discours crédibles, clairs et adaptés à l'oral." },
        { role: "user", content: prompt },
      ],
      text: { format: { type: "json_object" } },
    });

    const raw = response.output_text;
    if (!raw) throw new Error("OpenAI a renvoyé une réponse vide.");
    return normalizeSpeech(JSON.parse(raw));
  } catch (error) {
    if (error.status) throw error;
    const status = error.statusCode || error.status || 502;
    let message = `Impossible de générer le discours avec OpenAI : ${error.message || "erreur du fournisseur"}`;
    if (status === 401) message = "La clé OpenAI est invalide. Vérifie OPENAI_API_KEY dans backend/.env.";
    else if (status === 429) message = "La limite ou le quota OpenAI est atteint. Vérifie ton compte et réessaie.";
    const wrapped = new Error(message);
    wrapped.status = status;
    throw wrapped;
  }
}

export { generatePitch };
