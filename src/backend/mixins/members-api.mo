import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Option "mo:core/Option";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";
import AccessControl "mo:caffeineai-authorization/access-control";
import UserApproval "mo:caffeineai-user-approval/approval";
import Types "../types/members";
import Members "../lib/members";

/// API publique du domaine members.
///
/// État injecté :
/// - accessControlState : RBAC (rôles admin/user/guest)
/// - approvalState      : flux de validation manuelle admin
/// - membersByPrincipal : index Principal -> Member
/// - membersByPlate     : index plaque normalisée -> Principal (unicité)
///
/// Règles de confidentialité :
/// - Un membre non validé (authentifié) peut trouver un membre validé par
///   plaque, mais ne voit aucune coordonnée privée (phone/email masqués) ;
///   seul le nom, plaque, marque, modèle, statut et phoneVisible sont exposés
///   pour permettre le bouton Contacter (messagerie).
/// - Un membre validé ou admin voit les coordonnées complètes d'un membre
///   validé (le téléphone reste masqué si phoneVisible est false).
/// - Un demandeur anonyme ne reçoit aucun résultat (pas de fuite).
/// - Le téléphone n'est exposé (profil public, findMemberByPlate) que si
///   le propriétaire a activé l'opt-in phoneVisible.
/// - Aucun annuaire complet n'est exposé.
mixin (
  accessControlState : AccessControl.AccessControlState,
  approvalState : UserApproval.UserApprovalState,
  membersByPrincipal : Map.Map<Principal, Types.Member>,
  membersByPlate : Map.Map<Text, Principal>,
) {
  /// Inscription d'un nouveau membre.
  /// Le compte est créé en statut #pending ; l'admin validera ensuite.
  /// Échec si la plaque est déjà utilisée ou invalide.
  public shared ({ caller }) func registerMember(
    name : Text,
    plate : Text,
    brand : Text,
    model : Text,
    phone : Text,
    email : Text,
  ) : async () {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized: anonymous principal");
    };
    if (not Members.isValidPlate(plate)) {
      Runtime.trap("Invalid plate");
    };
    let normalized = Members.normalizePlate(plate);
    if (Option.isSome(membersByPlate.get(normalized))) {
      Runtime.trap("Plate already registered");
    };
    if (Option.isSome(membersByPrincipal.get(caller))) {
      Runtime.trap("Member already registered");
    };
    let member = Members.create(caller, name, normalized, brand, model, phone, email, Time.now());
    membersByPrincipal.add(caller, member);
    membersByPlate.add(normalized, caller);
    UserApproval.requestApproval(approvalState, caller);
  };

  /// Renvoie le profil du membre connecté (toutes ses propres infos,
  /// quel que soit son statut) — pour l'écran "Mon compte".
  public query ({ caller }) func getMyMember() : async ?Types.MemberPublic {
    switch (membersByPrincipal.get(caller)) {
      case null null;
      case (?m) ?m.toPublic();
    };
  };

  /// Renvoie le statut du compte du membre connecté.
  public query ({ caller }) func getMyMemberStatus() : async ?Types.MemberStatus {
    switch (membersByPrincipal.get(caller)) {
      case null null;
      case (?m) ?m.status;
    };
  };

  /// Recherche par plaque d'immatriculation exacte.
  /// Ne renvoie un résultat que si la plaque correspond à un membre
  /// inscrit ET validé (#approved). Sinon renvoie null (aucune fuite).
  ///
  /// Règles de visibilité (le propriétaire est #approved) :
  ///   - demandeur admin ou membre validé (#approved) → MemberPublic complet
  ///     (le téléphone est masqué si phoneVisible est false côté propriétaire).
  ///   - demandeur authentifié non-validé → MemberPublic limité
  ///     (phone="" et email="") : name/plate/brand/model/status/phoneVisible
  ///     restent visibles pour que le frontend affiche la MemberCard avec
  ///     bouton Contacter (messagerie). Le téléphone reste masqué.
  ///   - demandeur anonyme → null (pas de fuite).
  public query ({ caller }) func findMemberByPlate(plate : Text) : async ?Types.MemberPublic {
    let normalized = Members.normalizePlate(plate);
    let owner = switch (membersByPlate.get(normalized)) {
      case null return null;
      case (?p) p;
    };
    let member = switch (membersByPrincipal.get(owner)) {
      case null return null;
      case (?m) m;
    };
    if (member.status != #approved) {
      return null;
    };
    // Demandeur anonyme : pas de fuite.
    if (caller.isAnonymous()) {
      return null;
    };
    let isAdmin = AccessControl.isAdmin(accessControlState, caller);
    let callerApproved = switch (membersByPrincipal.get(caller)) {
      case null false;
      case (?m) m.status == #approved;
    };
    if (isAdmin or callerApproved) {
      // Demandeur admin ou validé : MemberPublic complet.
      // Le téléphone est masqué si l'opt-in phoneVisible est false.
      let publicView = member.toPublic();
      if (not member.phoneVisible) {
        ?{ publicView with phone = "" };
      } else {
        ?publicView;
      };
    } else {
      // Demandeur authentifié non-validé : MemberPublic limité
      // (coordonnées privées masquées) pour permettre le bouton Contacter.
      ?member.toLimitedPublic();
    };
  };

  /// Liste des inscriptions en attente de validation (admin uniquement).
  /// Renvoie des MemberSummary (sans coordonnées personnelles).
  public query ({ caller }) func listPendingMembers() : async [Types.MemberSummary] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: admin only");
    };
    let pending = membersByPrincipal.values().filter(
      func(m) = m.status == #pending,
    );
    let summaries = pending.map(
      func(m) = m.toSummary(),
    );
    summaries.toArray();
  };

  /// Liste tous les membres (admin uniquement), en résumé sans coordonnées.
  public query ({ caller }) func listAllMembers() : async [Types.MemberSummary] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: admin only");
    };
    let summaries = membersByPrincipal.values().map(
      func(m) = m.toSummary(),
    );
    summaries.toArray();
  };

  /// Valide un membre en attente (admin uniquement).
  /// Le membre passe en #approved et obtient l'accès aux coordonnées et à la messagerie.
  public shared ({ caller }) func approveMember(user : Principal) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: admin only");
    };
    switch (membersByPrincipal.get(user)) {
      case null Runtime.trap("Member not found");
      case (?m) m.status := #approved;
    };
  };

  /// Refuse une inscription en attente (admin uniquement).
  /// Le membre passe en #rejected.
  public shared ({ caller }) func rejectMember(user : Principal) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: admin only");
    };
    switch (membersByPrincipal.get(user)) {
      case null Runtime.trap("Member not found");
      case (?m) m.status := #rejected;
    };
  };

  /// Révoque un membre déjà validé (admin uniquement).
  /// Le membre passe en #revoked et perd l'accès aux données et à la messagerie.
  public shared ({ caller }) func revokeMember(user : Principal) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: admin only");
    };
    switch (membersByPrincipal.get(user)) {
      case null Runtime.trap("Member not found");
      case (?m) m.status := #revoked;
    };
  };

  /// Active ou désactive la visibilité du téléphone sur le profil public
  /// et via findMemberByPlate. Réservé au membre propriétaire du profil.
  /// Aucun effet sur les autres champs du compte.
  public shared ({ caller }) func setPhoneVisibility(visible : Bool) : async () {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized: anonymous principal");
    };
    switch (membersByPrincipal.get(caller)) {
      case null Runtime.trap("Member not found");
      case (?m) m.phoneVisible := visible;
    };
  };

  /// Renvoie le profil public d'un membre à partir de son identifiant
  /// public (dérivé du Principal, stable et non devinable).
  /// Aucune authentification requise : accessible à tout usager (y compris
  /// non inscrit) pour le traitement d'urgence. Le téléphone n'est inclus
  /// que si le propriétaire a activé phoneVisible.
  /// Renvoie null si l'identifiant ne correspond à aucun membre.
  public query func getPublicProfile(memberId : Types.PublicMemberId) : async ?Types.PublicProfile {
    let p = try {
      Principal.fromText(memberId);
    } catch _ {
      return null;
    };
    switch (membersByPrincipal.get(p)) {
      case null null;
      case (?m) {
        if (m.status != #approved) {
          null;
        } else {
          ?m.toPublicProfile();
        };
      };
    };
  };
};
