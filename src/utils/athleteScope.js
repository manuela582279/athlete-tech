export function getAthleteScope(user) {
  if (user?.role === "professional-athlete") {
    return {
      organization: user.team || "",
      organizationScoped: true,
    };
  }

  if (user?.role !== "professional" && user?.role !== "medical-committee") {
    return {};
  }

  return {
    organization: user.organization || "",
    organizationScoped: true,
  };
}

export function normalizeClubName(club) {
  return `${club || ""}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("pt-BR");
}

export function filterAthletesByOrganization(athletes, organization) {
  const normalizedOrganization = normalizeClubName(organization);
  if (!normalizedOrganization) return [];

  return athletes.filter((athlete) => {
    const athleteClub = [athlete.team, athlete.club, athlete.organization]
      .map(normalizeClubName)
      .find(Boolean);

    return athleteClub === normalizedOrganization;
  });
}
