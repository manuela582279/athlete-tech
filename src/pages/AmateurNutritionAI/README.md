# 🍽️ Gerador de Dieta com IA para Amadores

## 📋 Visão Geral

O **Gerador de Dieta com IA** é uma funcionalidade exclusiva para amadores que permite criar dietas personalizadas utilizando inteligência artificial (Groq - Mixtral 8x7b).

## 🎯 Funcionalidades

### 1. **Gerar Dieta Personalizada**
- Coleta dados do amador (peso, altura, idade, objetivos, etc.)
- Gera um plano de nutrição de 7 dias
- Inclui macronutrientes, alimentos específicos com quantidades
- Recomendações de hidratação e suplementos

### 2. **Gerar Opções de Refeições**
- 5 opções personalizadas para cada tipo de refeição
- Incluem:
  - Café da manhã
  - Almoço
  - Lanche da tarde
  - Jantar
  - Pré-treino
  - Pós-treino
- Cada opção com receita, modo de preparo e informações nutricionais

### 3. **Gerar Plano de Suplementação**
- Recomendações personalizadas baseadas no objetivo
- Inclui dosagem, melhor hora para tomar
- Benefícios e possíveis restrições

## 🚀 Como Usar

### Passo 1: Acessar o Gerador
1. Faça login como **Amador**
2. Vá para a seção **Nutrição** no sidebar
3. Clique em **"Dieta com IA"**

### Passo 2: Preencher o Formulário

#### 📋 Dados Pessoais
- **Nome**: Seu nome completo
- **Idade**: Sua idade em anos
- **Peso**: Em kg (use ponto para decimais)
- **Altura**: Em cm
- **Gênero**: Masculino, Feminino ou Outro
- **Esporte/Atividade**: Ex: Futebol, Musculação, Corrida, etc. (obrigatório)

#### 🎯 Atividade e Objetivos
- **Nível de Atividade Física**:
  - Sedentário (pouca atividade)
  - Leve (1-3 dias/semana)
  - Moderado (3-5 dias/semana)
  - Intenso (6-7 dias/semana)
  - Muito Intenso (2x por dia)

- **Seu Objetivo Principal**:
  - 🏋️ Ganho Muscular
  - 🔥 Perda de Peso
  - ⚡ Resistência e Energia
  - 🚀 Melhorar Performance
  - ⚖️ Manutenção
  - 🏥 Recuperação

#### ⚠️ Restrições e Preferências
- **Restrições Alimentares**: Ex: Vegetariano, sem glúten, sem lactose
- **Alergias e Intolerâncias**: Ex: Amendoim, frutos do mar, leite
- **Preferências de Alimentos**: Alimentos que gosta ou não gosta
- **Meta Calórica**:
  - Manutenção (mesmas calorias)
  - Superávit (ganho de peso)
  - Déficit (perda de peso)
  - Customizado

### Passo 3: Gerar Dieta
1. Clique em **"✨ Gerar Minha Dieta Personalizada"**
2. Aguarde a IA processar (pode levar alguns segundos)
3. Seu plano será exibido na aba **"📋 Plano Semanal"**

### Passo 4: Explorar Outras Abas

#### 🥗 Opções de Refeições
1. Selecione o tipo de refeição no dropdown
2. Clique em **"Gerar Opções de Refeição"**
3. Veja 5 opções diferentes com receitas completas

#### 💊 Suplementação
1. Clique em **"Gerar Plano de Suplementação"**
2. Receba recomendações personalizadas
3. Com dosagem e melhores horários

### Passo 5: Salvar/Compartilhar
- **Baixar Dieta**: Clique em **"📥 Baixar Dieta em TXT"** para salvar no seu computador
- **Criar Novo Plano**: Clique em **"↩️ Criar Novo Plano"** para gerar uma nova dieta

## ⚙️ Configuração Técnica

### Requisitos de Ambiente
```
VITE_GROQ_API_KEY=sua_chave_api_aqui
VITE_GROQ_MODEL=seu_modelo_groq_aqui  # Ex: llama-3.1-13b (ver recomendações em https://console.groq.com/docs/deprecations)
```

### Tecnologias Utilizadas
- **IA**: Groq API (configurável via `VITE_GROQ_MODEL`)
- **Frontend**: React + Bootstrap
- **HTTP Client**: Axios
## 💡 Dicas

1. **Seja Específico**: Quanto mais detalhes fornecer, melhor a IA personalizará a dieta
2. **Atualize Regularmente**: Gere novas dietas conforme evolui seus objetivos
3. **Adapte Conforme Necessário**: Use as opções de refeições para variar seu cardápio
4. **Consulte Profissionais**: Sempre consulte um nutricionista licenciado antes de fazer grandes mudanças alimentares

## 🔐 Segurança

- Suas informações são processadas localmente
- Apenas amadores têm acesso a esta funcionalidade
- As dietas são geradas em tempo real, sem armazenamento permanente

## ❓ Perguntas Frequentes

**P: Posso usar esta dieta profissionalmente?**
R: Esta funcionalidade é destinada a amadores para fins educacionais. Para uso profissional, consulte um nutricionista certificado.

**P: Com que frequência devo gerar uma nova dieta?**
R: Recomenda-se gerar uma nova dieta a cada 4-6 semanas ou quando seus objetivos mudarem.

**P: A IA considera minhas alergias?**
R: Sim! Certifique-se de preencher o campo "Alergias e Intolerâncias" corretamente.

**P: Posso baixar a dieta depois?**
R: Sim, use o botão "Baixar Dieta em TXT" que aparece após gerar sua dieta.

## 🐛 Problemas Comuns

**"Erro ao gerar dieta"**
- Certifique-se de que `VITE_GROQ_API_KEY` está configurada
- Verifique sua conexão com a internet
- Verifique se preencheu todos os campos obrigatórios

**"Campo obrigatório não preenchido"**
- Todos os campos com * são obrigatórios
- Especialmente: nome, idade, peso, altura e esporte/atividade

---

📧 **Suporte**: Em caso de dúvidas, entre em contato com o suporte da plataforma.
