import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { athleteService } from "../../services/api";
import AthleteAvatar from "../../components/AthleteAvatar";
import ScoreRing from "../../components/ScoreRing";
import { useAuth } from "../../context/AuthContext";
import { getAthleteScope } from "../../utils/athleteScope";

const STATUS_MAP = {
  active: ["success", "Ativo"],
  inactive: ["neutral", "Inativo"],
  pending: ["warning", "Pendente"],
};

const PLAN_MAP = {
  Basic: "neutral",
  Pro: "info",
  Elite: "danger",
};

export default function Athletes() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [athletes, setAthletes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingAthleteId, setEditingAthleteId] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoInputKey, setPhotoInputKey] = useState(0);
  const [form, setForm] = useState({
    name: "",
    photo: "",
    team: "",
    sport: "",
    age: "",
    weight: "",
    height: "",
    plan: "Basic",
  });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    athleteService.getAll({
      ...getAthleteScope(user),
      search,
      status: filter,
    }).then((r) => {
      setAthletes(r.data);
      setLoading(false);
    });
  };

  useEffect(() => {
    load();
  }, [search, filter, user?.role, user?.organization]);

  const resetForm = () => {
    setForm({
      name: "",
      photo: "",
      team:
        user?.role === "professional" || user?.role === "medical-committee"
          ? user.organization || ""
          : "",
      sport: "",
      age: "",
      weight: "",
      height: "",
      plan: "Basic",
    });
    setPhotoPreview("");
    setPhotoInputKey((prev) => prev + 1);
    setEditingAthleteId(null);
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (athlete) => {
    setEditingAthleteId(athlete.id);
    setForm({
      name: athlete.name || "",
      photo: athlete.photo || "",
      team: athlete.team || athlete.club || athlete.organization || "",
      sport: athlete.sport || "",
      age: athlete.age?.toString() || "",
      weight: athlete.weight?.toString() || "",
      height: athlete.height?.toString() || "",
      plan: athlete.plan || "Basic",
    });
    setPhotoPreview(athlete.photo || "");
    setShowModal(true);
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setPhotoPreview("");
      setForm((prev) => ({ ...prev, photo: "" }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setPhotoPreview(result);
      setForm((prev) => ({ ...prev, photo: result }));
    };
    reader.readAsDataURL(file);
  };

  const handleClearPhoto = () => {
    setPhotoPreview("");
    setForm((prev) => ({ ...prev, photo: "" }));
    setPhotoInputKey((prev) => prev + 1);
  };

  const handleCreate = async () => {
    const payload = {
      ...form,
      team:
        user?.role === "professional" || user?.role === "medical-committee"
          ? user.organization?.trim() || ""
          : form.team.trim(),
      age: +form.age,
      weight: +form.weight,
      height: +form.height,
      status: "active",
    };

    if (
      Number(payload.age) < 0 ||
      Number(payload.weight) < 0 ||
      Number(payload.height) < 0
    ) {
      return;
    }

    setSaving(true);
    await athleteService.create(payload);
    setSaving(false);
    setShowModal(false);
    resetForm();
    load();
  };

  const handleUpdate = async () => {
    const payload = {
      ...form,
      team:
        user?.role === "professional" || user?.role === "medical-committee"
          ? user.organization?.trim() || ""
          : form.team.trim(),
      age: +form.age,
      weight: +form.weight,
      height: +form.height,
    };

    if (
      Number(payload.age) < 0 ||
      Number(payload.weight) < 0 ||
      Number(payload.height) < 0
    ) {
      return;
    }

    setSaving(true);
    await athleteService.update(editingAthleteId, payload);
    setSaving(false);
    setShowModal(false);
    resetForm();
    load();
  };

  const handleDelete = async (athlete) => {
    const confirmed = window.confirm(
      `Excluir o atleta ${athlete.name}? Essa ação não pode ser desfeita.`,
    );

    if (!confirmed) return;

    await athleteService.delete(athlete.id);
    load();
  };

  return (
    <>
      <div className="fade-in-up">
        <div className="page-heading d-flex justify-content-between align-items-start flex-wrap gap-3">
          <div>
            <h1>Atletas</h1>
            <p>Gerencie os perfis e acompanhe a evolução de cada atleta</p>
          </div>
          <button className="btn-at-primary" onClick={openCreateModal}>
            <i className="bi bi-plus-lg" /> Novo Atleta
          </button>
        </div>

        {/* Filters */}
        <div className="at-card mb-4">
          <div className="at-card-body" style={{ padding: "1rem 1.5rem" }}>
            <div className="row g-3 align-items-center">
              <div className="col-md-6">
                <div style={{ position: "relative" }}>
                  <i
                    className="bi bi-search"
                    style={{
                      position: "absolute",
                      left: "0.75rem",
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "var(--at-muted)",
                    }}
                  />
                  <input
                    className="at-input"
                    style={{ paddingLeft: "2.2rem" }}
                    placeholder="Buscar atleta ou modalidade..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
              <div className="col-md-3">
                <select
                  className="at-input"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="">Todos os status</option>
                  <option value="active">Ativos</option>
                  <option value="inactive">Inativos</option>
                  <option value="pending">Pendentes</option>
                </select>
              </div>
              <div className="col-md-3">
                <div style={{ color: "var(--at-muted)", fontSize: "0.82rem" }}>
                  <i
                    className="bi bi-people-fill"
                    style={{
                      marginRight: "0.4rem",
                      color: "var(--at-primary)",
                    }}
                  />
                  {athletes.length} atleta{athletes.length !== 1 ? "s" : ""}{" "}
                  encontrado{athletes.length !== 1 ? "s" : ""}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="at-card">
          {loading ? (
            <div className="d-flex justify-content-center p-5">
              <div
                className="spinner-border"
                style={{ color: "var(--at-primary)" }}
              />
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="at-table">
                <thead>
                  <tr>
                    <th>Atleta</th>
                    <th>Clube</th>
                    <th>Modalidade</th>
                    <th>Idade / Medidas</th>
                    <th>Plano</th>
                    <th>Sessões</th>
                    <th>Score IA</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {athletes.map((a) => {
                    const [sCls, sLabel] = STATUS_MAP[a.status];
                    return (
                      <tr
                        key={a.id}
                        style={{ cursor: "pointer" }}
                        onClick={() => navigate(`/atletas/${a.id}`)}
                      >
                        <td>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.75rem",
                            }}
                          >
                            <AthleteAvatar
                              name={a.name}
                              photo={a.photo}
                              initials={a.avatar}
                            />
                            <div>
                              <div
                                style={{
                                  fontWeight: 600,
                                  color: "var(--at-heading)",
                                }}
                              >
                                {a.name}
                              </div>
                              <div
                                style={{
                                  fontSize: "0.72rem",
                                  color: "var(--at-muted)",
                                }}
                              >
                                ID #{a.id}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span style={{ color: "var(--at-text)" }}>
                            {a.team || a.club || a.organization || "Sem clube"}
                          </span>
                        </td>
                        <td>
                          <span style={{ color: "var(--at-text)" }}>
                            {a.sport}
                          </span>
                        </td>
                        <td
                          style={{
                            color: "var(--at-muted)",
                            fontSize: "0.82rem",
                          }}
                        >
                          {a.age} anos · {a.weight}kg · {a.height}cm
                        </td>
                        <td>
                          <span className={`at-badge ${PLAN_MAP[a.plan]}`}>
                            {a.plan}
                          </span>
                        </td>
                        <td>
                          <span
                            style={{
                              fontFamily: "var(--font-display)",
                              fontWeight: 700,
                              fontSize: "1.1rem",
                              color: "var(--at-heading)",
                            }}
                          >
                            {a.sessions}
                          </span>
                        </td>
                        <td>
                          <ScoreRing
                            score={a.overallScore}
                            size={46}
                            stroke={4}
                          />
                        </td>
                        <td>
                          <span className={`at-badge ${sCls}`}>{sLabel}</span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "0.35rem" }}>
                            <button
                              className="btn-icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModal(a);
                              }}
                              title="Editar atleta"
                              aria-label="Editar atleta"
                            >
                              <i className="bi bi-pencil-square" />
                            </button>
                            <button
                              className="btn-icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(a);
                              }}
                              title="Excluir atleta"
                              aria-label="Excluir atleta"
                            >
                              <i className="bi bi-trash3" />
                            </button>
                            <button
                              className="btn-icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/atletas/${a.id}`);
                              }}
                              title="Ver detalhes"
                              aria-label="Ver detalhes"
                            >
                              <i className="bi bi-arrow-right" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="modal show d-block"
          style={{
            position: "fixed",
            inset: 0,
            width: "100vw",
            height: "100vh",
            zIndex: 2000,
            background: "rgba(0,0,0,0.72)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
          }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div
              className="modal-content"
              style={{
                background: "var(--at-card)",
                border: "1px solid var(--at-border)",
                borderRadius: 16,
              }}
            >
              <div
                className="modal-header"
                style={{ borderColor: "var(--at-border)" }}
              >
                <h5
                  className="modal-title"
                  style={{
                    fontFamily: "var(--font-display)",
                    fontWeight: 700,
                    fontSize: "1.1rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    color: "var(--at-heading)",
                  }}
                >
                  <i
                    className="bi bi-person-plus-fill me-2"
                    style={{ color: "var(--at-primary)" }}
                  />
                  {editingAthleteId ? "Editar Atleta" : "Novo Atleta"}
                </h5>
                <button
                  className="btn-icon"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                >
                  <i className="bi bi-x-lg" />
                </button>
              </div>
              <div className="modal-body" style={{ padding: "1.5rem" }}>
                <div className="row g-3">
                  <div className="col-12">
                    <label
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--at-muted)",
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                        marginBottom: "0.4rem",
                        display: "block",
                      }}
                    >
                      Foto do Atleta
                    </label>
                    <input
                      key={photoInputKey}
                      className="at-input"
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                    />
                    <div
                      style={{
                        marginTop: "0.75rem",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                      }}
                    >
                      <div
                        className="avatar"
                        style={{
                          width: 56,
                          height: 56,
                          overflow: "hidden",
                          flexShrink: 0,
                        }}
                      >
                        {photoPreview ? (
                          <img
                            src={photoPreview}
                            alt="Prévia do atleta"
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                            }}
                          />
                        ) : (
                          <span style={{ fontSize: "0.78rem" }}>Foto</span>
                        )}
                      </div>
                      <span style={{ color: "var(--at-muted)", fontSize: "0.82rem" }}>
                        Envie uma imagem para identificar o atleta no perfil.
                      </span>
                    </div>
                    <div style={{ marginTop: "0.6rem" }}>
                      <button
                        type="button"
                        className="btn-at-outline"
                        onClick={handleClearPhoto}
                        disabled={!photoPreview && !form.photo}
                        style={{ fontSize: "0.8rem" }}
                      >
                        <i className="bi bi-trash3 me-2" /> Remover foto
                      </button>
                    </div>
                  </div>
                  {[
                    {
                      label: "Nome Completo",
                      key: "name",
                      type: "text",
                      col: 12,
                    },
                    {                                           label: "Clube",
                      key: "team",
                      type: "text",
                      col: 12,
                      disabled:
                        user?.role === "professional" ||
                        user?.role === "medical-committee",
                    },
                    {
                      label: "Modalidade",
                      key: "sport",
                      type: "text",
                      col: 6,
                    },
                    {
                      label: "Plano",
                      key: "plan",
                      type: "select",
                      col: 6,
                      opts: ["Basic", "Pro", "Elite"],
                    },
                    { label: "Idade", key: "age", type: "number", col: 4 },
                    {
                      label: "Peso (kg)",
                      key: "weight",
                      type: "number",
                      col: 4,
                    },
                    {
                      label: "Altura (cm)",
                      key: "height",
                      type: "number",
                      col: 4,
                    },
                  ].map((f) => (
                    <div className={`col-${f.col}`} key={f.key}>
                      <label
                        style={{
                          fontSize: "0.75rem",
                          color: "var(--at-muted)",
                          fontWeight: 600,
                          textTransform: "uppercase",
                          letterSpacing: "0.08em",
                          marginBottom: "0.4rem",
                          display: "block",
                        }}
                      >
                        {f.label}
                      </label>
                      {f.type === "select" ? (
                        <select
                          className="at-input"
                          value={form[f.key]}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, [f.key]: e.target.value }))
                          }
                        >
                          {f.opts.map((o) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          className="at-input"
                          type={f.type}
                          disabled={f.disabled}
                          min={f.type === "number" ? 0 : undefined}
                          value={form[f.key]}
                          onChange={(e) => {
                            if (
                              f.type === "number" &&
                              e.target.value !== "" &&
                              Number(e.target.value) < 0
                            ) {
                              return;
                            }

                            setForm((p) => ({ ...p, [f.key]: e.target.value }));
                          }}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div
                className="modal-footer"
                style={{ borderColor: "var(--at-border)", gap: "0.75rem" }}
              >
                <button
                  className="btn-at-outline"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                >
                  Cancelar
                </button>
                <button
                  className="btn-at-primary"
                  onClick={editingAthleteId ? handleUpdate : handleCreate}
                  disabled={saving || !form.name || !form.sport}
                >
                  {saving ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-lg" />
                      {editingAthleteId ? " Salvar alterações" : " Cadastrar"}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
