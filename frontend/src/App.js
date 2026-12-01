import React, { useState } from "react";
import { generatePitch, generatePresentation, getDownloadUrl } from "./api";
import "./App.css";

const themes = [
  { id: "elegance", name: "Élégance", description: "Une présentation épurée, chaleureuse et raffinée.", colors: ["#F5F2EC", "#C66B45", "#292723"], label: "Sobre & premium" },
  { id: "startup", name: "Startup", description: "Un style énergique pour les idées qui veulent avancer.", colors: ["#202329", "#F18A62", "#FFFFFF"], label: "Audacieux & moderne" },
  { id: "corporate", name: "Corporate", description: "Une identité structurée pour convaincre avec sérieux.", colors: ["#10243D", "#D8B56D", "#FFFFFF"], label: "Institutionnel & pro" },
];

const initialForm = { name: "", sector: "", topic: "", problem: "", solution: "", audience: "", duration: "3", additionalInfo: "" };

function App() {
  const [form, setForm] = useState(initialForm);
  const [speech, setSpeech] = useState(null);
  const [selectedTheme, setSelectedTheme] = useState("");
  const [loadingSpeech, setLoadingSpeech] = useState(false);
  const [loadingPpt, setLoadingPpt] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleGenerate = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSpeech(null);
    setSelectedTheme("");
    setDownloadUrl("");
    setLoadingSpeech(true);
    try {
      const data = await generatePitch(form);
      setSpeech(data.speech);
      setNotice("Ton discours est prêt. Choisis maintenant le style de ta présentation.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingSpeech(false);
    }
  };

  const handleThemeSelect = async (themeId) => {
    if (!speech || loadingPpt) return;
    setSelectedTheme(themeId);
    setError("");
    setDownloadUrl("");
    setLoadingPpt(true);
    try {
      const data = await generatePresentation(form, speech, themeId);
      setDownloadUrl(getDownloadUrl(data.downloadUrl));
      setNotice("Ta présentation PowerPoint est prête à être téléchargée.");
    } catch (err) {
      setError(err.message);
      setSelectedTheme("");
    } finally {
      setLoadingPpt(false);
    }
  };

  const copySpeech = async () => {
    try {
      await navigator.clipboard.writeText(speech.fullText);
      setNotice("Discours copié dans le presse-papiers.");
    } catch {
      setError("La copie automatique n'est pas disponible dans ce navigateur.");
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="PitchCraft accueil"><span className="brand-mark">✳</span> PitchCraft</a>
        <span className="topbar-note"><span className="status-dot" /> Votre atelier de présentation</span>
      </header>

      <main className="main-content">
        <section className="hero">
          <div className="eyebrow"><span>✦</span> L'art de présenter vos idées</div>
          <h1>Votre idée mérite<br /><em>un excellent discours.</em></h1>
          <p>Décrivez votre projet. PitchCraft vous aide à trouver les bons mots, puis transforme votre discours en une présentation prête à partager.</p>
        </section>

        <section className="workspace">
          <div className="section-heading">
            <div><span className="step-label">ÉTAPE 01</span><h2>Parlons de votre projet</h2></div>
            <span className="section-aside">Quelques détails suffisent pour commencer.</span>
          </div>

          <form className="project-form" onSubmit={handleGenerate}>
            <div className="form-grid">
              <label>Nom du projet <span className="optional">Facultatif</span>
                <input name="name" value={form.name} onChange={update} placeholder="Ex. : AgriNova" maxLength="100" />
              </label>
              <label>Secteur d'activité <span className="optional">Facultatif</span>
                <input name="sector" value={form.sector} onChange={update} placeholder="Ex. : Agriculture, santé, éducation..." maxLength="120" />
              </label>
              <label className="full-field">Décrivez votre idée <span className="required">Obligatoire</span>
                <textarea name="topic" value={form.topic} onChange={update} placeholder="Quelle est votre idée ? Quel besoin avez-vous identifié ? Comment votre projet souhaite-t-il y répondre ?" rows="5" minLength="20" maxLength="6000" required />
                <span className="field-hint">{form.topic.length}/6000 caractères · 20 caractères minimum</span>
              </label>
              <label>Quel problème souhaitez-vous résoudre ?
                <textarea name="problem" value={form.problem} onChange={update} placeholder="Décrivez le besoin ou la difficulté..." rows="3" maxLength="1200" />
              </label>
              <label>Quelle solution proposez-vous ?
                <textarea name="solution" value={form.solution} onChange={update} placeholder="Expliquez votre approche..." rows="3" maxLength="1200" />
              </label>
              <label>À qui s'adresse le projet ?
                <input name="audience" value={form.audience} onChange={update} placeholder="Ex. : étudiants, PME, agriculteurs..." maxLength="300" />
              </label>
              <label>Durée souhaitée du discours
                <select name="duration" value={form.duration} onChange={update}>
                  <option value="1">1 minute</option><option value="3">3 minutes</option><option value="5">5 minutes</option><option value="10">10 minutes</option>
                </select>
              </label>
              <label className="full-field">Autres informations utiles <span className="optional">Facultatif</span>
                <textarea name="additionalInfo" value={form.additionalInfo} onChange={update} placeholder="Vos objectifs, vos contraintes, vos particularités..." rows="2" maxLength="1500" />
              </label>
            </div>
            <div className="form-actions">
              <span className="privacy-note">Vos informations servent uniquement à préparer ce discours.</span>
              <button className="primary-button" type="submit" disabled={loadingSpeech || form.topic.trim().length < 20}>
                {loadingSpeech ? <><span className="spinner" /> Préparation en cours...</> : <>Générer mon discours <span>↗</span></>}
              </button>
            </div>
          </form>
        </section>

        {error && <div className="feedback error" role="alert"><span>!</span>{error}</div>}
        {notice && !error && <div className="feedback success" role="status"><span>✓</span>{notice}</div>}

        {speech && (
          <section className="result-section">
            <div className="section-heading">
              <div><span className="step-label">ÉTAPE 02</span><h2>Votre discours prend forme</h2></div>
              <button className="text-button" type="button" onClick={copySpeech}>Copier le discours ↗</button>
            </div>
            <article className="speech-card">
              <div className="speech-card-top"><span className="result-kicker">VOTRE PITCH</span><span className="result-duration">◷ {form.duration} min environ</span></div>
              <h3>{speech.title}</h3>
              {speech.sections.map((section, index) => (
                <div className="speech-part" key={`${section.heading}-${index}`}>
                  <h4><span>{String(index + 1).padStart(2, "0")}</span>{section.heading}</h4>
                  <p>{section.content}</p>
                </div>
              ))}
            </article>

            <div className="theme-section">
              <div className="section-heading">
                <div><span className="step-label">ÉTAPE 03</span><h2>Choisissez votre univers visuel</h2></div>
                <span className="section-aside">Votre PowerPoint sera créé automatiquement.</span>
              </div>
              <div className="theme-grid">
                {themes.map((theme) => (
                  <button type="button" key={theme.id} className={`theme-card ${selectedTheme === theme.id ? "selected" : ""}`} onClick={() => handleThemeSelect(theme.id)} disabled={loadingPpt}>
                    <div className={`theme-preview preview-${theme.id}`}>
                      <div className="preview-top"><span style={{ background: theme.colors[1] }} /><span /><span /></div>
                      <div className="preview-title" style={{ color: theme.colors[2] }} />
                      <div className="preview-line" style={{ background: theme.colors[1] }} />
                      <div className="preview-lines"><i /><i /><i /></div>
                      <div className="preview-footer">PITCHCRAFT</div>
                    </div>
                    <div className="theme-card-info"><div><h3>{theme.name}</h3><span>{theme.label}</span></div><span className="theme-check">{selectedTheme === theme.id ? "✓" : "↗"}</span></div>
                    <p>{theme.description}</p>
                  </button>
                ))}
              </div>
              {loadingPpt && <div className="generating-ppt"><span className="spinner" /> Création de votre PowerPoint...</div>}
              {downloadUrl && <a className="download-button" href={downloadUrl}><span>↓</span> Télécharger ma présentation PowerPoint (.pptx)</a>}
            </div>
          </section>
        )}
      </main>

      <footer className="footer"><span className="brand"><span className="brand-mark">✳</span> PitchCraft</span><span>Donnez de la force à vos idées.</span></footer>
    </div>
  );
}

export default App;
