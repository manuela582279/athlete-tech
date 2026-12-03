import axios from "axios";
import { filterAthletesByOrganization } from "../utils/athleteScope";

// Base URL — swap to real C# API when ready
const API_BASE = import.meta.env.VITE_API_URL || "/api";

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
});

export const authService = {
  register: async (payload) => {
    const response = await api.post("/v1/auth/register", payload);
    return response.data;
  },

  login: async (payload) => {
    const response = await api.post("/v1/auth/login", payload);
    return response.data;
  },
};

export const getApiErrorMessage = (error, fallback) => {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => item?.msg)
      .filter((message) => typeof message === "string");
    if (messages.length) return messages.join(", ");
  }
  return fallback;
};

// Auth interceptor (JWT placeholder)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("at_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─────────────────────────────────────────────
//  FAKE DATA — substituir pelos endpoints reais
// ─────────────────────────────────────────────
const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms));

const getAthleteSubCategory = (age) => {
  const athleteAge = Number(age);
  if (!Number.isFinite(athleteAge) || athleteAge <= 0) return "Sub19";
  if (athleteAge <= 13) return "Sub13";
  if (athleteAge <= 15) return "Sub15";
  if (athleteAge <= 17) return "Sub17";
  if (athleteAge <= 19) return "Sub19";
  if (athleteAge <= 21) return "Sub21";
  return "Adulto";
};

const ATHLETES_STORAGE_KEY = "athlete-tech-athletes";
const PHYSIO_MONITORING_STORAGE_KEY = "athlete-tech-health-records";
const SESSIONS_STORAGE_KEY = "athlete-tech-sessions";
const DEMO_ATHLETE_IDS = new Set([1, 2, 3, 4, 5, 6, 7, 8]);

const loadAthletes = () => {
  try {
    const saved = window.localStorage.getItem(ATHLETES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const athletes = parsed.filter(
          (athlete) => !DEMO_ATHLETE_IDS.has(Number(athlete.id)),
        );
        if (athletes.length !== parsed.length) {
          saveAthletes(athletes);
        }
        return athletes;
      }
    }
  } catch {
    // Start with an empty list if storage is unavailable or corrupted.
  }

  return [];
};

const saveAthletes = (list) => {
  window.localStorage.setItem(ATHLETES_STORAGE_KEY, JSON.stringify(list));
};

const loadPhysioMonitoring = () => {
  try {
    const saved = window.localStorage.getItem(PHYSIO_MONITORING_STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const savePhysioMonitoring = (list) => {
  window.localStorage.setItem(
    PHYSIO_MONITORING_STORAGE_KEY,
    JSON.stringify(list),
  );
};

const loadSessions = () => {
  try {
    const saved = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveSessions = (list) => {
  window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(list));
};

let ATHLETES = loadAthletes();

const getAthleteById = (id) =>
  ATHLETES.find((athlete) => Number(athlete.id) === Number(id));

const withAthletePhoto = (record) => ({
  ...record,
  athletePhoto: getAthleteById(record.athleteId)?.photo || "",
});

const AI_ANALYSES = [];
const SESSIONS = loadSessions();
const PHYSICAL_PREPARATION_SESSIONS = [];

const PHYSIO_MONITORING = loadPhysioMonitoring();

const NOTIFICATIONS = [];

// ─────────────────────────────────────────────
//  Service Functions
// ─────────────────────────────────────────────
export const athleteService = {
  getAll: async (params = {}) => {
    await delay();
    let data = [...ATHLETES];
    if (params.organizationScoped) {
      data = filterAthletesByOrganization(data, params.organization);
    }
    if (params.status) data = data.filter((a) => a.status === params.status);
    if (params.search)
      data = data.filter(
        (a) =>
          a.name.toLowerCase().includes(params.search.toLowerCase()) ||
          a.sport.toLowerCase().includes(params.search.toLowerCase()),
      );
    return { data, total: data.length };
    // Real: return api.get('/athletes', { params })
  },

  getById: async (id) => {
    await delay(300);
    const athlete = ATHLETES.find((a) => a.id === Number(id));
    if (!athlete) throw new Error("Atleta não encontrado");
    const analyses = AI_ANALYSES.filter((a) => a.athleteId === Number(id));
    const sessions = SESSIONS.filter((s) => s.athleteId === Number(id));
    return { ...athlete, analyses, sessions };
    // Real: return api.get(`/athletes/${id}`)
  },

  create: async (data) => {
    await delay();
    const newAthlete = {
      ...data,
      id: Date.now(),
      sessions: 0,
      overallScore: 0,
      avatar: data.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
    };
    ATHLETES.unshift(newAthlete);
      saveAthletes(ATHLETES);
    return newAthlete;
    // Real: return api.post('/athletes', data)
  },

  update: async (id, data) => {
    await delay();
    const index = ATHLETES.findIndex((a) => a.id === Number(id));
    if (index === -1) throw new Error("Atleta não encontrado");

    const updatedAthlete = {
      ...ATHLETES[index],
      ...data,
      id: ATHLETES[index].id,
      avatar: data.name
        ? data.name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()
        : ATHLETES[index].avatar,
    };

    ATHLETES[index] = updatedAthlete;
    saveAthletes(ATHLETES);
    return updatedAthlete;
    // Real: return api.put(`/athletes/${id}`, data)
  },

  delete: async (id) => {
    await delay();
    const index = ATHLETES.findIndex((a) => a.id === Number(id));
    if (index === -1) throw new Error("Atleta não encontrado");
    ATHLETES.splice(index, 1);
    saveAthletes(ATHLETES);
    return { success: true };
    // Real: return api.delete(`/athletes/${id}`)
  },
};

export const analysisService = {
  getAll: async (params = {}) => {
    await delay();
    let data = AI_ANALYSES.map(withAthletePhoto);
    if (params.athleteId)
      data = data.filter((a) => a.athleteId === Number(params.athleteId));
    if (params.status) data = data.filter((a) => a.status === params.status);
    return { data, total: data.length };
    // Real: return api.get('/analyses', { params })
  },

  getById: async (id) => {
    await delay(300);
    const analysis = AI_ANALYSES.find((a) => a.id === Number(id));
    if (!analysis) throw new Error("Análise não encontrada");
    return withAthletePhoto(analysis);
    // Real: return api.get(`/analyses/${id}`)
  },

  uploadVideo: async (athleteId, file, onProgress) => {
    await delay(2000);
    // Simulate upload progress
    for (let i = 0; i <= 100; i += 10) {
      await delay(100);
      onProgress?.(i);
    }
    return {
      analysisId: Date.now(),
      status: "processing",
      message: "Vídeo enviado. Análise em processamento.",
    };
    // Real:
    // const formData = new FormData()
    // formData.append('file', file)
    // formData.append('athleteId', athleteId)
    // return api.post('/analyses/upload', formData, {
    //   headers: { 'Content-Type': 'multipart/form-data' },
    //   onUploadProgress: (e) => onProgress?.(Math.round(e.loaded * 100 / e.total))
    // })
  },
};

export const sessionService = {
  getAll: async (params = {}) => {
    await delay();
    let data = SESSIONS.map(withAthletePhoto);
    if (params.athleteId)
      data = data.filter((s) => s.athleteId === Number(params.athleteId));
    if (params.date) data = data.filter((s) => s.date === params.date);
    if (params.status) data = data.filter((s) => s.status === params.status);
    if (params.category)
      data = data.filter((s) => s.category === params.category);
    return { data, total: data.length };
    // Real: return api.get('/sessions', { params })
  },
  create: async (session) => {
    await delay();
    const scout =
      session.category === "jogo" && session.scout
        ? {
            ...session.scout,
            setsWon: Number(session.scout.setsWon),
            setsLost: Number(session.scout.setsLost),
          }
        : session.scout;

    if (
      scout &&
      session.category === "jogo" &&
      (!Number.isInteger(scout.setsWon) ||
        !Number.isInteger(scout.setsLost) ||
        scout.setsWon < 0 ||
        scout.setsLost < 0 ||
        scout.setsWon > 3 ||
        scout.setsLost > 3 ||
        scout.setsWon + scout.setsLost > 5)
    ) {
      throw new Error("Uma partida de vôlei pode ter no máximo 5 sets.");
    }

    const newSession = {
      ...session,
      ...(scout ? { scout } : {}),
      id: SESSIONS.length + 1,
      status: "done", // Assumindo que é uma sessão que ocorreu
      aiAnalysis: false,
      score: null,
      athleteName:
        ATHLETES.find((a) => a.id === Number(session.athleteId))?.name ||
        "Desconhecido",
    };
    SESSIONS.push(newSession);
    saveSessions(SESSIONS);
    return newSession;
    // Real: return api.post('/sessions', session)
  },
};

export const physicalPreparationService = {
  getAll: async (params = {}) => {
    await delay();
    let data = PHYSICAL_PREPARATION_SESSIONS.map(withAthletePhoto);
    if (params.athleteId)
      data = data.filter((s) => s.athleteId === Number(params.athleteId));
    if (params.search)
      data = data.filter((s) => {
        const query = params.search.toLowerCase();
        return (
          (s.athleteName || "").toLowerCase().includes(query) ||
          (s.trainingType || "").toLowerCase().includes(query) ||
          (s.gameType || "").toLowerCase().includes(query)
        );
      });
    data.sort((a, b) =>
      `${b.date}`.localeCompare(`${a.date}`, undefined, { numeric: true }),
    );
    return { data, total: data.length };
  },

  create: async (record) => {
    await delay();
    const athlete = ATHLETES.find((a) => a.id === Number(record.athleteId));
    const newRecord = {
      id: PHYSICAL_PREPARATION_SESSIONS.length + 1,
      athleteId: Number(record.athleteId),
      athleteName: athlete?.name || "Atleta não identificado",
      trainingType: record.trainingType,
      gameType: record.gameType,
      effortLevel: Number(record.effortLevel),
      date: record.date,
    };
    PHYSICAL_PREPARATION_SESSIONS.push(newRecord);
    return newRecord;
  },

  update: async (id, record) => {
    await delay();
    const index = PHYSICAL_PREPARATION_SESSIONS.findIndex(
      (item) => item.id === Number(id),
    );

    if (index === -1) {
      throw new Error("Registro não encontrado");
    }

    const athlete = ATHLETES.find((a) => a.id === Number(record.athleteId));
    const updatedRecord = {
      ...PHYSICAL_PREPARATION_SESSIONS[index],
      athleteId: Number(record.athleteId),
      athleteName: athlete?.name || "Atleta não identificado",
      trainingType: record.trainingType,
      gameType: record.gameType,
      effortLevel: Number(record.effortLevel),
      date: record.date,
    };

    PHYSICAL_PREPARATION_SESSIONS[index] = updatedRecord;
    return updatedRecord;
  },
};

export const physiotherapyService = {
  getAll: async (params = {}) => {
    await delay();
    let data = [...PHYSIO_MONITORING];
    if (params.specialty)
      data = data.filter((r) => r.specialty === params.specialty);
    if (params.athleteId)
      data = data.filter((r) => r.athleteId === Number(params.athleteId));
    if (params.search)
      data = data.filter(
        (r) =>
          (r.athleteName || "").toLowerCase().includes(params.search.toLowerCase()) ||
          (r.athleteSub || "").toLowerCase().includes(params.search.toLowerCase()) ||
          (r.athleteSport || "").toLowerCase().includes(params.search.toLowerCase()) ||
          (r.treatment || "").toLowerCase().includes(params.search.toLowerCase()) ||
          (r.evolution || "").toLowerCase().includes(params.search.toLowerCase()) ||
          (r.sessionName || "").toLowerCase().includes(params.search.toLowerCase()) ||
          (r.topic || "").toLowerCase().includes(params.search.toLowerCase()) ||
          (r.dynamics || "").toLowerCase().includes(params.search.toLowerCase()) ||
          (r.specialistName || "").toLowerCase().includes(params.search.toLowerCase()) ||
            (r.bodyMeasurements || "").toLowerCase().includes(params.search.toLowerCase()) ||
            (r.dietPlan || "").toLowerCase().includes(params.search.toLowerCase()) ||
            (r.supplements || "").toLowerCase().includes(params.search.toLowerCase()) ||
            (r.recipePlan || "").toLowerCase().includes(params.search.toLowerCase()) ||
            (r.goals || "").toLowerCase().includes(params.search.toLowerCase()) ||
            (r.measurementExams || "").toLowerCase().includes(params.search.toLowerCase()) ||
          (r.doctorName || "").toLowerCase().includes(params.search.toLowerCase()),
      );
    data.sort((a, b) =>
      `${b.date}`.localeCompare(`${a.date}`, undefined, { numeric: true }),
    );
    data = data.map(withAthletePhoto);
    return { data, total: data.length };
  },

  create: async (record) => {
    await delay();
    if (record.sourceAnalysisId) {
      const existingRecord = PHYSIO_MONITORING.find(
        (item) => item.sourceAnalysisId === record.sourceAnalysisId,
      );
      if (existingRecord) {
        savePhysioMonitoring(PHYSIO_MONITORING);
        return existingRecord;
      }
    }

    const athlete = ATHLETES.find((a) => a.id === Number(record.athleteId));
    const newRecord = {
      id: PHYSIO_MONITORING.length + 1,
      sourceAnalysisId: record.sourceAnalysisId || "",
      analysisDetails: record.analysisDetails || null,
      specialty: record.specialty || "fisioterapia",
      athleteId: Number(record.athleteId),
      athleteName: record.athleteName || athlete?.name || "Atleta não identificado",
      athleteSub: record.athleteSub || getAthleteSubCategory(athlete?.age),
      athleteSport: record.athleteSport || athlete?.sport || "Não informado",
      date: record.date,
      time: record.time,
      treatment: record.treatment,
      evolution: record.evolution,
      sessionName: record.sessionName || "",
      topic: record.topic || "",
      dynamics: record.dynamics || "",
      requestedByAthlete: !!record.requestedByAthlete,
      specialistName: record.specialistName,
      bodyMeasurements: record.bodyMeasurements || "",
      dietPlan: record.dietPlan || "",
      supplements: record.supplements || "",
      recipePlan: record.recipePlan || "",
      goals: record.goals || "",
      measurementExams: record.measurementExams || "",
      hasMedicalAppointment: !!record.hasMedicalAppointment,
      doctorName: record.hasMedicalAppointment ? record.doctorName : "",
    };
    PHYSIO_MONITORING.push(newRecord);
    savePhysioMonitoring(PHYSIO_MONITORING);
    return newRecord;
  },
};

export const dashboardService = {
  getStats: async () => {
    await delay(400);
    return {
      totalAthletes: ATHLETES.length,
      activeAthletes: ATHLETES.filter((a) => a.status === "active").length,
      totalAnalyses: AI_ANALYSES.length,
      analysesThisMonth: AI_ANALYSES.length,
      avgScore: ATHLETES.length
        ? Math.round(
            ATHLETES.reduce((s, a) => s + a.overallScore, 0) /
              ATHLETES.length,
          )
        : 0,
      sessionsToday: SESSIONS.filter(
        (s) => s.date === new Date().toISOString().slice(0, 10),
      ).length,
      weeklyScores: [],
      sportDistribution: Object.entries(
        ATHLETES.reduce((sports, athlete) => {
          sports[athlete.sport] = (sports[athlete.sport] || 0) + 1;
          return sports;
        }, {}),
      ).map(([sport, count]) => ({ sport, count })),
    };
    // Real: return api.get('/dashboard/stats')
  },
};

export const notificationService = {
  getAll: async () => {
    await delay(200);
    return NOTIFICATIONS;
    // Real: return api.get('/notifications')
  },
};

export default api;
