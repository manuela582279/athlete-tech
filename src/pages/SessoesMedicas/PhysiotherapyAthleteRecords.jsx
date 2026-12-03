import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AthleteAvatar from "../../components/AthleteAvatar";
import { useAuth } from "../../context/AuthContext";
import { athleteService, physiotherapyService } from "../../services/api";
import { getAthleteScope } from "../../utils/athleteScope";

function formatNumber(value, digits = 1) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(digits) : "—";
}

function Metric({ label, value }) {
  return (
    <div className="col-6 col-md-4 col-xl-3">
      <div className="at-card p-3 h-100">
        <div
          style={{
            color: "var(--at-muted)",
            fontSize: "0.72rem",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          {label}
        </div>
        <div
          style={{
            color: "var(--at-heading)",
            fontSize: "1.25rem",
            fontWeight: 700,
            marginTop: "0.35rem",
          }}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

function TextList({ title, items, icon = "bi-check2-circle" }) {
  if (!items?.length) return null;

  return (
    <section className="at-card p-3 p-md-4">
      <h3 className="at-card-title mb-3">
        <i className={`bi ${icon} me-2`} />
        {title}
      </h3>
      <ul className="mb-0" style={{ paddingLeft: "1.25rem" }}>
        {items.map((item, index) => (
          <li
            key={`${title}-${index}`}
            style={{ color: "var(--at-text)", marginBottom: "0.65rem" }}
          >
            {typeof item === "string" ? item : item.issue || JSON.stringify(item)}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function PhysiotherapyAthleteRecords() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [athlete, setAthlete] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadRecords() {
      setLoading(true);
      setError("");

      try {
        if (
          user?.role === "professional-athlete" &&
          Number(user.athleteId) !== Number(id)
        ) {
          throw new Error("Você só pode consultar os seus próprios registros.");
        }

        const [athletesResponse, recordsResponse] = await Promise.all([
          athleteService.getAll(getAthleteScope(user)),
          physiotherapyService.getAll({
            athleteId: id,
            specialty: "fisioterapia",
          }),
        ]);
        const athleteRecord = athletesResponse.data.find(
          (item) => Number(item.id) === Number(id),
        );

        if (!athleteRecord) {
          throw new Error("Atleta não encontrado ou não pertence ao seu clube.");
        }

        if (active) {
          setAthlete(athleteRecord);
          setRecords(recordsResponse.data);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Não foi possível carregar os registros deste atleta.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadRecords();
    return () => {
      active = false;
    };
  }, [id, user?.role, user?.athleteId, user?.organization, user?.team]);

  return (
    <div className="fade-in-up">
      <button
        type="button"
        className="btn-at-outline mb-4"
        onClick={() => navigate("/saude/fisioterapia")}
      >
        <i className="bi bi-arrow-left me-2" />
        Voltar para fisioterapia
      </button>

      {loading ? (
        <div className="d-flex justify-content-center p-5">
          <div className="spinner-border" style={{ color: "var(--at-primary)" }} />
        </div>
      ) : error ? (
        <div className="at-alert danger">
          <i className="bi bi-exclamation-triangle-fill" />
          <span>{error}</span>
        </div>
      ) : (
        <>
          <div className="at-card mb-4">
            <div className="at-card-body d-flex align-items-center gap-3">
              <AthleteAvatar
                name={athlete.name}
                photo={athlete.photo}
                initials={athlete.avatar}
                className="lg"
                style={{ width: 64, height: 64 }}
              />
              <div>
                <h1 className="mb-1">{athlete.name}</h1>
                <p className="mb-0" style={{ color: "var(--at-muted)" }}>
                  {athlete.sport || "Esporte não informado"}
                  {athlete.age ? ` · ${athlete.age} anos` : ""}
                  {" · "}
                  {records.length} registro{records.length === 1 ? "" : "s"} de
                  fisioterapia
                </p>
              </div>
            </div>
          </div>

          {records.length === 0 ? (
            <div className="at-card p-4">
              <p className="mb-0" style={{ color: "var(--at-muted)" }}>
                Nenhum registro de fisioterapia encontrado para este atleta.
              </p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-4">
              {records.map((record) => {
                const analysis = record.analysisDetails;
                const metrics = analysis?.biomechanics;
                const feedback = analysis?.aiFeedback;
                const statistics = feedback?.statistics;
                const isVideoAnalysis = Boolean(record.sourceAnalysisId);

                return (
                  <article className="at-card" key={record.id}>
                    <div className="at-card-header d-flex justify-content-between align-items-start flex-wrap gap-2">
                      <div>
                        <h2 className="at-card-title mb-1">
                          {isVideoAnalysis
                            ? "Análise biomecânica por vídeo"
                            : record.treatment || "Registro de fisioterapia"}
                        </h2>
                        <div style={{ color: "var(--at-muted)", fontSize: "0.85rem" }}>
                          {record.date} · {record.time || "--:--"} ·{" "}
                          {record.specialistName || "Especialista"}
                        </div>
                      </div>
                      {isVideoAnalysis && (
                        <span className="at-badge info">
                          <i className="bi bi-camera-video me-1" />
                          {analysis?.fileName || "Vídeo analisado"}
                        </span>
                      )}
                    </div>

                    <div className="at-card-body d-flex flex-column gap-3">
                      {isVideoAnalysis && metrics ? (
                        <>
                          {feedback?.summary && (
                            <section className="at-alert info mb-0">
                              <i className="bi bi-lightbulb-fill" />
                              <span>
                                <strong>Resumo da análise:</strong>{" "}
                                {feedback.summary}
                              </span>
                            </section>
                          )}

                          <section>
                            <h3 className="at-card-title mb-3">
                              Métricas do movimento
                            </h3>
                            <div className="row g-3">
                              <Metric
                                label="Score técnico"
                                value={`${formatNumber(metrics.technical_score, 0)}/100`}
                              />
                              <Metric
                                label="Ângulo médio do joelho"
                                value={`${formatNumber(metrics.knee_angle_avg)}°`}
                              />
                              <Metric
                                label="Variação do joelho"
                                value={`${formatNumber(metrics.knee_angle_min)}° – ${formatNumber(metrics.knee_angle_max)}°`}
                              />
                              <Metric
                                label="Inclinação do tronco"
                                value={`${formatNumber(metrics.trunk_inclination_avg)}°`}
                              />
                              <Metric
                                label="Estabilidade do quadril"
                                value={`${formatNumber(metrics.hip_stability_index, 0)}/100`}
                              />
                              <Metric
                                label="Alinhamento corporal"
                                value={`${formatNumber(metrics.body_alignment_score, 0)}/100`}
                              />
                              <Metric
                                label="Estabilidade do movimento"
                                value={`${formatNumber(metrics.movement_stability_score, 0)}/100`}
                              />
                              {statistics && (
                                <>
                                  <Metric
                                    label="Assimetria"
                                    value={`${formatNumber(statistics.asymmetry_level, 0)}/100`}
                                  />
                                  <Metric
                                    label="Consistência"
                                    value={`${formatNumber(statistics.consistency_score, 0)}/100`}
                                  />
                                  <Metric
                                    label="Tendência de fadiga"
                                    value={`${formatNumber(statistics.fatigue_tendency, 0)}/100`}
                                  />
                                </>
                              )}
                            </div>
                          </section>

                          {analysis.frameSummary && (
                            <section className="at-card p-3">
                              <h3 className="at-card-title mb-2">
                                Informações do vídeo
                              </h3>
                              <p className="mb-0" style={{ color: "var(--at-text)" }}>
                                {analysis.frameSummary.processed_frames} de{" "}
                                {analysis.frameSummary.total_frames} frames
                                analisados · duração{" "}
                                {formatNumber(
                                  analysis.frameSummary.duration_seconds,
                                )}{" "}
                                s · {formatNumber(analysis.frameSummary.fps, 0)}{" "}
                                FPS
                              </p>
                            </section>
                          )}

                          {feedback?.overall_assessment && (
                            <section className="at-card p-3">
                              <h3 className="at-card-title mb-2">
                                Avaliação geral
                              </h3>
                              <p className="mb-0" style={{ color: "var(--at-text)" }}>
                                {feedback.overall_assessment}
                              </p>
                            </section>
                          )}

                          <TextList
                            title="Análise técnica"
                            items={feedback?.technical_feedback}
                            icon="bi-activity"
                          />
                          <TextList
                            title="Correções posturais recomendadas"
                            items={feedback?.posture_corrections?.map(
                              (item) =>
                                `${item.area}: ${item.issue} Correção sugerida: ${item.correction} Risco indicado: ${item.injury_risk}. Prioridade ${item.priority}/5.`,
                            )}
                            icon="bi-person-bounding-box"
                          />
                          <TextList
                            title="Sugestões de melhoria"
                            items={feedback?.improvement_suggestions}
                            icon="bi-graph-up-arrow"
                          />
                          <TextList
                            title="Prevenção de lesões"
                            items={feedback?.injury_prevention_tips}
                            icon="bi-shield-check"
                          />
                          <TextList
                            title="Observações de simetria"
                            items={statistics?.symmetry_notes}
                            icon="bi-arrows"
                          />
                          <TextList
                            title="Avisos da análise"
                            items={analysis.warnings}
                            icon="bi-exclamation-triangle"
                          />
                        </>
                      ) : (
                        <section className="at-card p-3">
                          <h3 className="at-card-title mb-2">
                            {isVideoAnalysis
                              ? "Relatório da análise"
                              : "Evolução registrada"}
                          </h3>
                          <p
                            className="mb-0"
                            style={{
                              color: "var(--at-text)",
                              whiteSpace: "pre-line",
                              overflowWrap: "anywhere",
                            }}
                          >
                            {record.evolution ||
                              "Este registro não possui detalhes adicionais."}
                          </p>
                        </section>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
