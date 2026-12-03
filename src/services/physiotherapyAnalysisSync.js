import { biomechanicsService } from "./biomechanicsAI";
import { physiotherapyService } from "./api";

const PENDING_ANALYSES_KEY = "athlete-tech-pending-physiotherapy-analyses";
export const PHYSIOTHERAPY_ANALYSIS_SYNC_EVENT =
	"athlete-tech:physiotherapy-analysis-sync";
export const PHYSIOTHERAPY_ANALYSIS_PENDING_EVENT =
	"athlete-tech:physiotherapy-analysis-pending";

function readPendingAnalyses() {
	const stored = window.localStorage.getItem(PENDING_ANALYSES_KEY);
	const pending = stored ? JSON.parse(stored) : [];
	if (!Array.isArray(pending)) {
		throw new Error("A fila de análises pendentes está inválida.");
	}
	return pending;
}

function writePendingAnalyses(pending) {
	window.localStorage.setItem(PENDING_ANALYSES_KEY, JSON.stringify(pending));
}

function removePendingAnalysis(analysisId) {
	const pending = readPendingAnalyses().filter(
		(item) => item.analysisId !== analysisId,
	);
	writePendingAnalyses(pending);
}

function notifySync(analysisId, status, message) {
	window.dispatchEvent(
		new CustomEvent(PHYSIOTHERAPY_ANALYSIS_SYNC_EVENT, {
			detail: { analysisId, status, message },
		}),
	);
}

function safeNumber(value, digits = 1) {
	return Number.isFinite(value) ? Number(value).toFixed(digits) : "--";
}

function formatAnalysisForPhysiotherapy(analysis) {
	const metrics = analysis.biomechanics || {};
	const feedback = analysis.ai_feedback || {};
	const statistics = feedback.statistics || {};
	const lines = [
		`Arquivo analisado: ${analysis.file_name}`,
		`Score técnico: ${safeNumber(metrics.technical_score, 0)}/100`,
		`Ângulo médio do joelho: ${safeNumber(metrics.knee_angle_avg)}°`,
		`Variação do ângulo do joelho: ${safeNumber(metrics.knee_angle_min)}° a ${safeNumber(metrics.knee_angle_max)}°`,
		`Inclinação média do tronco: ${safeNumber(metrics.trunk_inclination_avg)}°`,
		`Estabilidade do quadril: ${safeNumber(metrics.hip_stability_index, 0)}/100`,
		`Alinhamento corporal: ${safeNumber(metrics.body_alignment_score, 0)}/100`,
		`Estabilidade do movimento: ${safeNumber(metrics.movement_stability_score, 0)}/100`,
	];

	if (statistics.average_stability !== undefined) {
		lines.push(
			`Estabilidade média: ${safeNumber(statistics.average_stability, 0)}/100`,
			`Assimetria: ${safeNumber(statistics.asymmetry_level, 0)}/100`,
			`Consistência do movimento: ${safeNumber(statistics.consistency_score, 0)}/100`,
			`Tendência de fadiga: ${safeNumber(statistics.fatigue_tendency, 0)}/100`,
		);
	}
	if (statistics.symmetry_notes?.length) {
		lines.push("", "Observações de simetria:", ...statistics.symmetry_notes.map((item) => `- ${item}`));
	}
	if (analysis.frame_summary) {
		lines.push(
			`Vídeo: ${analysis.frame_summary.processed_frames} frames processados de ${analysis.frame_summary.total_frames}, duração ${safeNumber(analysis.frame_summary.duration_seconds)} s.`,
		);
	}
	if (feedback.summary) lines.push("", `Resumo da IA: ${feedback.summary}`);
	if (feedback.overall_assessment) {
		lines.push(`Avaliação geral: ${feedback.overall_assessment}`);
	}
	if (feedback.technical_feedback?.length) {
		lines.push("", "Feedback técnico:", ...feedback.technical_feedback.map((item) => `- ${item}`));
	}
	if (feedback.improvement_suggestions?.length) {
		lines.push("", "Sugestões de melhoria:", ...feedback.improvement_suggestions.map((item) => `- ${item}`));
	}
	if (feedback.posture_corrections?.length) {
		lines.push(
			"",
			"Correções posturais:",
			...feedback.posture_corrections.map(
				(item) =>
					`- ${item.area}: ${item.issue}. Correção: ${item.correction} (risco: ${item.injury_risk}; prioridade: ${item.priority}/5).`,
			),
		);
	}
	if (feedback.injury_prevention_tips?.length) {
		lines.push("", "Prevenção de lesões:", ...feedback.injury_prevention_tips.map((item) => `- ${item}`));
	}
	if (analysis.warnings?.length) {
		lines.push("", "Avisos:", ...analysis.warnings.map((item) => `- ${item}`));
	}

	return lines.join("\n");
}

function toLocalDateTime(value) {
	const date = new Date(value || Date.now());
	return {
		date: [
			date.getFullYear(),
			String(date.getMonth() + 1).padStart(2, "0"),
			String(date.getDate()).padStart(2, "0"),
		].join("-"),
		time: [
			String(date.getHours()).padStart(2, "0"),
			String(date.getMinutes()).padStart(2, "0"),
		].join(":"),
	};
}

export function queuePhysiotherapyAnalysis(analysisId, athlete = {}) {
	const normalizedId = String(analysisId);
	const pending = readPendingAnalyses();
	if (!pending.some((item) => item.analysisId === normalizedId)) {
		pending.push({
			analysisId: normalizedId,
			athleteName: athlete.name || "",
			athleteSport: athlete.sport || "",
		});
		writePendingAnalyses(pending);
	}
	window.dispatchEvent(new Event(PHYSIOTHERAPY_ANALYSIS_PENDING_EVENT));
}

export async function syncPendingPhysiotherapyAnalyses() {
	const pending = readPendingAnalyses();
	if (!pending.length) return false;

	const response = await biomechanicsService.getAll();
	const analyses = response.items || response.data || response || [];
	for (const queued of pending) {
		const analysis = analyses.find(
			(item) => String(item.id) === queued.analysisId,
		);
		if (!analysis || analysis.status === "processing") continue;

		if (analysis.status === "error") {
			removePendingAnalysis(queued.analysisId);
			notifySync(
				queued.analysisId,
				"error",
				analysis.error_message || "A análise do vídeo falhou.",
			);
			continue;
		}

		const athleteId = String(analysis.athlete_id || analysis.athleteId || "");
		if (!Number.isFinite(Number(athleteId)) || Number(athleteId) <= 0) {
			throw new Error("A análise concluída não tem um atleta válido associado.");
		}

		const { date, time } = toLocalDateTime(analysis.updated_at);
		await physiotherapyService.create({
			sourceAnalysisId: queued.analysisId,
			specialty: "fisioterapia",
			athleteId,
			athleteName: queued.athleteName || "Atleta",
			athleteSport: queued.athleteSport || "Não informado",
			date,
			time,
			treatment: `Análise biomecânica por IA — ${analysis.file_name}`,
			evolution: formatAnalysisForPhysiotherapy(analysis),
			specialistName: "Athlete-Tech — IA biomecânica",
			analysisDetails: {
				fileName: analysis.file_name,
				frameSummary: analysis.frame_summary || null,
				biomechanics: analysis.biomechanics || null,
				aiFeedback: analysis.ai_feedback || null,
				warnings: analysis.warnings || [],
			},
		});
		removePendingAnalysis(queued.analysisId);
		notifySync(
			queued.analysisId,
			"saved",
			"Resultados da análise salvos no registro de fisioterapia do atleta.",
		);
	}

	return readPendingAnalyses().length > 0;
}
