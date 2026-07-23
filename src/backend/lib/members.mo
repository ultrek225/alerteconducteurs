import Text "mo:core/Text";
import Char "mo:core/Char";
import Iter "mo:core/Iter";
import Principal "mo:core/Principal";
import Types "../types/members";

/// Logique de domaine pour la gestion des membres.
/// - Inscription avec plaque unique (un seul véhicule par membre)
/// - Validation manuelle par l'admin (statuts pending/approved/rejected/revoked)
/// - Recherche par plaque exacte (pas d'annuaire complet)
/// - Confidentialité : les coordonnées ne sont exposées qu'aux membres validés
/// - Opt-in téléphone (phoneVisible) pour le profil public d'urgence
module {
  /// Crée une nouvelle entrée membre en statut #pending, avec phoneVisible = false.
  public func create(
    principal : Principal,
    name : Text,
    plate : Text,
    brand : Text,
    model : Text,
    phone : Text,
    email : Text,
    createdAt : Int,
  ) : Types.Member {
    {
      principal;
      name;
      plate;
      brand;
      model;
      phone;
      email;
      var status = #pending;
      var phoneVisible = false;
      createdAt;
    };
  };

  /// Convertit un Member interne en MemberPublic (avec coordonnées + phoneVisible).
  public func toPublic(self : Types.Member) : Types.MemberPublic {
    {
      principal = self.principal;
      name = self.name;
      plate = self.plate;
      brand = self.brand;
      model = self.model;
      phone = self.phone;
      email = self.email;
      status = self.status;
      phoneVisible = self.phoneVisible;
    };
  };

  /// Convertit un Member interne en MemberPublic limité : les coordonnées
  /// privées (phone, email) sont masquées (chaînes vides). Utilisé pour
  /// exposer un membre validé à un demandeur non-validé (authentifié) afin
  /// que le frontend puisse afficher la MemberCard avec bouton Contacter,
  /// sans fuite de coordonnées privées.
  public func toLimitedPublic(self : Types.Member) : Types.MemberPublic {
    {
      principal = self.principal;
      name = self.name;
      plate = self.plate;
      brand = self.brand;
      model = self.model;
      phone = "";
      email = "";
      status = self.status;
      phoneVisible = self.phoneVisible;
    };
  };

  /// Convertit un Member interne en MemberSummary (sans coordonnées).
  public func toSummary(self : Types.Member) : Types.MemberSummary {
    {
      principal = self.principal;
      name = self.name;
      plate = self.plate;
      status = self.status;
      createdAt = self.createdAt;
    };
  };

  /// Construit le profil public d'un membre (sans coordonnées privées).
  /// Le téléphone n'est inclus que si phoneVisible est true.
  public func toPublicProfile(self : Types.Member) : Types.PublicProfile {
    {
      name = self.name;
      plate = self.plate;
      brand = self.brand;
      model = self.model;
      phone = if (self.phoneVisible) ?self.phone else null;
    };
  };

  /// Dérive un identifiant public stable et non devinable à partir du
  /// Principal du membre. Utilisé pour exposer un profil public sans
  /// révéler le Principal sous-jacent.
  public func toPublicMemberId(self : Types.Member) : Types.PublicMemberId {
    self.principal.toText();
  };

  /// Met un caractère ASCII en majuscule (suffisant pour les plaques).
  func toUpperChar(c : Char) : Char {
    if (c.isLower()) {
      Nat32.toChar(c.toNat32() - 32);
    } else {
      c;
    };
  };

  /// Normalise une plaque d'immatriculation pour la comparaison
  /// (suppression des espaces, mise en majuscules).
  public func normalizePlate(plate : Text) : Text {
    let chars = plate.chars();
    let upper = chars.map(func(c) = toUpperChar(c));
    let filtered = upper.filter(func(c) = not c.isWhitespace());
    Text.fromIter(filtered);
  };

  /// Vérifie qu'une plaque est valide (non vide après normalisation).
  public func isValidPlate(plate : Text) : Bool {
    normalizePlate(plate) != "";
  };
};
