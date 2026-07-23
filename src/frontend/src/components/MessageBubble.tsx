import { formatMessageClock } from "@/lib/messages";
import { cn } from "@/lib/utils";
import type { PublicMessage } from "@/types";
import type { Principal } from "@icp-sdk/core/principal";

/**
 * Bulle de message dans la vue de conversation.
 *
 * - Messages envoyés par le caller : alignés à droite, fond primary.
 * - Messages reçus : alignés à gauche, fond secondary.
 * L'heure est affichée sous la bulle, côté de l'expéditeur.
 */
export function MessageBubble({
  message,
  self,
}: {
  message: PublicMessage;
  self: Principal | null;
}) {
  const outgoing = self ? message.sender.toText() === self.toText() : false;

  return (
    <div
      className={cn("flex w-full", outgoing ? "justify-end" : "justify-start")}
      data-ocid="conversation.bubble"
    >
      <div
        className={cn(
          "max-w-[80%] sm:max-w-[70%] rounded-2xl px-3.5 py-2 break-words",
          outgoing
            ? "bg-primary text-primary-foreground rounded-br-sm"
            : "bg-secondary text-secondary-foreground rounded-bl-sm",
        )}
      >
        <p className="text-sm whitespace-pre-wrap">{message.body}</p>
        <time
          className={cn(
            "mt-1 block text-[10px]",
            outgoing
              ? "text-primary-foreground/70 text-right"
              : "text-muted-foreground",
          )}
          dateTime={new Date(Number(message.sentAt / 1_000_000n)).toISOString()}
        >
          {formatMessageClock(message.sentAt)}
        </time>
      </div>
    </div>
  );
}
