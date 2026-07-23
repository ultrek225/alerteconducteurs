import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import {
  formatMessageTime,
  previewBody,
  principalInitials,
  shortPrincipal,
} from "@/lib/messages";
import { cn } from "@/lib/utils";
import type { ConversationPreview } from "@/types";
import { Link } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";

/**
 * Convertit un timestamp nanosecondes (IC) en chaîne ISO défensive.
 *
 * backend.ts (auto-généré) retourne parfois lastMessage brut sans
 * transformation from_candid_PublicMessage (from_candid_opt_n37 renvoie
 * value[0] tel quel). sentAt peut donc arriver sous une forme non-bigint
 * (number, string, objet wrappé). On coerce défensivement pour éviter
 * l'erreur React #321 « Objects are not valid as a React child » et toute
 * exception arithmétique (ex. Number(last.sentAt / 1_000_000n) qui lève si
 * sentAt n'est pas un bigint).
 */
function toIsoTimestamp(ns: unknown): string {
  if (ns == null) return "";
  let big: bigint;
  if (typeof ns === "bigint") {
    big = ns;
  } else if (typeof ns === "number") {
    big = BigInt(Math.trunc(ns));
  } else if (typeof ns === "string") {
    try {
      big = BigInt(ns);
    } catch {
      return "";
    }
  } else {
    try {
      big = BigInt(String(ns));
    } catch {
      return "";
    }
  }
  if (big <= 0n) return "";
  const ms = Number(big / 1_000_000n);
  if (!Number.isFinite(ms) || ms <= 0) return "";
  try {
    return new Date(ms).toISOString();
  } catch {
    return "";
  }
}

/**
 * Convertit défensivement messageCount en nombre fini.
 *
 * Coerce bigint/number/string en number ; renvoie 0 si la valeur est
 * nulle/indéfinie ou non convertible.
 */
function toCount(value: unknown): number {
  if (value == null) return 0;
  if (typeof value === "number")
    return Number.isFinite(value) ? Math.trunc(value) : 0;
  if (typeof value === "bigint") {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? Math.trunc(n) : 0;
  }
  return 0;
}

/**
 * Ligne de la liste des conversations.
 *
 * Affiche : avatar (initiales du principal), identifiant court du counterpart,
 * aperçu du dernier message, nombre de messages, timestamp relatif.
 * Toute la ligne est cliquable et redirige vers /messages/:id.
 *
 * Toutes les valeurs issues du backend sont coercées défensivement avant rendu
 * pour éviter l'erreur React #321 (objet rendu comme enfant React) causée par
 * backend.ts qui retourne parfois les PublicMessage bruts sans transformation.
 */
export function ConversationListItem({
  conversation,
  index,
}: {
  conversation: ConversationPreview;
  index: number;
}) {
  const counterpart = conversation.counterpart;
  const last = conversation.lastMessage;
  const count = toCount(conversation.messageCount);
  const isoTs = last ? toIsoTimestamp(last.sentAt) : "";

  return (
    <Link
      to="/messages/$id"
      params={{ id: shortPrincipal(counterpart) }}
      className="block focus-visible:outline-none"
      data-ocid={`messages.item.${index + 1}`}
      aria-label={`Ouvrir la conversation avec ${shortPrincipal(counterpart)}`}
    >
      <Card
        className={cn(
          "gap-0 p-3 shadow-none transition-smooth hover:bg-accent/10 hover:border-accent/40",
          "focus-within:border-accent/40",
        )}
      >
        <div className="flex items-start gap-3">
          <Avatar className="size-10 border border-border">
            <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-mono">
              {principalInitials(counterpart)}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-sm font-medium text-foreground truncate">
                {shortPrincipal(counterpart)}
              </p>
              {last && (
                <time
                  className="text-xs text-muted-foreground shrink-0"
                  dateTime={isoTs}
                >
                  {formatMessageTime(last.sentAt)}
                </time>
              )}
            </div>

            <p className="mt-1 text-sm text-muted-foreground line-clamp-2 break-words">
              {last ? previewBody(last.body) : "Aucun message"}
            </p>

            <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MessageSquare className="size-3.5" aria-hidden />
              <span>
                {count} {count <= 1 ? "message" : "messages"}
              </span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
