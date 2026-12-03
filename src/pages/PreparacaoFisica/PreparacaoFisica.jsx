import { useEffect, useMemo, useState } from "react";
import { athleteService, physicalPreparationService } from "../../services/api";
import AthleteAvatar from "../../components/AthleteAvatar";
import { useAuth } from "../../context/AuthContext";
import { getAthleteScope } from "../../utils/athleteScope";

const emptyForm = {
  athleteId: "",
  date: "",
  trainingType: "",
  gameType: "",
  effortLevel: 5,
};

const effortLabel = (value) => {
  if (value === 0) return "Repouso";
  if (value <= 3) return "Leve";
  if (value <= 6) return "Moderado";
  if (value <= 8) return "Intenso";
  return "Máximo";
};

export default function PreparacaoFisica() {
  const { user } = useAuth();
  const isTrainer =
    user?.role === "professional" && user?.position === "preparador-fisico";
  const isProfessionalAthlete = user?.role === "professional-athlete";
  const athleteFilter = isProfessionalAthlete ? user?.athleteId : undefined;

  const [records, setRecords] = useState([]);
  const [athletes, setAthletes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const selectedAthlete = athletes.find(
    (athlete) => String(athlete.id) === String(form.athleteId),
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const [recordsResponse, athletesResponse] = await Promise.all([
        physicalPreparationService.getAll({ athleteId: athleteFilter, search }),
        athleteService.getAll(getAthleteScope(user)),
      ]);

      setRecords(recordsResponse.data || []);
      setAthletes(athletesResponse.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [athleteFilter, search, user?.role, user?.organization]);

  const visibleRecords = useMemo(() => {
    if (isTrainer) return records;
    if (isProfessionalAthlete) {
      return records.filter(
        (record) => record.athleteId === Number(user?.athleteId),
      );
    }
    return [];
  }, [records, isTrainer, isProfessionalAthlete, user?.athleteId]);

  const summary = useMemo(() => {
    const total = visibleRecords.length;
    const averageEffort = total
      ? Math.round(
          visibleRecords.reduce(
            (sum, record) => sum + Number(record.effortLevel || 0),
            0,
          ) / total,
        )
      : 0;
    const maxEffort = total
      ? Math.max(...visibleRecords.map((record) => Number(record.effortLevel || 0)))
      : 0;
    return { total, averageEffort, maxEffort };
  }, [visibleRecords]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      athleteId: isProfessionalAthlete ? String(user?.athleteId || "") : "",
    });
    setShowForm(true);
  };

  const openEditForm = (record) => {
    if (!isTrainer) return;

    setEditingId(record.id);
    setForm({
      athleteId: String(record.athleteId || ""),
      date: record.date || "",
      trainingType: record.trainingType || "",
      gameType: record.gameType || "",
      effortLevel: Number(record.effortLevel ?? 5),
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSave = async () => {
    if (
      !form.athleteId ||
      !form.date ||
      !form.trainingType.trim() ||
      !form.gameType.trim()
    ) {
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await physicalPreparationService.update(editingId, {
          ...form,
          effortLevel: Number(form.effortLevel),
        });
      } else {
        await physicalPreparationService.create({
          ...form,
          effortLevel: Number(form.effortLevel),
        });
      }

      resetForm();
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fade-in-up">
      <div className="page-heading d-flex justify-content-between align-items-start flex-wrap gap-3">
        <div>
          <h1>Preparação Física</h1>
          <p>
            {isTrainer
              ? "Acompanhe esforço, tipo de treino e tipo de jogo com escala de 0 a 10"
              : "Visualização do seu desempenho físico na escala de 0 a 10"}
          </p>
        </div>

        {isTrainer && (
          <button className="btn-at-primary" onClick={openCreateForm}>
            <i className="bi bi-plus-lg" /> Novo Registro
          </button>
        )}
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="stat-card primary">
            <div className="stat-icon primary">
              <i className="bi bi-activity" />
            </div>
            <div className="stat-value">{summary.total}</div>
            <div className="stat-label">Registros</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="stat-card green">
            <div className="stat-icon green">
              <i className="bi bi-speedometer2" />
            </div>
            <div className="stat-value">{summary.averageEffort}</div>
            <div className="stat-label">Esforço Médio</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="stat-card">
            <div className="stat-icon">
              <i className="bi bi-lightning-charge-fill" />
            </div>
            <div className="stat-value">{summary.maxEffort}</div>
            <div className="stat-label">Pico de Esforço</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="stat-card">
            <div className="stat-icon">
              <i className="bi bi-person-badge" />
            </div>
            <div className="stat-value">0-10</div>
            <div className="stat-label">Escala Física</div>
          </div>
        </div>
      </div>

      {isTrainer && showForm && (
        <div className="at-card mb-4">
          <div className="at-card-header">
            <h5>{editingId ? "Editar Registro" : "Novo Registro"}</h5>
            <button className="btn-close" onClick={resetForm} />
          </div>
          <div className="at-card-body">
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Atleta</label>
                <select
                  className="form-select"
                  value={form.athleteId}
                  onChange={(e) => setForm({ ...form, athleteId: e.target.value })}
                >
                  <option value="">Selecione um atleta</option>
                  {athletes.map((athlete) => (
                    <option key={athlete.id} value={athlete.id}>
                      {athlete.name}
                    </option>
                  ))}
                </select>
                {selectedAthlete && (
                  <div className="d-flex align-items-center gap-2 mt-2">
                    <AthleteAvatar
                      name={selectedAthlete.name}
                      photo={selectedAthlete.photo}
                      style={{ width: 32, height: 32 }}
                    />
                    <span>{selectedAthlete.name}</span>
                  </div>
                )}
              </div>
              <div className="col-md-3">
                <label className="form-label">Data</label>
                <input
                  type="date"
                  className="form-control"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div className="col-md-3">
                <label className="form-label">Esforço</label>
                <div className="d-flex align-items-center gap-2">
                  <input
                    type="range"
                    min="0"
                    max="10"
                    step="1"
                    className="form-range"
                    value={form.effortLevel}
                    onChange={(e) =>
                      setForm({ ...form, effortLevel: Number(e.target.value) })
                    }
                  />
                  <strong style={{ minWidth: 28 }}>{form.effortLevel}</strong>
                </div>
                <small style={{ color: "var(--at-muted)" }}>
                  {effortLabel(Number(form.effortLevel))}
                </small>
              </div>
              <div className="col-md-6">
                <label className="form-label">Tipo de Treino</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ex: força, velocidade, resistência"
                  value={form.trainingType}
                  onChange={(e) =>
                    setForm({ ...form, trainingType: e.target.value })
                  }
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Tipo de Jogo</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ex: amistoso, oficial, decisivo"
                  value={form.gameType}
                  onChange={(e) => setForm({ ...form, gameType: e.target.value })}
                />
              </div>
            </div>

            <div className="d-flex gap-2 mt-3">
              <button className="btn-at-primary" disabled={saving} onClick={handleSave}>
                {saving ? "Salvando..." : "Salvar Registro"}
              </button>
              <button className="btn-at-outline" disabled={saving} onClick={resetForm}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="at-card mb-4">
        <div className="at-card-body" style={{ padding: "0.85rem 1.5rem" }}>
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--at-muted)",
                marginRight: "0.5rem",
              }}
            >
              Buscar por atleta, treino ou jogo:
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-control"
              placeholder="Ex: Lucas, força, oficial..."
              style={{ maxWidth: 360 }}
            />
          </div>
        </div>
      </div>

      <div className="at-card">
        {loading ? (
          <div className="d-flex justify-content-center p-5">
            <div className="spinner-border" style={{ color: "var(--at-primary)" }} />
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="at-table">
              <thead>
                {isTrainer ? (
                  <tr>
                    <th>Atleta</th>
                    <th>Data</th>
                    <th>Tipo de Treino</th>
                    <th>Tipo de Jogo</th>
                    <th>Esforço</th>
                    <th></th>
                  </tr>
                ) : (
                  <tr>
                    <th>Data</th>
                    <th>Tipo de Treino</th>
                    <th>Tipo de Jogo</th>
                    <th>Esforço</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {visibleRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isTrainer ? 6 : 4}
                      style={{ textAlign: "center", padding: "1.5rem" }}
                    >
                      Nenhum registro encontrado
                    </td>
                  </tr>
                ) : (
                  visibleRecords.map((record) => (
                    <tr key={record.id}>
                      {isTrainer && (
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <AthleteAvatar
                              name={record.athleteName}
                              photo={record.athletePhoto}
                              style={{ width: 30, height: 30, fontSize: "0.65rem" }}
                            />
                            {record.athleteName || "-"}
                          </div>
                        </td>
                      )}
                      <td>{record.date}</td>
                      <td>{record.trainingType || "-"}</td>
                      <td>{record.gameType || "-"}</td>
                      <td>
                        <span
                          className={`at-badge ${record.effortLevel >= 8 ? "danger" : record.effortLevel >= 5 ? "warning" : "green"}`}
                        >
                          {record.effortLevel}/10 · {effortLabel(Number(record.effortLevel))}
                        </span>
                      </td>
                      {isTrainer && (
                        <td>
                          <button className="btn-icon" onClick={() => openEditForm(record)}>
                            <i className="bi bi-pencil-square" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}