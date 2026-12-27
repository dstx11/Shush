// Populate only with the team’s published destination and creator-approved picks.
type Pick = { title: string; date: string; note: string; url: `https://${string}` };
export const highlights: Partial<Record<string, Pick>> = {};
export const teamContact: `mailto:${string}` | `https://${string}` | null = null;
