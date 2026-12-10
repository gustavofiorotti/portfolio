import type { Project } from "./projects";

export type ProjectLink = { key: string; name: string; nameEn?: string; kind: "online" | "code"; href: string };

/** One palette entry per link a project really has: "online" first, then "code". */
export function projectLinks(list: readonly Pick<Project, "id" | "name" | "nameEn" | "online" | "code">[]): ProjectLink[] {
  return list.flatMap((p) => [
    ...(p.online ? [{ key: `${p.id}-online`, name: p.name, ...(p.nameEn ? { nameEn: p.nameEn } : {}), kind: "online" as const, href: p.online }] : []),
    ...(p.code ? [{ key: `${p.id}-code`, name: p.name, ...(p.nameEn ? { nameEn: p.nameEn } : {}), kind: "code" as const, href: p.code }] : []),
  ]);
}
