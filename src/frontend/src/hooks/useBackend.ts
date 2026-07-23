import { createActor } from "@/backend";
import { useActor } from "@caffeineai/core-infrastructure";

/**
 * Hook d'accès à l'actor backend.
 * Retourne l'actor typé (ou null tant que l'identité n'est pas prête)
 * et un flag `isFetching` indiquant que l'actor est en cours de résolution.
 *
 * Toute opération de données doit passer par cet actor — ne jamais utiliser
 * localStorage ou un store Context comme source de données principale.
 */
export function useBackend() {
  const { actor, isFetching } = useActor(createActor);
  return { actor, isFetching };
}
