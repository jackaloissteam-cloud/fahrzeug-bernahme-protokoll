import Map "mo:core/Map";
import Array "mo:core/Array";
import Time "mo:core/Time";
import Order "mo:core/Order";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";

actor {
  // Initialize the access control system
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // User Profile Type
  public type UserProfile = {
    name : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  // User Profile Management
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Protocol Types
  public type Protocol = {
    vertragsnummer : Text;
    leasingnehmer : Text;
    plz_ort : Text;
    nutzer : Text;

    tacho_uebernahme : Text;
    kennzeichen : Text;
    hersteller_typ : Text;
    fahrzeug_ident_nr : Text;

    verschmutzung : Bool;
    regen_naesse : Bool;
    dunkelheit : Bool;
    parkhaus : Bool;
    schnee_eis : Bool;

    unfall_vorschaeden_bekannt : Bool;
    technische_maengel_bekannt : Bool;
    austausch_motor : Bool;
    austausch_getriebe : Bool;
    unfall : Bool;
    technik : Bool;
    tacho : Bool;

    sommer_vl : Text;
    sommer_hl : Text;
    sommer_hr : Text;
    sommer_vr : Text;
    sommer_res : Text;
    sommer_felgen : Text;
    winter_vl : Text;
    winter_hl : Text;
    winter_hr : Text;
    winter_vr : Text;
    winter_felgen : Text;

    motoroel_ok : Bool;
    kuehlmittel_ok : Bool;
    tankfuellung : Text;

    vordersitze_b : Bool;
    vordersitze_v : Bool;
    vordersitze_r : Bool;
    ruecksitze_b : Bool;
    ruecksitze_v : Bool;
    ruecksitze_r : Bool;
    dachhimmel_b : Bool;
    dachhimmel_v : Bool;
    dachhimmel_r : Bool;
    innenverkleidung_b : Bool;
    innenverkleidung_v : Bool;
    innenverkleidung_r : Bool;
    kofferraum_b : Bool;
    kofferraum_v : Bool;
    kofferraum_r : Bool;
    armaturentafel_b : Bool;
    armaturentafel_v : Bool;
    armaturentafel_r : Bool;

    anzahl_sitze_van : Text;

    fahrzeugschein_zb1 : Bool;
    serviceheft : Bool;
    coc : Bool;
    bedienungsanleitung : Bool;
    hu_au_bescheinigung : Bool;
    navi_dvd_cd : Bool;
    radio : Bool;
    autotelefon_handy : Bool;
    gepaeckraumabdeckung : Bool;
    reserverad_kompressor : Bool;
    bordwerkzeug : Bool;
    anhaengerkupplung_schluessel : Bool;

    hu_au_gueltig_bis : Text;
    code_card_nr : Text;
    anzahl_schluessel : Text;
    tankkarten_anzahl : Text;
    tankkarten_marken : Text;

    warnanzeigen_aktiv : Bool;
    warnanzeigen_welche : Text;

    kundendienst_km : Text;
    kundendienst_datum : Text;

    uebernahmeort : Text;
    name_abholer : Text;
    name_bevollmaechtigter : Text;
    datum : Text;
    uhrzeit : Text;
    unterschrift_abholer : Text;
    unterschrift_bevollmaechtigter : Text;
  };

  public type ProtocolWithId = {
    id : Nat;
    protocol : Protocol;
    created_at : Int;
  };

  public type ProtocolSummary = {
    id : Nat;
    kennzeichen : Text;
    leasingnehmer : Text;
    datum : Text;
    created_at : Int;
  };

  module ProtocolSummary {
    public func compareByCreatedAt(a : ProtocolSummary, b : ProtocolSummary) : Order.Order {
      Int.compare(a.created_at, b.created_at);
    };
  };

  // State
  let protocols = Map.empty<Nat, ProtocolWithId>();
  var nextId = 1;

  // Public Methods
  public shared ({ caller }) func createProtocol(protocol : Protocol) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can create protocols");
    };

    let id = nextId;
    let created_at = Time.now();

    let protocolWithId : ProtocolWithId = {
      id;
      protocol;
      created_at;
    };

    protocols.add(id, protocolWithId);
    nextId += 1;
    id;
  };

  public query ({ caller }) func getProtocol(id : Nat) : async ?ProtocolWithId {
    protocols.get(id);
  };

  public query ({ caller }) func listProtocols() : async [ProtocolSummary] {
    protocols.values().toArray().map(
      func(p) {
        {
          id = p.id;
          kennzeichen = p.protocol.kennzeichen;
          leasingnehmer = p.protocol.leasingnehmer;
          datum = p.protocol.datum;
          created_at = p.created_at;
        };
      }
    ).sort(ProtocolSummary.compareByCreatedAt);
  };

  public shared ({ caller }) func updateProtocol(id : Nat, protocol : Protocol) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can update protocols");
    };

    switch (protocols.get(id)) {
      case (null) { false };
      case (?existingProtocol) {
        let updatedProtocol : ProtocolWithId = {
          id;
          protocol;
          created_at = existingProtocol.created_at;
        };
        protocols.add(id, updatedProtocol);
        true;
      };
    };
  };

  public shared ({ caller }) func deleteProtocol(id : Nat) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can delete protocols");
    };

    switch (protocols.get(id)) {
      case (null) { false };
      case (?_) {
        protocols.remove(id);
        true;
      };
    };
  };
};
