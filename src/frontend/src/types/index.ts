import {
  MemberStatus,
  PaymentMethod,
  PaymentStatus,
  UserRole,
} from "@/backend";
import type { Principal } from "@icp-sdk/core/principal";

// Re-export des enums backend pour usage direct dans l'UI.
// L'import ci-dessus met les noms à disposition dans ce fichier (pour les
// interfaces et Records) tout en les réexportant vers le reste de l'app.
export { MemberStatus, PaymentMethod, PaymentStatus, UserRole };

/** Membre visible publiquement (coordonnées incluses) — réservé aux membres validés. */
export interface MemberPublic {
  principal: Principal;
  name: string;
  plate: string;
  brand: string;
  model: string;
  phone: string;
  email: string;
  status: MemberStatus;
  /** Opt-in urgence : si true, le téléphone est exposé sur le profil public. */
  phoneVisible: boolean;
}

/**
 * Identifiant public d'un membre utilisé dans l'URL de profil public
 * (`/profil/{memberId}`). Chaîne opaque côté frontend.
 */
export type PublicMemberId = string;

/**
 * Profil public exposé sans authentification via `/profil/{memberId}`.
 * Le téléphone n'est renvoyé que si le propriétaire a activé l'opt-in urgence.
 */
export interface PublicProfile {
  name: string;
  plate: string;
  brand: string;
  model: string;
  phone?: string | null;
}

/** Résumé d'un membre (sans coordonnées) — utilisé dans les listes admin. */
export interface MemberSummary {
  principal: Principal;
  name: string;
  plate: string;
  status: MemberStatus;
  createdAt: bigint;
}

/** Message individuel dans une conversation. */
export interface PublicMessage {
  id: bigint;
  sender: Principal;
  body: string;
  sentAt: bigint;
}

/** Aperçu d'une conversation pour la liste des conversations. */
export interface ConversationPreview {
  counterpart: Principal;
  lastMessage?: PublicMessage;
  messageCount: bigint;
}

/** Historique complet d'une conversation avec un contrepart. */
export interface ConversationHistory {
  counterpart: Principal;
  messages: PublicMessage[];
}

/** Paiement (cotisation) d'un membre. */
export interface Payment {
  id: bigint;
  userPrincipal: string;
  method: PaymentMethod;
  status: PaymentStatus;
  createdAt: bigint;
  validatedAt?: bigint;
}

/** Instructions de paiement crypto affichées à l'utilisateur. */
export interface CryptoInstructions {
  walletAddress: string;
  network: string;
  note: string;
}

/** État d'authentification dérivé pour l'UI. */
export interface AuthState {
  isAuthenticated: boolean;
  isInitializing: boolean;
  isLoggingIn: boolean;
  isLoginError: boolean;
  login: () => void;
  clear: () => void;
}

/** État du membre courant dérivé pour l'UI. */
export interface MemberState {
  status: MemberStatus | null;
  member: MemberPublic | null;
  isLoading: boolean;
}

/** Libellés français pour les statuts membre. */
export const MEMBER_STATUS_LABELS: Record<MemberStatus, string> = {
  [MemberStatus.pending]: "En attente",
  [MemberStatus.approved]: "Validé",
  [MemberStatus.rejected]: "Refusé",
  [MemberStatus.revoked]: "Révoqué",
};

/** Variantes de badge pour les statuts membre. */
export const MEMBER_STATUS_BADGE_VARIANT: Record<
  MemberStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  [MemberStatus.pending]: "secondary",
  [MemberStatus.approved]: "default",
  [MemberStatus.rejected]: "destructive",
  [MemberStatus.revoked]: "outline",
};

/** Libellés français pour les méthodes de paiement. */
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.card]: "Carte",
  [PaymentMethod.crypto]: "Crypto",
};

/** Libellés français pour les statuts de paiement. */
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  [PaymentStatus.pending]: "En attente",
  [PaymentStatus.validated]: "Validé",
  [PaymentStatus.refused]: "Refusé",
};
