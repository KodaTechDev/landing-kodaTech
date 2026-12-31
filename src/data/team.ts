import type { ImageMetadata } from "astro";
import asdrubalPhoto from "@/assets/autores/asdrubal-asencio.webp";
import angelPhoto from "@/assets/equipo/angel-hernandez.webp";
import andresPhoto from "@/assets/equipo/andres-perez.webp";

export interface TeamMember {
  name: string;
  role: string;
  /** Profesión o título, se muestra debajo del rol. */
  profession?: string;
  /** Foto local (src/assets/equipo/). Sin foto = se muestran las iniciales. */
  photo?: ImageMetadata;
  /** URL completa del perfil. Vacío = no se muestra el enlace. */
  linkedin?: string;
}

/**
 * Equipo que aparece en "Quiénes somos". Edita aquí nombres, roles, fotos y enlaces.
 * Las fotos van en src/assets/equipo/ y se importan arriba.
 * TODO: faltan los enlaces de LinkedIn.
 */
export const TEAM: TeamMember[] = [
  { name: "Asdrúbal Asencio", role: "CEO y cofundador", profession: "Ingeniero en informática", photo: asdrubalPhoto, linkedin: "" },
  { name: "Ángel Hernández", role: "CPO y cofundador", profession: "Ingeniero en informática", photo: angelPhoto, linkedin: "" },
  { name: "Andrés Pérez", role: "CTO y cofundador", profession: "Ingeniero en informática", photo: andresPhoto, linkedin: "" },
];
