import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { biomechanicsService } from "../../services/biomechanicsAI";
import { athleteService } from "../../services/api";
import { getAthleteScope } from "../../utils/athleteScope";
import {
	PHYSIOTHERAPY_ANALYSIS_SYNC_EVENT,
	queuePhysiotherapyAnalysis,
} from "../../services/physiotherapyAnalysisSync";
import AthleteAvatar from "../../components/AthleteAvatar";
import styles from "./BiomechanicsLab.module.css";

const cardAnimation = {
	hidden: { opacity: 0, y: 14 },
	show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

function formatStatus(status) {
	if (status === "processing") return "Processando";
	if (status === "done") return "Concluida";
	return "Erro";
}

function safeNumber(value, digits = 1) {
	return Number.isFinite(value) ? Number(value).toFixed(digits) : "--";
}

function getErrorMessage(error) {
	return (
		error?.response?.data?.detail ||
		error?.response?.data?.message ||
		error?.message ||
		"Erro inesperado."
	);
}

export default function BiomechanicsLab() {
	const { user } = useAuth();
	const fileRef = useRef(null);
	const submittedAnalysisIdsRef = useRef(new Set());

	const [file, setFile] = useState(null);
	const [uploadProgress, setUploadProgress] = useState(0);
	const [uploading, setUploading] = useState(false);
	const [items, setItems] = useState([]);
	const [selectedId, setSelectedId] = useState("");
	const [athletes, setAthletes] = useState([]);
	const [selectedAthleteId, setSelectedAthleteId] = useState("");
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	const filteredItems = useMemo(() => {
		if (!selectedAthleteId) return items;
		return items.filter(
			(it) =>
				String(it.athlete_id ?? it.athleteId ?? "") ===
				String(selectedAthleteId),
		);
	}, [items, selectedAthleteId]);

	const activeAnalysis = useMemo(
		() => filteredItems.find((item) => String(item.id) === String(selectedId)) || filteredItems[0],
		[filteredItems, selectedId],
	);
	const selectedAthlete = athletes.find(
		(athlete) => String(athlete.id) === String(selectedAthleteId),
	);

	async function refreshItems(selectId) {
		try {
			const response = await biomechanicsService.getAll();
			const list = response.items || response.data || response || [];
			setItems(Array.isArray(list) ? list : []);
			if (selectId) setSelectedId(selectId);
		} catch (refreshError) {
			setError(
				`Não foi possível sincronizar as análises biomecânicas: ${getErrorMessage(refreshError)}`,
			);
		}
	}

	useEffect(() => {
		refreshItems();
	}, []);

	useEffect(() => {
		athleteService
			.getAll(getAthleteScope(user))
			.then((r) => setAthletes(r.data || []));
	}, [user?.role, user?.organization]);

	useEffect(() => {
		const hasProcessing = items.some((item) => item.status === "processing");
		if (!hasProcessing) return undefined;

		const timer = setInterval(() => {
			refreshItems(selectedId);
		}, 3500);

		return () => clearInterval(timer);
	}, [items, selectedId]);

	useEffect(() => {
		const handlePhysiotherapySync = (event) => {
			if (!submittedAnalysisIdsRef.current.has(event.detail.analysisId)) return;
			if (event.detail.status === "saved") {
				setError("");
				setNotice(event.detail.message);
			} else if (event.detail.status === "error") {
				setError(event.detail.message);
			}
		};
		window.addEventListener(
			PHYSIOTHERAPY_ANALYSIS_SYNC_EVENT,
			handlePhysiotherapySync,
		);
		return () =>
			window.removeEventListener(
				PHYSIOTHERAPY_ANALYSIS_SYNC_EVENT,
				handlePhysiotherapySync,
			);
	}, []);

	const athleteId = String(selectedAthleteId || user?.athleteId || user?.id || "");

	async function onUpload() {
		if (!file) return;
		if (!Number.isFinite(Number(athleteId)) || Number(athleteId) <= 0) {
			setError("Selecione um atleta válido antes de enviar o vídeo.");
			return;
		}
		setUploading(true);
		setError("");
		setNotice("");
		let uploadAccepted = false;
		try {
			const response = await biomechanicsService.uploadVideo(
				athleteId,
				file,
				setUploadProgress,
			);
			uploadAccepted = true;
			if (!response.analysis_id) {
				throw new Error("A API não retornou o identificador da análise.");
			}
			const analysisId = String(response.analysis_id);
			submittedAnalysisIdsRef.current.add(analysisId);
			queuePhysiotherapyAnalysis(analysisId, {
				name: selectedAthlete?.name || user?.name,
				sport: selectedAthlete?.sport || user?.sport,
			});
			setFile(null);
			setUploadProgress(0);
			setNotice("Vídeo enviado. Os resultados serão salvos na área de fisioterapia quando a análise terminar.");
			await refreshItems(response.analysis_id);
		} catch (uploadError) {
			setError(
				uploadAccepted
					? `Vídeo recebido, mas houve uma falha ao finalizar o envio: ${getErrorMessage(uploadError)}`
					: `Falha no envio do vídeo: ${getErrorMessage(uploadError)}`,
			);
		} finally {
			setUploading(false);
		}
	}

	return (
		<div className="fade-in-up space-y-4">
			<motion.section
				className={`${styles.hero} p-4 p-md-5`}
				initial={{ opacity: 0, y: 18 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.45 }}
			>
				<div className="d-flex justify-content-between align-items-start flex-wrap gap-3">
					<div>
						<h1 className="text-white mb-2" style={{ fontFamily: "var(--font-display)", letterSpacing: "0.04em" }}>
							ANÁLISE POR IA
						</h1>
						<p className="mb-3" style={{ color: "#9ab4d6", maxWidth: 780 }}>
							Upload de video com analise automatica de angulos corporais, alinhamento e estabilidade,
							com feedback tecnico inteligente via Groq.
						</p>
						<span className={styles.tag}>
							<i className="bi bi-cpu-fill" /> OpenCV + MediaPipe Pose + Groq
						</span>
					</div>
					<div className="text-end">
						<div className="text-uppercase" style={{ fontSize: "0.65rem", color: "#89a8c7", letterSpacing: "0.11em" }}>
							Athletetech Score Engine
						</div>
						<div style={{ fontSize: "1.9rem", fontFamily: "var(--font-display)", color: "#39ffb6", fontWeight: 800 }}>
							{safeNumber(activeAnalysis?.biomechanics?.technical_score, 0)}
						</div>
						<div style={{ fontSize: "0.75rem", color: "#9ab4d6" }}>score tecnico atual</div>
					</div>
				</div>
			</motion.section>

			<div className="row g-3">
				<div className="col-lg-5">
					<motion.div className={`${styles.card} p-3 p-md-4 h-100`} variants={cardAnimation} initial="hidden" animate="show">
						<h3 className="text-white mb-3" style={{ fontFamily: "var(--font-display)", fontSize: "1.15rem" }}>
							1. Upload de Video
						</h3>
						<div style={{ marginBottom: 12 }}>
							<label style={{ color: "#9ab4d6", fontSize: "0.82rem", marginBottom: 6, display: "block" }}>Selecionar atleta</label>
							<select className="at-input" value={selectedAthleteId} onChange={(e) => setSelectedAthleteId(e.target.value)}>
								<option value="">-- Selecionar (usar perfil) --</option>
								{athletes.map((a) => (
									<option key={a.id} value={a.id}>{`${a.name} (${a.sport})`}</option>
								))}
							</select>
							{selectedAthlete && (
								<div className="d-flex align-items-center gap-2 mt-2">
									<AthleteAvatar
										name={selectedAthlete.name}
										photo={selectedAthlete.photo}
										style={{ width: 32, height: 32 }}
									/>
									<span className="text-white">
										{selectedAthlete.name}
									</span>
								</div>
							)}
						</div>
						<div
							className={`${styles.uploadZone} p-4 text-center`}
							onClick={() => fileRef.current?.click()}
							style={{ cursor: "pointer" }}
						>
							<input
								ref={fileRef}
								type="file"
								accept="video/mp4,video/quicktime,video/x-m4v"
								onChange={(event) => setFile(event.target.files?.[0] || null)}
								style={{ display: "none" }}
							/>
							<div style={{ fontSize: "2rem", color: "#39ffb6" }}>
								<i className="bi bi-camera-reels-fill" />
							</div>
							<div className="text-white mt-2" style={{ fontWeight: 600 }}>
								{file ? file.name : "Selecione um MP4 para analise"}
							</div>
							<div style={{ color: "#91a7c6", fontSize: "0.78rem" }}>
								suporte para MP4/MOV, processamento em background
							</div>
						</div>

						{uploading && (
							<div className="mt-3">
								<div style={{ color: "#9ab4d6", fontSize: "0.78rem", marginBottom: 6 }}>
									Enviando... {uploadProgress}%
								</div>
								<div className="progress" style={{ background: "rgba(255,255,255,0.1)", height: 8 }}>
									<div className="progress-bar" style={{ width: `${uploadProgress}%`, background: "linear-gradient(90deg, #00e5ff, #39ffb6)" }} />
								</div>
							</div>
						)}

						<button className="btn-at-primary mt-3 w-100" disabled={!file || uploading} onClick={onUpload}>
							{uploading ? (
								<>
									<span className="spinner-border spinner-border-sm me-2" /> Processando upload
								</>
							) : (
								<>
									<i className="bi bi-rocket-takeoff-fill me-2" /> Iniciar analise biomecanica
								</>
							)}
						</button>

						{error && (
							<div className="at-alert danger mt-3">
								<i className="bi bi-exclamation-triangle-fill" />
								<span>{error}</span>
							</div>
						)}
						{notice && (
							<div className="at-alert success mt-3">
								<i className="bi bi-check-circle-fill" />
								<span>{notice}</span>
							</div>
						)}
					</motion.div>
				</div>

				<div className="col-lg-7">
					<motion.div className={`${styles.card} p-3 p-md-4 h-100`} variants={cardAnimation} initial="hidden" animate="show" transition={{ delay: 0.08 }}>
						<div className="d-flex justify-content-between align-items-center mb-3">
							<h3 className="text-white m-0" style={{ fontFamily: "var(--font-display)", fontSize: "1.15rem" }}>
								2. {selectedAthleteId ? `Histórico — ${athletes.find(a => String(a.id) === String(selectedAthleteId))?.name || 'Atleta'}` : 'Monitor de Análises'}
							</h3>
							<button className="btn-at-outline" onClick={() => refreshItems(activeAnalysis?.id)}>
								<i className="bi bi-arrow-clockwise" /> Atualizar
							</button>
						</div>

						<div className="d-flex flex-column gap-2" style={{ maxHeight: 240, overflow: "auto" }}>
							{items.length === 0 && (
								<div style={{ color: "#91a7c6", fontSize: "0.82rem" }}>
									Nenhuma analise enviada ainda.
								</div>
							)}
							{filteredItems.map((item) => (
								<button
									key={item.id}
									type="button"
									className="text-start"
									onClick={() => setSelectedId(item.id)}
									style={{
										border: `1px solid ${activeAnalysis?.id === item.id ? "rgba(57,255,182,0.5)" : "rgba(255,255,255,0.13)"}`,
										borderRadius: 12,
										background: activeAnalysis?.id === item.id ? "rgba(57,255,182,0.08)" : "rgba(10,17,30,0.7)",
										color: "#e7f1ff",
										padding: "0.65rem 0.8rem",
									}}
								>
									<div className="d-flex justify-content-between align-items-center">
										<div style={{ fontWeight: 600 }}>{item.file_name}</div>
										<span className={`at-badge ${item.status === "done" ? "success" : item.status === "error" ? "danger" : "info"}`}>
											{formatStatus(item.status)}
										</span>
									</div>
									<div style={{ fontSize: "0.75rem", color: "#91a7c6", marginTop: 4 }}>
										atleta {item.athlete_id || item.athleteId || item.athleteId} • {new Date(item.created_at || item.date || Date.now()).toLocaleString("pt-BR")}
									</div>
								</button>
							))}
						</div>
					</motion.div>
				</div>
			</div>

			{activeAnalysis && (
				<motion.section className={`${styles.card} p-3 p-md-4`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
					<div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
						<h3 className="text-white m-0" style={{ fontFamily: "var(--font-display)", fontSize: "1.15rem" }}>
							3. Resultado Biomecanico
						</h3>
						<span className={`at-badge ${activeAnalysis.status === "done" ? "success" : activeAnalysis.status === "error" ? "danger" : "info"}`}>
							{formatStatus(activeAnalysis.status)}
						</span>
					</div>

					{activeAnalysis.status === "error" ? (
						<div className="at-alert danger">
							<i className="bi bi-exclamation-triangle-fill" />
							<span>
								<strong>Não foi possível analisar este vídeo:</strong>{" "}
								{activeAnalysis.error_message ||
									"O processamento terminou com erro sem detalhes adicionais."}
							</span>
						</div>
					) : activeAnalysis.status !== "done" ? (
						<div className="at-alert info">
							<i className="bi bi-info-circle-fill" />
							<span>A analise ainda esta {formatStatus(activeAnalysis.status).toLowerCase()}.</span>
						</div>
					) : (
						<div className="space-y-3">
							{/* Score Principal */}
							<div className="row g-2">
								<div className="col-md-3">
									<div className="at-card p-3 text-center">
										<div className={styles.metricLabel}>Score Tecnico Geral</div>
										<div className={styles.metricValue} style={{ color: activeAnalysis?.biomechanics?.technical_score > 80 ? "#39ffb6" : activeAnalysis?.biomechanics?.technical_score > 60 ? "#ffd600" : "#ff3860" }}>
											{safeNumber(activeAnalysis?.biomechanics?.technical_score, 0)}
										</div>
									</div>
								</div>
								<div className="col-md-3">
									<div className="at-card p-3 text-center">
										<div className={styles.metricLabel}>Estabilidade Geral</div>
										<div className={styles.metricValue}>
											{safeNumber(activeAnalysis?.ai_feedback?.statistics?.average_stability, 0)}
										</div>
									</div>
								</div>
								<div className="col-md-3">
									<div className="at-card p-3 text-center">
										<div className={styles.metricLabel}>Assimetria Detectada</div>
										<div className={styles.metricValue}>
											{safeNumber(activeAnalysis?.ai_feedback?.statistics?.asymmetry_level, 0)}%
										</div>
									</div>
								</div>
								<div className="col-md-3">
									<div className="at-card p-3 text-center">
										<div className={styles.metricLabel}>Tendência Fadiga</div>
										<div className={styles.metricValue}>
											{safeNumber(activeAnalysis?.ai_feedback?.statistics?.fatigue_tendency, 0)}%
										</div>
									</div>
								</div>
							</div>

							{/* Resumo Executivo */}
							{activeAnalysis?.ai_feedback?.summary && (
								<div className="at-alert info">
									<i className="bi bi-lightbulb-fill me-2" />
									<strong>Resumo:</strong> {activeAnalysis.ai_feedback.summary}
								</div>
							)}

							{/* Feedback Técnico */}
							{activeAnalysis?.ai_feedback?.technical_feedback?.length > 0 && (
								<div className="at-card p-3">
									<h5 className="text-white mb-2">
										<i className="bi bi-diagram-3 me-2" /> Análise Técnica Detalhada
									</h5>
									<ul className="list-unstyled">
										{activeAnalysis.ai_feedback.technical_feedback.map((fb, i) => (
											<li key={i} style={{ paddingLeft: "1.5rem", textIndent: "-1.5rem", marginBottom: "0.8rem", color: "#c8d9f0", fontSize: "0.88rem" }}>
												<i className="bi bi-check-circle-fill me-2" style={{ color: "#39ffb6" }} />
												{fb}
											</li>
										))}
									</ul>
								</div>
							)}

							{/* Correções de Postura */}
							{activeAnalysis?.ai_feedback?.posture_corrections?.length > 0 && (
								<div className="at-card p-3">
									<h5 className="text-white mb-2">
										<i className="bi bi-exclamation-triangle-fill me-2" /> Correções de Postura Recomendadas
									</h5>
									{activeAnalysis.ai_feedback.posture_corrections.map((correction, i) => (
										<div key={i} className="p-2 mb-2" style={{ background: "rgba(255,255,255,0.05)", borderLeft: `4px solid ${correction.injury_risk === "alto" ? "#ff3860" : correction.injury_risk === "médio" ? "#ffd600" : "#39ffb6"}`, borderRadius: "4px" }}>
											<div style={{ color: "#39ffb6", fontWeight: 600, fontSize: "0.9rem" }}>
												{correction.area} (Prioridade: {correction.priority}/5)
											</div>
											<div style={{ color: "#c8d9f0", fontSize: "0.85rem", marginTop: "0.4rem" }}>
												<strong>Problema:</strong> {correction.issue}
											</div>
											<div style={{ color: "#9ab4d6", fontSize: "0.85rem", marginTop: "0.3rem" }}>
												<strong>Correção:</strong> {correction.correction}
											</div>
											<div style={{ fontSize: "0.75rem", marginTop: "0.3rem", color: correction.injury_risk === "alto" ? "#ff8080" : correction.injury_risk === "médio" ? "#ffd633" : "#80ff80" }}>
												<strong>⚠ Risco de lesão:</strong> {correction.injury_risk.toUpperCase()}
											</div>
										</div>
									))}
								</div>
							)}

							{/* Sugestões de Melhoria */}
							{activeAnalysis?.ai_feedback?.improvement_suggestions?.length > 0 && (
								<div className="at-card p-3">
									<h5 className="text-white mb-2">
										<i className="bi bi-arrow-up-circle-fill me-2" /> Sugestões de Melhoria
									</h5>
									<ul className="list-unstyled">
										{activeAnalysis.ai_feedback.improvement_suggestions.map((sug, i) => (
											<li key={i} style={{ paddingLeft: "1.5rem", textIndent: "-1.5rem", marginBottom: "0.8rem", color: "#c8d9f0", fontSize: "0.88rem" }}>
												<i className="bi bi-play-circle-fill me-2" style={{ color: "#00e5ff" }} />
												{sug}
											</li>
										))}
									</ul>
								</div>
							)}

							{/* Prevenção de Lesões */}
							{activeAnalysis?.ai_feedback?.injury_prevention_tips?.length > 0 && (
								<div className="at-card p-3" style={{ borderLeft: "4px solid #ff3860" }}>
									<h5 className="text-white mb-2">
										<i className="bi bi-shield-exclamation me-2" style={{ color: "#ff3860" }} /> Dicas de Prevenção de Lesões
									</h5>
									<ul className="list-unstyled">
										{activeAnalysis.ai_feedback.injury_prevention_tips.map((tip, i) => (
											<li key={i} style={{ paddingLeft: "1.5rem", textIndent: "-1.5rem", marginBottom: "0.6rem", color: "#ffc8d9", fontSize: "0.85rem" }}>
												<i className="bi bi-heartbeat me-2" style={{ color: "#ff6b9d" }} />
												{tip}
											</li>
										))}
									</ul>
								</div>
							)}

							{/* Avaliação Geral */}
							{activeAnalysis?.ai_feedback?.overall_assessment && (
								<div className="at-alert warning">
									<i className="bi bi-flag-fill me-2" />
									<strong>Recomendação Final:</strong> {activeAnalysis.ai_feedback.overall_assessment}
								</div>
							)}

							{/* Estadísticas do Vídeo */}
							{activeAnalysis?.frame_summary && (
								<div className="at-card p-3">
									<h5 className="text-white mb-2">
										<i className="bi bi-graph-up me-2" /> Estatísticas do Vídeo
									</h5>
									<div className="row g-2 small">
										<div className="col-6">
											<div style={{ color: "#9ab4d6" }}>Frames Processados: <span style={{ color: "#39ffb6", fontWeight: 600 }}>{activeAnalysis.frame_summary.processed_frames}/{activeAnalysis.frame_summary.total_frames}</span></div>
										</div>
										<div className="col-6">
											<div style={{ color: "#9ab4d6" }}>FPS: <span style={{ color: "#39ffb6", fontWeight: 600 }}>{activeAnalysis.frame_summary.fps}</span></div>
										</div>
										<div className="col-6">
											<div style={{ color: "#9ab4d6" }}>Duração: <span style={{ color: "#39ffb6", fontWeight: 600 }}>{activeAnalysis.frame_summary.duration_seconds}s</span></div>
										</div>
										<div className="col-6">
											<div style={{ color: "#9ab4d6" }}>Taxa Processamento: <span style={{ color: "#39ffb6", fontWeight: 600 }}>{activeAnalysis.frame_summary.processed_frames > 0 ? ((activeAnalysis.frame_summary.processed_frames / activeAnalysis.frame_summary.total_frames) * 100).toFixed(1) : 0}%</span></div>
										</div>
									</div>
								</div>
							)}
						</div>
					)}
				</motion.section>
			)}
		</div>
	);
}
