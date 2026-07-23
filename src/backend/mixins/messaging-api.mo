import Principal "mo:core/Principal";
import Map "mo:core/Map";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";
import AccessControl "mo:caffeineai-authorization/access-control";
import Messaging "../lib/messaging";
import Types "../types/messaging";

/// API publique du domaine messagerie.
///
/// État injecté depuis main.mo :
///   - accessControlState : RBAC partagé (caffeineai-authorization)
///   - messagingState     : compteur d'ids de messages
///   - conversations      : stockage des conversations par membre
///   - isValidatedMember  : prédicat (membre validé ET non révoqué)
///
/// Contrôle d'accès : un appelant non-anonyme (validé ou non) peut contacter
/// un membre validé (ou un admin). Le correspondant doit toujours être un
/// membre validé ou un admin — un non-validé ne peut pas contacter un autre
/// non-validé. Les non-validés peuvent consulter leurs propres échanges avec
/// des membres validés afin d'être invités à payer / contacter le service
/// client d'urgence.
mixin (
  accessControlState : AccessControl.AccessControlState,
  messagingState : Messaging.MessagingState,
  conversations : Map.Map<Principal, Messaging.ConversationsByMember>,
  isValidatedMember : (Principal -> Bool),
) {

  /// Démarre (ou retourne) une conversation avec le propriétaire d'un véhicule
  /// trouvé par recherche de plaque. L'appelant doit être authentifié (non
  /// anonyme) ; il peut être validé ou non. Le correspondant doit être un
  /// membre validé ou un admin — un non-validé ne peut pas contacter un autre
  /// non-validé.
  public shared ({ caller }) func startConversation(counterpart : Principal) : async Principal {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized: anonymous principal");
    };
    if (not (AccessControl.isAdmin(accessControlState, counterpart) or isValidatedMember(counterpart))) {
      Runtime.trap("Counterpart is not a validated member");
    };
    Messaging.startConversation(messagingState, conversations, caller, counterpart);
  };

  /// Envoie un message texte (sans pièce jointe) à `recipient`.
  /// L'appelant doit être authentifié (non anonyme) ; il peut être validé ou
  /// non. Le destinataire doit être un membre validé ou un admin.
  public shared ({ caller }) func sendMessage(recipient : Principal, body : Text) : async Types.PublicMessage {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized: anonymous principal");
    };
    if (not (AccessControl.isAdmin(accessControlState, recipient) or isValidatedMember(recipient))) {
      Runtime.trap("Recipient is not a validated member");
    };
    Messaging.sendMessage(messagingState, conversations, caller, recipient, body, Time.now());
  };

  /// Retourne l'historique complet de la conversation avec `counterpart`.
  /// L'appelant doit être authentifié (non anonyme) ; il peut être validé ou
  /// non afin de consulter ses échanges avec des membres validés.
  public shared query ({ caller }) func getConversationHistory(counterpart : Principal) : async Types.ConversationHistory {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized: anonymous principal");
    };
    Messaging.getHistory(conversations, caller, counterpart);
  };

  /// Liste toutes les conversations de l'appelant avec un aperçu du dernier message.
  /// L'appelant doit être authentifié (non anonyme) ; il peut être validé ou
  /// non afin de consulter ses échanges avec des membres validés.
  public shared query ({ caller }) func listMyConversations() : async [Types.ConversationPreview] {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized: anonymous principal");
    };
    Messaging.listConversations(conversations, caller);
  };
};
