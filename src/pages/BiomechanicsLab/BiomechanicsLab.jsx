import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { biomechanicsService } from "../../services/biomechanicsAI";
import { athleteService } from "../../services/api";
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

export default function BiomechanicsLab() {
	const { user } = useAuth();
	const fileRef = useRef(null);

	const [file, setFile] = useState(null);
	const [uploadProgress, setUploadProgress] = useState(0);
	const [uploading, setUploading] = useState(false);
	const [items, setItems] = useState([]);
	const [selectedId, setSelectedId] = useState("");
	const [athletes, setAthletes] = useState([]);
	const [selectedAthleteId, setSelectedAthleteId] = useState("");
	const [error, setError] = useState("");

	const filteredItems = useMemo(() => {
		if (!selectedAthleteId) return items;
		return items.filter((it) => String(it.athlete_id || it.athleteId || it.athleteId) === String(selectedAthleteId));
	}, [items, selectedAthleteId]);

	const activeAnalysis = useMemo(
		() => filteredItems.find((item) => String(item.id) === String(selectedId)) || filteredItems[0],
		[filteredItems, selectedId],
	);

	async function refreshItems(selectId) {
		try {
			const response = await biomechanicsService.getAll();
			const list = response.items || response.data || response || [];
			setItems(Array.isArray(list) ? list : []);
			if (selectId) setSelectedId(selectId);
		} catch {
			setError("Nao foi possivel sincronizar as analises biomecanicas.");
		}
	}

	useEffect(() => {
		refreshItems();
	}, []);

	useEffect(() => {
		athleteService.getAll().then((r) => setAthletes(r.data || []));
	}, []);

	useEffect(() => {
		const hasProcessing = items.some((item) => item.status === "processing");
		if (!hasProcessing) return undefined;

		const timer = setInterval(() => {
			refreshItems(selectedId);
		}, 3500);

		return () => clearInterval(timer);
	}, [items, selectedId]);

	const athleteId = String(selectedAthleteId || user?.athleteId || user?.id || "self");

	async function onUpload() {
		if (!file) return;
		setUploading(true);
		setError("");
		try {
			const response = await biomechanicsService.uploadVideo(
				athleteId,
				file,
				setUploadProgress,
			);
			setFile(null);
			setUploadProgress(0);
			await refreshItems(response.analysis_id);
		} catch {
			setError("Falha no upload. Verifique se o backend FastAPI esta ativo.");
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

					{activeAnalysis.status !== "done" ? (
						<div className="at-alert info">
							<i className="bi bi-info-circle-fill" />
							<span>A analise ainda esta {formatStatus(activeAnalysis.status).toLowerCase()}.</span>
						</div>
					) : (
						<div className={styles.resultGrid}>
							<div className="at-card p-3">
								<div className={styles.metricLabel}>Score Tecnico</div>
								<div className={styles.metricValue}>{safeNumber(activeAnalysis?.biomechanics?.technical_score, 0)}</div>
							</div>
						</div>
					)}
				</motion.section>
			)}
		</div>
	);
}
