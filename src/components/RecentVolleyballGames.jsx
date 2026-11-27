import { Link } from "react-router-dom";

export const isVolleyballSport = (sport) => {
  const normalizedSport = String(sport || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedSport.includes("volei") || normalizedSport.includes("volley");
};

const SCOUT_STATS = [
  ["Pontos", "points"],
  ["Ataques vencedores", "attackPoints"],
  ["Bloqueios", "blocks"],
  ["Aces", "aces"],
  ["Recepções positivas", "positiveReceptions"],
  ["Defesas", "digs"],
  ["Erros de ataque", "attackErrors"],
  ["Erros de saque", "serveErrors"],
];

const formatDate = (date) => {
  const parsedDate = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsedDate.getTime())
    ? date || "Data não informada"
    : parsedDate.toLocaleDateString("pt-BR");
};

export default function RecentVolleyballGames({ games = [] }) {
  const recentGames = [...games]
    .filter(
      (game) => game.status === "done" && isVolleyballSport(game.sport),
    )
    .sort(
      (a, b) =>
        (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0),
    )
    .slice(0, 3);

  return (
    <section className="at-card" style={{ padding: "2rem" }}>
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
        <div>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.3rem",
              fontWeight: 700,
              color: "var(--at-heading)",
              margin: "0 0 0.35rem",
            }}
          >
            Jogos recentes · Vôlei
          </h2>
          <p style={{ color: "var(--at-muted)", margin: 0, fontSize: "0.85rem" }}>
            Scout da última partida e histórico recente
          </p>
        </div>
        <Link className="btn-at-outline" to="/sessoes?novo=jogo">
          Registrar jogo <i className="bi bi-arrow-right" />
        </Link>
      </div>

      {recentGames.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "1.5rem",
            color: "var(--at-muted)",
            border: "1px dashed var(--at-border)",
            borderRadius: 10,
          }}
        >
          Nenhum jogo registrado. Registre uma partida para acompanhar o scout.
        </div>
      ) : (
        <div className="d-grid gap-3">
          {recentGames.map((game, index) => (
            <article
              key={game.id}
              style={{
                padding: "1rem",
                borderRadius: 10,
                border: `1px solid ${index === 0 ? "var(--at-primary)" : "var(--at-border)"}`,
                background: "var(--at-input-bg)",
              }}
            >
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <div>
                  <div style={{ color: "var(--at-heading)", fontWeight: 700 }}>
                    {game.opponent
                      ? `Jogo ${game.homeAway === "away" ? "em" : "contra"} ${game.opponent}`
                      : game.type || "Jogo"}
                  </div>
                  <div style={{ color: "var(--at-muted)", fontSize: "0.8rem" }}>
                    {formatDate(game.date)}
                    {game.time ? ` · ${game.time}` : ""}
                  </div>
                </div>
                <span className={`at-badge ${index === 0 ? "success" : "neutral"}`}>
                  {index === 0 ? "Último jogo" : "Anterior"}
                  {game.scout?.setsWon != null && game.scout?.setsLost != null
                    ? ` · ${game.scout.setsWon}–${game.scout.setsLost}`
                    : ""}
                </span>
              </div>

              <div className="row g-2">
                {SCOUT_STATS.map(([label, key]) => (
                  <div className="col-6 col-md-3" key={key}>
                    <div
                      style={{
                        border: "1px solid var(--at-border)",
                        borderRadius: 8,
                        padding: "0.65rem 0.75rem",
                      }}
                    >
                      <div style={{ color: "var(--at-muted)", fontSize: "0.72rem" }}>
                        {label}
                      </div>
                      <div
                        style={{
                          color: "var(--at-heading)",
                          fontSize: "1.15rem",
                          fontWeight: 700,
                        }}
                      >
                        {game.scout?.[key] ?? "—"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
