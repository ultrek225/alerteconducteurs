import type { MemberPublic, MemberStatus } from "@/types";
import { useQuery } from "@tanstack/react-query";
import { useBackend } from "./useBackend";

/**
 * Hook du profil membre courant.
 *
 * Expose le profil complet (`getMyMember`) et le statut (`getMyMemberStatus`)
 * du membre connecté. Les deux sont rafraîchis ensemble via la même query key
 * pour garantir la cohérence entre statut et coordonnées.
 *
 * `status` est `null` si l'utilisateur n'a pas encore de fiche membre
 * (non inscrit), ce qui déclenche la redirection vers /inscription.
 */
export function useMember() {
  const { actor, isFetching } = useBackend();

  const memberQuery = useQuery<MemberPublic | null>({
    queryKey: ["my-member"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getMyMember();
    },
    enabled: !!actor && !isFetching,
  });

  const statusQuery = useQuery<MemberStatus | null>({
    queryKey: ["my-member-status"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getMyMemberStatus();
    },
    enabled: !!actor && !isFetching,
  });

  return {
    member: memberQuery.data ?? null,
    status: statusQuery.data ?? null,
    /** Opt-in urgence propagé depuis getMyMember (false si pas encore de fiche). */
    phoneVisible: memberQuery.data?.phoneVisible ?? false,
    isLoading: memberQuery.isLoading || statusQuery.isLoading,
    refetch: async () => {
      await Promise.all([memberQuery.refetch(), statusQuery.refetch()]);
    },
  };
}
