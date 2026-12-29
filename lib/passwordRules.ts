export interface PasswordCheckResult {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  score: number; // 0 to 5
  label: "Too Weak" | "Weak" | "Fair" | "Good" | "Strong";
  isValid: boolean;
}

export function checkPasswordRules(password: string): PasswordCheckResult {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const score = [minLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(
    Boolean
  ).length;

  let label: PasswordCheckResult["label"] = "Too Weak";
  if (score === 5) label = "Strong";
  else if (score === 4) label = "Good";
  else if (score === 3) label = "Fair";
  else if (score >= 1) label = "Weak";

  return {
    minLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSpecial,
    score,
    label,
    isValid: minLength && hasUpper && hasLower && hasNumber && hasSpecial,
  };
}
