import Runtime "mo:core/Runtime";
import Time "mo:core/Time";
import AccessControl "mo:caffeineai-authorization/access-control";
import PaymentsLib "../lib/payments";
import Types "../types/payments";

/// API publique du domaine paiements.
///
/// Deux chemins de paiement sont exposés :
///   - Carte via Stripe (traité in-app via l'extension stripe).
///   - Crypto (instructions uniquement — pas d'automatisation ; l'admin valide
///     manuellement).
///
/// Dans les deux cas, le compte reste en attente jusqu'à validation ou refus
/// manuel par l'admin. L'admin voit la méthode choisie mais aucune référence
/// de paiement n'est stockée dans l'app.
///
/// État injecté depuis main.mo :
///   - accessControlState : RBAC partagé (pour les gardes admin)
///   - state              : tranche d'état du domaine paiements
mixin (
  accessControlState : AccessControl.AccessControlState,
  state : PaymentsLib.PaymentsState,
) {

  /// Admin uniquement : définit les instructions du wallet crypto affichées aux
  /// utilisateurs.
  public shared ({ caller }) func setCryptoInstructions(instructions : Types.CryptoInstructions) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can set crypto instructions");
    };
    PaymentsLib.setCryptoInstructions(state, instructions);
  };

  /// Retourne les instructions du wallet crypto à afficher à l'utilisateur.
  /// Utilisé sur la page de paiement pour que l'utilisateur sache où envoyer le
  /// virement hors-app.
  public query func getCryptoInstructions() : async ?Types.CryptoInstructions {
    PaymentsLib.getCryptoInstructions(state);
  };

  /// Enregistre que l'utilisateur a choisi le chemin crypto. Crée un paiement
  /// en attente avec method = #crypto. Le compte reste en attente jusqu'à
  /// validation manuelle par l'admin.
  public shared ({ caller }) func declareCryptoPayment() : async Types.Payment {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized: anonymous principal");
    };
    PaymentsLib.newPayment(state, caller, #crypto, Time.now());
  };

  /// Enregistre que l'utilisateur a choisi le chemin carte via le Payment Link
  /// Stripe externe (https://buy.stripe.com/8x228r85saXy0YXbCF83C03). Crée un
  /// paiement en attente avec method = #card pour traçabilité admin. Le frontend
  /// appelle cette fonction juste avant de rediriger l'utilisateur vers le
  /// Payment Link. Aucune clé secrète Stripe n'est utilisée ici — le montant est
  /// géré côté Stripe. Le compte reste en attente jusqu'à validation manuelle
  /// par l'admin.
  public shared ({ caller }) func declareCardPayment() : async Types.Payment {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized: anonymous principal");
    };
    PaymentsLib.newPayment(state, caller, #card, Time.now());
  };

  /// Initie une session de paiement Stripe pour le chemin carte. Délègue à
  /// l'extension stripe. L'enregistrement de paiement (method = #card,
  /// status = #pending) est créé à l'ouverture de la session.
  /// NOTE : createCheckoutSession, getStripeSessionStatus, transform,
  /// isStripeConfigured et setStripeConfiguration sont déclarés directement
  /// dans main.mo car le linter Caffeine exige que ces fonctions Stripe/HTTP
  /// outcall soient déclarées au niveau de l'actor.

  /// Retourne l'enregistrement de paiement de l'utilisateur appelant (le sien).
  public shared ({ caller }) func getMyPayment() : async ?Types.Payment {
    PaymentsLib.getPaymentByUser(state, caller);
  };

  /// Admin uniquement : liste tous les paiements en attente pour que l'admin
  /// puisse les valider ou les refuser. Affiche la méthode choisie (#card ou
  /// #crypto).
  public shared ({ caller }) func listPendingPayments() : async [Types.Payment] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can list pending payments");
    };
    PaymentsLib.listPendingPayments(state);
  };

  /// Admin uniquement : liste tous les paiements, tous statuts confondus
  /// (#pending, #validated, #refused). Permet le joint avec la liste des
  /// membres pour le tableau de bord admin et l'export CSV (statut de paiement
  /// détaillé par membre).
  public shared ({ caller }) func listAllPayments() : async [Types.Payment] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can list all payments");
    };
    PaymentsLib.listAllPayments(state);
  };

  /// Admin uniquement : valide manuellement un paiement en attente.
  public shared ({ caller }) func validatePayment(paymentId : Nat) : async ?Types.Payment {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can validate payments");
    };
    PaymentsLib.validatePayment(state, paymentId, Time.now());
  };

  /// Admin uniquement : refuse manuellement un paiement en attente.
  public shared ({ caller }) func refusePayment(paymentId : Nat) : async ?Types.Payment {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can refuse payments");
    };
    PaymentsLib.refusePayment(state, paymentId, Time.now());
  };
};
