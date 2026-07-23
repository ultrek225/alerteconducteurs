import { MessageBubble } from "@/components/MessageBubble";
import { SignInPrompt } from "@/components/RouteGuards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useConversationHistory, useSendMessage } from "@/hooks/useQueries";
import type { PublicMessage } from "@/types";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Principal } from "@icp-sdk/core/principal";
import { useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function Conversation() {
  const { id } = useParams({ from: "/messages/$id" });
  const navigate = useNavigate();
  const { identity, isInitializing } = useInternetIdentity();
  const self = identity?.getPrincipal() ?? null;

  const counterpart = Principal.fromText(id);
  const { data: history, isLoading } = useConversationHistory(counterpart);
  const sendMessage = useSendMessage();

  const [body, setBody] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll vers le bas quand l'historique change
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-scroll à chaque nouveau message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history?.messages]);

  // Focus sur l'input au montage
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSend = () => {
    const trimmed = body.trim();
    if (!trimmed || !self) return;
    sendMessage.mutate(
      { recipient: counterpart, body: trimmed },
      {
        onSuccess: () => setBody(""),
      },
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleBack = () => {
    navigate({ to: "/messages" });
  };

  const displayMessages: PublicMessage[] = history?.messages ?? [];
  const canSend = !!self && body.trim().length > 0 && !sendMessage.isPending;

  // Pendant l'initialisation de l'identité II, on attend.
  if (isInitializing) {
    return (
      <div className="flex h-[100dvh] flex-col bg-background max-w-md mx-auto">
        <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-3 shadow-subtle">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            aria-label="Retour aux conversations"
            data-ocid="conversation.back_button"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <span className="font-display text-base font-semibold text-foreground">
            Conversation
          </span>
        </header>
        <div
          className="flex flex-1 items-center justify-center text-muted-foreground"
          data-ocid="conversation.loading_state"
        >
          <Loader2 className="size-6 animate-spin" aria-hidden />
        </div>
      </div>
    );
  }

  // Non connecté : invitation à se connecter. On garde le header (retour) pour
  // ne pas laisser l'utilisateur bloqué sur une page sans issue.
  if (!self) {
    return (
      <div className="flex h-[100dvh] flex-col bg-background max-w-md mx-auto">
        <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-3 shadow-subtle">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            aria-label="Retour aux conversations"
            data-ocid="conversation.back_button"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-display text-base font-semibold text-foreground">
              Conversation
            </span>
            <span className="truncate font-mono text-xs text-muted-foreground">
              {id}
            </span>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <SignInPrompt
            title="Connexion requise"
            description="Connectez-vous avec Internet Identity pour consulter cette conversation et envoyer des messages."
            ocid="conversation.signin"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] flex-col bg-background max-w-md mx-auto">
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-3 shadow-subtle">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleBack}
          aria-label="Retour aux conversations"
          data-ocid="conversation.back_button"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-display text-base font-semibold text-foreground">
            Conversation
          </span>
          <span className="truncate font-mono text-xs text-muted-foreground">
            {id}
          </span>
        </div>
      </header>

      {/* Liste des messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
        data-ocid="conversation.message_list"
      >
        {isLoading ? (
          <div
            className="flex h-full items-center justify-center"
            data-ocid="conversation.loading_state"
          >
            <p className="text-sm text-muted-foreground">Chargement…</p>
          </div>
        ) : displayMessages.length === 0 ? (
          <div
            className="flex h-full flex-col items-center justify-center gap-2 text-center"
            data-ocid="conversation.empty_state"
          >
            <p className="font-display text-base font-medium text-foreground">
              Aucun message
            </p>
            <p className="text-sm text-muted-foreground">
              Démarrez la conversation en envoyant un message.
            </p>
          </div>
        ) : (
          displayMessages.map((message) => (
            <MessageBubble key={message.id} message={message} self={self} />
          ))
        )}
      </div>

      {/* Zone de saisie */}
      <footer className="border-t border-border bg-card px-4 py-3">
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <Input
            ref={inputRef}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Écrivez un message…"
            disabled={!self || sendMessage.isPending}
            aria-label="Message"
            data-ocid="conversation.input"
            className="flex-1"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!canSend}
            aria-label="Envoyer le message"
            data-ocid="conversation.send_button"
          >
            <Send className="h-5 w-5" />
          </Button>
        </form>
        {!self && (
          <p
            className="mt-2 text-xs text-muted-foreground"
            data-ocid="conversation.error_state"
          >
            Connectez-vous pour envoyer un message.
          </p>
        )}
      </footer>
    </div>
  );
}
