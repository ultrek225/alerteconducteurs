module {
  /// Means of payment chosen by the user.
  public type PaymentMethod = {
    #card;
    #crypto;
  };

  /// Status of a payment record. The account stays pending until the admin
  /// manually validates or refuses it.
  public type PaymentStatus = {
    #pending;
    #validated;
    #refused;
  };

  /// Public (shared) view of a payment record. No payment reference is stored
  /// in the app — the admin only sees the chosen method and validates by hand.
  public type Payment = {
    id : Nat;
    userPrincipal : Text;
    method : PaymentMethod;
    status : PaymentStatus;
    createdAt : Int;
    validatedAt : ?Int;
  };

  /// Stripe configuration managed by the admin.
  public type StripeConfiguration = {
    secretKey : Text;
    allowedCountries : [Text];
  };

  /// Crypto wallet instructions displayed to the user. No automation.
  public type CryptoInstructions = {
    walletAddress : Text;
    network : Text;
    note : Text;
  };
};
