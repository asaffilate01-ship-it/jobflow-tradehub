/**
 * Local, privacy-preserving pre-posting hints. Neither transmits user input
 * nor claims to replace server RLS, moderation, or UK/DE legal review.
 */
export type BriefPrivacySignal = "email" | "phone" | "postcode" | "street";

const checks: readonly { key: BriefPrivacySignal; pattern: RegExp }[] = [
  { key: "email", pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { key: "phone", pattern: /(?:\+44[\s()-]*7|07)(?:[\s()-]*\d){9}\b/i },
  { key: "postcode", pattern: /\b(?:GIR[\s]*0AA|[A-Z]{1,2}\d[A-Z\d]?[\s]*\d[A-Z]{2})\b/i },
  { key: "street", pattern: /\b\d{1,5}\s+(?:[A-Z][\w'-]*\s+){0,3}(?:Street|Road|Lane|Avenue|Drive|Close|Crescent|Court)\b/i },
];

export const privacySignalLabels: Record<BriefPrivacySignal, string> = {
  email: "email address",
  phone: "mobile number",
  postcode: "full postcode",
  street: "street address",
};

export function findJobBriefPrivateDetails(
  ...candidateFields: string[]
): BriefPrivacySignal[] {
  const text = candidateFields.join("\n");
  return checks.filter(({ pattern }) => pattern.test(text)).map(({ key }) => key);
}
