import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetPublicProfile, useStartConversation } from "@/hooks/useQueries";
import { toSafePublicProfile } from "@/lib/members";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Principal } from "@icp-sdk/core/principal";
import { useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, MessageSquare, Phone, Shield, UserX } from "lucide-react";
import { useMemo } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Header simple — page publique sans ConnectionStatus                   */
/* ------------------------------------------------------------------ */

function PublicHeader() {
  const navigate = useNavigate();
  return (
    <header
      className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card px-4 h-14 shadow-subtle"
      data-ocid="profil.header"
    >
      <Button
        variant="ghost"
        size="icon"
        onClick={() => navigate({ to: "/" })}
        aria-label="Retour à l'accueil"
        data-ocid="profil.back_button"
      >
        <ArrowLeft className="size-5" aria-hidden />
      </Button>
      <span className="font-display text-base font-semibold text-foreground">
        Profil public
      </span>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Carte profil public                                                  */
/* ------------------------------------------------------------------ */

function PublicProfileCard({
  name,
  plate,
  brand,
  model,
}: {
  name: string;
  plate: string;
  brand: string;
  model: string;
}) {
  return (
    <section className="profile-card space-y-4" data-ocid="profil.profile_card">
      <div className="flex items-center gap-3">
        <div
          className="flex size-12 shrink-0 items-center justify-center rounded-full gradient-primary text-primary-foreground font-display text-base font-bold"
          aria-hidden
        >
          {name ? name.slice(0, 1).toUpperCase() : "?"}
        </div>
        <div className="min-w-0 flex-1">
          <h1
            className="truncate font-display text-xl font-bold text-foreground"
            data-ocid="profil.name"
          >
            {name || "Membre"}
          </h1>
          <div className="mt-1 flex items-center gap-1.5">
            <Shield
              className="size-3.5 text-[oklch(var(--success))]"
              aria-hidden
            />
            <span className="text-xs text-muted-foreground">
              Membre Signal Bleu
            </span>
          </div>
        </div>
      </div>

      <div
        className="rounded-lg border border-border bg-muted/30 px-4 py-3"
        data-ocid="profil.plate_block"
      >
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          Plaque d'immatriculation
        </p>
        <p
          className="plate mt-1 text-lg uppercase font-semibold text-foreground"
          data-ocid="profil.plate"
        >
          {plate || "—"}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">
            Marque
          </dt>
          <dd
            className="mt-0.5 font-medium text-foreground"
            data-ocid="profil.brand"
          >
            {brand || "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">
            Modèle
          </dt>
          <dd
            className="mt-0.5 font-medium text-foreground"
            data-ocid="profil.model"
          >
            {model || "—"}
          </dd>
        </div>
      </dl>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Bloc téléphone d'urgence (opt-in)                                    */
/* ------------------------------------------------------------------ */

function UrgencePhoneBlock({ phone }: { phone: string }) {
  return (
    <section
      className="profile-card space-y-3"
      data-ocid="profil.urgence_section"
    >
      <div className="flex items-center gap-2">
        <span className="badge-urgence" data-ocid="profil.urgence_badge">
          Urgence
        </span>
        <span className="text-xs text-muted-foreground">
          Numéro exposé par le propriétaire
        </span>
      </div>
      <p className="plate text-base text-foreground" data-ocid="profil.phone">
        {phone}
      </p>
      <Button asChild variant="default" className="w-full">
        <a
          href={`tel:${phone.replace(/\s+/g, "")}`}
          data-ocid="profil.call_button"
        >
          <Phone className="mr-2 size-4" aria-hidden />
          Appeler
        </a>
      </Button>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Bouton message — authentifié démarre une conversation                */
/* ------------------------------------------------------------------ */

function MessageButton({ memberId }: { memberId: string }) {
  const { identity } = useInternetIdentity();
  const navigate = useNavigate();
  const startConversation = useStartConversation();

  const isAuthenticated = !!identity;

  const handleClick = () => {
    if (!isAuthenticated) {
      navigate({ to: "/inscription" });
      return;
    }
    try {
      const counterpart = Principal.fromText(memberId);
      startConversation.mutate(counterpart, {
        onSuccess: () => {
          navigate({ to: "/messages/$id", params: { id: memberId } });
        },
        onError: () => {
          toast.error("Impossible de démarrer la conversation");
        },
      });
    } catch {
      toast.error("Identifiant membre invalide");
    }
  };

  return (
    <Button
      variant="outline"
      className="w-full"
      onClick={handleClick}
      disabled={startConversation.isPending}
      data-ocid="profil.message_button"
    >
      <MessageSquare className="mr-2 size-4" aria-hidden />
      {isAuthenticated
        ? "Envoyer un message"
        : "Se connecter pour envoyer un message"}
    </Button>
  );
}

/* ------------------------------------------------------------------ */
/* États de chargement et vide                                          */
/* ------------------------------------------------------------------ */

function LoadingState() {
  return (
    <div className="space-y-4" data-ocid="profil.loading_state">
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-md" />
      <Skeleton className="h-12 w-full rounded-md" />
    </div>
  );
}

function NotFoundState() {
  const navigate = useNavigate();
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-16 text-center"
      data-ocid="profil.empty_state"
    >
      <div className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <UserX className="size-8" aria-hidden />
      </div>
      <h2 className="font-display text-lg font-semibold text-foreground">
        Profil introuvable
      </h2>
      <p className="max-w-xs text-sm text-muted-foreground">
        Ce lien de profil public n'existe pas ou n'est plus accessible.
      </p>
      <Button
        variant="outline"
        onClick={() => navigate({ to: "/" })}
        data-ocid="profil.home_button"
      >
        Retour à l'accueil
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page — Profil public SANS authentification                           */
/* ------------------------------------------------------------------ */

export default function Profil() {
  const { id } = useParams({ from: "/profil/$id" });
  const memberId = useMemo(() => decodeURIComponent(id), [id]);

  const { data: profile, isLoading } = useGetPublicProfile(memberId);
  const safe = useMemo(() => toSafePublicProfile(profile), [profile]);

  return (
    <div
      className="flex min-h-dvh flex-col bg-background"
      data-ocid="profil.page"
    >
      <PublicHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-6 space-y-4">
        {isLoading ? (
          <LoadingState />
        ) : !safe ? (
          <NotFoundState />
        ) : (
          <>
            <PublicProfileCard
              name={safe.name}
              plate={safe.plate}
              brand={safe.brand}
              model={safe.model}
            />
            {safe.hasPhone && <UrgencePhoneBlock phone={safe.phone} />}
            <MessageButton memberId={memberId} />
          </>
        )}
      </main>
    </div>
  );
}
