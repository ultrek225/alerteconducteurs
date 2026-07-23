import { ConversationListItem } from "@/components/ConversationListItem";
import { SignInPrompt } from "@/components/RouteGuards";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useListConversations } from "@/hooks/useQueries";
import { shortPrincipal } from "@/lib/messages";
import { Link } from "@tanstack/react-router";
import { Loader2, MessageSquare, Search } from "lucide-react";

/**
 * Page Messages — liste des conversations du membre connecté.
 *
 * - Si l'utilisateur n'est pas authentifié : affiche une invitation à se
 *   connecter (SignInPrompt) au lieu de lancer `useListConversations` qui
 *   échouerait sans identité II.
 * - Affiche les conversations existantes (counterpart, dernier message,
 *   nombre, timestamp).
 * - Polling toutes les 7 secondes pour détecter les nouveaux messages.
 * - État vide : message + bouton vers /recherche.
 * - État de chargement : squelettes.
 */
export default function Messages() {
  const { isAuthenticated, isInitializing } = useAuth();
  const { data, isLoading, isError } = useListConversations();

  const conversations = data ?? [];

  // Pendant l'initialisation de l'identité II, on attend avant de décider.
  if (isInitializing) {
    return (
      <div
        className="flex flex-col items-center justify-center py-16 text-muted-foreground"
        data-ocid="messages.loading_state"
      >
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <p className="mt-3 text-sm">Vérification de l'identité…</p>
      </div>
    );
  }

  // Non connecté : invitation à se connecter, cohérente avec le reste de l'app.
  if (!isAuthenticated) {
    return (
      <div className="py-2" data-ocid="messages.page">
        <header className="mb-4">
          <h1 className="text-2xl font-display font-semibold text-foreground">
            Messages
          </h1>
        </header>
        <SignInPrompt
          title="Connexion requise"
          description="Connectez-vous avec Internet Identity pour voir vos conversations et échanger avec d'autres conducteurs."
          ocid="messages.signin"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 py-2" data-ocid="messages.page">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-semibold text-foreground">
          Messages
        </h1>
        <span className="text-xs text-muted-foreground">
          {conversations.length}{" "}
          {conversations.length <= 1 ? "conversation" : "conversations"}
        </span>
      </header>

      {isLoading ? (
        <ConversationListSkeleton />
      ) : isError ? (
        <div
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
          data-ocid="messages.error_state"
          role="alert"
        >
          Impossible de charger vos conversations. Veuillez réessayer.
        </div>
      ) : conversations.length === 0 ? (
        <EmptyConversations />
      ) : (
        <ScrollArea
          className="h-[calc(100dvh-220px)]"
          data-ocid="messages.list"
        >
          <div className="flex flex-col gap-2.5 pr-2">
            {conversations.map((c, i) => (
              <ConversationListItem
                key={shortPrincipal(c.counterpart)}
                conversation={c}
                index={i}
              />
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}

/** État vide : aucune conversation — CTA vers la recherche par plaque. */
function EmptyConversations() {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 py-16 text-center"
      data-ocid="messages.empty_state"
    >
      <div className="flex size-16 items-center justify-center rounded-full bg-secondary">
        <MessageSquare className="size-8 text-muted-foreground" aria-hidden />
      </div>
      <div className="space-y-1.5">
        <h2 className="text-lg font-display font-semibold text-foreground">
          Aucune conversation pour le moment
        </h2>
        <p className="mx-auto max-w-xs text-sm text-muted-foreground">
          Utilisez la recherche par plaque pour contacter un conducteur.
        </p>
      </div>
      <Button asChild data-ocid="messages.search_button">
        <Link to="/recherche">
          <Search className="size-4" aria-hidden />
          Rechercher un conducteur
        </Link>
      </Button>
    </div>
  );
}

/** Squelettes de chargement pour la liste des conversations. */
function ConversationListSkeleton() {
  return (
    <div className="flex flex-col gap-2.5" data-ocid="messages.loading_state">
      {Array.from({ length: 4 }).map((_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: skeleton statique, ordre immuable
        <div key={i} className="rounded-xl border bg-card p-3">
          <div className="flex items-start gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-12" />
              </div>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
        </div>
      ))}
      <div className="flex items-center justify-center gap-2 pt-2 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" aria-hidden />
        <span>Chargement des conversations…</span>
      </div>
    </div>
  );
}
