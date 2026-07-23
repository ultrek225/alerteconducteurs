import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useMember } from "@/hooks/useMember";
import { MemberStatus, UserRole } from "@/types";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, LogIn } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Composants de garde de route pour AlerteConducteurs.
 *
 * Historiquement ces guards étaient des fonctions appelées depuis `beforeLoad`
 * des routes TanStack Router. Or `beforeLoad` s'exécute hors du cycle de rendu
 * React : y appeler `useAuth()` / `useMember()` (qui déclenchent
 * `useInternetIdentity` → `useActor`) viole les Rules of Hooks et lève
 * l'erreur React #321 ("Invalid hook call") quand un utilisateur non connecté
 * navigue vers une route protégée.
 *
 * Solution : remplacer les guards `beforeLoad` par des composants React qui
 * enveloppent le contenu de la page. L'authentification et le rôle sont lus
 * pendant le rendu (donc dans un composant React valide), et l'utilisateur non
 * autorisé voit une invitation à se connecter cohérente avec le reste de
 * l'app (même carte, mêmes icônes, même ton que `NotApprovedState`).
 *
 * - `<RequireAuth>` : invite à se connecter si non authentifié.
 * - `<RequireApprovedMember>` : suppose authentifié ; redirige vers
 *   `/inscription` (pas de fiche) ou `/attente` (non validé).
 * - `<RequireAdmin>` : suppose authentifié ; invite à se connecter si le rôle
 *   n'est pas encore résolu ou n'est pas admin.
 */

/* ------------------------------------------------------------------ */
/* Invitation à se connecter — cohérente avec NotApprovedState          */
/* ------------------------------------------------------------------ */

/**
 * Carte d'invitation à se connecter via Internet Identity.
 *
 * Réutilise le même langage visuel que `NotApprovedState` (Recherche.tsx) :
 * icône dans un cercle `bg-muted`, carte `bg-muted/30`, bouton primaire pleine
 * largeur. Le bouton déclenche `useAuth().login` (Internet Identity).
 */
export function SignInPrompt({
  title = "Connexion requise",
  description = "Connectez-vous avec Internet Identity pour accéder à cette section.",
  ocid = "signin.prompt",
}: {
  title?: string;
  description?: string;
  ocid?: string;
}) {
  const { login, isLoggingIn } = useAuth();

  return (
    <div
      className="flex flex-col items-center gap-4 py-8 text-center"
      data-ocid={ocid}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <LogIn className="size-6" aria-hidden />
      </div>

      <Card className="w-full border-border bg-muted/30 text-left">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-display font-semibold">
            {title}
          </CardTitle>
          <CardDescription className="text-xs">{description}</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <Button
            className="w-full"
            onClick={login}
            disabled={isLoggingIn}
            data-ocid={`${ocid}.login_button`}
          >
            {isLoggingIn ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Connexion…
              </>
            ) : (
              <>
                <LogIn className="size-4" aria-hidden />
                Se connecter
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* États d'attente                                                      */
/* ------------------------------------------------------------------ */

function PendingState({ label }: { label: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center py-16 text-muted-foreground"
      data-ocid="guard.loading_state"
    >
      <Loader2 className="size-6 animate-spin" aria-hidden />
      <p className="mt-3 text-sm">{label}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Garde : authentification requise                                     */
/* ------------------------------------------------------------------ */

/**
 * Affiche une invitation à se connecter si l'utilisateur n'est pas
 * authentifié, sinon rend `children`.
 *
 * Pendant l'initialisation de l'identité II, affiche un état de chargement
 * pour éviter un clignotement de l'invitation.
 */
export function RequireAuth({
  children,
  promptTitle,
  promptDescription,
  ocid = "guard.auth",
}: {
  children: ReactNode;
  promptTitle?: string;
  promptDescription?: string;
  ocid?: string;
}) {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <PendingState label="Vérification de l'identité…" />;
  }

  if (!isAuthenticated) {
    return (
      <SignInPrompt
        title={promptTitle}
        description={promptDescription}
        ocid={ocid}
      />
    );
  }

  return <>{children}</>;
}

/* ------------------------------------------------------------------ */
/* Garde : membre validé requis                                         */
/* ------------------------------------------------------------------ */

/**
 * Suppose l'utilisateur authentifié (à combiner avec `<RequireAuth>`).
 *
 * - Tant que le statut membre charge : état de chargement.
 * - Statut `null` (pas de fiche) : redirection vers `/inscription`.
 * - Statut non `approved` : redirection vers `/attente`.
 * - Statut `approved` : rend `children`.
 */
export function RequireApprovedMember({ children }: { children: ReactNode }) {
  const { status, isLoading } = useMember();
  const navigate = useNavigate();

  if (isLoading) {
    return <PendingState label="Vérification du statut membre…" />;
  }

  if (status === null) {
    navigate({ to: "/inscription", replace: true });
    return <PendingState label="Redirection vers l'inscription…" />;
  }

  if (status !== MemberStatus.approved) {
    navigate({ to: "/attente", replace: true });
    return <PendingState label="Redirection vers la page d'attente…" />;
  }

  return <>{children}</>;
}

/* ------------------------------------------------------------------ */
/* Garde : administrateur requis                                        */
/* ------------------------------------------------------------------ */

/**
 * Suppose l'utilisateur authentifié (à combiner avec `<RequireAuth>`).
 *
 * - Tant que le rôle charge : état de chargement.
 * - Rôle non admin : invitation à se connecter avec un compte admin.
 */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { role, isLoadingRole } = useAuth();

  if (isLoadingRole) {
    return <PendingState label="Vérification des droits administrateur…" />;
  }

  if (role !== UserRole.admin) {
    return (
      <SignInPrompt
        title="Accès réservé aux administrateurs"
        description="Connectez-vous avec un compte administrateur pour accéder à la console."
        ocid="guard.admin"
      />
    );
  }

  return <>{children}</>;
}
