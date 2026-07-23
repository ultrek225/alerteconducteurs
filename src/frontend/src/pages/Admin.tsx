import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useApproveMember,
  useListAllMembers,
  useListAllPayments,
  useListPendingMembers,
  useListPendingPayments,
  useRejectMember,
  useRevokeMember,
} from "@/hooks/useQueries";
import {
  MEMBER_STATUS_BADGE_VARIANT,
  MEMBER_STATUS_LABELS,
  MemberStatus,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PaymentStatus,
} from "@/types";
import type { MemberSummary, Payment } from "@/types";
import type { Principal } from "@icp-sdk/core/principal";
import {
  Check,
  Clock,
  Download,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Map userPrincipal -> Payment pour rapprocher paiements et membres. */
function indexPaymentsByUser(
  payments: Payment[] | undefined,
): Map<string, Payment> {
  const map = new Map<string, Payment>();
  if (!payments) return map;
  for (const p of payments) map.set(p.userPrincipal, p);
  return map;
}

/** Libellé du statut de paiement d'un membre, à partir de son Payment éventuel. */
function resolvePaymentStatusLabel(
  memberPrincipal: Principal,
  paymentByUser: Map<string, Payment>,
): string {
  const payment = paymentByUser.get(memberPrincipal.toText());
  if (!payment) return "Aucun paiement";
  return PAYMENT_STATUS_LABELS[payment.status];
}

/** Variante de badge pour le statut de paiement d'un membre. */
function paymentBadgeVariant(
  memberPrincipal: Principal,
  paymentByUser: Map<string, Payment>,
): "default" | "secondary" | "destructive" | "outline" {
  const payment = paymentByUser.get(memberPrincipal.toText());
  if (!payment) return "outline";
  switch (payment.status) {
    case PaymentStatus.validated:
      return "default";
    case PaymentStatus.pending:
      return "secondary";
    case PaymentStatus.refused:
      return "destructive";
    default:
      return "outline";
  }
}

/** Échappe une valeur CSV (RFC 4180) — entoure de guillemets si nécessaire. */
function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Génère et déclenche le téléchargement d'un fichier CSV côté navigateur. */
function downloadCsv(filename: string, rows: string[][]): void {
  const csv = rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
  // BOM UTF-8 pour qu'Excel reconnaisse les accents.
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Libère l'URL après le clic.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/* ------------------------------------------------------------------ */
/* Carte d'une inscription en attente                                  */
/* ------------------------------------------------------------------ */

function PendingMemberCard({
  member,
  index,
  payment,
}: {
  member: MemberSummary;
  index: number;
  payment?: Payment;
}) {
  const approve = useApproveMember();
  const reject = useRejectMember();

  const handleApprove = () => {
    approve.mutate(member.principal, {
      onSuccess: () => toast.success("Membre validé"),
      onError: () => toast.error("Échec de la validation"),
    });
  };

  const handleReject = () => {
    reject.mutate(member.principal, {
      onSuccess: () => toast.success("Membre refusé"),
      onError: () => toast.error("Échec du refus"),
    });
  };

  return (
    <Card data-ocid={`admin.pending.card.${index}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="truncate text-base">{member.name}</CardTitle>
            <p className="plate mt-1 text-sm text-foreground/90">
              {member.plate}
            </p>
          </div>
          <Badge
            variant="secondary"
            data-ocid={`admin.pending.status.${index}`}
          >
            {MEMBER_STATUS_LABELS[member.status]}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Mode de paiement</dt>
            <dd
              className="font-medium text-right"
              data-ocid={`admin.pending.payment.${index}`}
            >
              {payment ? PAYMENT_METHOD_LABELS[payment.method] : "—"}
            </dd>
          </div>
        </dl>
        <Separator />
        <div className="flex gap-2">
          <Button
            size="sm"
            className="flex-1 bg-accent text-accent-foreground shadow-xs hover:bg-accent/90"
            disabled={approve.isPending || reject.isPending}
            onClick={handleApprove}
            data-ocid={`admin.pending.approve_button.${index}`}
          >
            {approve.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Check className="size-4" aria-hidden />
            )}
            Valider
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="flex-1"
            disabled={approve.isPending || reject.isPending}
            onClick={handleReject}
            data-ocid={`admin.pending.reject_button.${index}`}
          >
            {reject.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <X className="size-4" aria-hidden />
            )}
            Refuser
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Ligne d'un membre validé                                            */
/* ------------------------------------------------------------------ */

function ApprovedMemberRow({
  member,
  index,
  paymentByUser,
}: {
  member: MemberSummary;
  index: number;
  paymentByUser: Map<string, Payment>;
}) {
  const revoke = useRevokeMember();

  const handleRevoke = () => {
    revoke.mutate(member.principal, {
      onSuccess: () => toast.success("Membre révoqué"),
      onError: () => toast.error("Échec de la révocation"),
    });
  };

  return (
    <div
      className="flex items-center justify-between gap-3 py-3"
      data-ocid={`admin.approved.row.${index}`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground">{member.name}</p>
        <p className="plate mt-0.5 text-xs text-muted-foreground">
          {member.plate}
        </p>
      </div>
      <Badge
        variant={paymentBadgeVariant(member.principal, paymentByUser)}
        data-ocid={`admin.approved.payment_status.${index}`}
      >
        {resolvePaymentStatusLabel(member.principal, paymentByUser)}
      </Badge>
      <Badge variant={MEMBER_STATUS_BADGE_VARIANT[member.status]}>
        {MEMBER_STATUS_LABELS[member.status]}
      </Badge>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            size="sm"
            variant="destructive"
            disabled={revoke.isPending}
            data-ocid={`admin.approved.revoke_button.${index}`}
            aria-label={`Révoquer ${member.name}`}
          >
            {revoke.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <ShieldAlert className="size-4" aria-hidden />
            )}
            <span className="hidden sm:inline">Révoquer</span>
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent data-ocid={`admin.approved.revoke_dialog.${index}`}>
          <AlertDialogHeader>
            <AlertDialogTitle>Révoquer ce membre ?</AlertDialogTitle>
            <AlertDialogDescription>
              {member.name} ({member.plate}) perdra l'accès à la plateforme.
              Cette action est réversible par re-validation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              data-ocid={`admin.approved.revoke_cancel_button.${index}`}
            >
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleRevoke}
              data-ocid={`admin.approved.revoke_confirm_button.${index}`}
            >
              Révoquer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section heading                                                      */
/* ------------------------------------------------------------------ */

function SectionHeading({
  icon: Icon,
  title,
  count,
  ocid,
}: {
  icon: typeof Clock;
  title: string;
  count: number;
  ocid: string;
}) {
  return (
    <div className="flex items-center gap-2" data-ocid={ocid}>
      <Icon className="size-5 text-primary" aria-hidden />
      <h2 className="font-display text-lg font-semibold text-foreground">
        {title}
      </h2>
      <Badge variant="secondary">{count}</Badge>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page Admin                                                           */
/* ------------------------------------------------------------------ */

export default function Admin() {
  const pending = useListPendingMembers();
  const all = useListAllMembers();
  const pendingPayments = useListPendingPayments();
  const allPayments = useListAllPayments();

  // Pour la section "inscriptions en attente" : on cherche le paiement
  // (potentiellement en attente) associé à chaque inscrit.
  const pendingPaymentByUser = indexPaymentsByUser(pendingPayments.data);
  // Pour la section "membres validés" : on rapproche avec TOUS les paiements
  // (tous statuts confondus) afin d'afficher le statut de paiement détaillé.
  const allPaymentByUser = indexPaymentsByUser(allPayments.data);

  const pendingMembers = pending.data ?? [];
  const approvedMembers = (all.data ?? []).filter(
    (m) => m.status === MemberStatus.approved,
  );

  const isLoading = pending.isLoading || all.isLoading;

  const handleExportCsv = () => {
    if (approvedMembers.length === 0) {
      toast.error("Aucun membre à exporter");
      return;
    }
    const rows: string[][] = [
      ["Nom", "Plaque", "Statut de paiement"],
      ...approvedMembers.map((m) => [
        m.name,
        m.plate,
        resolvePaymentStatusLabel(m.principal, allPaymentByUser),
      ]),
    ];
    const today = new Date().toISOString().slice(0, 10);
    downloadCsv(`membres-${today}.csv`, rows);
    toast.success("Export CSV généré");
  };

  return (
    <div className="space-y-8 py-4" data-ocid="admin.page">
      <header className="space-y-1">
        <h1 className="font-display text-2xl font-semibold text-foreground">
          Administration
        </h1>
        <p className="text-sm text-muted-foreground">
          Validez les inscriptions, suivez les membres actifs et révoquez
          l'accès si nécessaire.
        </p>
      </header>

      {/* Section 1 — Inscriptions en attente */}
      <section className="space-y-4" data-ocid="admin.pending.section">
        <SectionHeading
          icon={Clock}
          title="Inscriptions en attente"
          count={pendingMembers.length}
          ocid="admin.pending.heading"
        />

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ) : pendingMembers.length === 0 ? (
          <Card data-ocid="admin.pending.empty_state">
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Aucune inscription en attente.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {pendingMembers.map((m, i) => (
              <PendingMemberCard
                key={m.principal.toText()}
                member={m}
                index={i + 1}
                payment={pendingPaymentByUser.get(m.principal.toText())}
              />
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* Section 2 — Membres validés */}
      <section className="space-y-4" data-ocid="admin.approved.section">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading
            icon={ShieldCheck}
            title="Membres validés"
            count={approvedMembers.length}
            ocid="admin.approved.heading"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={handleExportCsv}
            disabled={isLoading || approvedMembers.length === 0}
            data-ocid="admin.approved.export_csv_button"
          >
            <Download className="size-4" aria-hidden />
            Exporter CSV
          </Button>
        </div>

        {isLoading ? (
          <Skeleton className="h-40 w-full rounded-xl" />
        ) : approvedMembers.length === 0 ? (
          <Card data-ocid="admin.approved.empty_state">
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Aucun membre validé pour le moment.
            </CardContent>
          </Card>
        ) : (
          <Card data-ocid="admin.approved.list">
            <CardContent className="divide-y divide-border px-6">
              {approvedMembers.map((m, i) => (
                <ApprovedMemberRow
                  key={m.principal.toText()}
                  member={m}
                  index={i + 1}
                  paymentByUser={allPaymentByUser}
                />
              ))}
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
