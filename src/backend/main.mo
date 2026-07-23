import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";

import MixinViews "mo:caffeineai-data-viewer/MixinViews";
import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import UserApproval "mo:caffeineai-user-approval/approval";
import OutCall "mo:caffeineai-http-outcalls/outcall";
import Stripe "mo:caffeineai-stripe/stripe";
import Expose "mo:caffeineai-oql/Expose";

import TypesMembers "types/members";
import TypesPayments "types/payments";

import Messaging "lib/messaging";
import Payments "lib/payments";

import MembersApi "mixins/members-api";
import MessagingApi "mixins/messaging-api";
import PaymentsApi "mixins/payments-api";
import OqlApi "mixins/oql-api";

/// Composition root du canister.
///
/// Aucune logique métier ici : les champs stables sont déclarés avec leur type
/// uniquement (les valeurs initiales proviennent de la chaîne de migrations).
/// Les mixins reçoivent les tranches d'état dont ils ont besoin et exposent
/// l'API publique.
actor {
  // --- État stable (types uniquement, pas d'initialiseur inline) ---
  let accessControlState : AccessControl.AccessControlState;
  let approvalState : UserApproval.UserApprovalState;
  let membersByPrincipal : Map.Map<Principal, TypesMembers.Member>;
  let membersByPlate : Map.Map<Text, Principal>;
  let messagingState : Messaging.MessagingState;
  let conversations : Map.Map<Principal, Messaging.ConversationsByMember>;
  let paymentsState : Payments.PaymentsState;

  // --- Mixins pré-installés ---
  include MixinViews();
  include MixinAuthorization(accessControlState, null);

  // --- Prédicat : membre validé ET non révoqué ---
  // Un membre est "validé" si son statut est #approved dans membersByPrincipal.
  // Les admins sont toujours autorisés via AccessControl.isAdmin dans les mixins.
  func isValidatedMember(p : Principal) : Bool {
    switch (membersByPrincipal.get(p)) {
      case null false;
      case (?m) m.status == #approved;
    };
  };

  // --- Mixins du domaine ---
  include MembersApi(
    accessControlState,
    approvalState,
    membersByPrincipal,
    membersByPlate,
  );
  include MessagingApi(
    accessControlState,
    messagingState,
    conversations,
    isValidatedMember,
  );
  include PaymentsApi(
    accessControlState,
    paymentsState,
  );
  // --- Exposition OQL ---
  // `Expose` est un mixin qui doit être inclus directement à la racine de
  // l'actor (pas imbriqué dans un autre mixin — cela provoque un crash
  // `List.map2` dans `build_actor` sous Motoko 1.10.1). Les entités sont
  // construites par les fonctions du module `OqlApi`.
  include Expose({
    entities = [
      OqlApi.buildMemberEntity(membersByPrincipal),
      OqlApi.buildPaymentEntity(paymentsState),
      OqlApi.buildMessageEntity(conversations),
    ];
  });

  // --- Fonctions Stripe / HTTP outcall ---
  // Le linter Caffeine exige que ces 5 fonctions soient déclarées directement
  // dans l'actor (pas via un mixin) car elles impliquent des appels inter-canister
  // et HTTP outcall. Elles délèguent la logique métier à Payments (lib/payments.mo)
  // et à l'extension stripe.

  /// Indique si Stripe a été configuré par un admin.
  public query func isStripeConfigured() : async Bool {
    Payments.getStripeConfiguration(paymentsState) != null;
  };

  /// Admin uniquement : configure Stripe (clé secrète + pays autorisés).
  public shared ({ caller }) func setStripeConfiguration(config : TypesPayments.StripeConfiguration) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can configure Stripe");
    };
    Payments.setStripeConfiguration(paymentsState, config);
  };

  /// Initie une session de paiement Stripe pour le chemin carte. Délègue à
  /// l'extension stripe. L'enregistrement de paiement (method = #card,
  /// status = #pending) est créé à l'ouverture de la session.
  public shared ({ caller }) func createCheckoutSession(
    items : [Stripe.ShoppingItem],
    successUrl : Text,
    cancelUrl : Text,
  ) : async Text {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized: anonymous principal");
    };
    // Crée l'enregistrement de paiement en attente pour ce membre.
    ignore Payments.newPayment(paymentsState, caller, #card, Time.now());
    let config = switch (Payments.getStripeConfiguration(paymentsState)) {
      case null Runtime.trap("Stripe is not configured");
      case (?c) c;
    };
    await Stripe.createCheckoutSession(config, caller, items, successUrl, cancelUrl, transform);
  };

  /// Vérifie le statut de la session Stripe (utilisé par les pages succès/échec).
  public func getStripeSessionStatus(sessionId : Text) : async Stripe.StripeSessionStatus {
    let config = switch (Payments.getStripeConfiguration(paymentsState)) {
      case null Runtime.trap("Stripe is not configured");
      case (?c) c;
    };
    await Stripe.getSessionStatus(config, sessionId, transform);
  };

  /// Transformation HTTP outcall requise par l'extension stripe.
  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };
};
