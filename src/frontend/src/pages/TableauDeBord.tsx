import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useMember } from "@/hooks/useMember";
import { useSetPhoneVisibility } from "@/hooks/useQueries";
import {
  buildPublicProfileUrl,
  memberInitials,
  principalToText,
  toSafeMember,
} from "@/lib/members";
import { Link } from "@tanstack/react-router";
import {
  Download,
  MessageSquare,
  Phone,
  QrCode,
  Search,
  Share2,
  Shield,
} from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Carte profil — récapitulatif identité + véhicule                    */
/* ------------------------------------------------------------------ */

function ProfileRecap() {
  const { member } = useMember();
  const safe = toSafeMember(member);

  return (
    <section className="profile-card" data-ocid="dashboard.profile_card">
      <div className="flex items-center gap-4">
        <div
          className="flex size-14 shrink-0 items-center justify-center rounded-full gradient-primary text-primary-foreground font-display text-lg font-bold"
          aria-hidden
        >
          {memberInitials(safe.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2
              className="truncate font-display text-lg font-semibold text-foreground"
              data-ocid="dashboard.member_name"
            >
              {safe.name || "Membre"}
            </h2>
            <Badge
              variant="outline"
              className="border-[oklch(var(--success)/0.4)] bg-[oklch(var(--success)/0.12)] text-[oklch(var(--success))]"
              data-ocid="dashboard.validated_badge"
            >
              <Shield className="mr-1 size-3" aria-hidden />
              Validé
            </Badge>
          </div>
          <p
            className="plate mt-1 text-sm uppercase text-muted-foreground"
            data-ocid="dashboard.plate"
          >
            {safe.plate || "—"}
          </p>
        </div>
      </div>

      <Separator className="my-4" />

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">
            Marque
          </dt>
          <dd
            className="mt-0.5 font-medium text-foreground"
            data-ocid="dashboard.brand"
          >
            {safe.brand || "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">
            Modèle
          </dt>
          <dd
            className="mt-0.5 font-medium text-foreground"
            data-ocid="dashboard.model"
          >
            {safe.model || "—"}
          </dd>
        </div>
      </dl>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* QR code — surface élevée + téléchargement                           */
/* ------------------------------------------------------------------ */

function QrCodePanel({ publicUrl }: { publicUrl: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(true);

  useEffect(() => {
    let active = true;
    setIsGenerating(true);
    QRCode.toDataURL(publicUrl, {
      margin: 1,
      width: 320,
      color: {
        dark: "#1a1f2e",
        light: "#f5f7fa",
      },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setIsGenerating(false);
        }
      })
      .catch(() => {
        if (active) setIsGenerating(false);
      });
    return () => {
      active = false;
    };
  }, [publicUrl]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "signal-bleu-profil.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("QR code téléchargé");
  };

  return (
    <section className="space-y-3" data-ocid="dashboard.qr_section">
      <div className="qr-surface" data-ocid="dashboard.qr_surface">
        {isGenerating || !dataUrl ? (
          <Skeleton
            className="size-[220px] rounded-lg"
            data-ocid="dashboard.qr_loading_state"
          />
        ) : (
          <img
            src={dataUrl}
            alt="QR code de votre lien de profil public"
            className="size-[220px] rounded-lg"
            data-ocid="dashboard.qr_image"
          />
        )}
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Scannez ce code pour ouvrir votre profil public.
      </p>
      <Button
        variant="outline"
        className="w-full"
        onClick={handleDownload}
        disabled={!dataUrl}
        data-ocid="dashboard.download_button"
      >
        <Download className="mr-2 size-4" aria-hidden />
        Télécharger le QR code
      </Button>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Partage du lien public                                               */
/* ------------------------------------------------------------------ */

function ShareLinkButton({ publicUrl }: { publicUrl: string }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      const absolute =
        typeof window !== "undefined"
          ? `${window.location.origin}${publicUrl}`
          : publicUrl;
      await navigator.clipboard.writeText(absolute);
      setCopied(true);
      toast.success("Lien public copié dans le presse-papiers");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Impossible de copier le lien");
    }
  };

  return (
    <Button
      variant="default"
      className="w-full"
      onClick={handleShare}
      data-ocid="dashboard.share_button"
    >
      <Share2 className="mr-2 size-4" aria-hidden />
      {copied ? "Lien copié !" : "Partager mon lien public"}
    </Button>
  );
}

/* ------------------------------------------------------------------ */
/* Toggle visibilité téléphone d'urgence                                */
/* ------------------------------------------------------------------ */

function PhoneVisibilityToggle() {
  const { phoneVisible } = useMember();
  const setPhoneVisibility = useSetPhoneVisibility();

  const handleToggle = (checked: boolean) => {
    setPhoneVisibility.mutate(checked, {
      onSuccess: () => {
        toast.success(
          checked
            ? "Téléphone d'urgence visible sur votre profil public"
            : "Téléphone d'urgence masqué",
        );
      },
      onError: () => {
        toast.error("Erreur lors du changement de visibilité");
      },
    });
  };

  return (
    <section
      className="profile-card space-y-3"
      data-ocid="dashboard.phone_visibility_section"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Phone className="size-4 text-accent" aria-hidden />
            <h3 className="font-display text-sm font-semibold text-foreground">
              Téléphone d'urgence
            </h3>
            {phoneVisible && (
              <span
                className="badge-urgence"
                data-ocid="dashboard.urgence_badge"
              >
                Urgence active
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Rend votre numéro visible sur votre profil public pour permettre à
            tout automobiliste de vous contacter en cas d'urgence.
          </p>
        </div>
        <Switch
          checked={phoneVisible}
          onCheckedChange={handleToggle}
          disabled={setPhoneVisibility.isPending}
          aria-label="Visibilité du téléphone d'urgence"
          data-ocid="dashboard.phone_visibility_switch"
        />
      </div>
      {setPhoneVisibility.isPending && (
        <p
          className="text-xs text-muted-foreground"
          data-ocid="dashboard.phone_visibility_loading_state"
        >
          Mise à jour…
        </p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Liens d'accès rapide                                                 */
/* ------------------------------------------------------------------ */

function QuickLinks() {
  const links = [
    {
      label: "Rechercher un membre",
      to: "/recherche" as const,
      icon: Search,
      description: "Trouver un automobiliste par sa plaque",
      ocid: "dashboard.quicklink.search",
    },
    {
      label: "Mes messages",
      to: "/messages" as const,
      icon: MessageSquare,
      description: "Voir mes conversations",
      ocid: "dashboard.quicklink.messages",
    },
  ];

  return (
    <section className="space-y-2" data-ocid="dashboard.quicklinks">
      {links.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 transition-smooth hover:border-accent/40 hover:bg-muted/40"
            data-ocid={item.ocid}
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-accent">
              <Icon className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-foreground">
                {item.label}
              </span>
              <span className="block text-xs text-muted-foreground">
                {item.description}
              </span>
            </span>
          </Link>
        );
      })}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page — Tableau de bord membre validé                                 */
/* ------------------------------------------------------------------ */

export default function TableauDeBord() {
  const { member, isLoading } = useMember();
  const safe = toSafeMember(member);

  const publicUrl = useMemo(
    () => buildPublicProfileUrl(principalToText(safe.principal)),
    [safe.principal],
  );

  if (isLoading) {
    return (
      <div className="space-y-4" data-ocid="dashboard.loading_state">
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-md" />
      </div>
    );
  }

  return (
    <div className="space-y-5" data-ocid="dashboard.page">
      <header className="flex items-center gap-2">
        <QrCode className="size-5 text-accent" aria-hidden />
        <h1 className="font-display text-xl font-bold text-foreground">
          Tableau de bord
        </h1>
      </header>

      <QrCodePanel publicUrl={publicUrl} />
      <ProfileRecap />
      <ShareLinkButton publicUrl={publicUrl} />
      <PhoneVisibilityToggle />
      <Separator />
      <QuickLinks />
    </div>
  );
}
