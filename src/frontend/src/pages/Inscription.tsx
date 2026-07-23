import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  Coins,
  Copy,
  CreditCard,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useAuth } from "@/hooks/useAuth";
import {
  useDeclareCardPayment,
  useDeclareCryptoPayment,
  useGetCryptoInstructions,
  useRegisterMember,
} from "@/hooks/useQueries";
import type { CryptoInstructions } from "@/types";

/* ------------------------------------------------------------------ */
/* Valeurs du formulaire — étape 1                                     */
/* ------------------------------------------------------------------ */

interface InscriptionValues {
  name: string;
  plate: string;
  brand: string;
  model: string;
  phone: string;
  email: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type PaymentChoice = "card" | "crypto";

/* ------------------------------------------------------------------ */
/* Sous-composants                                                     */
/* ------------------------------------------------------------------ */

function StepIndicator({ step }: { step: 1 | 2 }) {
  return (
    <ol className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
      <li className="flex items-center gap-2">
        <span
          className={
            step >= 1
              ? "flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold"
              : "flex size-6 items-center justify-center rounded-full border border-border"
          }
          aria-current={step === 1 ? "step" : undefined}
        >
          1
        </span>
        <span className={step === 1 ? "text-foreground font-medium" : ""}>
          Véhicule
        </span>
      </li>
      <span className="h-px w-6 bg-border" aria-hidden />
      <li className="flex items-center gap-2">
        <span
          className={
            step >= 2
              ? "flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold"
              : "flex size-6 items-center justify-center rounded-full border border-border"
          }
          aria-current={step === 2 ? "step" : undefined}
        >
          2
        </span>
        <span className={step === 2 ? "text-foreground font-medium" : ""}>
          Paiement
        </span>
      </li>
    </ol>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Copié dans le presse-papiers");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Impossible de copier");
    }
  };

  return (
    <div className="grid gap-1.5">
      <Label className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      <div className="flex items-stretch gap-2">
        <code className="flex-1 truncate rounded-md border border-border bg-muted/40 px-3 py-2 font-mono text-sm text-foreground">
          {value}
        </code>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onCopy}
          aria-label={`Copier ${label}`}
          data-ocid={`inscription.copy_${label.toLowerCase()}`}
        >
          {copied ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <Copy className="size-4" aria-hidden />
          )}
        </Button>
      </div>
    </div>
  );
}

function CryptoPanel({
  instructions,
  isDeclaring,
  onDeclare,
}: {
  instructions: CryptoInstructions | null;
  isDeclaring: boolean;
  onDeclare: () => void;
}) {
  return (
    <div className="grid gap-4" data-ocid="inscription.crypto_panel">
      <Alert>
        <Coins className="size-4" aria-hidden />
        <AlertTitle>Virement crypto</AlertTitle>
        <AlertDescription>
          Effectuez le virement depuis votre wallet vers l'adresse ci-dessous,
          puis confirmez. Un administrateur validera votre paiement
          manuellement.
        </AlertDescription>
      </Alert>

      {instructions ? (
        <div className="grid gap-3 rounded-lg border border-border bg-muted/30 p-4">
          <CopyField label="Adresse" value={instructions.walletAddress} />
          <CopyField label="Réseau" value={instructions.network} />
          {instructions.note ? (
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Note : </span>
              {instructions.note}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Chargement des instructions…
        </div>
      )}

      <Button
        type="button"
        onClick={onDeclare}
        disabled={isDeclaring || !instructions}
        data-ocid="inscription.declare_crypto_button"
        className="w-full"
      >
        {isDeclaring ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />{" "}
            Confirmation…
          </>
        ) : (
          "J'ai effectué le virement"
        )}
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Inscription() {
  const navigate = useNavigate();
  const { isAuthenticated, isInitializing, login } = useAuth();

  const [step, setStep] = useState<1 | 2>(1);
  const [paymentChoice, setPaymentChoice] = useState<PaymentChoice>("card");
  const [isRedirecting, setIsRedirecting] = useState(false);

  const form = useForm<InscriptionValues>({
    defaultValues: {
      name: "",
      plate: "",
      brand: "",
      model: "",
      phone: "",
      email: "",
    },
    mode: "onBlur",
  });

  const { register, formState } = form;
  const requiredMsg = (label: string) => `${label} est obligatoire`;

  const registerMember = useRegisterMember();
  const cryptoInstructions = useGetCryptoInstructions();
  const declareCryptoPayment = useDeclareCryptoPayment();
  const declareCardPayment = useDeclareCardPayment();

  const goToAttente = () => {
    navigate({ to: "/attente" });
  };

  /* ---------------------------------------------------------------- */
  /* Étape 1 → soumission du formulaire                                */
  /* ---------------------------------------------------------------- */

  const onStep1Submit = async (values: InscriptionValues) => {
    try {
      await registerMember.mutateAsync({
        name: values.name ?? "",
        plate: values.plate,
        brand: values.brand,
        model: values.model,
        phone: values.phone,
        email: values.email,
      });
      setStep(2);
    } catch (err) {
      toast.error("Inscription impossible", {
        description:
          err instanceof Error ? err.message : "Réessayez dans un instant.",
      });
    }
  };

  /* ---------------------------------------------------------------- */
  /* Étape 2 → paiement carte (Payment Link Stripe)                    */
  /*                                                                  */
  /* On crée d'abord un enregistrement Payment #card #pending côté     */
  /* backend (traçabilité admin + validation manuelle), puis on       */
  /* ouvre le Payment Link Stripe dans un nouvel onglet. La page      */
  /* courante reste ouverte pour que l'utilisateur garde l'app sous    */
  /* la main. Le montant est géré côté Stripe, non configurable ici.  */
  /* ---------------------------------------------------------------- */

  const STRIPE_PAYMENT_LINK = "https://buy.stripe.com/8x228r85saXy0YXbCF83C03";

  const onPayByCard = async () => {
    setIsRedirecting(true);
    try {
      await declareCardPayment.mutateAsync();
      window.open(STRIPE_PAYMENT_LINK, "_blank", "noopener,noreferrer");
      toast.success("Paiement carte déclaré", {
        description:
          "Onglet Stripe ouvert. Finalisez le règlement, un administrateur validera votre paiement.",
      });
      goToAttente();
    } catch (err) {
      toast.error("Paiement carte indisponible", {
        description:
          err instanceof Error
            ? err.message
            : "Réessayez ou choisissez la crypto.",
      });
    } finally {
      setIsRedirecting(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /* Étape 2 → paiement crypto (lien ENS)                              */
  /*                                                                  */
  /* On déclare d'abord le Payment #crypto #pending côté backend      */
  /* (traçabilité admin + validation manuelle), puis on ouvre le lien  */
  /* ENS dans un nouvel onglet. La page courante reste ouverte pour    */
  /* que l'utilisateur garde l'app sous la main. Le compte reste en    */
  /* attente jusqu'à validation admin.                                */
  /* ---------------------------------------------------------------- */

  const ENS_PAYMENT_LINK = "https://app.ens.domains/dmc-technologies.eth";

  const onDeclareCrypto = async () => {
    try {
      await declareCryptoPayment.mutateAsync();
      window.open(ENS_PAYMENT_LINK, "_blank", "noopener,noreferrer");
      toast.success("Virement crypto déclaré", {
        description:
          "Onglet ENS ouvert. Effectuez le virement, un administrateur validera votre paiement.",
      });
      goToAttente();
    } catch (err) {
      toast.error("Déclaration impossible", {
        description:
          err instanceof Error ? err.message : "Réessayez dans un instant.",
      });
    }
  };

  /* ---------------------------------------------------------------- */
  /* Gate d'authentification                                           */
  /* ---------------------------------------------------------------- */

  if (isInitializing) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 py-16"
        data-ocid="inscription.loading_state"
      >
        <Loader2
          className="size-6 animate-spin text-muted-foreground"
          aria-hidden
        />
        <p className="text-sm text-muted-foreground">
          Vérification de la connexion…
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="grid gap-4 py-8" data-ocid="inscription.empty_state">
        <Card>
          <CardHeader>
            <CardTitle>Connexion requise</CardTitle>
            <CardDescription>
              Connectez-vous avec Internet Identity pour démarrer votre
              inscription.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={login}
              className="w-full"
              data-ocid="inscription.login_button"
            >
              Se connecter
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  /* Rendu                                                             */
  /* ---------------------------------------------------------------- */

  return (
    <div className="grid gap-6 py-4" data-ocid="inscription.page">
      <header className="grid gap-2 text-center">
        <h1 className="text-2xl font-display font-semibold text-foreground">
          Rejoindre Signal Bleu
        </h1>
        <p className="text-sm text-muted-foreground">
          Deux étapes : votre véhicule, puis le règlement de la cotisation.
        </p>
      </header>

      <StepIndicator step={step} />

      {step === 1 ? (
        <Card data-ocid="inscription.step1_card">
          <CardHeader>
            <CardTitle>Votre véhicule</CardTitle>
            <CardDescription>
              Une seule plaque par membre. Vos coordonnées resteront visibles
              uniquement entre membres validés.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onStep1Submit)}
                className="grid gap-4"
                data-ocid="inscription.step1_form"
                noValidate
              >
                <div className="grid gap-2">
                  <Label htmlFor="inscription-name">Nom (optionnel)</Label>
                  <Input
                    id="inscription-name"
                    placeholder="Ex. Dupont"
                    autoComplete="name"
                    aria-invalid={!!formState.errors.name}
                    data-ocid="inscription.name_input"
                    {...register("name", {
                      maxLength: {
                        value: 80,
                        message: "80 caractères maximum",
                      },
                    })}
                  />
                  <p className="text-muted-foreground text-sm">
                    Visible uniquement par les membres validés.
                  </p>
                  {formState.errors.name ? (
                    <p
                      className="text-destructive text-sm"
                      data-ocid="inscription.name.field_error"
                    >
                      {formState.errors.name.message}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="inscription-plate">
                    Plaque d'immatriculation
                  </Label>
                  <Input
                    id="inscription-plate"
                    placeholder="AB-123-CD"
                    autoCapitalize="characters"
                    className="plate uppercase"
                    aria-invalid={!!formState.errors.plate}
                    data-ocid="inscription.plate_input"
                    {...register("plate", {
                      required: requiredMsg("La plaque"),
                      maxLength: {
                        value: 20,
                        message: "20 caractères maximum",
                      },
                    })}
                  />
                  <p className="text-muted-foreground text-sm">
                    Un seul véhicule par membre.
                  </p>
                  {formState.errors.plate ? (
                    <p
                      className="text-destructive text-sm"
                      data-ocid="inscription.plate.field_error"
                    >
                      {formState.errors.plate.message}
                    </p>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="inscription-brand">Marque</Label>
                    <Input
                      id="inscription-brand"
                      placeholder="Ex. Renault"
                      autoComplete="off"
                      aria-invalid={!!formState.errors.brand}
                      data-ocid="inscription.brand_input"
                      {...register("brand", {
                        required: requiredMsg("La marque"),
                        maxLength: {
                          value: 40,
                          message: "40 caractères maximum",
                        },
                      })}
                    />
                    {formState.errors.brand ? (
                      <p
                        className="text-destructive text-sm"
                        data-ocid="inscription.brand.field_error"
                      >
                        {formState.errors.brand.message}
                      </p>
                    ) : null}
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="inscription-model">Modèle</Label>
                    <Input
                      id="inscription-model"
                      placeholder="Ex. Clio 5"
                      autoComplete="off"
                      aria-invalid={!!formState.errors.model}
                      data-ocid="inscription.model_input"
                      {...register("model", {
                        required: requiredMsg("Le modèle"),
                        maxLength: {
                          value: 40,
                          message: "40 caractères maximum",
                        },
                      })}
                    />
                    {formState.errors.model ? (
                      <p
                        className="text-destructive text-sm"
                        data-ocid="inscription.model.field_error"
                      >
                        {formState.errors.model.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="inscription-phone">Téléphone</Label>
                  <Input
                    id="inscription-phone"
                    type="tel"
                    placeholder="06 12 34 56 78"
                    autoComplete="tel"
                    aria-invalid={!!formState.errors.phone}
                    data-ocid="inscription.phone_input"
                    {...register("phone", {
                      required: requiredMsg("Le téléphone"),
                      maxLength: {
                        value: 30,
                        message: "30 caractères maximum",
                      },
                    })}
                  />
                  {formState.errors.phone ? (
                    <p
                      className="text-destructive text-sm"
                      data-ocid="inscription.phone.field_error"
                    >
                      {formState.errors.phone.message}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="inscription-email">Email</Label>
                  <Input
                    id="inscription-email"
                    type="email"
                    placeholder="vous@exemple.fr"
                    autoComplete="email"
                    aria-invalid={!!formState.errors.email}
                    data-ocid="inscription.email_input"
                    {...register("email", {
                      required: requiredMsg("L'email"),
                      pattern: { value: EMAIL_RE, message: "Email invalide" },
                    })}
                  />
                  {formState.errors.email ? (
                    <p
                      className="text-destructive text-sm"
                      data-ocid="inscription.email.field_error"
                    >
                      {formState.errors.email.message}
                    </p>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  disabled={registerMember.isPending}
                  className="w-full"
                  data-ocid="inscription.step1_submit_button"
                >
                  {registerMember.isPending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden />{" "}
                      Enregistrement…
                    </>
                  ) : (
                    "Continuer vers le paiement"
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      ) : (
        <Card data-ocid="inscription.step2_card">
          <CardHeader>
            <CardTitle>Mode de paiement</CardTitle>
            <CardDescription>
              Choisissez comment régler votre cotisation. Un administrateur
              validera votre compte dans tous les cas.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <RadioGroup
              value={paymentChoice}
              onValueChange={(v) => setPaymentChoice(v as PaymentChoice)}
              className="grid gap-3"
              data-ocid="inscription.payment_method"
            >
              <Label
                htmlFor="payment-card"
                className="flex items-start gap-3 rounded-lg border border-border p-4 cursor-pointer transition-smooth has-[:checked]:border-primary has-[:checked]:bg-primary/5"
              >
                <RadioGroupItem
                  value="card"
                  id="payment-card"
                  data-ocid="inscription.payment_card_radio"
                />
                <span className="grid gap-1">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <CreditCard className="size-4" aria-hidden /> Carte bancaire
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Paiement sécurisé via Stripe. Un onglet s'ouvre pour
                    finaliser le règlement, puis un administrateur valide votre
                    paiement.
                  </span>
                </span>
              </Label>

              <Label
                htmlFor="payment-crypto"
                className="flex items-start gap-3 rounded-lg border border-border p-4 cursor-pointer transition-smooth has-[:checked]:border-primary has-[:checked]:bg-primary/5"
              >
                <RadioGroupItem
                  value="crypto"
                  id="payment-crypto"
                  data-ocid="inscription.payment_crypto_radio"
                />
                <span className="grid gap-1">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <Coins className="size-4" aria-hidden /> Virement crypto
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Effectuez un virement hors application. Validation manuelle
                    par l'admin.
                  </span>
                </span>
              </Label>
            </RadioGroup>

            {paymentChoice === "card" ? (
              <div className="grid gap-3" data-ocid="inscription.card_panel">
                <Alert>
                  <ShieldCheck className="size-4" aria-hidden />
                  <AlertTitle>Paiement sécurisé</AlertTitle>
                  <AlertDescription>
                    Un onglet Stripe s'ouvre pour régler les 15,00 € de la
                    cotisation annuelle. Cette page reste ouverte — vous serez
                    redirigé vers l'attente de validation admin.
                  </AlertDescription>
                </Alert>
                <Button
                  type="button"
                  onClick={onPayByCard}
                  disabled={isRedirecting}
                  className="w-full"
                  data-ocid="inscription.pay_card_button"
                >
                  {isRedirecting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden />{" "}
                      Redirection…
                    </>
                  ) : (
                    <>
                      <CreditCard className="size-4" aria-hidden /> Payer par
                      carte
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <CryptoPanel
                instructions={cryptoInstructions.data ?? null}
                isDeclaring={declareCryptoPayment.isPending}
                onDeclare={onDeclareCrypto}
              />
            )}

            <Button
              type="button"
              variant="ghost"
              onClick={() => setStep(1)}
              className="w-full"
              data-ocid="inscription.back_button"
            >
              <ArrowLeft className="size-4" aria-hidden /> Modifier mes
              informations
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
