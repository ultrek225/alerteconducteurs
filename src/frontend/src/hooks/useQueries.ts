import { MemberStatus } from "@/types";
import type {
  ConversationHistory,
  ConversationPreview,
  CryptoInstructions,
  MemberPublic,
  MemberSummary,
  Payment,
  PublicProfile,
} from "@/types";
import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "./useBackend";

/* ------------------------------------------------------------------ */
/* Inscription & membre courant                                        */
/* ------------------------------------------------------------------ */

export function useRegisterMember() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      name: string;
      plate: string;
      brand: string;
      model: string;
      phone: string;
      email: string;
    }) => {
      if (!actor) throw new Error("Backend non disponible");
      await actor.registerMember(
        input.name,
        input.plate,
        input.brand,
        input.model,
        input.phone,
        input.email,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-member"] });
      qc.invalidateQueries({ queryKey: ["my-member-status"] });
    },
  });
}

/* ------------------------------------------------------------------ */
/* Recherche par plaque                                                */
/* ------------------------------------------------------------------ */

export function useFindMemberByPlate(plate: string, enabled = true) {
  const { actor, isFetching } = useBackend();
  return useQuery<MemberPublic | null>({
    queryKey: ["member-by-plate", plate],
    queryFn: async () => {
      if (!actor) return null;
      return actor.findMemberByPlate(plate);
    },
    enabled: !!actor && !isFetching && enabled && plate.length > 0,
  });
}

/* ------------------------------------------------------------------ */
/* Profil public & visibilité téléphone                                */
/* ------------------------------------------------------------------ */

/**
 * Bascule l'opt-in urgence (visibilité du téléphone sur le profil public).
 * Invalide `my-member` pour que le tableau de bord reflète le nouvel état.
 */
export function useSetPhoneVisibility() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (visible: boolean) => {
      if (!actor) throw new Error("Backend non disponible");
      await actor.setPhoneVisibility(visible);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-member"] });
    },
  });
}

/**
 * Récupère le profil public d'un membre par son identifiant public.
 * Accessible sans authentification (page /profil/$id).
 */
export function useGetPublicProfile(memberId: string | null) {
  const { actor, isFetching } = useBackend();
  return useQuery<PublicProfile | null>({
    queryKey: ["public-profile", memberId ?? ""],
    queryFn: async () => {
      if (!actor || !memberId) return null;
      return actor.getPublicProfile(memberId);
    },
    enabled: !!actor && !isFetching && !!memberId,
  });
}

/* ------------------------------------------------------------------ */
/* Messagerie                                                          */
/* ------------------------------------------------------------------ */

export function useListConversations() {
  const { actor, isFetching } = useBackend();
  return useQuery<ConversationPreview[]>({
    queryKey: ["my-conversations"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listMyConversations();
    },
    enabled: !!actor && !isFetching,
    // Polling des nouveaux messages toutes les 7 secondes.
    refetchInterval: 7_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
}

export function useConversationHistory(counterpart: Principal | null) {
  const { actor, isFetching } = useBackend();
  return useQuery<ConversationHistory | null>({
    queryKey: ["conversation-history", counterpart?.toText() ?? ""],
    queryFn: async () => {
      if (!actor || !counterpart) return null;
      return actor.getConversationHistory(counterpart);
    },
    enabled: !!actor && !isFetching && !!counterpart,
    // Polling des nouveaux messages toutes les 5 secondes en conversation active.
    refetchInterval: 5_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
}

export function useSendMessage() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { recipient: Principal; body: string }) => {
      if (!actor) throw new Error("Backend non disponible");
      return actor.sendMessage(input.recipient, input.body);
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["my-conversations"] });
      qc.invalidateQueries({
        queryKey: ["conversation-history", variables.recipient.toText()],
      });
    },
  });
}

export function useStartConversation() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (counterpart: Principal) => {
      if (!actor) throw new Error("Backend non disponible");
      return actor.startConversation(counterpart);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-conversations"] });
    },
  });
}

/* ------------------------------------------------------------------ */
/* Console d'administration — membres                                  */
/* ------------------------------------------------------------------ */

export function useListPendingMembers() {
  const { actor, isFetching } = useBackend();
  return useQuery<MemberSummary[]>({
    queryKey: ["pending-members"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPendingMembers();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useListAllMembers() {
  const { actor, isFetching } = useBackend();
  return useQuery<MemberSummary[]>({
    queryKey: ["all-members"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listAllMembers();
    },
    enabled: !!actor && !isFetching,
  });
}

/** Invalide toutes les listes membres après une action admin. */
function invalidateMemberLists(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["pending-members"] });
  qc.invalidateQueries({ queryKey: ["all-members"] });
  qc.invalidateQueries({ queryKey: ["pending-payments"] });
  qc.invalidateQueries({ queryKey: ["all-payments"] });
}

export function useApproveMember() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (user: Principal) => {
      if (!actor) throw new Error("Backend non disponible");
      await actor.approveMember(user);
    },
    onSuccess: () => invalidateMemberLists(qc),
  });
}

export function useRejectMember() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (user: Principal) => {
      if (!actor) throw new Error("Backend non disponible");
      await actor.rejectMember(user);
    },
    onSuccess: () => invalidateMemberLists(qc),
  });
}

export function useRevokeMember() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (user: Principal) => {
      if (!actor) throw new Error("Backend non disponible");
      await actor.revokeMember(user);
    },
    onSuccess: () => invalidateMemberLists(qc),
  });
}

/* ------------------------------------------------------------------ */
/* Paiements                                                            */
/* ------------------------------------------------------------------ */

export function useGetMyPayment() {
  const { actor, isFetching } = useBackend();
  return useQuery<Payment | null>({
    queryKey: ["my-payment"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getMyPayment();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetCryptoInstructions() {
  const { actor, isFetching } = useBackend();
  return useQuery<CryptoInstructions | null>({
    queryKey: ["crypto-instructions"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCryptoInstructions();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useDeclareCryptoPayment() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend non disponible");
      return actor.declareCryptoPayment();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-payment"] });
    },
  });
}

/**
 * Déclare un paiement carte (#card #pending) pour l'utilisateur courant.
 * Contrairement à Stripe Checkout, le règlement se fait via un Payment Link
 * Stripe externe (montant configuré côté Stripe). L'enregistrement backend
 * sert uniquement à la traçabilité admin et à la validation manuelle.
 */
export function useDeclareCardPayment() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend non disponible");
      return actor.declareCardPayment();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-payment"] });
    },
  });
}

export function useListPendingPayments() {
  const { actor, isFetching } = useBackend();
  return useQuery<Payment[]>({
    queryKey: ["pending-payments"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPendingPayments();
    },
    enabled: !!actor && !isFetching,
  });
}

/** Liste complète des paiements (tous statuts) — réservée à la console admin. */
export function useListAllPayments() {
  const { actor, isFetching } = useBackend();
  return useQuery<Payment[]>({
    queryKey: ["all-payments"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listAllPayments();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useValidatePayment() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (paymentId: bigint) => {
      if (!actor) throw new Error("Backend non disponible");
      return actor.validatePayment(paymentId);
    },
    onSuccess: () => invalidateMemberLists(qc),
  });
}

export function useRefusePayment() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (paymentId: bigint) => {
      if (!actor) throw new Error("Backend non disponible");
      return actor.refusePayment(paymentId);
    },
    onSuccess: () => invalidateMemberLists(qc),
  });
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Map un statut membre vers un booléen "membre validé". */
export function isApprovedMember(status: MemberStatus | null): boolean {
  return status === MemberStatus.approved;
}
