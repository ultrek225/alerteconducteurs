import { UserRole } from "@/types";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useQuery } from "@tanstack/react-query";
import { useBackend } from "./useBackend";

/**
 * Hook d'authentification : combine l'état Internet Identity (connexion SSO)
 * et le rôle backend (admin / user / guest) du caller courant.
 *
 * - `isAuthenticated` : identité II valide (login interactif OU session restaurée).
 * - `role` : rôle backend résolu via `getCallerUserRole()`.
 * - `isAdmin` : raccourci `role === UserRole.admin`.
 */
export function useAuth() {
  const ii = useInternetIdentity();
  const { actor, isFetching } = useBackend();

  const roleQuery = useQuery<UserRole>({
    queryKey: ["caller-role"],
    queryFn: async () => {
      if (!actor) return UserRole.guest;
      return actor.getCallerUserRole();
    },
    enabled: !!actor && !isFetching && ii.isAuthenticated,
  });

  const role = ii.isAuthenticated
    ? (roleQuery.data ?? UserRole.guest)
    : UserRole.guest;

  return {
    isAuthenticated: ii.isAuthenticated,
    isInitializing: ii.isInitializing,
    isLoggingIn: ii.isLoggingIn,
    isLoginError: ii.isLoginError,
    login: ii.login,
    clear: ii.clear,
    role,
    isAdmin: role === UserRole.admin,
    isLoadingRole: ii.isAuthenticated && roleQuery.isLoading,
  };
}
