import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";
import UserApproval "mo:caffeineai-user-approval/approval";

/// Migration initiale : introduit l'état stable du canister pour la première
/// fois. OldActor est vide (aucun état précédent).
module {
  // Aucun état précédent : première installation.
  public type OldActor = {};

  // État stable du nouveau canister. Les types sont inlinés (uniquement des
  // imports mo:core/... autorisés dans les migrations).
  public type Member = {
    principal : Principal;
    name : Text;
    plate : Text;
    brand : Text;
    model : Text;
    phone : Text;
    email : Text;
    var status : { #pending; #approved; #rejected; #revoked };
    createdAt : Int;
  };

  public type Message = {
    id : Nat;
    sender : Principal;
    body : Text;
    sentAt : Int;
  };

  public type ConversationsByMember = Map.Map<Principal, List.List<Message>>;

  public type MessagingState = {
    var nextMessageId : Nat;
  };

  public type Payment = {
    id : Nat;
    userPrincipal : Text;
    method : { #card; #crypto };
    status : { #pending; #validated; #refused };
    createdAt : Int;
    validatedAt : ?Int;
  };

  public type StripeConfiguration = {
    secretKey : Text;
    allowedCountries : [Text];
  };

  public type CryptoInstructions = {
    walletAddress : Text;
    network : Text;
    note : Text;
  };

  public type PaymentsState = {
    var nextId : Nat;
    var payments : Map.Map<Nat, Payment>;
    var byUser : Map.Map<Principal, Nat>;
    var stripeConfig : ?StripeConfiguration;
    var cryptoInstructions : ?CryptoInstructions;
  };

  public type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    approvalState : UserApproval.UserApprovalState;
    membersByPrincipal : Map.Map<Principal, Member>;
    membersByPlate : Map.Map<Text, Principal>;
    messagingState : MessagingState;
    conversations : Map.Map<Principal, ConversationsByMember>;
    paymentsState : PaymentsState;
  };

  public func migration(_old : OldActor) : NewActor {
    {
      accessControlState = AccessControl.initState();
      approvalState = UserApproval.initState(AccessControl.initState());
      membersByPrincipal = Map.empty();
      membersByPlate = Map.empty();
      messagingState = { var nextMessageId = 0 };
      conversations = Map.empty();
      paymentsState = {
        var nextId = 0;
        var payments = Map.empty();
        var byUser = Map.empty();
        var stripeConfig = null;
        var cryptoInstructions = null;
      };
    };
  };
};
