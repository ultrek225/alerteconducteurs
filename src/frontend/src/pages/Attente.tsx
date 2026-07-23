import { SignInPrompt } from "@/components/RouteGuards";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  useDeclareCardPayment,
  useDeclareCryptoPayment,
} from "@/hooks/useQueries";
import { MEMBER_STATUS_LABELS, MemberStatus } from "@/types";
import { useNavigate } from "@tanstack/react-router";
import {
  Ban,
  Bitcoin,
  Clock,
  CreditCard,
  LifeBuoy,
  Loader2,
  LogOut,
  MessageCircle,
  Phone,
  ShieldX,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Liens externes (Payment Link Stripe + ENS) et service client.       */
/* ------------------------------------------------------------------ */

const STRIPE_PAYMENT_LINK = "https://buy.stripe.com/8x228r85saXy0YXbCF83C03";
const ENS_PAYMENT_LINK = "https://app.ens.domains/dmc-technologies.eth";
const SUPPORT_PHONE = "+33185136136";
const SUPPORT_PHONE_DISPLAY = "+33 1 85 13 61 36";
const SUPPORT_WHATSAPP = "https://wa.me/message/FMBCIN45WXYLG1";

/**
 * Ouvre une URL externe dans un nouvel onglet de façon défensive.
 * `noopener,noreferrer` protège contre le tab-nabbing.
 */
function openExternal(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

/**
 * Page d'attente de validation du compte membre.
 *
 * Affiche un message clair selon le statut :
 *  - pending  : compte en attente de validation par l'administrateur.
 *  - rejected : inscription refusée.
 *  - revoked  : compte révoqué par l'administrateur.
 *
 * Redirige automatiquement :
 *  - vers /recherche    si le statut est `approved`.
 *  - vers /inscription  si l'utilisateur n'a pas encore de fiche membre.
 */
export default function Attente() {
  const navigate = useNavigate();
  const { isAuthenticated, isInitializing, clear } = useAuth();
  const { status, member, isLoading } = useMember();
  const declareCardPayment = useDeclareCardPayment();
  const declareCryptoPayment = useDeclareCryptoPayment();
  const [isCardLoading, setIsCardLoading] = useState(false);
  const [isCryptoLoading, setIsCryptoLoading] = useState(false);

  /* ------------------------------------------------------------------ */
  /* Redirections selon le statut                                       */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    if (isInitializing || !isAuthenticated) return;

    if (isLoading) return;

    if (status === MemberStatus.approved) {
      navigate({ to: "/recherche", replace: true });
      return;
    }

    if (status === null) {
      navigate({ to: "/inscription", replace: true });
    }
  }, [isAuthenticated, isInitializing, status, isLoading, navigate]);

  /* ------------------------------------------------------------------ */
  /* États de chargement / transition                                  */
  /* ------------------------------------------------------------------ */

  if (isInitializing) {
    return (
      <div
        className="flex flex-col items-center justify-center py-16 text-muted-foreground"
        data-ocid="attente.loading_state"
      >
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <p className="mt-3 text-sm">Vérification de l'identité…</p>
      </div>
    );
  }

  // Non connecté : la page Attente n'a pas de sens sans identité II.
  // On invite à se connecter plutôt que de rediriger vers /inscription.
  if (!isAuthenticated) {
    return (
      <div className="py-8" data-ocid="attente.page">
        <SignInPrompt
          title="Connexion requise"
          description="Connectez-vous avec Internet Identity pour suivre la validation de votre compte."
          ocid="attente.signin"
        />
      </div>
    );
  }

  if (isLoading || status === null || status === MemberStatus.approved) {
    return (
      <div
        className="flex flex-col items-center justify-center py-16 text-muted-foreground"
        data-ocid="attente.loading_state"
      >
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <p className="mt-3 text-sm">Vérification du statut…</p>
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Configuration visuelle selon le statut                             */
  /* ------------------------------------------------------------------ */

  const isPending = status === MemberStatus.pending;
  const isRejected = status === MemberStatus.rejected;
  const _isRevoked = status === MemberStatus.revoked;

  const config = {
    icon: isPending ? Clock : isRejected ? ShieldX : Ban,
    title: isPending
      ? "Compte en attente de validation"
      : isRejected
        ? "Inscription refusée"
        : "Compte révoqué",
    message: isPending
      ? "Votre compte est en attente de validation par l'administrateur. Vous serez notifié dès validation."
      : isRejected
        ? "Votre inscription a été refusée. Contactez l'administrateur."
        : "Votre compte a été révoqué par l'administrateur.",
    alertVariant: isPending ? ("default" as const) : ("destructive" as const),
    accentClass: isPending ? "text-accent" : "text-destructive",
    ringClass: isPending
      ? "from-accent/20 to-accent/5"
      : "from-destructive/20 to-destructive/5",
  };

  const Icon = config.icon;

  /* ------------------------------------------------------------------ */
  /* Paiement carte — déclare le Payment côté backend puis ouvre le     */
  /* Payment Link Stripe dans un nouvel onglet. La page courante reste   */
  /* ouverte et reste sur /attente.                                      */
  /* ------------------------------------------------------------------ */

  async function handleCardPayment() {
    if (isCardLoading) return;
    setIsCardLoading(true);
    try {
      await declareCardPayment.mutateAsync();
      openExternal(STRIPE_PAYMENT_LINK);
      toast.success("Paiement carte ouvert dans un nouvel onglet.");
    } catch {
      toast.error("Impossible d'enregistrer le paiement carte.");
    } finally {
      setIsCardLoading(false);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Paiement crypto — déclare le Payment côté backend puis ouvre le    */
  /* lien ENS dans un nouvel onglet.                                     */
  /* ------------------------------------------------------------------ */

  async function handleCryptoPayment() {
    if (isCryptoLoading) return;
    setIsCryptoLoading(true);
    try {
      await declareCryptoPayment.mutateAsync();
      openExternal(ENS_PAYMENT_LINK);
      toast.success("Paiement crypto ouvert dans un nouvel onglet.");
    } catch {
      toast.error("Impossible d'enregistrer le paiement crypto.");
    } finally {
      setIsCryptoLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="py-8 space-y-6"
      data-ocid="attente.page"
    >
      <Card className="overflow-hidden border-border">
        {/* Bandeau d'accent visuel selon le statut */}
        <div
          className={`h-1.5 w-full bg-gradient-to-r ${config.ringClass}`}
          aria-hidden
        />

        <CardHeader className="items-center text-center pt-8">
          <div
            className={`flex size-16 items-center justify-center rounded-full bg-muted/60 ${config.accentClass}`}
            aria-hidden
          >
            <Icon className="size-8" />
          </div>
          <CardTitle className="mt-4 text-xl font-display">
            {config.title}
          </CardTitle>
          <CardDescription className="text-sm">
            Statut actuel :{" "}
            <span className={`font-medium ${config.accentClass}`}>
              {MEMBER_STATUS_LABELS[status]}
            </span>
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 pb-8">
          <Alert variant={config.alertVariant} data-ocid="attente.status_alert">
            <Icon className="size-4" aria-hidden />
            <AlertTitle>Information</AlertTitle>
            <AlertDescription>
              <p>{config.message}</p>
            </AlertDescription>
          </Alert>

          {member && (
            <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm">
              <p className="text-muted-foreground">Inscrit en tant que</p>
              <p className="mt-0.5 font-medium text-foreground">
                {member.name}
              </p>
              <p className="plate mt-1 text-xs text-muted-foreground">
                {member.plate}
              </p>
            </div>
          )}

          {isPending && (
            <p className="text-center text-xs text-muted-foreground">
              Vous pouvez quitter cette page, votre statut sera vérifié à chaque
              connexion.
            </p>
          )}

          <Button
            variant="outline"
            className="mt-2 w-full"
            onClick={clear}
            data-ocid="attente.logout_button"
          >
            <LogOut className="size-4" aria-hidden />
            Se déconnecter
          </Button>
        </CardContent>
      </Card>

      {/* ---------------------------------------------------------------- */}
      {/* Bloc "Validez votre compte" — paiement carte + crypto           */}
      {/* Affiché pour tout statut non validé (pending / rejected /       */}
      {/* revoked) afin de permettre à l'utilisateur de régler sa         */}
      {/* cotisation et débloquer la validation admin.                     */}
      {/* ---------------------------------------------------------------- */}

      <Card
        className="border-primary/30 bg-primary/5"
        data-ocid="attente.payment.card"
      >
        <CardHeader>
          <div className="flex items-center gap-3">
            <div
              className="flex size-10 items-center justify-center rounded-full bg-primary/15 text-primary"
              aria-hidden
            >
              <CreditCard className="size-5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-lg font-display">
                Validez votre compte
              </CardTitle>
              <CardDescription className="text-sm">
                Réglez votre cotisation pour activer votre compte membre.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3 pb-6">
          <Button
            className="w-full"
            onClick={handleCardPayment}
            disabled={isCardLoading || declareCardPayment.isPending}
            data-ocid="attente.card_payment_button"
          >
            {isCardLoading || declareCardPayment.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Redirection vers Stripe…
              </>
            ) : (
              <>
                <CreditCard className="size-4" aria-hidden />
                Payer par carte
              </>
            )}
          </Button>

          <Button
            variant="outline"
            className="w-full"
            onClick={handleCryptoPayment}
            disabled={isCryptoLoading || declareCryptoPayment.isPending}
            data-ocid="attente.crypto_payment_button"
          >
            {isCryptoLoading || declareCryptoPayment.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Redirection vers ENS…
              </>
            ) : (
              <>
                <Bitcoin className="size-4" aria-hidden />
                Payer en crypto
              </>
            )}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Le règlement s'effectue sur une page sécurisée externe. Votre compte
            sera validé par notre équipe après réception du paiement.
          </p>
        </CardContent>
      </Card>

      {/* ---------------------------------------------------------------- */}
      {/* Bloc service client d'urgence                                     */}
      {/* ---------------------------------------------------------------- */}

      <Card
        className="border-border bg-muted/30"
        data-ocid="attente.support.card"
      >
        <CardHeader>
          <div className="flex items-center gap-3">
            <div
              className="flex size-10 items-center justify-center rounded-full bg-accent/15 text-accent"
              aria-hidden
            >
              <LifeBuoy className="size-5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-lg font-display">
                Besoin d'aide&nbsp;?
              </CardTitle>
              <CardDescription className="text-sm">
                Service client d'urgence disponible 7j/7.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3 pb-6">
          <a
            href={`tel:${SUPPORT_PHONE}`}
            className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 transition-smooth hover:border-primary/40 hover:bg-primary/5"
            data-ocid="attente.support.phone_link"
          >
            <Phone className="size-5 shrink-0 text-primary" aria-hidden />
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
            className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 transition-smooth hover:border-primary/40 hover:bg-primary/5"
            data-ocid="attente.support.whatsapp_link"
          >
            <MessageCircle
              className="size-5 shrink-0 text-primary"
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
    </motion.div>
  );
}
