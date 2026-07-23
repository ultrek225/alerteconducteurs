module {
  // Identifier of a member (Internet Identity principal)
  public type MemberId = Principal;

  // A conversation is a bidirectional chat between exactly two validated members.
  // The pair is canonically ordered so two members always address the same conversation.
  public type ConversationId = (MemberId, MemberId);

  // A single text message in a conversation. Text-only (no photo attachments).
  public type Message = {
    id : Nat;
    sender : MemberId;
    body : Text;
    sentAt : Int; // nanoseconds since epoch (Time.now())
  };

  // Public (shared) view of a message returned to clients.
  public type PublicMessage = {
    id : Nat;
    sender : MemberId;
    body : Text;
    sentAt : Int;
  };

  // A conversation with a preview of its last message, for listing.
  public type ConversationPreview = {
    counterpart : MemberId; // the other member in the conversation
    lastMessage : ?PublicMessage;
    messageCount : Nat;
  };

  // Full conversation history returned to a participant.
  public type ConversationHistory = {
    counterpart : MemberId;
    messages : [PublicMessage];
  };
};
