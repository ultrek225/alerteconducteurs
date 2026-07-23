import Map "mo:core/Map";
import List "mo:core/List";
import Iter "mo:core/Iter";
import Principal "mo:core/Principal";

import OQL "mo:caffeineai-oql";

import TypesMembers "../types/members";
import TypesMessaging "../types/messaging";
import TypesPayments "../types/payments";
import Messaging "../lib/messaging";
import Payments "../lib/payments";

/// Constructeurs d'entités OQL pour l'exposition des données persistées.
///
/// Ce MODULE (pas un mixin) exporte trois fonctions `buildXxxEntity()` qui
/// construisent chacune une `OQL.Entity.Decl` prête à être enregistrée par
/// `include Expose({ entities = [...] })` dans `main.mo`.
///
/// Pourquoi un module plutôt qu'un mixin ? Le pattern `include Expose({...})`
/// imbriqué à l'intérieur d'un autre mixin déclenche un crash `List.map2`
/// dans `build_actor` sous Motoko 1.10.1. La solution est de construire les
/// entités via des fonctions de module pures, puis d'inclure `Expose`
/// directement à la racine de l'actor (voir `main.mo`).
///
/// Trois entités sont exposées :
///
///   - `member`   : itère `membersByPrincipal`. Réservé aux admins
///                  (`#controllerOnly`). Les variants `MemberStatus` sont
///                  sérialisés en `Text`.
///   - `payment`  : itère `paymentsState.payments`. Réservé aux admins
///                  (`#controllerOnly`). Les variants `PaymentMethod` et
///                  `PaymentStatus` sont sérialisés en `Text`.
///   - `message`  : aplatit `conversations` (Map<Principal, Map<Principal,
///                  List<Message>>>) en une ligne par (propriétaire, message).
///                  `#controllerOrScoped` : un admin voit tout, un membre
///                  validé ne voit que ses propres copies (owner = son
///                  principal). Clé primaire composite simulée via `id` +
///                  `owner`.
///
/// Aucune logique business n'est modifiée : les entités ne font que lire
/// l'état existant via des itérateurs en lecture seule.
module {

  // --- Type interne : message aplati pour l'entité `message` ---

  type FlatMessage = {
    id : Nat;
    owner : Principal; // membre propriétaire de cette copie
    sender : Principal;
    recipient : Principal; // l'autre partie
    body : Text;
    sentAt : Int;
  };

  // --- Helpers de sérialisation des variants en Text ---

  func memberStatusToText(s : TypesMembers.MemberStatus) : Text = switch s {
    case (#pending) "pending";
    case (#approved) "approved";
    case (#rejected) "rejected";
    case (#revoked) "revoked";
  };

  func paymentMethodToText(m : TypesPayments.PaymentMethod) : Text = switch m {
    case (#card) "card";
    case (#crypto) "crypto";
  };

  func paymentStatusToText(s : TypesPayments.PaymentStatus) : Text = switch s {
    case (#pending) "pending";
    case (#validated) "validated";
    case (#refused) "refused";
  };

  // --- Itérateurs pour l'entité `message` ---
  // `conversations` est un Map<Principal, Map<Principal, List<Message>>> :
  //   - clé externe  : le membre propriétaire de la copie
  //   - clé interne  : le correspondant
  //   - valeur       : la liste ordonnée des messages
  // On aplatit en une ligne par (owner, message). L'owner est le membre
  // propriétaire de la copie (sender ou recipient selon le côté). Un admin
  // voit tout ; un membre validé ne voit que ses propres copies.

  // Itérateur non-scopé (admin) : toutes les copies de tous les membres.
  func allMessages(conversations : Map.Map<Principal, Messaging.ConversationsByMember>) : Iter.Iter<FlatMessage> {
    let acc = List.empty<FlatMessage>();
    for ((owner : Principal, byCounterpart : Messaging.ConversationsByMember) in conversations.entries()) {
      for ((counterpart : Principal, thread : List.List<TypesMessaging.Message>) in byCounterpart.entries()) {
        for (msg : TypesMessaging.Message in thread.values()) {
          acc.add({
            id = msg.id;
            owner;
            sender = msg.sender;
            recipient = counterpart;
            body = msg.body;
            sentAt = msg.sentAt;
          });
        };
      };
    };
    acc.values();
  };

  // Itérateur scoping : uniquement les copies du membre `subject`.
  func scopedMessages(
    conversations : Map.Map<Principal, Messaging.ConversationsByMember>,
    subject : ?Principal,
  ) : Iter.Iter<FlatMessage> {
    switch subject {
      case null allMessages(conversations);
      case (?p) {
        switch (conversations.get(p)) {
          case null Iter.empty<FlatMessage>();
          case (?byCounterpart) {
            let acc = List.empty<FlatMessage>();
            for ((counterpart : Principal, thread : List.List<TypesMessaging.Message>) in byCounterpart.entries()) {
              for (msg : TypesMessaging.Message in thread.values()) {
                acc.add({
                  id = msg.id;
                  owner = p;
                  sender = msg.sender;
                  recipient = counterpart;
                  body = msg.body;
                  sentAt = msg.sentAt;
                });
              };
            };
            acc.values();
          };
        };
      };
    };
  };

  // --- Constructeurs d'entités ---

  /// Entité `member` (admin only).
  /// Member contient des champs `var` (status, phoneVisible) qui ne sont pas
  /// auto-dérivables par `__record` ; on utilise `manual` + `.payload()`.
  public func buildMemberEntity(
    membersByPrincipal : Map.Map<Principal, TypesMembers.Member>,
  ) : OQL.Entity.Decl {
    OQL.MapEntity.toEntityManual(
      membersByPrincipal,
      "member",
      "Member",
      "principal",
    )
      .payload("principal", func(m : TypesMembers.Member) : Principal = m.principal, OQL.PrincipalValue._toRow)
      .payload("name", func(m : TypesMembers.Member) : Text = m.name, OQL.TextValue._toRow)
      .payload("plate", func(m : TypesMembers.Member) : Text = m.plate, OQL.TextValue._toRow)
      .payload("brand", func(m : TypesMembers.Member) : Text = m.brand, OQL.TextValue._toRow)
      .payload("model", func(m : TypesMembers.Member) : Text = m.model, OQL.TextValue._toRow)
      .payload("phone", func(m : TypesMembers.Member) : Text = m.phone, OQL.TextValue._toRow)
      .payload("email", func(m : TypesMembers.Member) : Text = m.email, OQL.TextValue._toRow)
      .payload("status", func(m : TypesMembers.Member) : Text = memberStatusToText(m.status), OQL.TextValue._toRow)
      .payload("phoneVisible", func(m : TypesMembers.Member) : Bool = m.phoneVisible, OQL.BoolValue._toRow)
      .payload("createdAt", func(m : TypesMembers.Member) : Int = m.createdAt, OQL.IntValue._toRow)
      .domain("status", [#text("pending"), #text("approved"), #text("rejected"), #text("revoked")])
      .controllerOnly()
      .build();
  };

  /// Entité `payment` (admin only).
  /// Payment est un record immutable mais ses champs `method` et `status`
  /// sont des variants sans instance `_toRow` ; on utilise `manual`.
  public func buildPaymentEntity(
    paymentsState : Payments.PaymentsState,
  ) : OQL.Entity.Decl {
    OQL.MapEntity.toEntityManual(
      paymentsState.payments,
      "payment",
      "Payment",
      "id",
    )
      .payload("id", func(p : TypesPayments.Payment) : Nat = p.id, OQL.NatValue._toRow)
      .payload("userPrincipal", func(p : TypesPayments.Payment) : Text = p.userPrincipal, OQL.TextValue._toRow)
      .payload("method", func(p : TypesPayments.Payment) : Text = paymentMethodToText(p.method), OQL.TextValue._toRow)
      .payload("status", func(p : TypesPayments.Payment) : Text = paymentStatusToText(p.status), OQL.TextValue._toRow)
      .payload("createdAt", func(p : TypesPayments.Payment) : Int = p.createdAt, OQL.IntValue._toRow)
      .payload("validatedAt", func(p : TypesPayments.Payment) : ?Int = p.validatedAt, func(v : ?Int) : OQL.Value = switch v {
        case null #null_;
        case (?i) #int(i);
      })
      .domain("method", [#text("card"), #text("crypto")])
      .domain("status", [#text("pending"), #text("validated"), #text("refused")])
      .controllerOnly()
      .build();
  };

  /// Entité `message` (controllerOrScoped, owner = membre propriétaire).
  public func buildMessageEntity(
    conversations : Map.Map<Principal, Messaging.ConversationsByMember>,
  ) : OQL.Entity.Decl {
    OQL.Entity.newScoped(
      "message",
      func(subject : ?Principal) : Iter.Iter<FlatMessage> = scopedMessages(conversations, subject),
      "Message",
      "id",
      func(_self : FlatMessage) : OQL.Entity.Row = [],
    )
      .payload("id", func(m : FlatMessage) : Nat = m.id, OQL.NatValue._toRow)
      .payload("owner", func(m : FlatMessage) : Principal = m.owner, OQL.PrincipalValue._toRow)
      .payload("sender", func(m : FlatMessage) : Principal = m.sender, OQL.PrincipalValue._toRow)
      .payload("recipient", func(m : FlatMessage) : Principal = m.recipient, OQL.PrincipalValue._toRow)
      .payload("body", func(m : FlatMessage) : Text = m.body, OQL.TextValue._toRow)
      .payload("sentAt", func(m : FlatMessage) : Int = m.sentAt, OQL.IntValue._toRow)
      .ownedBy("owner")
      .controllerOrScoped()
      .build();
  };

};
