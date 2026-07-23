import { MemberStatus } from "@/types";
import type { MemberPublic, PublicProfile } from "@/types";
import type { Principal } from "@icp-sdk/core/principal";

/**
 * Helpers d'affichage défensifs pour les membres (page Recherche).
 *
 * Robustesse : backend.ts (auto-généré) retourne parfois les MemberPublic
 * bruts sans transformation from_candid_MemberPublic (voir
 * from_candid_opt_n16 / from_candid_record_n18 qui passent
 * name/plate/brand/model/phone/email/principal TELS QUELS). De plus,
 * from_candid_variant_n20 (MemberStatus) a un fallback `: value` qui
 * renvoie l'objet variant brut si la forme ne matche pas
 * revoked/pending/approved/rejected — objet rendu comme enfant React = #321.
 *
 * Les helpers ci-dessous coercent défensivement leurs entrées pour éviter
 * l'erreur React #321 « Objects are not valid as a React child » et toute
 * exception (ex. .toText() sur une forme inattendue, ou comparaison
 * d'égalité avec un objet wrappé).
 */

/**
 * Coerce une valeur en string de façon défensive.
 *
 * Accepte string, number, bigint, ou tout objet possédant un toString().
 * Renvoie "" si la valeur est nulle/indéfinie ou non convertible — évite
 * tout objet rendu comme enfant React.
 */
export function toStr(value: unknown): string {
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

/**
 * Renvoie un identifiant court lisible pour un principal (premier/dernier hex).
 *
 * Coerce défensivement : si `p` n'est pas un Principal valide, renvoie une
 * chaîne de fallback non vide pour éviter tout objet rendu comme enfant React
 * et toute exception levée par .toText().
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
 * Renvoie le texte complet d'un principal de façon défensive.
 *
 * Utilisé pour la navigation /messages/$id où l'identifiant complet est requis.
 * Renvoie "inconnu" si .toText() lève ou si p n'est pas un Principal valide.
 */
export function principalToText(p: Principal | unknown): string {
  try {
    if (typeof p === "object" && p !== null && "toText" in p) {
      return (p as Principal).toText();
    }
    return toStr(p) || "inconnu";
  } catch {
    return "inconnu";
  }
}

/**
 * Renvoie les initiales (2 caractères) d'un nom de membre pour un avatar.
 *
 * Coerce défensivement le nom en string avant découpage pour ne jamais
 * lever d'exception dans le rendu.
 */
export function memberInitials(name: unknown): string {
  const safe = toStr(name).trim();
  if (!safe) return "?";
  const initials = safe
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return initials || "?";
}

/**
 * Normalise défensivement un statut membre en MemberStatus valide.
 *
 * backend.ts from_candid_variant_n20 a un fallback `: value` qui renvoie
 * l'objet variant brut si la forme ne matche pas revoked/pending/approved/
 * rejected. La comparaison directe `member.status !== MemberStatus.approved`
 * peut donc échouer silencieusement (objet !== enum) ou, pire, l'objet peut
 * être rendu comme enfant React (#321).
 *
 * On normalise donc le statut en un MemberStatus connu avant toute
 * comparaison ou rendu. Si la valeur ne correspond à aucun statut connu,
 * on renvoie MemberStatus.pending par défaut (statut non-validé, sûr).
 */
export function normalizeMemberStatus(status: unknown): MemberStatus {
  if (status == null) return MemberStatus.pending;
  // Cas nominal : déjà un MemberStatus (enum) valide.
  if (
    status === MemberStatus.pending ||
    status === MemberStatus.approved ||
    status === MemberStatus.rejected ||
    status === MemberStatus.revoked
  ) {
    return status as MemberStatus;
  }
  // Objet variant brut (fallback from_candid_variant_n20) ou string :
  // tenter d'extraire un libellé de variant via toString().
  try {
    const text = String(status).toLowerCase();
    if (text.includes("approved")) return MemberStatus.approved;
    if (text.includes("rejected")) return MemberStatus.rejected;
    if (text.includes("revoked")) return MemberStatus.revoked;
    if (text.includes("pending")) return MemberStatus.pending;
  } catch {
    // Ignoré : fallback ci-dessous.
  }
  // Forme inattendue : considérer comme non-validé (sûr).
  return MemberStatus.pending;
}

/**
 * Vrai si le statut (potentiellement wrappé) correspond à "validé".
 *
 * Encapsule la normalisation + la comparaison pour la page Recherche.
 */
export function isApprovedStatus(status: unknown): boolean {
  return normalizeMemberStatus(status) === MemberStatus.approved;
}

/**
 * Vue défensive d'un MemberPublic brut issu du backend.
 *
 * Coerce tous les champs rendus par la page Recherche (name, plate, brand,
 * model, phone, email) en string sûres, normalise le statut, et expose le
 * principal original (pour startConversation) ainsi que son texte sûr
 * (pour la navigation /messages/$id).
 *
 * Aucune exception ne peut être levée par cette fonction.
 */
export interface SafeMember {
  principal: Principal | null;
  principalText: string;
  name: string;
  plate: string;
  brand: string;
  model: string;
  phone: string;
  email: string;
  status: MemberStatus;
  isApproved: boolean;
  /** Opt-in urgence propagé de façon défensive (false si absent/invalide). */
  phoneVisible: boolean;
}

export function toSafeMember(member: MemberPublic | unknown): SafeMember {
  const m = (member ?? {}) as Partial<MemberPublic>;
  const principal =
    typeof m.principal === "object" && m.principal !== null
      ? (m.principal as Principal)
      : null;
  const status = normalizeMemberStatus(m.status);
  return {
    principal,
    principalText: principalToText(m.principal),
    name: toStr(m.name),
    plate: toStr(m.plate),
    brand: toStr(m.brand),
    model: toStr(m.model),
    phone: toStr(m.phone),
    email: toStr(m.email),
    status,
    isApproved: status === MemberStatus.approved,
    phoneVisible: typeof m.phoneVisible === "boolean" ? m.phoneVisible : false,
  };
}

/* ------------------------------------------------------------------ */
/* Profil public                                                        */
/* ------------------------------------------------------------------ */

/**
 * Vue défensive d'un PublicProfile brut issu du backend.
 *
 * Coerce tous les champs (name, plate, brand, model, phone) en string sûres
 * pour éviter l'erreur React #321 « Objects are not valid as a React child ».
 * Le téléphone optionnel n'est exposé que s'il est présent et non vide.
 *
 * Aucune exception ne peut être levée par cette fonction.
 */
export interface SafePublicProfile {
  name: string;
  plate: string;
  brand: string;
  model: string;
  /** Téléphone d'urgence — chaîne vide si non exposé par le propriétaire. */
  phone: string;
  /** Vrai si le propriétaire a activé l'opt-in urgence (téléphone exposé). */
  hasPhone: boolean;
}

export function toSafePublicProfile(
  profile: PublicProfile | unknown,
): SafePublicProfile | null {
  if (profile == null) return null;
  const p = (profile ?? {}) as Partial<PublicProfile>;
  const phone = toStr(p.phone);
  return {
    name: toStr(p.name),
    plate: toStr(p.plate),
    brand: toStr(p.brand),
    model: toStr(p.model),
    phone,
    hasPhone: phone.length > 0,
  };
}

/**
 * Construit l'URL publique d'un profil membre (`/profil/{memberId}`).
 *
 * `memberId` est l'identifiant public opaque renvoyé par le backend
 * (PublicMemberId). On l'encode pour garantir un segment d'URL sûr même
 * si l'identifiant contient des caractères réservés.
 */
export function buildPublicProfileUrl(memberId: string): string {
  return `/profil/${encodeURIComponent(toStr(memberId))}`;
}
