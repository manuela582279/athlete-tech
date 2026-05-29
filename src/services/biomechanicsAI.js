import axios from "axios";

const BIOMECH_API_BASE =
  import.meta.env.VITE_BIOMECH_API_URL || "http://localhost:8000/api/v1";

const biomechApi = axios.create({
  baseURL: BIOMECH_API_BASE,
  timeout: 45000,
});

export const biomechanicsService = {
  async uploadVideo(athleteId, file, onProgress) {
    const formData = new FormData();
    formData.append("athlete_id", String(athleteId));
    formData.append("file", file);

    const { data } = await biomechApi.post("/analysis/upload", formData, {
      onUploadProgress: (event) => {
        if (!event.total) return;
        onProgress?.(Math.round((event.loaded * 100) / event.total));
      },
    });

    return data;
  },

  async getAll() {
    const { data } = await biomechApi.get("/analysis");
    return data;
  },

  async getById(analysisId) {
    const { data } = await biomechApi.get(`/analysis/${analysisId}`);
    return data;
  },
};
