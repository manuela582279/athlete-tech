import { useEffect, useMemo, useState } from "react";
import { athleteService } from "../../services/api";
import AthleteAvatar from "../../components/AthleteAvatar";
import { useAuth } from "../../context/AuthContext";
import { getAthleteScope } from "../../utils/athleteScope";
import "./Lineup.css";

const STORAGE_KEY = "athlete-tech-volleyball-lineup";

const STARTING_POSITIONS = [
  { id: "P4", zone: "Entrada de rede" },
  { id: "P3", zone: "Meio de rede" },
  { id: "P2", zone: "Saída de rede" },
  { id: "P5", zone: "Defesa" },
  { id: "P6", zone: "Meio fundo" },
  { id: "P1", zone: "Saque" },
];

const EMPTY_LINEUP = {
  P1: "",
  P2: "",
  P3: "",
  P4: "",
  P5: "",
  P6: "",
  libero: "",
};

const readLineup = () => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return EMPTY_LINEUP;

    const parsed = JSON.parse(saved);
    return Object.fromEntries(
      Object.keys(EMPTY_LINEUP).map((position) => [
        position,
        typeof parsed?.[position] === "string" ||
        typeof parsed?.[position] === "number"
          ? String(parsed[position])
          : "",
      ]),
    );
  } catch {
    return EMPTY_LINEUP;
  }
};

export default function Lineup() {
  const { user } = useAuth();
  const [athletes, setAthletes] = useState([]);
  const [lineup, setLineup] = useState(readLineup);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;

    athleteService
      .getAll({ ...getAthleteScope(user), status: "active" })
      .then(({ data }) => {
        if (active) setAthletes(data);
      })
      .catch((error) => {
        console.error("Erro ao carregar atletas disponíveis:", error);
        if (active) setLoadError("Não foi possível carregar os atletas.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.role, user?.organization]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lineup));
      setSaveError("");
    } catch (error) {
      console.error("Erro ao salvar escalação:", error);
      setSaveError("Não foi possível salvar a escalação neste navegador.");
    }
  }, [lineup]);

  const assignedIds = useMemo(
    () => new Set(Object.values(lineup).filter(Boolean)),
    [lineup],
  );
  const athletesById = useMemo(
    () => new Map(athletes.map((athlete) => [String(athlete.id), athlete])),
    [athletes],
  );
  const filteredAthletes = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");
    if (!normalizedSearch) return athletes;

    return athletes.filter((athlete) =>
      `${athlete.name || ""} ${athlete.sport || ""}`
        .toLocaleLowerCase("pt-BR")
        .includes(normalizedSearch),
    );
  }, [athletes, search]);
  const selectedStarters = STARTING_POSITIONS.filter(
    ({ id }) => lineup[id],
  ).length;

  const updatePosition = (position, athleteId) => {
    setLineup((current) => ({ ...current, [position]: athleteId }));
  };

  const addFirstAvailable = (athleteId) => {
    const emptyPosition = STARTING_POSITIONS.find(
      ({ id }) => !lineup[id],
    );
    if (emptyPosition) updatePosition(emptyPosition.id, athleteId);
  };

  const clearLineup = () => setLineup(EMPTY_LINEUP);

  const renderPlayerSelect = (position, label) => {
    const currentAthleteId = lineup[position];

    return (
      <select
        className="lineup-player-select"
        aria-label={`Selecionar atleta para ${label}`}
        value={currentAthleteId}
        onChange={(event) => updatePosition(position, event.target.value)}
      >
        <option value="">Escolher atleta</option>
        {athletes.map((athlete) => {
          const athleteId = String(athlete.id);
          const assignedElsewhere =
            assignedIds.has(athleteId) && currentAthleteId !== athleteId;

          return (
            <option key={athlete.id} value={athleteId} disabled={assignedElsewhere}>
              {athlete.name}
            </option>
          );
        })}
      </select>
    );
  };

  return (
    <div className="fade-in-up lineup-page">
      <div className="page-heading d-flex justify-content-between align-items-start flex-wrap gap-3">
        <div>
          <h1>Escalação</h1>
          <p>Monte o time titular com os atletas ativos disponíveis</p>
        </div>
        <button
          className="btn-at-secondary lineup-clear-button"
          onClick={clearLineup}
          disabled={!assignedIds.size}
        >
          <i className="bi bi-arrow-counterclockwise" /> Limpar escalação
        </button>
      </div>

      <div className="lineup-summary at-card mb-4">
        <div className="lineup-summary-item">
          <span className="lineup-summary-icon">
            <i className="bi bi-person-check-fill" />
          </span>
          <div>
            <strong>{selectedStarters} / 6</strong>
            <span>Titulares definidos</span>
          </div>
        </div>
        <div className="lineup-summary-item">
          <span className="lineup-summary-icon">
            <i className="bi bi-people-fill" />
          </span>
          <div>
            <strong>{athletes.length}</strong>
            <span>Atletas disponíveis</span>
          </div>
        </div>
        <div className="lineup-save-status" role="status">
          {saveError ? (
            <span className="lineup-error">
              <i className="bi bi-exclamation-circle" /> {saveError}
            </span>
          ) : (
            <span>
              <i className="bi bi-cloud-check" /> Salvo neste dispositivo
            </span>
          )}
        </div>
      </div>

      <div className="lineup-layout">
        <section className="at-card lineup-court-card">
          <div className="at-card-header lineup-section-header">
            <div>
              <h5>Quadra</h5>
              <span>Selecione um atleta para cada posição</span>
            </div>
            <span className="lineup-sport-tag">
              <i className="bi bi-dribbble" /> Vôlei
            </span>
          </div>
          <div className="at-card-body">
            <div className="lineup-net">REDE</div>
            <div className="lineup-court">
              {STARTING_POSITIONS.map(({ id, zone }) => {
                const athlete = athletesById.get(lineup[id]);

                return (
                  <div className="lineup-position" key={id}>
                    <span className="lineup-position-number">{id}</span>
                    {athlete ? (
                      <AthleteAvatar
                        name={athlete.name}
                        photo={athlete.photo}
                        initials={athlete.avatar}
                        className="lineup-avatar"
                      />
                    ) : (
                      <span className="lineup-empty-avatar">
                        <i className="bi bi-person-plus" />
                      </span>
                    )}
                    <span className="lineup-position-zone">{zone}</span>
                    {renderPlayerSelect(id, `${id} - ${zone}`)}
                  </div>
                );
              })}
              {lineup.libero && (
                <div className="lineup-court-libero" aria-live="polite">
                  <AthleteAvatar
                    name={athletesById.get(lineup.libero)?.name || "Líbero"}
                    photo={athletesById.get(lineup.libero)?.photo}
                    initials={athletesById.get(lineup.libero)?.avatar}
                    className="lineup-avatar"
                  />
                  <div>
                    <span>LÍBERO</span>
                    <strong>
                      {athletesById.get(lineup.libero)?.name || "Líbero"}
                    </strong>
                  </div>
                </div>
              )}
            </div>
            <div className="lineup-libero">
              <div className="lineup-libero-label">
                <span className="lineup-libero-icon">
                  <i className="bi bi-shield-fill" />
                </span>
                <div>
                  <strong>Líbero</strong>
                  <span>Opcional · reserva especializada em defesa</span>
                </div>
              </div>
              {renderPlayerSelect("libero", "líbero")}
            </div>
          </div>
        </section>

        <aside className="at-card lineup-roster-card">
          <div className="at-card-header lineup-section-header">
            <div>
              <h5>Jogadores disponíveis</h5>
              <span>Atletas ativos que ainda podem ser escalados</span>
            </div>
          </div>
          <div className="lineup-roster-search">
            <i className="bi bi-search" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar jogador..."
              aria-label="Buscar jogador disponível"
            />
          </div>
          <div className="lineup-roster-list">
            {loading ? (
              <div className="lineup-roster-message">
                <span className="spinner-border spinner-border-sm" />
                Carregando atletas...
              </div>
            ) : loadError ? (
              <div className="lineup-roster-message lineup-error">
                <i className="bi bi-exclamation-circle" /> {loadError}
              </div>
            ) : filteredAthletes.length ? (
              filteredAthletes.map((athlete) => {
                const athleteId = String(athlete.id);
                const isAssigned = assignedIds.has(athleteId);
                const hasEmptyStarter = STARTING_POSITIONS.some(
                  ({ id }) => !lineup[id],
                );

                return (
                  <div className="lineup-roster-player" key={athlete.id}>
                    <AthleteAvatar
                      name={athlete.name}
                      photo={athlete.photo}
                      initials={athlete.avatar}
                      className="lineup-roster-avatar"
                    />
                    <div className="lineup-roster-player-info">
                      <strong>{athlete.name}</strong>
                      <span>{athlete.sport || "Modalidade não informada"}</span>
                    </div>
                    {isAssigned ? (
                      <span className="lineup-assigned-badge">
                        <i className="bi bi-check2" /> Escalado
                      </span>
                    ) : (
                      <button
                        className="lineup-add-button"
                        onClick={() => addFirstAvailable(athleteId)}
                        disabled={!hasEmptyStarter}
                        aria-label={`Adicionar ${athlete.name} à escalação`}
                        title={
                          hasEmptyStarter
                            ? "Adicionar à primeira posição vazia"
                            : "As seis posições titulares já estão preenchidas"
                        }
                      >
                        <i className="bi bi-plus-lg" />
                      </button>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="lineup-roster-empty">
                <span>
                  <i className="bi bi-person-x" />
                </span>
                <strong>
                  {athletes.length
                    ? "Nenhum jogador encontrado"
                    : "Nenhum atleta ativo"}
                </strong>
                <p>
                  {athletes.length
                    ? "Tente buscar por outro nome ou modalidade."
                    : "Cadastre ou ative atletas na área Atletas para montar a escalação."}
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
