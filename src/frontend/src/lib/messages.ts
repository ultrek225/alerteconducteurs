import type { PublicMessage } from "@/types";
import type { Principal } from "@icp-sdk/core/principal";

/**
 * Helpers d'affichage pour la messagerie.
 *
 * Confidentialité : les coordonnées (nom, téléphone, email) d'un counterpart
 * ne sont pas exposées dans les aperçus de conversation — seul le principal
 * (tronqué) est affiché comme identifiant, conformément aux préférences de
 * confidentialité forte du projet.
 *
 * Robustesse : backend.ts (auto-généré) retourne parfois les PublicMessage
 * bruts sans transformation from_candid_PublicMessage (voir from_candid_opt_n37
 * et getConversationHistory qui renvoient value[0] / result tels quels). Les
 * helpers ci-dessous coercent donc défensivement leurs entrées pour éviter
 * l'erreur React #321 « Objects are not valid as a React child » lorsqu'un
 * champ (sentAt, body) arrive sous une forme inattendue (number, string,
 * objet wrappé).
 */

/**
 * Coerce une valeur en bigint de façon défensive.
 *
 * Accepte bigint, number, string numérique, ou tout objet possédant une
 * représentation numérique via toString(). Renvoie 0n si la valeur est
 * nulle/indéfinie ou ne peut être convertie — évite toute exception dans le
 * rendu React.
 */
function toBigInt(value: unknown): bigint {
  if (value == null) return 0n;
  if (typeof value === "bigint") return value;
  if (typeof value === "number") return BigInt(Math.trunc(value));
  if (typeof value === "string") {
    try {
      return BigInt(value);
    } catch {
      return 0n;
    }
  }
  // Objet wrappé (ex. candid tag) : tenter toString() puis parsing.
  try {
    const text = String(value);
    return BigInt(text);
  } catch {
    return 0n;
  }
}

/**
 * Coerce une valeur en string de façon défensive.
 *
 * Accepte string, number, bigint, ou tout objet possédant un toString().
 * Renvoie "" si la valeur est nulle/indéfinie.
 */
function toStr(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "bigint")
    return String(value);
  try {
    return String(value);
  } catch {
    return "";
  }
}

/** Formate un timestamp nanosecondes (IC) en date/heure relative ou absolue. */
export function formatMessageTime(
  ns: bigint | number | string | unknown,
): string {
  const nsSafe = toBigInt(ns);
  if (nsSafe <= 0n) return "";
  const ms = Number(nsSafe / 1_000_000n);
  if (!Number.isFinite(ms) || ms <= 0) return "";
  const date = new Date(ms);
  const now = Date.now();
  const diffMs = now - ms;
  const diffMin = Math.floor(diffMs / 60_000);
  const diffH = Math.floor(diffMin / 60);
  const diffD = Math.floor(diffH / 24);

  if (diffMs < 0) {
    // Message futur (horloge désynchronisée) : afficher l'heure brute.
    return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
  }
  if (diffMin < 1) return "à l'instant";
  if (diffMin < 60) return `il y a ${diffMin} min`;
  if (diffH < 24) return `il y a ${diffH} h`;
  if (diffD < 7) return `il y a ${diffD} j`;

  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
  });
}

/** Formate un timestamp nanosecondes en heure HH:mm pour la vue de chat. */
export function formatMessageClock(
  ns: bigint | number | string | unknown,
): string {
  const nsSafe = toBigInt(ns);
  if (nsSafe <= 0n) return "";
  const ms = Number(nsSafe / 1_000_000n);
  if (!Number.isFinite(ms) || ms <= 0) return "";
  return new Date(ms).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Formate un timestamp nanosecondes en date longue pour l'en-tête de chat. */
export function formatMessageDate(
  ns: bigint | number | string | unknown,
): string {
  const nsSafe = toBigInt(ns);
  if (nsSafe <= 0n) return "";
  const ms = Number(nsSafe / 1_000_000n);
  if (!Number.isFinite(ms) || ms <= 0) return "";
  return new Date(ms).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Renvoie un identifiant court lisible pour un principal (premier/dernier hex).
 *
 * Coerce défensivement : si `p` n'est pas un Principal valide, renvoie une
 * chaîne de fallback non vide pour éviter tout objet rendu comme enfant React.
 */
export function shortPrincipal(p: Principal | unknown): string {
  try {
    const text =
      typeof p === "object" && p !== null && "toText" in p
        ? (p as Principal).toText()
        : toStr(p);
    if (!text) return "inconnu";
    if (text.length <= 14) return text;
    return `${text.slice(0, 6)}…${text.slice(-4)}`;
  } catch {
    return "inconnu";
  }
}

/**
 * Renvoie les initiales (2 caractères) pour un avatar à partir d'un principal.
 *
 * Coerce défensivement pour ne jamais lever d'exception dans le rendu.
 */
export function principalInitials(p: Principal | unknown): string {
  try {
    const text =
      typeof p === "object" && p !== null && "toText" in p
        ? (p as Principal).toText().replace(/[^a-z0-9]/gi, "")
        : toStr(p).replace(/[^a-z0-9]/gi, "");
    return text.slice(0, 2).toUpperCase() || "??";
  } catch {
    return "??";
  }
}

/** Aperçu tronqué du corps d'un message pour la liste des conversations. */
export function previewBody(body: string | unknown, max = 60): string {
  const safe = toStr(body);
  const trimmed = safe.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trimEnd()}…`;
}

/**
 * Détermine si un message a été envoyé par le caller courant.
 *
 * Coerce défensivement les principals pour ne jamais lever d'exception.
 */
export function isOutgoing(
  msg: PublicMessage | unknown,
  self: Principal | null,
): boolean {
  if (!self) return false;
  try {
    const sender = (msg as PublicMessage)?.sender;
    if (
      sender &&
      typeof sender === "object" &&
      "toText" in sender &&
      typeof (sender as Principal).toText === "function"
    ) {
      return (sender as Principal).toText() === self.toText();
    }
  } catch {
    return false;
  }
  return false;
}
