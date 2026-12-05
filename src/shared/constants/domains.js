export const DOMAINS = [
  { id: "coding", label: "Coding & DSA" },
  { id: "aptitude", label: "Aptitude & Reasoning" },
  { id: "technical", label: "Core CS & Technical" },
  { id: "hr", label: "HR & Behavioral" },
  { id: "system-design", label: "System Design" },
];

export const DOMAIN_LABELS = Object.fromEntries(
  DOMAINS.map((domain) => [domain.id, domain.label])
);
