import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useMember } from "@/hooks/useMember";
import { MemberStatus } from "@/types";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Car,
  Loader2,
  Lock,
  MessageSquare,
  Search,
  ShieldCheck,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect } from "react";

/* ------------------------------------------------------------------ */
/* Données des piliers du service                                      */
/* ------------------------------------------------------------------ */

type Pillar = {
  icon: typeof Search;
  title: string;
  description: string;
  ocid: string;
};

const PILLARS: Pillar[] = [
  {
    icon: Search,
    title: "Recherche par plaque",
    description:
      "Saisissez la plaque d'immatriculation d'un véhicule pour identifier son propriétaire inscrit.",
    ocid: "home.pillar.search",
  },
  {
    icon: MessageSquare,
    title: "Messagerie confidentielle",
    description:
      "Échangez en texte avec le conducteur concerné, sans révéler vos coordonnées tant que vous ne le souhaitez pas.",
    ocid: "home.pillar.messaging",
  },
  {
    icon: Lock,
    title: "Confidentialité forte",
    description:
      "Vos coordonnées ne sont visibles qu'entre membres validés. Aucun annuaire public, aucune fuite.",
    ocid: "home.pillar.privacy",
  },
];

/* ------------------------------------------------------------------ */
/* Étapes du fonctionnement                                             */
/* ------------------------------------------------------------------ */

type Step = {
  number: string;
  title: string;
  description: string;
  ocid: string;
};

const STEPS: Step[] = [
  {
    number: "1",
    title: "Je m'inscris",
    description:
      "Renseignez votre plaque, votre véhicule et vos coordonnées. L'administrateur valide votre compte.",
    ocid: "home.step.1",
  },
  {
    number: "2",
    title: "Je recherche un conducteur",
    description:
      "Saisissez la plaque du véhicule à contacter. Si son propriétaire est membre, vous pouvez lui écrire.",
    ocid: "home.step.2",
  },
  {
    number: "3",
    title: "J'échange en toute discrétion",
    description:
      "Discutez par messagerie texte, sans dévoiler vos coordonnées tant que vous ne le souhaitez pas.",
    ocid: "home.step.3",
  },
];

/* ------------------------------------------------------------------ */
/* Page d'accueil                                                       */
/* ------------------------------------------------------------------ */

export default function Home() {
  const { isAuthenticated, isInitializing } = useAuth();
  const { status, isLoading: isMemberLoading } = useMember();
  const navigate = useNavigate();

  // Si l'utilisateur est connecté ET validé, on redirige vers son tableau
  // de bord. On attend que l'auth et le statut membre soient résolus pour
  // éviter une redirection prématurée pendant le chargement initial.
  useEffect(() => {
    if (isInitializing || isMemberLoading) return;
    if (isAuthenticated && status === MemberStatus.approved) {
      navigate({ to: "/tableau-de-bord", replace: true });
    }
  }, [isAuthenticated, status, isInitializing, isMemberLoading, navigate]);

  const isRedirecting =
    isAuthenticated &&
    status === MemberStatus.approved &&
    !isInitializing &&
    !isMemberLoading;

  /* ---------------------------------------------------------------- */
  /* État de chargement / redirection                                  */
  /* ---------------------------------------------------------------- */
  if (isRedirecting) {
    return (
      <div
        className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground"
        data-ocid="home.loading_state"
      >
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <p className="text-sm">Redirection vers votre tableau de bord…</p>
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  /* Rendu principal                                                   */
  /* ---------------------------------------------------------------- */
  return (
    <div className="flex flex-col gap-10 py-4" data-ocid="home.page">
      {/* ------------------------------------------------------------ */}
      {/* Hero                                                           */}
      {/* ------------------------------------------------------------ */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="flex flex-col gap-5"
        data-ocid="home.hero.section"
      >
        <div className="flex flex-col gap-3">
          <span className="inline-flex items-center gap-2 self-start rounded-full bg-primary/10 border border-primary/30 px-3 py-1 text-xs font-medium text-primary">
            <ShieldCheck className="size-3.5" aria-hidden />
            Mise en contact confidentielle
          </span>
          <h1 className="text-3xl font-display font-bold leading-tight text-foreground">
            Contacter le conducteur d'un véhicule, en toute discrétion
          </h1>
          <p className="text-muted-foreground text-base leading-relaxed">
            Signal Bleu met en relation les conducteurs entre eux via la plaque
            d'immatriculation. Prévenez d'un incident, d'un danger ou d'un
            déplacement — sans jamais exposer vos coordonnées.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            className="w-full text-base"
            onClick={() => navigate({ to: "/inscription" })}
            data-ocid="home.register_button"
          >
            S'inscrire
            <ArrowRight className="size-4" aria-hidden />
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            Inscription gratuite, validation par l'administrateur
          </p>
        </div>
      </motion.section>

      {/* ------------------------------------------------------------ */}
      {/* Piliers du service                                             */}
      {/* ------------------------------------------------------------ */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="flex flex-col gap-4"
        data-ocid="home.pillars.section"
      >
        <h2 className="text-xl font-display font-semibold text-foreground">
          Pourquoi Signal Bleu
        </h2>
        <div className="flex flex-col gap-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card
                key={pillar.ocid}
                className="border-border bg-card shadow-subtle"
                data-ocid={pillar.ocid}
              >
                <CardContent className="flex items-start gap-3 p-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div className="flex flex-col gap-1 min-w-0">
                    <h3 className="font-display font-semibold text-foreground">
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </motion.section>

      {/* ------------------------------------------------------------ */}
      {/* Comment ça marche                                             */}
      {/* ------------------------------------------------------------ */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="flex flex-col gap-4 rounded-xl bg-muted/30 border border-border p-5"
        data-ocid="home.steps.section"
      >
        <div className="flex items-center gap-2">
          <Car className="size-5 text-primary" aria-hidden />
          <h2 className="text-xl font-display font-semibold text-foreground">
            Comment ça marche
          </h2>
        </div>
        <ol className="flex flex-col gap-4">
          {STEPS.map((step) => (
            <li
              key={step.ocid}
              className="flex items-start gap-3"
              data-ocid={step.ocid}
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full gradient-primary text-primary-foreground text-sm font-display font-semibold">
                {step.number}
              </span>
              <div className="flex flex-col gap-1 min-w-0 pt-0.5">
                <h3 className="font-medium text-foreground">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </motion.section>

      {/* ------------------------------------------------------------ */}
      {/* CTA final                                                      */}
      {/* ------------------------------------------------------------ */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="flex flex-col gap-4 rounded-xl gradient-primary p-6 text-primary-foreground"
        data-ocid="home.cta.section"
      >
        <h2 className="text-xl font-display font-semibold">
          Prêt à rejoindre le réseau ?
        </h2>
        <p className="text-sm text-primary-foreground/90 leading-relaxed">
          Une seule plaque par membre, une validation humaine, et vos
          coordonnées protégées. Inscrivez-vous en quelques minutes.
        </p>
        <Button
          size="lg"
          variant="secondary"
          className="w-full text-base"
          onClick={() => navigate({ to: "/inscription" })}
          data-ocid="home.cta.register_button"
        >
          S'inscrire maintenant
          <ArrowRight className="size-4" aria-hidden />
        </Button>
      </motion.section>
    </div>
  );
}
