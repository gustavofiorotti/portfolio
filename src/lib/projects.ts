/** Project data that does not depend on the locale. Texts live in messages under `projects.items.<id>`. */
/** width and height are the file's own pixels: the <img> carries them, so its box is known early. */
export type ProjectImage =
  | { kind: "self" }
  | { kind: "single"; src: string; fit: "cover" | "contain"; width: number; height: number }
  | { kind: "themed"; light: string; dark: string; fit: "cover" | "contain"; width: number; height: number };

export type Project = {
  id: "portfolio" | "juridique" | "maonaobra" | "uvvendas" | "banestes";
  name: string;
  /** The name on the English site, when it is spelled differently. */
  nameEn?: string;
  tags: readonly string[];
  image: ProjectImage;
  online?: string;
  code?: string;
};

export const techs = [
  "TypeScript",
  "React",
  "Next.js",
  "Tailwind CSS",
  "Three.js",
  "Python",
  "Flask",
  "SQL Server",
  "Gemini",
  "Vitest",
] as const;

export const projects: readonly Project[] = [
  {
    id: "portfolio",
    name: "Portfólio",
    nameEn: "Portfolio",
    tags: ["Next.js", "TypeScript", "Tailwind CSS", "Three.js"],
    image: { kind: "self" },
    online: "https://gufi.vercel.app",
    code: "https://github.com/gustavofiorotti/portfolio",
  },
  {
    id: "juridique",
    name: "juridiQue",
    tags: ["Python", "Flask", "SQL Server", "Gemini"],
    image: { kind: "single", src: "/projects/juridique.webp", fit: "cover", width: 1120, height: 630 },
    code: "https://github.com/gustavofiorotti/juridiQue",
  },
  {
    id: "maonaobra",
    name: "Mão na Obra",
    tags: ["React", "TypeScript", "Vitest"],
    image: { kind: "single", src: "/projects/maonaobra.webp", fit: "cover", width: 1120, height: 630 },
    online: "https://maonaobra.vercel.app",
  },
  {
    id: "uvvendas",
    name: "UVVendas",
    tags: ["React", "TypeScript", "Tailwind CSS"],
    image: { kind: "single", src: "/projects/uvvendas.webp", fit: "contain", width: 1120, height: 424 },
    online: "https://ecommerce-uvv.vercel.app",
  },
  {
    id: "banestes",
    name: "Banestes",
    tags: ["React", "TypeScript"],
    image: {
      kind: "themed",
      light: "/projects/banestes-light.webp",
      dark: "/projects/banestes-dark.webp",
      fit: "cover",
      width: 1120,
      height: 630,
    },
    online: "https://gustavofiorotti.github.io/projetoBanestes",
    code: "https://github.com/gustavofiorotti/projetoBanestes",
  },
];

/** Keeps the projects that have ALL the selected techs; no selection keeps everything. */
export function filterProjects<T extends { tags: readonly string[] }>(list: readonly T[], selected: readonly string[]): T[] {
  return list.filter((p) => selected.every((tech) => p.tags.includes(tech)));
}

/** Adds the tech to the selection, or removes it when already selected. */
export function toggleTech(selected: readonly string[], tech: string): string[] {
  return selected.includes(tech) ? selected.filter((s) => s !== tech) : [...selected, tech];
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Values for the counter message: "05 projetos" or "02 de 05 projetos". */
export function counterValues(shown: number, total: number) {
  return { shown: pad2(shown), total: pad2(total) };
}

/** A project's name as the site in `locale` writes it. */
export function projectName(p: Pick<Project, "name" | "nameEn">, locale: string): string {
  return locale === "en" && p.nameEn ? p.nameEn : p.name;
}
