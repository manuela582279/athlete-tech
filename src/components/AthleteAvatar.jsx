export default function AthleteAvatar({
  name,
  photo,
  initials,
  className = "",
  style,
}) {
  const fallback =
    initials ||
    (name || "AT")
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <div
      className={`avatar athlete-avatar ${className}`.trim()}
      style={style}
      aria-label={name || "Atleta"}
    >
      {photo ? <img src={photo} alt={name || "Atleta"} /> : fallback}
    </div>
  );
}
