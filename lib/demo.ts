// Public demo accounts, shown on the sign-in page so anyone can try Heal Talk.
// Every demo psychologist is fictional. The seed script recreates all of them on each deploy.
export const DEMO_PASSWORD = "healtalk-demo";
export const DEMO_ACCOUNTS = {
  patient: "patient.demo@healtalk.app",
  psychologist: "elif.demo@healtalk.app",
  admin: "admin.demo@healtalk.app",
} as const;
export type DemoRole = keyof typeof DEMO_ACCOUNTS;
