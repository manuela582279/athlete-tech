import axios from "axios";

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY?.trim() || "";
const GROQ_MODEL = import.meta.env.VITE_GROQ_MODEL?.trim() || "";
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

export const nutritionAIService = {
  async generateDiet(userInfo) {
    if (!GROQ_API_KEY || GROQ_API_KEY.length === 0) {
      console.error("GROQ_API_KEY não está configurada. Valor recebido:", import.meta.env.VITE_GROQ_API_KEY);
      throw new Error("Chave da API Groq não configurada. Verifique sua variável VITE_GROQ_API_KEY no arquivo .env");
    }

    const prompt = `
Você é um nutricionista especialista em esporte. Com base nas informações do usuário, crie uma dieta personalizada detalhada.

**Informações do Usuário:**
- Nome: ${userInfo.name}
- Idade: ${userInfo.age} anos
- Peso: ${userInfo.weight} kg
- Altura: ${userInfo.height} cm
- Gênero: ${userInfo.gender}
- Nível de atividade física: ${userInfo.activityLevel}
- Esporte/Atividade: ${userInfo.sport}
- Objetivo: ${userInfo.goals}
- Restrições alimentares: ${userInfo.restrictions || "Nenhuma"}
- Alergias: ${userInfo.allergies || "Nenhuma"}
- Preferências de alimentos: ${userInfo.preferences || "Nenhuma"}
- Objetivo calórico: ${userInfo.calorieGoal || "Manutenção"}

**Solicitação:**
Criar um plano alimentar de 7 dias com:
1. Distribuição de macronutrientes recomendada
2. Café da manhã, almoço, lanche da tarde e jantar para cada dia
3. Alimentos específicos com quantidades
4. Hidratação recomendada
5. Dicas de nutrição para o esporte
6. Suplementos recomendados (se aplicável)
7. Importante: Explicar os benefícios de cada refeição para os objetivos

Formato a resposta de forma clara e organizada, com emojis para melhor visualização.
`;

    if (!GROQ_MODEL || GROQ_MODEL.length === 0) {
      console.error("GROQ_MODEL não está configurado. Valor recebido:", import.meta.env.VITE_GROQ_MODEL);
      throw new Error(
        "Modelo Groq não configurado. Defina `VITE_GROQ_MODEL` no arquivo .env com um modelo suportado (veja https://console.groq.com/docs/deprecations)."
      );
    }

    try {
      const response = await axios.post(
        GROQ_API_URL,
        {
          model: GROQ_MODEL,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.7,
          max_tokens: 2000,
        },
        {
          headers: {
            Authorization: `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );

      return response.data.choices[0].message.content;
    } catch (error) {
      console.error("Erro ao gerar dieta:", error);
      const remoteMsg = error.response?.data?.error?.message || "";
      if (typeof remoteMsg === "string" && /decommissioned|no longer supported|deprecated/i.test(remoteMsg)) {
        throw new Error(
          "O modelo configurado foi descontinuado. Atualize `VITE_GROQ_MODEL` no seu .env com um modelo suportado (ver https://console.groq.com/docs/deprecations)."
        );
      }
      throw new Error(remoteMsg || "Erro ao gerar dieta com IA");
    }
  },

  async generateMealOptions(userInfo, mealType) {
    if (!GROQ_API_KEY || GROQ_API_KEY.length === 0) {
      console.error("GROQ_API_KEY não está configurada. Valor recebido:", import.meta.env.VITE_GROQ_API_KEY);
      throw new Error("Chave da API Groq não configurada. Verifique sua variável VITE_GROQ_API_KEY no arquivo .env");
    }

    const prompt = `
Você é um nutricionista especialista em esporte.

Gere 5 opções diferentes para ${mealType} considerando:
- Objetivo: ${userInfo.goals}
- Restrições alimentares: ${userInfo.restrictions || "Nenhuma"}
- Alergias: ${userInfo.allergies || "Nenhuma"}

Para cada opção, forneça:
1. Nome do prato
2. Ingredientes com quantidades
3. Modo de preparo
4. Informações nutricionais (calorias, proteína, carbos, gordura)
5. Por que este prato é bom para seu objetivo

Use emojis para melhor apresentação.
`;

    if (!GROQ_MODEL || GROQ_MODEL.length === 0) {
      console.error("GROQ_MODEL não está configurado. Valor recebido:", import.meta.env.VITE_GROQ_MODEL);
      throw new Error(
        "Modelo Groq não configurado. Defina `VITE_GROQ_MODEL` no arquivo .env com um modelo suportado (veja https://console.groq.com/docs/deprecations)."
      );
    }

    try {
      const response = await axios.post(
        GROQ_API_URL,
        {
          model: GROQ_MODEL,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.7,
          max_tokens: 1500,
        },
        {
          headers: {
            Authorization: `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );

      return response.data.choices[0].message.content;
    } catch (error) {
      console.error("Erro ao gerar opções de refeição:", error);
      const remoteMsg = error.response?.data?.error?.message || "";
      if (typeof remoteMsg === "string" && /decommissioned|no longer supported|deprecated/i.test(remoteMsg)) {
        throw new Error(
          "O modelo configurado foi descontinuado. Atualize `VITE_GROQ_MODEL` no seu .env com um modelo suportado (ver https://console.groq.com/docs/deprecations)."
        );
      }
      throw new Error(remoteMsg || "Erro ao gerar opções de refeição");
    }
  },

  async generateSupplementPlan(userInfo) {
    if (!GROQ_API_KEY || GROQ_API_KEY.length === 0) {
      console.error("GROQ_API_KEY não está configurada. Valor recebido:", import.meta.env.VITE_GROQ_API_KEY);
      throw new Error("Chave da API Groq não configurada. Verifique sua variável VITE_GROQ_API_KEY no arquivo .env");
    }

    const prompt = `
Você é um nutricionista especialista em esporte.

Crie um plano de suplementação personalizado para:
- Objetivo: ${userInfo.goals}
- Esporte: ${userInfo.sport}
- Nível de atividade: ${userInfo.activityLevel}

Para cada suplemento recomendado, forneça:
1. Nome do suplemento
2. Dosagem recomendada
3. Melhor hora para tomar
4. Benefícios para seu objetivo
5. Possíveis restrições ou contraindicações

Lembrando: Sempre recomende que o usuário consulte um profissional de saúde.
Use emojis para melhor apresentação.
`;

    if (!GROQ_MODEL || GROQ_MODEL.length === 0) {
      console.error("GROQ_MODEL não está configurado. Valor recebido:", import.meta.env.VITE_GROQ_MODEL);
      throw new Error(
        "Modelo Groq não configurado. Defina `VITE_GROQ_MODEL` no arquivo .env com um modelo suportado (veja https://console.groq.com/docs/deprecations)."
      );
    }

    try {
      const response = await axios.post(
        GROQ_API_URL,
        {
          model: GROQ_MODEL,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.7,
          max_tokens: 1200,
        },
        {
          headers: {
            Authorization: `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );

      return response.data.choices[0].message.content;
    } catch (error) {
      console.error("Erro ao gerar plano de suplementação:", error);
      const remoteMsg = error.response?.data?.error?.message || "";
      if (typeof remoteMsg === "string" && /decommissioned|no longer supported|deprecated/i.test(remoteMsg)) {
        throw new Error(
          "O modelo configurado foi descontinuado. Atualize `VITE_GROQ_MODEL` no seu .env com um modelo suportado (ver https://console.groq.com/docs/deprecations)."
        );
      }
      throw new Error(remoteMsg || "Erro ao gerar plano de suplementação");
    }
  },
};
