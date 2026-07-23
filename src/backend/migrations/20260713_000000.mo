import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";
import UserApproval "mo:caffeineai-user-approval/approval";

/// Migration : ajout du champ `phoneVisible` (Bool) sur les membres existants.
///
/// L'ancien Member n'avait pas de champ phoneVisible. Cette migration
/// parcourt membersByPrincipal et initialise phoneVisible = false pour
/// chaque membre déjà inscrit. Les autres champs stables sont repris
/// tels quels.
module {
  // --- Ancien état (précédent NewActor de 20260706_132910.mo) ---
  public type OldMember = {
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

  public type OldMessage = {
    id : Nat;
    sender : Principal;
    body : Text;
    sentAt : Int;
  };

  public type OldConversationsByMember = Map.Map<Principal, List.List<OldMessage>>;

  public type OldMessagingState = {
    var nextMessageId : Nat;
  };

  public type OldPayment = {
    id : Nat;
    userPrincipal : Text;
    method : { #card; #crypto };
    status : { #pending; #validated; #refused };
    createdAt : Int;
    validatedAt : ?Int;
  };

  public type OldStripeConfiguration = {
    secretKey : Text;
    allowedCountries : [Text];
  };

  public type OldCryptoInstructions = {
    walletAddress : Text;
    network : Text;
    note : Text;
  };

  public type OldPaymentsState = {
    var nextId : Nat;
    var payments : Map.Map<Nat, OldPayment>;
    var byUser : Map.Map<Principal, Nat>;
    var stripeConfig : ?OldStripeConfiguration;
    var cryptoInstructions : ?OldCryptoInstructions;
  };

  public type OldActor = {
    accessControlState : AccessControl.AccessControlState;
    approvalState : UserApproval.UserApprovalState;
    membersByPrincipal : Map.Map<Principal, OldMember>;
    membersByPlate : Map.Map<Text, Principal>;
    messagingState : OldMessagingState;
    conversations : Map.Map<Principal, OldConversationsByMember>;
    paymentsState : OldPaymentsState;
  };

  // --- Nouvel état (ajout de phoneVisible sur Member) ---
  public type NewMember = {
    principal : Principal;
    name : Text;
    plate : Text;
    brand : Text;
    model : Text;
    phone : Text;
    email : Text;
    var status : { #pending; #approved; #rejected; #revoked };
    var phoneVisible : Bool;
    createdAt : Int;
  };

  public type NewMessage = OldMessage;

  public type NewConversationsByMember = Map.Map<Principal, List.List<NewMessage>>;

  public type NewMessagingState = OldMessagingState;

  public type NewPayment = OldPayment;

  public type NewStripeConfiguration = OldStripeConfiguration;

  public type NewCryptoInstructions = OldCryptoInstructions;

  public type NewPaymentsState = {
    var nextId : Nat;
    var payments : Map.Map<Nat, NewPayment>;
    var byUser : Map.Map<Principal, Nat>;
    var stripeConfig : ?NewStripeConfiguration;
    var cryptoInstructions : ?NewCryptoInstructions;
  };

  public type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    approvalState : UserApproval.UserApprovalState;
    membersByPrincipal : Map.Map<Principal, NewMember>;
    membersByPlate : Map.Map<Text, Principal>;
    messagingState : NewMessagingState;
    conversations : Map.Map<Principal, NewConversationsByMember>;
    paymentsState : NewPaymentsState;
  };

  public func migration(old : OldActor) : NewActor {
    let newMembers = old.membersByPrincipal.map<Principal, OldMember, NewMember>(
      func(_key, m) {
        {
          principal = m.principal;
          name = m.name;
          plate = m.plate;
          brand = m.brand;
          model = m.model;
          phone = m.phone;
          email = m.email;
          var status = m.status;
          var phoneVisible = false;
          createdAt = m.createdAt;
        };
      },
    );
    {
      accessControlState = old.accessControlState;
      approvalState = old.approvalState;
      membersByPrincipal = newMembers;
      membersByPlate = old.membersByPlate;
      messagingState = old.messagingState;
      conversations = old.conversations;
      paymentsState = old.paymentsState;
    };
  };
};
