import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { nutritionAIService } from "../../services/nutritionAI";
import "./AmateurNutritionAI.module.css";
import styles from "./AmateurNutritionAI.module.css";

export default function AmateurNutritionAI() {
  const { user } = useAuth();
  const [step, setStep] = useState("form"); // 'form', 'loading', 'result'
  const [loading, setLoading] = useState(false);
  const [selectedTab, setSelectedTab] = useState("diet"); // 'diet', 'meals', 'supplements'
  const [generatedContent, setGeneratedContent] = useState({
    diet: null,
    meals: null,
    supplements: null,
  });

  const [form, setForm] = useState({
    name: user?.name || "",
    age: user?.age || "",
    weight: "",
    height: "",
    gender: user?.gender || "masculino",
    activityLevel: "moderado",
    sport: user?.sport || "",
    goals: "ganho-muscular",
    restrictions: "",
    allergies: "",
    preferences: "",
    calorieGoal: "manutencao",
  });

  const [mealType, setMealType] = useState("café da manhã");

  // Atualizar formulário ao carregarem dados do usuário
  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        name: user.name || prev.name,
        age: user.age || prev.age,
        gender: user.gender || prev.gender,
        sport: user.sport || prev.sport,
      }));
    }
  }, [user]);

  const activityLevels = [
    { value: "sedentario", label: "Sedentário (pouca atividade)" },
    { value: "leve", label: "Leve (1-3 dias/semana)" },
    { value: "moderado", label: "Moderado (3-5 dias/semana)" },
    { value: "intenso", label: "Intenso (6-7 dias/semana)" },
    { value: "muito-intenso", label: "Muito Intenso (2x por dia)" },
  ];

  const goals = [
    { value: "ganho-muscular", label: "🏋️ Ganho Muscular" },
    { value: "perda-peso", label: "🔥 Perda de Peso" },
    { value: "resistencia", label: "⚡ Resistência e Energia" },
    { value: "performance", label: "🚀 Melhorar Performance" },
    { value: "manutencao", label: "⚖️ Manutenção" },
    { value: "recuperacao", label: "🏥 Recuperação" },
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleGenerateDiet = async () => {
    if (!validateForm()) return;

    setLoading(true);
    setStep("loading");
    try {
      const diet = await nutritionAIService.generateDiet(form);
      setGeneratedContent((prev) => ({ ...prev, diet }));
      setStep("result");
      setSelectedTab("diet");
    } catch (error) {
      alert("Erro ao gerar dieta: " + error.message);
      setStep("form");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMeals = async () => {
    setLoading(true);
    try {
      const meals = await nutritionAIService.generateMealOptions(
        form,
        mealType
      );
      setGeneratedContent((prev) => ({ ...prev, meals }));
      setSelectedTab("meals");
    } catch (error) {
      alert("Erro ao gerar opções de refeição: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateSupplements = async () => {
    setLoading(true);
    try {
      const supplements = await nutritionAIService.generateSupplementPlan(form);
      setGeneratedContent((prev) => ({ ...prev, supplements }));
      setSelectedTab("supplements");
    } catch (error) {
      alert("Erro ao gerar plano de suplementação: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    if (!form.name.trim() || !form.age || !form.weight || !form.height) {
      alert(
        "Por favor, preencha todos os dados pessoais (nome, idade, peso, altura)"
      );
      return false;
    }
    if (!form.sport.trim()) {
      alert("Por favor, indique seu esporte ou atividade física");
      return false;
    }
    return true;
  };

  const handleDownloadDiet = () => {
    if (!generatedContent.diet) return;

    const element = document.createElement("a");
    const file = new Blob([generatedContent.diet], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `dieta_${form.name}_${new Date().toLocaleDateString()}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleResetForm = () => {
    setStep("form");
    setForm({
      name: user?.name || "",
      age: "",
      weight: "",
      height: "",
      gender: "masculino",
      activityLevel: "moderado",
      sport: "",
      goals: "ganho-muscular",
      restrictions: "",
      allergies: "",
      preferences: "",
      calorieGoal: "manutencao",
    });
    setGeneratedContent({
      diet: null,
      meals: null,
      supplements: null,
    });
  };

  if (step === "loading") {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: "60vh" }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            className="spinner-border"
            style={{ color: "var(--at-primary)", width: 50, height: 50 }}
          />
          <div
            style={{
              marginTop: "1rem",
              color: "var(--at-muted)",
              fontSize: "1rem",
            }}
          >
            ✨ Gerando sua dieta personalizada com IA...
          </div>
          <div
            style={{
              marginTop: "0.5rem",
              color: "var(--at-muted)",
              fontSize: "0.85rem",
            }}
          >
            Isso pode levar alguns segundos
          </div>
        </div>
      </div>
    );
  }

  if (step === "result") {
    return (
      <div className={styles.container}>
        <div className="page-heading">
          <h1>🍽️ Sua Dieta Personalizada com IA</h1>
          <p>Plano de nutrição criado especialmente para você</p>
        </div>

        <div className={styles.tabsContainer}>
          <button
            className={`${styles.tabButton} ${
              selectedTab === "diet" ? styles.activeTab : ""
            }`}
            onClick={() => setSelectedTab("diet")}
          >
            📋 Plano Semanal
          </button>
          <button
            className={`${styles.tabButton} ${
              selectedTab === "meals" ? styles.activeTab : ""
            }`}
            onClick={() => setSelectedTab("meals")}
          >
            🥗 Opções de Refeições
          </button>
          <button
            className={`${styles.tabButton} ${
              selectedTab === "supplements" ? styles.activeTab : ""
            }`}
            onClick={() => setSelectedTab("supplements")}
          >
            💊 Suplementação
          </button>
        </div>

        <div className={styles.contentArea}>
          {selectedTab === "diet" && generatedContent.diet && (
            <div className={styles.dietContent}>
              <div className={styles.dietText}>
                {generatedContent.diet.split("\n").map((line, idx) => (
                  <p key={idx}>{line}</p>
                ))}
              </div>
              <button
                className="btn btn-primary"
                onClick={handleDownloadDiet}
                style={{ marginTop: "1.5rem" }}
              >
                📥 Baixar Dieta em TXT
              </button>
            </div>
          )}

          {selectedTab === "meals" && (
            <div>
              <div style={{ marginBottom: "1.5rem" }}>
                <label htmlFor="mealType" className="form-label">
                  Tipo de Refeição:
                </label>
                <select
                  id="mealType"
                  className="form-select"
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value)}
                  style={{
                    backgroundColor: "var(--at-card)",
                    color: "var(--at-text)",
                    border: "1px solid var(--at-border)",
                  }}
                >
                  <option value="café da manhã">☀️ Café da Manhã</option>
                  <option value="almoço">🍴 Almoço</option>
                  <option value="lanche da tarde">🥤 Lanche da Tarde</option>
                  <option value="jantar">🌙 Jantar</option>
                  <option value="pré-treino">⚡ Pré-Treino</option>
                  <option value="pós-treino">💪 Pós-Treino</option>
                </select>

                <button
                  className="btn btn-primary mt-3"
                  onClick={handleGenerateMeals}
                  disabled={loading}
                >
                  {loading ? "Gerando..." : "Gerar Opções de Refeição"}
                </button>
              </div>

              {generatedContent.meals && (
                <div className={styles.dietContent}>
                  <div className={styles.dietText}>
                    {generatedContent.meals.split("\n").map((line, idx) => (
                      <p key={idx}>{line}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {selectedTab === "supplements" && (
            <div>
              <button
                className="btn btn-primary mb-3"
                onClick={handleGenerateSupplements}
                disabled={loading}
              >
                {loading ? "Gerando..." : "Gerar Plano de Suplementação"}
              </button>

              {generatedContent.supplements && (
                <div className={styles.dietContent}>
                  <div className={styles.dietText}>
                    {generatedContent.supplements.split("\n").map((line, idx) => (
                      <p key={idx}>{line}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div style={{ marginTop: "2rem", textAlign: "center" }}>
          <button className="btn btn-secondary" onClick={handleResetForm}>
            ↩️ Criar Novo Plano
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className="page-heading">
        <h1>🍽️ Gerador de Dieta com IA</h1>
        <p>Crie sua dieta personalizada em segundos</p>
      </div>

      <div className={styles.formContainer}>
        <div className="row g-3">
          {/* Dados Pessoais */}
          <div className="col-12">
            <h5 style={{ color: "var(--at-primary)", marginBottom: "1rem" }}>
              📋 Dados Pessoais
            </h5>
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="name" className="form-label">
              Nome:
            </label>
            <input
              type="text"
              id="name"
              name="name"
              className="form-control"
              value={form.name}
              onChange={handleInputChange}
              placeholder="Seu nome completo"
            />
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="age" className="form-label">
              Idade:
            </label>
            <input
              type="number"
              id="age"
              name="age"
              className="form-control"
              value={form.age}
              onChange={handleInputChange}
              placeholder="Anos"
              min="1"
              max="120"
            />
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="weight" className="form-label">
              Peso (kg):
            </label>
            <input
              type="number"
              id="weight"
              name="weight"
              className="form-control"
              value={form.weight}
              onChange={handleInputChange}
              placeholder="Peso em kg"
              min="1"
              step="0.1"
            />
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="height" className="form-label">
              Altura (cm):
            </label>
            <input
              type="number"
              id="height"
              name="height"
              className="form-control"
              value={form.height}
              onChange={handleInputChange}
              placeholder="Altura em cm"
              min="1"
            />
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="gender" className="form-label">
              Gênero:
            </label>
            <select
              id="gender"
              name="gender"
              className="form-select"
              value={form.gender}
              onChange={handleInputChange}
            >
              <option value="masculino">Masculino</option>
              <option value="feminino">Feminino</option>
              <option value="outro">Outro</option>
            </select>
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="sport" className="form-label">
              Esporte/Atividade: *
            </label>
            <input
              type="text"
              id="sport"
              name="sport"
              className="form-control"
              value={form.sport}
              onChange={handleInputChange}
              placeholder="Ex: Futebol, Musculação, Corrida, etc"
            />
          </div>

          {/* Nível de Atividade e Objetivos */}
          <div className="col-12">
            <h5 style={{ color: "var(--at-primary)", marginBottom: "1rem" }}>
              🎯 Atividade e Objetivos
            </h5>
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="activityLevel" className="form-label">
              Nível de Atividade Física:
            </label>
            <select
              id="activityLevel"
              name="activityLevel"
              className="form-select"
              value={form.activityLevel}
              onChange={handleInputChange}
            >
              {activityLevels.map((level) => (
                <option key={level.value} value={level.value}>
                  {level.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="goals" className="form-label">
              Seu Objetivo Principal:
            </label>
            <select
              id="goals"
              name="goals"
              className="form-select"
              value={form.goals}
              onChange={handleInputChange}
            >
              {goals.map((goal) => (
                <option key={goal.value} value={goal.value}>
                  {goal.label}
                </option>
              ))}
            </select>
          </div>

          {/* Restrições e Preferências */}
          <div className="col-12">
            <h5 style={{ color: "var(--at-primary)", marginBottom: "1rem" }}>
              ⚠️ Restrições e Preferências
            </h5>
          </div>

          <div className="col-12">
            <label htmlFor="restrictions" className="form-label">
              Restrições Alimentares (dieta, vegetariano, etc):
            </label>
            <textarea
              id="restrictions"
              name="restrictions"
              className="form-control"
              value={form.restrictions}
              onChange={handleInputChange}
              placeholder="Ex: Vegetariano, sem glúten, sem lactose..."
              rows="2"
            />
          </div>

          <div className="col-12">
            <label htmlFor="allergies" className="form-label">
              Alergias e Intolerâncias:
            </label>
            <textarea
              id="allergies"
              name="allergies"
              className="form-control"
              value={form.allergies}
              onChange={handleInputChange}
              placeholder="Ex: Amendoim, frutos do mar, leite..."
              rows="2"
            />
          </div>

          <div className="col-12">
            <label htmlFor="preferences" className="form-label">
              Preferências de Alimentos:
            </label>
            <textarea
              id="preferences"
              name="preferences"
              className="form-control"
              value={form.preferences}
              onChange={handleInputChange}
              placeholder="Ex: Gosto de frango, não gosto de peixe, prefiro comida caseira..."
              rows="2"
            />
          </div>

          <div className="col-12">
            <label htmlFor="calorieGoal" className="form-label">
              Meta Calórica:
            </label>
            <select
              id="calorieGoal"
              name="calorieGoal"
              className="form-select"
              value={form.calorieGoal}
              onChange={handleInputChange}
            >
              <option value="manutencao">Manutenção (mesmas calorias)</option>
              <option value="superavit">Superávit (ganho de peso)</option>
              <option value="deficit">Déficit (perda de peso)</option>
              <option value="customizado">Customizado (indique objetivo)</option>
            </select>
          </div>

          {/* Botão Submit */}
          <div className="col-12">
            <button
              className="btn btn-primary w-100"
              onClick={handleGenerateDiet}
              disabled={loading}
              style={{
                padding: "0.75rem",
                fontSize: "1rem",
                fontWeight: "600",
                marginTop: "1rem",
              }}
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  ></span>
                  Gerando Dieta...
                </>
              ) : (
                "✨ Gerar Minha Dieta Personalizada"
              )}
            </button>
          </div>

          {/* Informações */}
          <div className="col-12">
            <div
              className="alert alert-info"
              style={{
                backgroundColor: "rgba(0, 229, 255, 0.1)",
                border: "1px solid var(--at-primary)",
                color: "var(--at-text)",
              }}
            >
              <strong>💡 Dica:</strong> Depois que gerar sua dieta, você poderá
              gerar opções de refeições para cada momento do dia e um plano de
              suplementação personalizado!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
