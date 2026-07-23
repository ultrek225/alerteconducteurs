import Principal "mo:core/Principal";
import Map "mo:core/Map";
import List "mo:core/List";
import Iter "mo:core/Iter";
import Types "../types/messaging";

module {
  public type ConversationId = Types.ConversationId;
  public type Message = Types.Message;
  public type PublicMessage = Types.PublicMessage;
  public type ConversationPreview = Types.ConversationPreview;
  public type ConversationHistory = Types.ConversationHistory;

  // Stable storage shape for a member's conversations.
  // Keyed by the counterpart principal; value is the ordered list of messages.
  public type ConversationsByMember = Map.Map<Principal, List.List<Message>>;

  // Stable storage shape for the global message id counter.
  public type MessagingState = {
    var nextMessageId : Nat;
  };

  // Returns the canonical conversation id for two members, ordering the pair
  // so that (a, b) and (b, a) resolve to the same conversation.
  public func conversationId(a : Principal, b : Principal) : ConversationId {
    if (Principal.compare(a, b) == #less) { (a, b) } else { (b, a) };
  };

  // Starts (or returns the existing) conversation between two validated members.
  // Ensures both members have an entry pointing to the other.
  public func startConversation(
    state : MessagingState,
    conversations : Map.Map<Principal, ConversationsByMember>,
    requester : Principal,
    counterpart : Principal,
  ) : Principal {
    ignore state;
    switch (conversations.get(requester)) {
      case null conversations.add(requester, Map.empty<Principal, List.List<Message>>());
      case (_) {};
    };
    switch (conversations.get(counterpart)) {
      case null conversations.add(counterpart, Map.empty<Principal, List.List<Message>>());
      case (_) {};
    };
    let requesterConvos = switch (conversations.get(requester)) {
      case (?m) m;
      case null Map.empty<Principal, List.List<Message>>();
    };
    switch (requesterConvos.get(counterpart)) {
      case null requesterConvos.add(counterpart, List.empty<Message>());
      case (_) {};
    };
    let counterpartConvos = switch (conversations.get(counterpart)) {
      case (?m) m;
      case null Map.empty<Principal, List.List<Message>>();
    };
    switch (counterpartConvos.get(requester)) {
      case null counterpartConvos.add(requester, List.empty<Message>());
      case (_) {};
    };
    counterpart;
  };

  // Sends a text message from `sender` to `recipient`. Text-only.
  // Returns the created public message.
  public func sendMessage(
    state : MessagingState,
    conversations : Map.Map<Principal, ConversationsByMember>,
    sender : Principal,
    recipient : Principal,
    body : Text,
    now : Int,
  ) : PublicMessage {
    let id = state.nextMessageId;
    state.nextMessageId := id + 1;
    let message : Message = {
      id;
      sender;
      body;
      sentAt = now;
    };
    // Ensure both sides have a conversation entry.
    ignore startConversation(state, conversations, sender, recipient);
    let senderConvos = switch (conversations.get(sender)) {
      case (?m) m;
      case null Map.empty<Principal, List.List<Message>>();
    };
    let senderThread = switch (senderConvos.get(recipient)) {
      case (?l) l;
      case null List.empty<Message>();
    };
    senderThread.add(message);
    senderConvos.add(recipient, senderThread);
    let recipientConvos = switch (conversations.get(recipient)) {
      case (?m) m;
      case null Map.empty<Principal, List.List<Message>>();
    };
    let recipientThread = switch (recipientConvos.get(sender)) {
      case (?l) l;
      case null List.empty<Message>();
    };
    recipientThread.add(message);
    recipientConvos.add(sender, recipientThread);
    toPublic(message);
  };

  // Returns the conversation history between `member` and `counterpart`.
  public func getHistory(
    conversations : Map.Map<Principal, ConversationsByMember>,
    member : Principal,
    counterpart : Principal,
  ) : ConversationHistory {
    let messages = switch (conversations.get(member)) {
      case (?m) {
        switch (m.get(counterpart)) {
          case (?l) l.toArray();
          case null [];
        };
      };
      case null [];
    };
    {
      counterpart;
      messages = messages.map(func(m : Message) : PublicMessage = toPublic(m));
    };
  };

  // Lists all conversations of `member` with a preview of the last message.
  public func listConversations(
    conversations : Map.Map<Principal, ConversationsByMember>,
    member : Principal,
  ) : [ConversationPreview] {
    switch (conversations.get(member)) {
      case null [];
      case (?m) {
        m.entries().map<(Principal, List.List<Message>), ConversationPreview>(
          func(counterpart : Principal, thread : List.List<Message>) : ConversationPreview {
            let arr = thread.toArray();
            let last = if (arr.size() == 0) { null } else {
              ?toPublic(arr[arr.size() - 1]);
            };
            {
              counterpart;
              lastMessage = last;
              messageCount = arr.size();
            };
          }
        ).toArray();
      };
    };
  };

  // Converts an internal Message to its public (shared) representation.
  public func toPublic(message : Message) : PublicMessage {
    {
      id = message.id;
      sender = message.sender;
      body = message.body;
      sentAt = message.sentAt;
    };
  };
};
