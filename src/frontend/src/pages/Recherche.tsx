import { SignInPrompt } from "@/components/RouteGuards";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useFindMemberByPlate, useStartConversation } from "@/hooks/useQueries";
import { type SafeMember, memberInitials, toSafeMember } from "@/lib/members";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  Car,
  LifeBuoy,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Search,
} from "lucide-react";
import { type FormEvent, useState } from "react";

/* ------------------------------------------------------------------ */
/* Liens et coordonnées du service client d'urgence.                    */
/* ------------------------------------------------------------------ */

const SUPPORT_PHONE = "+33185136136";
const SUPPORT_PHONE_DISPLAY = "+33 1 85 13 61 36";
const SUPPORT_WHATSAPP = "https://wa.me/message/FMBCIN45WXYLG1";

/* ------------------------------------------------------------------ */
/* Normalisation de plaque : majuscules + suppression des espaces.    */
/* ------------------------------------------------------------------ */

function normalizePlate(raw: string): string {
  return raw.toUpperCase().replace(/\s+/g, "").trim();
}

/* ------------------------------------------------------------------ */
/* Carte d'un membre validé — affiche les coordonnées complètes.       */
/* ------------------------------------------------------------------ */

function MemberCard({ member }: { member: SafeMember }) {
  const navigate = useNavigate();
  const startConversation = useStartConversation();
  const [isStarting, setIsStarting] = useState(false);

  async function handleContact() {
    if (!member.principal) return;
    setIsStarting(true);
    try {
      await startConversation.mutateAsync(member.principal);
      await navigate({
        to: "/messages/$id",
        params: { id: member.principalText },
      });
    } finally {
      setIsStarting(false);
    }
  }

  return (
    <Card data-ocid="recherche.member.card">
      <CardHeader>
        <div className="flex items-center gap-3">
          <Avatar className="size-12 border border-border">
            <AvatarFallback className="bg-primary/10 text-primary font-display font-semibold">
              {memberInitials(member.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <CardTitle className="truncate text-lg">{member.name}</CardTitle>
            <CardDescription className="plate text-xs text-muted-foreground">
              {member.plate}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-start gap-3">
          <Car
            className="size-4 shrink-0 text-muted-foreground mt-0.5"
            aria-hidden
          />
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Véhicule</p>
            <p className="text-sm text-foreground break-words">
              {member.brand} {member.model}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Phone
            className="size-4 shrink-0 text-muted-foreground mt-0.5"
            aria-hidden
          />
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Téléphone</p>
            <a
              href={`tel:${member.phone}`}
              className="text-sm text-foreground underline-offset-2 hover:text-primary hover:underline transition-smooth break-words"
              data-ocid="recherche.member.phone_link"
            >
              {member.phone}
            </a>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Mail
            className="size-4 shrink-0 text-muted-foreground mt-0.5"
            aria-hidden
          />
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Email</p>
            <a
              href={`mailto:${member.email}`}
              className="text-sm text-foreground underline-offset-2 hover:text-primary hover:underline transition-smooth break-words"
              data-ocid="recherche.member.email_link"
            >
              {member.email}
            </a>
          </div>
        </div>
      </CardContent>

      <CardFooter>
        <Button
          className="w-full"
          onClick={handleContact}
          disabled={
            isStarting || startConversation.isPending || !member.principal
          }
          data-ocid="recherche.member.contact_button"
        >
          {isStarting || startConversation.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Ouverture…
            </>
          ) : (
            <>
              <MessageSquare className="size-4" aria-hidden />
              Contacter
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* États vides / non validé                                            */
/* ------------------------------------------------------------------ */

function EmptyState({ message }: { message: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-12 text-center"
      data-ocid="recherche.empty_state"
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <AlertCircle className="size-6" aria-hidden />
      </div>
      <p className="text-sm text-muted-foreground max-w-xs">{message}</p>
    </div>
  );
}

/**
 * État "membre non validé" — affiche un message explicite et les
 * coordonnées du service client d'urgence (téléphone cliquable + WhatsApp).
 */
function NotApprovedState() {
  return (
    <div
      className="flex flex-col items-center gap-4 py-8 text-center"
      data-ocid="recherche.not_approved_state"
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <AlertCircle className="size-6" aria-hidden />
      </div>
      <p className="text-sm text-muted-foreground max-w-xs">
        Ce membre n'est pas encore validé. Ses coordonnées ne sont pas
        disponibles pour le moment.
      </p>

      <Card
        className="w-full border-border bg-muted/30 text-left"
        data-ocid="recherche.support.card"
      >
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <LifeBuoy className="size-4 text-accent" aria-hidden />
            <CardTitle className="text-sm font-display font-semibold">
              Service client d'urgence
            </CardTitle>
          </div>
          <CardDescription className="text-xs">
            Besoin d'atteindre ce conducteur&nbsp;? Contactez notre assistance.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 pt-0">
          <a
            href={`tel:${SUPPORT_PHONE}`}
            className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 transition-smooth hover:border-primary/40 hover:bg-primary/5"
            data-ocid="recherche.support.phone_link"
          >
            <Phone className="size-4 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Téléphone</p>
              <p className="plate text-sm font-medium text-foreground break-words">
                {SUPPORT_PHONE_DISPLAY}
              </p>
            </div>
          </a>
          <a
            href={SUPPORT_WHATSAPP}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 transition-smooth hover:border-primary/40 hover:bg-primary/5"
            data-ocid="recherche.support.whatsapp_link"
          >
            <MessageCircle
              className="size-4 shrink-0 text-primary"
              aria-hidden
            />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">WhatsApp</p>
              <p className="text-sm font-medium text-foreground break-words">
                Discuter sur WhatsApp
              </p>
            </div>
          </a>
        </CardContent>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page Recherche                                                      */
/* ------------------------------------------------------------------ */

export default function Recherche() {
  const { isAuthenticated, isInitializing } = useAuth();
  const [rawInput, setRawInput] = useState("");
  const [submittedPlate, setSubmittedPlate] = useState("");

  const memberQuery = useFindMemberByPlate(
    submittedPlate,
    submittedPlate.length > 0,
  );
  // Coercion défensive du membre brut issu du backend : backend.ts
  // (auto-généré) peut renvoyer des champs wrappés (objet variant pour
  // status via from_candid_variant_n20, ou strings/objet pour
  // name/plate/brand/model/phone/email via from_candid_record_n18).
  // toSafeMember normalise tout en valeurs sûres avant rendu/comparaison.
  const member = memberQuery.data ? toSafeMember(memberQuery.data) : null;
  const isSearching = memberQuery.isLoading && submittedPlate.length > 0;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const normalized = normalizePlate(rawInput);
    if (normalized.length === 0) return;
    setSubmittedPlate(normalized);
  }

  // Pendant l'initialisation de l'identité II, on attend avant de décider.
  if (isInitializing) {
    return (
      <div
        className="flex flex-col items-center justify-center py-16 text-muted-foreground"
        data-ocid="recherche.loading_state"
      >
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <p className="mt-3 text-sm">Vérification de l'identité…</p>
      </div>
    );
  }

  // Non connecté : invitation à se connecter, cohérente avec le reste de
  // l'app. On ne lance pas la recherche qui échouerait sans identité II.
  if (!isAuthenticated) {
    return (
      <div className="py-6 space-y-6" data-ocid="recherche.page">
        <header className="space-y-1">
          <h1 className="text-2xl font-display font-semibold text-foreground">
            Rechercher un membre
          </h1>
          <p className="text-sm text-muted-foreground">
            Saisissez une plaque d'immatriculation pour retrouver un membre
            validé.
          </p>
        </header>
        <SignInPrompt
          title="Connexion requise"
          description="Connectez-vous avec Internet Identity pour rechercher un membre par plaque et accéder à ses coordonnées."
          ocid="recherche.signin"
        />
      </div>
    );
  }

  return (
    <div className="py-6 space-y-6" data-ocid="recherche.page">
      <header className="space-y-1">
        <h1 className="text-2xl font-display font-semibold text-foreground">
          Rechercher un membre
        </h1>
        <p className="text-sm text-muted-foreground">
          Saisissez une plaque d'immatriculation pour retrouver un membre
          validé.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-3"
        data-ocid="recherche.form"
      >
        <label htmlFor="plate" className="sr-only">
          Plaque d'immatriculation
        </label>
        <Input
          id="plate"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          placeholder="Ex. AB-123-CD"
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          className="plate h-12 text-base"
          aria-label="Plaque d'immatriculation"
          data-ocid="recherche.plate_input"
        />
        <Button
          type="submit"
          className="w-full h-12"
          disabled={rawInput.trim().length === 0}
          data-ocid="recherche.submit_button"
        >
          <Search className="size-4" aria-hidden />
          Rechercher
        </Button>
      </form>

      {submittedPlate.length > 0 && (
        <section className="space-y-3" data-ocid="recherche.results.section">
          {isSearching ? (
            <div
              className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
              data-ocid="recherche.loading_state"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Recherche en cours…
            </div>
          ) : member === null ? (
            <EmptyState message="Aucun membre trouvé pour cette plaque." />
          ) : !member.isApproved ? (
            <NotApprovedState />
          ) : (
            <MemberCard member={member} />
          )}
        </section>
      )}
    </div>
  );
}
