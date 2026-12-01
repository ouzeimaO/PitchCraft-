import pptxgen from "pptxgenjs";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const backendDir = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(backendDir, "..", "files");

const themes = {
  elegance: { name: "Élégance", background: "F5F2EC", surface: "FFFCF7", text: "292723", muted: "716B63", accent: "C66B45", line: "E5DED5" },
  startup: { name: "Startup", background: "202329", surface: "2B3038", text: "FFFFFF", muted: "D0D3D8", accent: "F18A62", line: "414854" },
  corporate: { name: "Corporate", background: "10243D", surface: "193553", text: "FFFFFF", muted: "D9E3EE", accent: "D8B56D", line: "35516D" },
};

function addFooter(slide, pptx, theme, number) {
  slide.addShape(pptx.ShapeType.line, { x: 0.65, y: 7.05, w: 12.0, h: 0, line: { color: theme.line, transparency: 15, width: 1 } });
  slide.addText("PITCHCRAFT", { x: 0.68, y: 7.12, w: 2.5, h: 0.18, fontFace: "Aptos", fontSize: 8, bold: true, charSpacing: 1.5, color: theme.muted, margin: 0 });
  slide.addText(String(number), { x: 12.0, y: 7.1, w: 0.45, h: 0.2, fontFace: "Aptos", fontSize: 9, color: theme.muted, align: "right", margin: 0 });
}

function addContentSlide(pptx, section, index, theme) {
  const slide = pptx.addSlide();
  slide.background = { color: theme.background };
  slide.addShape(pptx.ShapeType.rect, { x: 0.65, y: 0.7, w: 0.12, h: 0.72, line: { color: theme.accent, transparency: 100 }, fill: { color: theme.accent } });
  slide.addText(section.heading || `Partie ${index}`, {
    x: 1.0, y: 0.68, w: 11.1, h: 0.65, fontFace: "Aptos Display", fontSize: 27, bold: true,
    color: theme.text, margin: 0.02, breakLine: false, fit: "shrink",
  });
  slide.addShape(pptx.ShapeType.line, { x: 1.0, y: 1.55, w: 10.9, h: 0, line: { color: theme.line, width: 1.2 } });
  slide.addText(section.content || "", {
    x: 1.0, y: 1.9, w: 10.8, h: 4.65, fontFace: "Aptos", fontSize: 20,
    color: theme.text, margin: 0.08, breakLine: false, valign: "mid",
    paraSpaceAfterPt: 14, fit: "shrink", valign: "top",
  });
  addFooter(slide, pptx, theme, index);
  return slide;
}

async function generatePresentation({ project, speech, theme: themeKey }) {
  const theme = themes[themeKey];
  if (!theme) throw new Error("Thème PowerPoint inconnu.");

  await fs.mkdir(outputDir, { recursive: true });
  const pptx = new pptxgen();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "PitchCraft";
  pptx.subject = "Présentation de projet générée avec PitchCraft";
  pptx.title = speech.title || project.name || "Présentation de projet";
  pptx.company = "PitchCraft";
  pptx.lang = "fr-FR";
  pptx.theme = { headFontFace: "Aptos Display", bodyFontFace: "Aptos", lang: "fr-FR" };

  const cover = pptx.addSlide();
  cover.background = { color: theme.background };
  cover.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.22, h: 7.5, line: { color: theme.accent, transparency: 100 }, fill: { color: theme.accent } });
  cover.addText("PRÉSENTATION DE PROJET", { x: 0.95, y: 1.15, w: 6.5, h: 0.35, fontFace: "Aptos", fontSize: 12, bold: true, charSpacing: 2, color: theme.accent, margin: 0 });
  cover.addText(speech.title || project.name || "Votre projet", { x: 0.95, y: 1.9, w: 10.8, h: 1.55, fontFace: "Aptos Display", fontSize: 34, bold: true, color: theme.text, margin: 0.02, fit: "shrink", valign: "mid" });
  cover.addText(project.sector || "Pitch généré avec PitchCraft", { x: 0.98, y: 3.7, w: 8.8, h: 0.55, fontFace: "Aptos", fontSize: 18, color: theme.muted, margin: 0 });
  cover.addShape(pptx.ShapeType.line, { x: 0.98, y: 5.9, w: 10.8, h: 0, line: { color: theme.line, width: 1.2 } });
  cover.addText("Créé avec PitchCraft", { x: 0.98, y: 6.15, w: 5, h: 0.3, fontFace: "Aptos", fontSize: 11, color: theme.muted, margin: 0 });

  speech.sections.forEach((section, index) => addContentSlide(pptx, section, index + 1, theme));

  const closing = pptx.addSlide();
  closing.background = { color: theme.surface };
  closing.addText("MERCI POUR VOTRE ATTENTION", { x: 0.95, y: 1.6, w: 10.8, h: 0.4, fontFace: "Aptos", fontSize: 13, bold: true, charSpacing: 2, color: theme.accent, margin: 0 });
  closing.addText("Construisons la suite ensemble.", { x: 0.95, y: 2.35, w: 10.8, h: 1.2, fontFace: "Aptos Display", fontSize: 32, bold: true, color: theme.text, margin: 0, fit: "shrink" });
  closing.addText(project.name || speech.title || "Votre projet", { x: 0.98, y: 4.0, w: 9, h: 0.5, fontFace: "Aptos", fontSize: 18, color: theme.muted, margin: 0 });
  addFooter(closing, pptx, theme, speech.sections.length + 2);

  const safeName = (project.name || "pitchcraft").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 35) || "pitchcraft";
  const fileName = `${safeName}-${themeKey}-${Date.now()}.pptx`;
  await pptx.writeFile({ fileName: path.join(outputDir, fileName) });
  return fileName;
}

export { generatePresentation, themes };
