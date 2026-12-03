const EMAIL_PATTERN =
  /^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,}$/i;

export function isValidEmail(email) {
  const normalizedEmail = typeof email === "string" ? email.trim() : "";
  if (
    !normalizedEmail ||
    normalizedEmail.length > 254 ||
    !EMAIL_PATTERN.test(normalizedEmail)
  ) {
    return false;
  }

  const [localPart, domain] = normalizedEmail.split("@");
  return localPart.length <= 64 && domain.length <= 253;
}
