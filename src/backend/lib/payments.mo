import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Principal "mo:core/Principal";
import Types "../types/payments";

module {
  public type Payment = Types.Payment;
  public type PaymentMethod = Types.PaymentMethod;
  public type PaymentStatus = Types.PaymentStatus;
  public type StripeConfiguration = Types.StripeConfiguration;
  public type CryptoInstructions = Types.CryptoInstructions;

  /// State slice passed to the payments domain logic.
  public type PaymentsState = {
    var nextId : Nat;
    var payments : Map.Map<Nat, Payment>;
    var byUser : Map.Map<Principal, Nat>;
    var stripeConfig : ?StripeConfiguration;
    var cryptoInstructions : ?CryptoInstructions;
  };

  public func newPayment(
    state : PaymentsState,
    userPrincipal : Principal,
    method : PaymentMethod,
    createdAt : Int,
  ) : Payment {
    // If the user already has a payment record, replace it (one membership per user).
    switch (state.byUser.get(userPrincipal)) {
      case (?existingId) {
        switch (state.payments.get(existingId)) {
          case (?existing) {
            let updated : Payment = {
              existing with
              method;
              status = #pending;
              validatedAt = null;
            };
            state.payments.add(existingId, updated);
            return updated;
          };
          case null {};
        };
      };
      case null {};
    };
    let id = state.nextId;
    state.nextId := id + 1;
    let payment : Payment = {
      id;
      userPrincipal = userPrincipal.toText();
      method;
      status = #pending;
      createdAt;
      validatedAt = null;
    };
    state.payments.add(id, payment);
    state.byUser.add(userPrincipal, id);
    payment;
  };

  public func getPayment(state : PaymentsState, id : Nat) : ?Payment {
    state.payments.get(id);
  };

  public func getPaymentByUser(state : PaymentsState, userPrincipal : Principal) : ?Payment {
    switch (state.byUser.get(userPrincipal)) {
      case (?id) state.payments.get(id);
      case null null;
    };
  };

  public func listPaymentsByUser(state : PaymentsState, userPrincipal : Principal) : [Payment] {
    switch (state.byUser.get(userPrincipal)) {
      case (?id) {
        switch (state.payments.get(id)) {
          case (?p) [p];
          case null [];
        };
      };
      case null [];
    };
  };

  public func listPendingPayments(state : PaymentsState) : [Payment] {
    state.payments.values().filter(func(p : Payment) : Bool { p.status == #pending }).toArray();
  };

  /// Liste tous les paiements, tous statuts confondus (#pending, #validated,
  /// #refused). Réservé à l'admin — permet le joint avec la liste des membres
  /// pour le tableau de bord et l'export CSV.
  public func listAllPayments(state : PaymentsState) : [Payment] {
    state.payments.values().toArray();
  };

  public func validatePayment(state : PaymentsState, id : Nat, validatedAt : Int) : ?Payment {
    switch (state.payments.get(id)) {
      case null null;
      case (?p) {
        let updated : Payment = { p with status = #validated; validatedAt = ?validatedAt };
        state.payments.add(id, updated);
        ?updated;
      };
    };
  };

  public func refusePayment(state : PaymentsState, id : Nat, validatedAt : Int) : ?Payment {
    switch (state.payments.get(id)) {
      case null null;
      case (?p) {
        let updated : Payment = { p with status = #refused; validatedAt = ?validatedAt };
        state.payments.add(id, updated);
        ?updated;
      };
    };
  };

  public func setStripeConfiguration(state : PaymentsState, config : StripeConfiguration) : () {
    state.stripeConfig := ?config;
  };

  public func getStripeConfiguration(state : PaymentsState) : ?StripeConfiguration {
    state.stripeConfig;
  };

  public func setCryptoInstructions(state : PaymentsState, instructions : CryptoInstructions) : () {
    state.cryptoInstructions := ?instructions;
  };

  public func getCryptoInstructions(state : PaymentsState) : ?CryptoInstructions {
    state.cryptoInstructions;
  };
};
