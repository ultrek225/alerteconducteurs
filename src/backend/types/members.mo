module {
  /// Statut d'un compte membre.
  /// - #pending  : inscription en attente de validation admin
  /// - #approved : membre validé, accès aux coordonnées et à la messagerie
  /// - #rejected : inscription refusée par l'admin
  /// - #revoked  : membre précédemment validé, accès retiré par l'admin
  public type MemberStatus = {
    #pending;
    #approved;
    #rejected;
    #revoked;
  };

  /// Identifiant public d'un membre, dérivé de son Principal de manière
  /// stable et non devinable. Permet d'exposer un profil public sans
  /// révéler le Principal sous-jacent.
  public type PublicMemberId = Text;

  /// Informations d'inscription d'un membre.
  /// Une seule plaque d'immatriculation par membre (unicité gérée dans lib/members.mo).
  public type Member = {
    principal : Principal;
    /// Nom affiché ou pseudonyme (optionnel à l'inscription).
    name : Text;
    /// Plaque d'immatriculation unique (obligatoire).
    plate : Text;
    /// Marque du véhicule.
    brand : Text;
    /// Modèle du véhicule.
    model : Text;
    /// Numéro de téléphone de contact.
    phone : Text;
    /// Email de contact.
    email : Text;
    /// Statut courant du compte.
    var status : MemberStatus;
    /// Opt-in : si true, le téléphone est visible sur le profil public
    /// et via findMemberByPlate pour les usagers validés.
    var phoneVisible : Bool;
    /// Horodatage (ns) de l'inscription.
    createdAt : Int;
  };

  /// Vue publique d'un membre renvoyée aux autres membres validés.
  /// Contient les coordonnées visibles uniquement entre membres validés.
  /// `phoneVisible` indique au frontend l'état de l'opt-in téléphone.
  public type MemberPublic = {
    principal : Principal;
    name : Text;
    plate : Text;
    brand : Text;
    model : Text;
    phone : Text;
    email : Text;
    status : MemberStatus;
    phoneVisible : Bool;
  };

  /// Vue limitée d'un membre (sans coordonnées personnelles).
  /// Utilisée pour les membres non validés ou pour les listes admin.
  public type MemberSummary = {
    principal : Principal;
    name : Text;
    plate : Text;
    status : MemberStatus;
    createdAt : Int;
  };

  /// Profil public d'un membre, accessible sans authentification via
  /// getPublicProfile(memberId). Ne contient aucune coordonnée privée :
  /// le téléphone n'est inclus (optionnel) que si phoneVisible est true.
  public type PublicProfile = {
    name : Text;
    plate : Text;
    brand : Text;
    model : Text;
    /// Téléphone de contact pour urgence — présent uniquement si le
    /// propriétaire a activé l'opt-in phoneVisible.
    phone : ?Text;
  };
};
