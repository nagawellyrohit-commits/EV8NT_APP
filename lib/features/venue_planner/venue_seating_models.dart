import 'dart:math' as math;

/// Application-level configurable provisional physical layout parameters.
/// All internal calculations use feet (ft) as the canonical physical unit.
/// NOTE: These values are clearly marked PROVISIONAL for prototype validation
/// and must be confirmed with venue/production engineering before production.
class VenuePhysicalConfig {
  const VenuePhysicalConfig({
    this.defaultStageClearanceFt = 15.0,
    this.stageWidthFt = 28.0,
    this.stageDepthFt = 12.0,
    this.stageHeightFt = 3.0,
    this.doorWidthFt = 8.0,
    this.doorDepthFt = 3.0,
    this.doorHeightFt = 8.0,
    this.consoleWidthFt = 12.0,
    this.consoleDepthFt = 6.0,
    this.consoleHeightFt = 3.5,
    this.counterWidthFt = 14.0,
    this.counterDepthFt = 4.0,
    this.counterHeightFt = 3.5,
    this.entryWidthFt = 8.0,
    this.entryDepthFt = 4.0,
    this.exitWidthFt = 8.0,
    this.exitDepthFt = 4.0,
    this.sofa2WidthFt = 5.5,
    this.sofa2DepthFt = 3.0,
    this.sofa3WidthFt = 7.5,
    this.sofa3DepthFt = 3.0,
    this.roundTable4DiameterFt = 4.0,
    this.roundTable6DiameterFt = 5.0,
    this.roundTable8DiameterFt = 6.0,
    this.chairWidthFt = 1.8,
    this.chairDepthFt = 1.8,
    this.minSeatingSpacingFt = 2.0,
    this.aisleClearanceFt = 4.0,
    this.chairClearanceAroundTableFt = 1.5,
  });

  /// Standard global provisional configuration.
  static const VenuePhysicalConfig provisional = VenuePhysicalConfig();

  final double defaultStageClearanceFt;
  final double stageWidthFt;
  final double stageDepthFt;
  final double stageHeightFt;
  final double doorWidthFt;
  final double doorDepthFt;
  final double doorHeightFt;
  final double consoleWidthFt;
  final double consoleDepthFt;
  final double consoleHeightFt;
  final double counterWidthFt;
  final double counterDepthFt;
  final double counterHeightFt;
  final double entryWidthFt;
  final double entryDepthFt;
  final double exitWidthFt;
  final double exitDepthFt;
  final double sofa2WidthFt;
  final double sofa2DepthFt;
  final double sofa3WidthFt;
  final double sofa3DepthFt;
  final double roundTable4DiameterFt;
  final double roundTable6DiameterFt;
  final double roundTable8DiameterFt;
  final double chairWidthFt;
  final double chairDepthFt;
  final double minSeatingSpacingFt;
  final double aisleClearanceFt;
  final double chairClearanceAroundTableFt;

  double tableFootprintFt(int seats) {
    final diam = switch (seats) {
      4 => roundTable4DiameterFt,
      6 => roundTable6DiameterFt,
      _ => roundTable8DiameterFt,
    };
    return diam + chairClearanceAroundTableFt * 2;
  }
}

enum VenueOrientation { portrait, landscape }

enum VenueUnit { feet, metres, inches, millimetres }

enum VenuePublicationStatus { draft, published }

enum SeatStatus { available, allocated, reserved, blocked }

enum GuestFacingDetailLevel {
  tableOrRowAndSeat, // e.g. Table 01 – Chair 03 | Row 05 – Chair 08 | Sofa – Row 01
  tableOrRowOnly, // e.g. Table 01 | Row 05 | Sofa – Row 01
  venueZoneOnly, // e.g. Grand Ballroom
}

/// Exact measurement unit conversions:
/// 1 Foot = 12 Inches
/// 1 Foot = 0.3048 Metres
/// 1 Foot = 304.8 Millimetres
/// 1 Inch = 0.0254 Metres
abstract final class VenueUnitConverter {
  static const double inchesPerFoot = 12.0;
  static const double metresPerFoot = 0.3048;
  static const double millimetresPerFoot = 304.8;
  static const double metresPerInch = 0.0254;

  static double toFeet(double value, VenueUnit unit) {
    return switch (unit) {
      VenueUnit.feet => value,
      VenueUnit.inches => value / inchesPerFoot,
      VenueUnit.metres => value / metresPerFoot,
      VenueUnit.millimetres => value / millimetresPerFoot,
    };
  }

  static double fromFeet(double feet, VenueUnit unit) {
    return switch (unit) {
      VenueUnit.feet => feet,
      VenueUnit.inches => feet * inchesPerFoot,
      VenueUnit.metres => feet * metresPerFoot,
      VenueUnit.millimetres => feet * millimetresPerFoot,
    };
  }

  static double convert(double value, VenueUnit from, VenueUnit to) {
    if (from == to) return value;
    return fromFeet(toFeet(value, from), to);
  }

  static String shortLabel(VenueUnit unit) {
    return switch (unit) {
      VenueUnit.feet => 'Ft',
      VenueUnit.metres => 'Mt',
      VenueUnit.inches => 'In',
      VenueUnit.millimetres => 'Mm',
    };
  }

  static String fullLabel(VenueUnit unit) {
    return switch (unit) {
      VenueUnit.feet => 'Feet (Ft)',
      VenueUnit.metres => 'Meter (Mt)',
      VenueUnit.inches => 'Inch (In)',
      VenueUnit.millimetres => 'Millimeter (Mm)',
    };
  }

  static String formatFromFeet(double feet, VenueUnit unit, {int decimals = 2}) {
    final v = fromFeet(feet, unit);
    if ((v - v.roundToDouble()).abs() < 0.005) {
      return v.round().toString();
    }
    return v.toStringAsFixed(decimals);
  }
}

/// Simple axis-aligned rectangle in venue feet coordinates (origin top-left).
class VenueRectFt {
  const VenueRectFt({
    required this.left,
    required this.top,
    required this.width,
    required this.height,
  });

  final double left;
  final double top;
  final double width;
  final double height;

  double get right => left + width;
  double get bottom => top + height;
  double get centerX => left + width / 2;
  double get centerY => top + height / 2;

  bool overlaps(VenueRectFt other, {double tolerance = 0.05}) {
    return left < other.right - tolerance &&
        right > other.left + tolerance &&
        top < other.bottom - tolerance &&
        bottom > other.top + tolerance;
  }

  bool isInsideVenue(double venueWidthFt, double venueLengthFt,
      {double tolerance = 0.05}) {
    return left >= -tolerance &&
        top >= -tolerance &&
        right <= venueWidthFt + tolerance &&
        bottom <= venueLengthFt + tolerance;
  }
}

/// Independently movable venue infrastructure item (Stage, Door, Console, Counter, plus legacy Entry/Exit).
class VenueInfrastructureItem {
  VenueInfrastructureItem({
    required this.id,
    required this.type, // stage | door | console | counter | entry | exit
    required this.label,
    required this.xFt,
    required this.yFt,
    required this.widthFt,
    required this.depthFt,
    this.heightFt = 3.0,
    this.rotationDeg = 0,
    this.clearanceFt,
  });

  final String id;
  final String type;
  String label;
  double xFt;
  double yFt;
  double widthFt;
  double depthFt;
  double heightFt;
  double rotationDeg;
  /// Independent stage-to-seating clearance in feet for Stage items.
  /// Null falls back to the venue's default `stageClearanceFt`.
  double? clearanceFt;

  double get effectiveWidthFt =>
      (rotationDeg.round() % 180 == 90) ? depthFt : widthFt;
  double get effectiveDepthFt =>
      (rotationDeg.round() % 180 == 90) ? widthFt : depthFt;

  VenueRectFt get rect => VenueRectFt(
        left: xFt,
        top: yFt,
        width: effectiveWidthFt,
        height: effectiveDepthFt,
      );

  /// For a perimeter-mounted door, whether its hinge/swing side is flipped.
  bool get doorFlipped => (rotationDeg.round() % 360) >= 180;

  /// For a perimeter-mounted door, determines which wall it sits on:
  /// `'bottom'`, `'top'`, `'left'`, or `'right'`.
  String doorWall(double venueWidthFt, double venueLengthFt) {
    if (rotationDeg.round() % 180 == 90) {
      return (xFt + effectiveWidthFt / 2) <= venueWidthFt / 2
          ? 'left'
          : 'right';
    }
    return (yFt + effectiveDepthFt / 2) <= venueLengthFt / 2
        ? 'top'
        : 'bottom';
  }

  /// Protected stage-to-seating clearance rect positioned immediately in front
  /// of the stage, facing toward the venue center along the stage's front edge.
  VenueRectFt stageClearanceRect({
    required double clearanceFt,
    required double venueWidthFt,
    required double venueLengthFt,
  }) {
    final r = rect;
    final distTop = r.top;
    final distBottom = venueLengthFt - r.bottom;
    final distLeft = r.left;
    final distRight = venueWidthFt - r.right;

    // Determine which side faces the main seating hall interior.
    // Respect elongated stage aspect ratio first so wide stages near side walls
    // still project clearance inward from their front edge.
    final bool horizontalStage;
    if (r.width > r.height * 1.15) {
      horizontalStage = true;
    } else if (r.height > r.width * 1.15) {
      horizontalStage = false;
    } else {
      horizontalStage =
          math.min(distTop, distBottom) <= math.min(distLeft, distRight);
    }

    if (horizontalStage) {
      if (distTop <= distBottom) {
        // Stage near top -> clearance extends downward in front of stage
        final h = math.min(clearanceFt, math.max(0.0, venueLengthFt - r.bottom));
        return VenueRectFt(left: r.left, top: r.bottom, width: r.width, height: h);
      } else {
        // Stage near bottom -> clearance extends upward in front of stage
        final top = math.max(0.0, r.top - clearanceFt);
        return VenueRectFt(
            left: r.left, top: top, width: r.width, height: r.top - top);
      }
    } else {
      if (distLeft <= distRight) {
        // Stage near left -> clearance extends rightward
        final w = math.min(clearanceFt, math.max(0.0, venueWidthFt - r.right));
        return VenueRectFt(left: r.right, top: r.top, width: w, height: r.height);
      } else {
        // Stage near right -> clearance extends leftward
        final left = math.max(0.0, r.left - clearanceFt);
        return VenueRectFt(
            left: left, top: r.top, width: r.left - left, height: r.height);
      }
    }
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'type': type,
        'label': label,
        'xFt': xFt,
        'yFt': yFt,
        'widthFt': widthFt,
        'depthFt': depthFt,
        'heightFt': heightFt,
        'rotationDeg': rotationDeg,
        if (clearanceFt != null) 'clearanceFt': clearanceFt,
      };

  factory VenueInfrastructureItem.fromJson(Map<String, dynamic> j) =>
      VenueInfrastructureItem(
        id: j['id'] as String,
        type: j['type'] as String? ?? 'stage',
        label: j['label'] as String? ?? 'Stage',
        xFt: (j['xFt'] as num?)?.toDouble() ?? 0,
        yFt: (j['yFt'] as num?)?.toDouble() ?? 0,
        widthFt: (j['widthFt'] as num?)?.toDouble() ?? 20,
        depthFt: (j['depthFt'] as num?)?.toDouble() ?? 10,
        heightFt: (j['heightFt'] as num?)?.toDouble() ?? 3.0,
        rotationDeg: (j['rotationDeg'] as num?)?.toDouble() ?? 0,
        clearanceFt: (j['clearanceFt'] as num?)?.toDouble(),
      );

  VenueInfrastructureItem copy() => VenueInfrastructureItem.fromJson(toJson());
}

/// Seating quantities & row layout configuration (Screen 05).
class SeatingConfigModel {
  SeatingConfigModel({
    this.sofa2Qty = 0,
    this.sofa3Qty = 0,
    this.sofasPerRow = 4,
    this.table4Qty = 0,
    this.table6Qty = 0,
    this.table8Qty = 0,
    this.tablesPerRow = 4,
    this.theatreChairQty = 0,
    this.theatreChairsPerRow = 10,
  });

  int sofa2Qty;
  int sofa3Qty;
  int sofasPerRow;
  int table4Qty;
  int table6Qty;
  int table8Qty;
  int tablesPerRow;
  int theatreChairQty;
  int theatreChairsPerRow;

  int get sofa2Capacity => sofa2Qty * 2;
  int get sofa3Capacity => sofa3Qty * 3;
  int get table4Capacity => table4Qty * 4;
  int get table6Capacity => table6Qty * 6;
  int get table8Capacity => table8Qty * 8;
  int get theatreCapacity => theatreChairQty;

  int get totalCapacity =>
      sofa2Capacity +
      sofa3Capacity +
      table4Capacity +
      table6Capacity +
      table8Capacity +
      theatreCapacity;

  Map<String, dynamic> toJson() => {
        'sofa2Qty': sofa2Qty,
        'sofa3Qty': sofa3Qty,
        'sofasPerRow': sofasPerRow,
        'table4Qty': table4Qty,
        'table6Qty': table6Qty,
        'table8Qty': table8Qty,
        'tablesPerRow': tablesPerRow,
        'theatreChairQty': theatreChairQty,
        'theatreChairsPerRow': theatreChairsPerRow,
      };

  factory SeatingConfigModel.fromJson(Map<String, dynamic> j) =>
      SeatingConfigModel(
        sofa2Qty: j['sofa2Qty'] as int? ?? 0,
        sofa3Qty: j['sofa3Qty'] as int? ?? 0,
        sofasPerRow: (j['sofasPerRow'] as int? ?? 4).clamp(1, 50),
        table4Qty: j['table4Qty'] as int? ?? 0,
        table6Qty: j['table6Qty'] as int? ?? 0,
        table8Qty: j['table8Qty'] as int? ?? 0,
        tablesPerRow: (j['tablesPerRow'] as int? ?? 4).clamp(1, 30),
        theatreChairQty: j['theatreChairQty'] as int? ?? 0,
        theatreChairsPerRow:
            (j['theatreChairsPerRow'] as int? ?? 10).clamp(1, 100),
      );

  SeatingConfigModel copy() => SeatingConfigModel.fromJson(toJson());
}

/// Individual seating position in the Seating Master.
class SeatPositionModel {
  SeatPositionModel({
    required this.seatId,
    required this.elementId,
    required this.seatingType,
    this.displaySeatCode,
    this.rowNumber,
    this.tableNumber,
    this.sofaNumber,
    required this.chairNumber,
    this.status = SeatStatus.available,
    this.allocatedGuestId,
    this.allocatedGuestName,
  });

  /// Unique internal key for this individual seat position in `venue.seats`.
  final String seatId;
  final String elementId;
  final String seatingType;

  /// Human/Excel seat number following the venue numbering specification:
  /// - 2-Seater Sofa: `S2 R1 01` (repeated 2 times per sofa)
  /// - 3-Seater Sofa: `S3 R2 01` (repeated 3 times per sofa)
  /// - Round Table: `T1 R1 C1`, `T1 R1 C2`, ...
  /// - Theatre: `TH-R1 C1`, `TH-R1 C2`, ..., `TH-R2 C1`
  final String? displaySeatCode;
  final int? rowNumber;
  final int? tableNumber;
  final int? sofaNumber;
  final int chairNumber;
  SeatStatus status;
  String? allocatedGuestId;
  String? allocatedGuestName;

  /// Canonical Excel / display Seat Number.
  String get seatNumber {
    if (displaySeatCode != null && displaySeatCode!.isNotEmpty) {
      return displaySeatCode!;
    }
    if (seatId.contains('#')) {
      return seatId.split('#').first;
    }
    return seatId;
  }

  bool get isAllocated =>
      status == SeatStatus.allocated &&
      allocatedGuestId != null &&
      allocatedGuestId!.isNotEmpty;

  String guestFacingDescription({
    GuestFacingDetailLevel level = GuestFacingDetailLevel.tableOrRowAndSeat,
    String venueName = '',
  }) {
    if (level == GuestFacingDetailLevel.venueZoneOnly) {
      return venueName.isNotEmpty ? venueName : 'Assigned Seating';
    }
    if (tableNumber != null) {
      final t = tableNumber.toString().padLeft(2, '0');
      if (level == GuestFacingDetailLevel.tableOrRowOnly) {
        return 'Table $t';
      }
      final c = chairNumber.toString().padLeft(2, '0');
      return 'Table $t – Chair $c';
    }
    if (sofaNumber != null) {
      final r = (rowNumber ?? 1).toString().padLeft(2, '0');
      return 'Sofa – Row $r';
    }
    final r = (rowNumber ?? 1).toString().padLeft(2, '0');
    if (level == GuestFacingDetailLevel.tableOrRowOnly) {
      return 'Row $r';
    }
    final c = chairNumber.toString().padLeft(2, '0');
    return 'Row $r – Chair $c';
  }

  Map<String, dynamic> toJson() => {
        'seatId': seatId,
        'elementId': elementId,
        'seatingType': seatingType,
        if (displaySeatCode != null) 'displaySeatCode': displaySeatCode,
        'rowNumber': rowNumber,
        'tableNumber': tableNumber,
        'sofaNumber': sofaNumber,
        'chairNumber': chairNumber,
        'status': status.name,
        'allocatedGuestId': allocatedGuestId,
        'allocatedGuestName': allocatedGuestName,
      };

  factory SeatPositionModel.fromJson(Map<String, dynamic> j) =>
      SeatPositionModel(
        seatId: j['seatId'] as String,
        elementId: j['elementId'] as String? ?? '',
        seatingType: j['seatingType'] as String? ?? 'Theatre Chair',
        displaySeatCode: j['displaySeatCode'] as String?,
        rowNumber: j['rowNumber'] as int?,
        tableNumber: j['tableNumber'] as int?,
        sofaNumber: j['sofaNumber'] as int?,
        chairNumber: j['chairNumber'] as int? ?? 1,
        status: SeatStatus.values.firstWhere(
          (s) => s.name == j['status'],
          orElse: () => SeatStatus.available,
        ),
        allocatedGuestId: j['allocatedGuestId'] as String?,
        allocatedGuestName: j['allocatedGuestName'] as String?,
      );

  SeatPositionModel copy() => SeatPositionModel.fromJson(toJson());
}

/// Movable furniture unit on the venue canvas (a single sofa, a single cabaret
/// round table with its 4/6/8 chairs, or a theatre seating row).
class SeatingElementModel {
  SeatingElementModel({
    required this.id,
    required this.kind, // sofa2 | sofa3 | table4 | table6 | table8 | theatreRow
    required this.label,
    required this.xFt,
    required this.yFt,
    required this.widthFt,
    required this.depthFt,
    required this.seatIds,
    this.rotationDeg = 0,
    this.rowNumber,
    this.tableNumber,
    this.sofaNumber,
  });

  final String id;
  final String kind;
  final String label;
  double xFt;
  double yFt;
  double widthFt;
  double depthFt;
  double rotationDeg;
  final List<String> seatIds;
  final int? rowNumber;
  final int? tableNumber;
  final int? sofaNumber;

  bool get isRoundTable =>
      kind == 'table4' || kind == 'table6' || kind == 'table8';
  bool get isSofa => kind == 'sofa2' || kind == 'sofa3';
  bool get isTheatreRow => kind == 'theatreRow';

  int get seatCount => seatIds.length;

  double get effectiveWidthFt =>
      (rotationDeg.round() % 180 == 90) ? depthFt : widthFt;
  double get effectiveDepthFt =>
      (rotationDeg.round() % 180 == 90) ? widthFt : depthFt;

  VenueRectFt get rect => VenueRectFt(
        left: xFt,
        top: yFt,
        width: effectiveWidthFt,
        height: effectiveDepthFt,
      );

  /// For a perimeter-mounted door, whether its hinge/swing side is flipped.
  bool get doorFlipped => (rotationDeg.round() % 360) >= 180;

  /// For a perimeter-mounted door, determines which wall it sits on:
  /// `'bottom'`, `'top'`, `'left'`, or `'right'`.
  String doorWall(double venueWidthFt, double venueLengthFt) {
    if (rotationDeg.round() % 180 == 90) {
      return (xFt + effectiveWidthFt / 2) <= venueWidthFt / 2
          ? 'left'
          : 'right';
    }
    return (yFt + effectiveDepthFt / 2) <= venueLengthFt / 2
        ? 'top'
        : 'bottom';
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'kind': kind,
        'label': label,
        'xFt': xFt,
        'yFt': yFt,
        'widthFt': widthFt,
        'depthFt': depthFt,
        'rotationDeg': rotationDeg,
        'seatIds': seatIds,
        'rowNumber': rowNumber,
        'tableNumber': tableNumber,
        'sofaNumber': sofaNumber,
      };

  factory SeatingElementModel.fromJson(Map<String, dynamic> j) =>
      SeatingElementModel(
        id: j['id'] as String,
        kind: j['kind'] as String? ?? 'table6',
        label: j['label'] as String? ?? 'T01',
        xFt: (j['xFt'] as num?)?.toDouble() ?? 0,
        yFt: (j['yFt'] as num?)?.toDouble() ?? 0,
        widthFt: (j['widthFt'] as num?)?.toDouble() ?? 8,
        depthFt: (j['depthFt'] as num?)?.toDouble() ?? 8,
        rotationDeg: (j['rotationDeg'] as num?)?.toDouble() ?? 0,
        seatIds: List<String>.from(j['seatIds'] as List? ?? []),
        rowNumber: j['rowNumber'] as int?,
        tableNumber: j['tableNumber'] as int?,
        sofaNumber: j['sofaNumber'] as int?,
      );

  SeatingElementModel copy() => SeatingElementModel.fromJson(toJson());
}

/// Immutable published snapshot retained while any later draft edits are made.
class PublishedSeatingSnapshot {
  PublishedSeatingSnapshot({
    required this.version,
    required this.publishedAtIso,
    required this.publishedBy,
    required this.guestFacingLevel,
    required this.widthFt,
    required this.lengthFt,
    required this.heightFt,
    required this.unit,
    required this.orientation,
    required this.stageClearanceFt,
    required this.infrastructure,
    required this.elements,
    required this.seats,
  });

  final int version;
  final String publishedAtIso;
  final String publishedBy;
  final GuestFacingDetailLevel guestFacingLevel;
  final double widthFt;
  final double lengthFt;
  final double heightFt;
  final VenueUnit unit;
  final VenueOrientation orientation;
  final double stageClearanceFt;
  final List<VenueInfrastructureItem> infrastructure;
  final List<SeatingElementModel> elements;
  final Map<String, SeatPositionModel> seats;

  int get totalCapacity => seats.length;
  int get allocatedCount => seats.values.where((s) => s.isAllocated).length;

  SeatPositionModel? findSeatForGuest(String guestId) {
    for (final s in seats.values) {
      if (s.isAllocated && s.allocatedGuestId == guestId) return s;
    }
    return null;
  }

  Map<String, dynamic> toJson() => {
        'version': version,
        'publishedAtIso': publishedAtIso,
        'publishedBy': publishedBy,
        'guestFacingLevel': guestFacingLevel.name,
        'widthFt': widthFt,
        'lengthFt': lengthFt,
        'heightFt': heightFt,
        'unit': unit.name,
        'orientation': orientation.name,
        'stageClearanceFt': stageClearanceFt,
        'infrastructure': infrastructure.map((e) => e.toJson()).toList(),
        'elements': elements.map((e) => e.toJson()).toList(),
        'seats': seats.map((k, v) => MapEntry(k, v.toJson())),
      };

  factory PublishedSeatingSnapshot.fromJson(Map<String, dynamic> j) =>
      PublishedSeatingSnapshot(
        version: j['version'] as int? ?? 1,
        publishedAtIso: j['publishedAtIso'] as String? ?? '',
        publishedBy: j['publishedBy'] as String? ?? 'BNZ Admin',
        guestFacingLevel: GuestFacingDetailLevel.values.firstWhere(
          (l) => l.name == j['guestFacingLevel'],
          orElse: () => GuestFacingDetailLevel.tableOrRowAndSeat,
        ),
        widthFt: (j['widthFt'] as num?)?.toDouble() ?? 80,
        lengthFt: (j['lengthFt'] as num?)?.toDouble() ?? 120,
        heightFt: (j['heightFt'] as num?)?.toDouble() ?? 18,
        unit: VenueUnit.values.firstWhere(
          (u) => u.name == j['unit'],
          orElse: () => VenueUnit.feet,
        ),
        orientation: VenueOrientation.values.firstWhere(
          (o) => o.name == j['orientation'],
          orElse: () => VenueOrientation.portrait,
        ),
        stageClearanceFt: (j['stageClearanceFt'] as num?)?.toDouble() ?? 15,
        infrastructure: (j['infrastructure'] as List<dynamic>? ?? [])
            .map((e) =>
                VenueInfrastructureItem.fromJson(e as Map<String, dynamic>))
            .toList(),
        elements: (j['elements'] as List<dynamic>? ?? [])
            .map((e) => SeatingElementModel.fromJson(e as Map<String, dynamic>))
            .toList(),
        seats: (j['seats'] as Map<String, dynamic>? ?? {}).map(
          (k, v) => MapEntry(
            k,
            SeatPositionModel.fromJson(v as Map<String, dynamic>),
          ),
        ),
      );
}

/// Complete Venue & Seating entity (persisted per event in BnzAppStore).
class VenueSeatingRecord {
  VenueSeatingRecord({
    required this.id,
    required this.eventId,
    required this.eventName,
    required this.clientName,
    required this.name,
    this.orientation = VenueOrientation.portrait,
    this.unit = VenueUnit.feet,
    this.widthFt = 80,
    this.lengthFt = 120,
    this.heightFt = 18,
    this.stageClearanceFt = 15.0,
    this.status = VenuePublicationStatus.draft,
    this.guestFacingLevel = GuestFacingDetailLevel.tableOrRowAndSeat,
    this.revision = 1,
    this.layoutOverflowWarning,
    List<VenueInfrastructureItem>? infrastructure,
    SeatingConfigModel? seatingConfig,
    List<SeatingElementModel>? elements,
    Map<String, SeatPositionModel>? seats,
    this.publishedSnapshot,
  })  : infrastructure = infrastructure ?? [],
        seatingConfig = seatingConfig ?? SeatingConfigModel(),
        elements = elements ?? [],
        seats = seats ?? {};

  final String id;
  String eventId;
  String eventName;
  String clientName;
  String name;
  VenueOrientation orientation;
  VenueUnit unit;
  double widthFt; // Frontage (left to right)
  double lengthFt; // Depth (front to back)
  double heightFt; // Floor to ceiling
  double stageClearanceFt;
  VenuePublicationStatus status;
  GuestFacingDetailLevel guestFacingLevel;
  int revision;
  String? layoutOverflowWarning;
  List<VenueInfrastructureItem> infrastructure;
  SeatingConfigModel seatingConfig;
  List<SeatingElementModel> elements;
  Map<String, SeatPositionModel> seats;
  PublishedSeatingSnapshot? publishedSnapshot;

  // ---- Convenience getters ----

  VenueInfrastructureItem? get stage {
    for (final item in infrastructure) {
      if (item.type == 'stage') return item;
    }
    return null;
  }

  VenueInfrastructureItem? get door {
    for (final item in infrastructure) {
      if (item.type == 'door') return item;
    }
    return null;
  }

  VenueInfrastructureItem? get console {
    for (final item in infrastructure) {
      if (item.type == 'console') return item;
    }
    return null;
  }

  VenueInfrastructureItem? get counter {
    for (final item in infrastructure) {
      if (item.type == 'counter') return item;
    }
    return null;
  }

  VenueInfrastructureItem? get entry {
    for (final item in infrastructure) {
      if (item.type == 'entry') return item;
    }
    return null;
  }

  VenueInfrastructureItem? get exit {
    for (final item in infrastructure) {
      if (item.type == 'exit') return item;
    }
    return null;
  }

  /// Returns the effective stage-to-seating clearance (in feet) for [stageItem],
  /// allowing multiple stages in the same venue to have independent clearances.
  double clearanceForStage(VenueInfrastructureItem stageItem) =>
      stageItem.clearanceFt ?? stageClearanceFt;

  /// Renames an infrastructure item (e.g. custom Stage or Counter name)
  /// displayed directly on the venue canvas and persisted with the layout.
  void renameInfrastructure(String id, String nextLabel) {
    final idx = infrastructure.indexWhere((i) => i.id == id);
    if (idx == -1) return;
    final item = infrastructure[idx];
    final cleaned = nextLabel.trim();
    if (cleaned.isEmpty) {
      final sameType =
          infrastructure.where((i) => i.type == item.type).toList();
      final pos = sameType.indexWhere((i) => i.id == id) + 1;
      final base = item.type.toUpperCase();
      item.label = pos <= 1 ? base : '$base $pos';
    } else {
      item.label = cleaned;
    }
    revision++;
  }

  /// Updates the stage-to-seating clearance for a specific Stage item.
  void setStageClearance(String stageId, double nextClearanceFt) {
    final idx = infrastructure.indexWhere(
      (i) => i.id == stageId && i.type == 'stage',
    );
    if (idx == -1) return;
    final maxClearanceFt = math.max(widthFt, lengthFt) * 0.6;
    final clamped = nextClearanceFt.clamp(0.0, maxClearanceFt).toDouble();
    infrastructure[idx].clearanceFt = clamped;
    if (stage?.id == stageId) {
      stageClearanceFt = clamped;
    }
    revision++;
  }

  VenueRectFt? get stageClearanceRect {
    final s = stage;
    if (s == null) return null;
    return s.stageClearanceRect(
      clearanceFt: clearanceForStage(s),
      venueWidthFt: widthFt,
      venueLengthFt: lengthFt,
    );
  }

  int get totalCapacity =>
      seats.isNotEmpty ? seats.length : seatingConfig.totalCapacity;

  int get allocatedCount => seats.values.where((s) => s.isAllocated).length;
  int get availableCount =>
      seats.values.where((s) => s.status == SeatStatus.available).length;
  int get reservedCount =>
      seats.values.where((s) => s.status == SeatStatus.reserved).length;
  int get blockedCount =>
      seats.values.where((s) => s.status == SeatStatus.blocked).length;

  String get formattedDimensions {
    final u = VenueUnitConverter.shortLabel(unit);
    final w = VenueUnitConverter.formatFromFeet(widthFt, unit);
    final l = VenueUnitConverter.formatFromFeet(lengthFt, unit);
    final h = VenueUnitConverter.formatFromFeet(heightFt, unit);
    return '$w × $l × $h $u';
  }

  /// Switches venue orientation between Portrait and Landscape and rigidly
  /// rotates the entire hall (`widthFt` <-> `lengthFt`), every Stage, Door
  /// (preserving perimeter wall & outward hinge side), Console, Counter,
  /// Entry/Exit, and every Seating unit (Sofas, Cabaret Round Tables, Theatre
  /// Rows) by an exact 90° so nothing overflows or loses seat allocations.
  ///
  /// Portrait -> Landscape rotates 90° counter-clockwise (CCW).
  /// Landscape -> Portrait rotates 90° clockwise (CW) — the exact inverse.
  bool setOrientation(VenueOrientation next) {
    if (orientation == next) return false;
    final rotateCcw = next == VenueOrientation.landscape;
    final oldW = widthFt;
    final oldL = lengthFt;
    widthFt = oldL;
    lengthFt = oldW;
    orientation = next;

    _rotateInfrastructureItems90(
      infrastructure,
      oldW: oldW,
      oldL: oldL,
      newW: widthFt,
      newL: lengthFt,
      ccw: rotateCcw,
    );
    _rotateSeatingElements90(
      elements,
      oldW: oldW,
      oldL: oldL,
      newW: widthFt,
      newL: lengthFt,
      ccw: rotateCcw,
    );

    if (publishedSnapshot != null) {
      publishedSnapshot = _rotatePublishedSnapshot90(
        publishedSnapshot!,
        ccw: rotateCcw,
        nextOrientation: next,
      );
    }

    // Re-check whether all elements fit inside the rotated dimensions.
    final allInside = elements.every((e) => e.rect.isInsideVenue(widthFt, lengthFt));
    if (allInside) {
      layoutOverflowWarning = null;
    }
    revision++;
    return true;
  }

  /// Rotates the entire layout 90° clockwise across all 4 directions
  /// (Top -> Right -> Bottom -> Left -> Top) within the CURRENT orientation
  /// (Portrait stays Portrait; Landscape stays Landscape).
  ///
  /// Stages, Stage Clearances, Doors (wall & outward hinge), Consoles,
  /// Counters, all Seating units, and Published Snapshot rotate cleanly to all
  /// 4 sides while preserving every Seat ID and Guest Allocation.
  void rotateLayout90() {
    final w = widthFt;
    final l = lengthFt;
    _rotateInfrastructureItems90InPlace(infrastructure, w: w, l: l);

    if (elements.isNotEmpty) {
      if (stage != null && seatingConfig.totalCapacity > 0) {
        generateLayoutFromConfig(preserveAllocations: true);
      } else {
        _rotateSeatingElements90InPlace(elements, w: w, l: l);
      }
    }

    if (publishedSnapshot != null) {
      publishedSnapshot = _rotatePublishedSnapshot90InPlace(
        publishedSnapshot!,
      );
    }

    final allInside =
        elements.every((e) => e.rect.isInsideVenue(widthFt, lengthFt));
    if (allInside) {
      layoutOverflowWarning = null;
    }
    revision++;
  }

  /// Rigidly rotates the entire layout 180° within the CURRENT orientation
  /// (two 90° clockwise steps).
  void rotateLayout180() {
    rotateLayout90();
    rotateLayout90();
  }

  static void _rotateInfrastructureItems90InPlace(
    List<VenueInfrastructureItem> items, {
    required double w,
    required double l,
  }) {
    final safeW = math.max(1.0, w);
    final safeL = math.max(1.0, l);
    for (final item in items) {
      final r = item.rect;
      if (item.type == 'door') {
        final oldWall = item.doorWall(safeW, safeL);
        final oldFlipped = item.doorFlipped;
        final String newWall;
        final bool newFlipped;
        final double centerAlongNewWall;
        switch (oldWall) {
          case 'top':
            newWall = 'right';
            newFlipped = oldFlipped;
            centerAlongNewWall = (r.centerX / safeW) * safeL;
          case 'right':
            newWall = 'bottom';
            newFlipped = !oldFlipped;
            centerAlongNewWall = (1.0 - (r.centerY / safeL)) * safeW;
          case 'bottom':
            newWall = 'left';
            newFlipped = oldFlipped;
            centerAlongNewWall = (r.centerX / safeW) * safeL;
          default: // left
            newWall = 'top';
            newFlipped = !oldFlipped;
            centerAlongNewWall = (1.0 - (r.centerY / safeL)) * safeW;
        }
        if (newWall == 'top' || newWall == 'bottom') {
          item.rotationDeg = newFlipped ? 180.0 : 0.0;
          final effW = item.effectiveWidthFt;
          item.xFt = (centerAlongNewWall - effW / 2)
              .clamp(0.0, math.max(0.0, safeW - effW))
              .toDouble();
          item.yFt = newWall == 'top'
              ? 0.0
              : math.max(0.0, safeL - item.effectiveDepthFt);
        } else {
          item.rotationDeg = newFlipped ? 270.0 : 90.0;
          final effH = item.effectiveDepthFt;
          item.xFt = newWall == 'left'
              ? 0.0
              : math.max(0.0, safeW - item.effectiveWidthFt);
          item.yFt = (centerAlongNewWall - effH / 2)
              .clamp(0.0, math.max(0.0, safeL - effH))
              .toDouble();
        }
        continue;
      }

      final oldU = (r.centerX / safeW).clamp(0.0, 1.0);
      final oldV = (r.centerY / safeL).clamp(0.0, 1.0);
      final distTop = r.top;
      final distBottom = safeL - r.bottom;
      final distLeft = r.left;
      final distRight = safeW - r.right;

      final String oldWall;
      final double wallInset;
      if (r.width > r.height * 1.15) {
        if (distTop <= distBottom) {
          oldWall = 'top';
          wallInset = distTop;
        } else {
          oldWall = 'bottom';
          wallInset = distBottom;
        }
      } else if (r.height > r.width * 1.15) {
        if (distLeft <= distRight) {
          oldWall = 'left';
          wallInset = distLeft;
        } else {
          oldWall = 'right';
          wallInset = distRight;
        }
      } else {
        final minD = math.min(
          math.min(distTop, distBottom),
          math.min(distLeft, distRight),
        );
        if (minD == distTop) {
          oldWall = 'top';
          wallInset = distTop;
        } else if (minD == distRight) {
          oldWall = 'right';
          wallInset = distRight;
        } else if (minD == distBottom) {
          oldWall = 'bottom';
          wallInset = distBottom;
        } else {
          oldWall = 'left';
          wallInset = distLeft;
        }
      }

      item.rotationDeg = (item.rotationDeg + 90.0) % 360.0;
      final effW = item.effectiveWidthFt;
      final effH = item.effectiveDepthFt;
      final maxX = math.max(0.0, safeW - effW);
      final maxY = math.max(0.0, safeL - effH);

      final newCenterX = (1.0 - oldV) * safeW;
      final newCenterY = oldU * safeL;

      if (item.type == 'stage' || wallInset <= 8.0) {
        // For non-stage wall-hugging items (Console, Counter), scale wall inset
        // proportionally across W <-> L so a 6 ft inset on a 150 ft hall becomes
        // 4 ft on a 100 ft hall (and restores cleanly on the next 90° step).
        final double scaledInset;
        if (item.type == 'stage') {
          scaledInset = wallInset;
        } else if (oldWall == 'top' || oldWall == 'bottom') {
          scaledInset = wallInset * (safeW / safeL);
        } else {
          scaledInset = wallInset * (safeL / safeW);
        }
        switch (oldWall) {
          case 'top':
            // Rotates 90° CW -> right wall
            item.xFt = (safeW - scaledInset - effW).clamp(0.0, maxX).toDouble();
            item.yFt = (newCenterY - effH / 2).clamp(0.0, maxY).toDouble();
          case 'right':
            // Rotates 90° CW -> bottom wall
            item.xFt = (newCenterX - effW / 2).clamp(0.0, maxX).toDouble();
            item.yFt = (safeL - scaledInset - effH).clamp(0.0, maxY).toDouble();
          case 'bottom':
            // Rotates 90° CW -> left wall
            item.xFt = scaledInset.clamp(0.0, maxX).toDouble();
            item.yFt = (newCenterY - effH / 2).clamp(0.0, maxY).toDouble();
          default: // left
            // Rotates 90° CW -> top wall
            item.xFt = (newCenterX - effW / 2).clamp(0.0, maxX).toDouble();
            item.yFt = scaledInset.clamp(0.0, maxY).toDouble();
        }
      } else {
        item.xFt = (newCenterX - effW / 2).clamp(0.0, maxX).toDouble();
        item.yFt = (newCenterY - effH / 2).clamp(0.0, maxY).toDouble();
      }
    }
  }

  static void _rotateSeatingElements90InPlace(
    List<SeatingElementModel> items, {
    required double w,
    required double l,
  }) {
    final safeW = math.max(1.0, w);
    final safeL = math.max(1.0, l);
    for (final el in items) {
      final r = el.rect;
      final oldU = (r.centerX / safeW).clamp(0.0, 1.0);
      final oldV = (r.centerY / safeL).clamp(0.0, 1.0);
      if (!el.isRoundTable) {
        el.rotationDeg = (el.rotationDeg + 90.0) % 360.0;
      }
      final effW = el.effectiveWidthFt;
      final effH = el.effectiveDepthFt;
      final newCenterX = (1.0 - oldV) * safeW;
      final newCenterY = oldU * safeL;
      el.xFt = (newCenterX - effW / 2)
          .clamp(0.0, math.max(0.0, safeW - effW))
          .toDouble();
      el.yFt = (newCenterY - effH / 2)
          .clamp(0.0, math.max(0.0, safeL - effH))
          .toDouble();
    }
  }

  PublishedSeatingSnapshot _rotatePublishedSnapshot90InPlace(
    PublishedSeatingSnapshot snap,
  ) {
    final infraCopy = snap.infrastructure.map((i) => i.copy()).toList();
    _rotateInfrastructureItems90InPlace(
      infraCopy,
      w: snap.widthFt,
      l: snap.lengthFt,
    );
    final hasStage = infraCopy.any((i) => i.type == 'stage');
    final List<SeatingElementModel> nextElements;
    final Map<String, SeatPositionModel> nextSeats;

    if (hasStage && snap.elements.isNotEmpty && seatingConfig.totalCapacity > 0) {
      final temp = VenueSeatingRecord(
        id: id,
        eventId: eventId,
        eventName: eventName,
        clientName: clientName,
        name: name,
        orientation: snap.orientation,
        unit: snap.unit,
        widthFt: snap.widthFt,
        lengthFt: snap.lengthFt,
        heightFt: snap.heightFt,
        stageClearanceFt: snap.stageClearanceFt,
        infrastructure: infraCopy,
        seatingConfig: seatingConfig.copy(),
        seats: snap.seats.map((k, v) => MapEntry(k, v.copy())),
      );
      temp.generateLayoutFromConfig(preserveAllocations: true);
      nextElements = temp.elements;
      nextSeats = temp.seats;
    } else {
      nextElements = snap.elements.map((e) => e.copy()).toList();
      _rotateSeatingElements90InPlace(
        nextElements,
        w: snap.widthFt,
        l: snap.lengthFt,
      );
      nextSeats = snap.seats.map((k, v) => MapEntry(k, v.copy()));
    }

    return PublishedSeatingSnapshot(
      version: snap.version,
      publishedAtIso: snap.publishedAtIso,
      publishedBy: snap.publishedBy,
      guestFacingLevel: snap.guestFacingLevel,
      widthFt: snap.widthFt,
      lengthFt: snap.lengthFt,
      heightFt: snap.heightFt,
      unit: snap.unit,
      orientation: snap.orientation,
      stageClearanceFt: snap.stageClearanceFt,
      infrastructure: infraCopy,
      elements: nextElements,
      seats: nextSeats,
    );
  }

  static void _rotateInfrastructureItems90(
    List<VenueInfrastructureItem> items, {
    required double oldW,
    required double oldL,
    required double newW,
    required double newL,
    required bool ccw,
  }) {
    for (final item in items) {
      final r = item.rect;
      if (item.type == 'door') {
        final oldWall = item.doorWall(oldW, oldL);
        final oldFlipped = item.doorFlipped;
        final String newWall;
        final bool newFlipped;
        final double nx;
        final double ny;
        if (ccw) {
          nx = r.top;
          ny = oldW - r.right;
          switch (oldWall) {
            case 'top':
              newWall = 'left';
              newFlipped = !oldFlipped;
            case 'left':
              newWall = 'bottom';
              newFlipped = oldFlipped;
            case 'bottom':
              newWall = 'right';
              newFlipped = !oldFlipped;
            default: // right
              newWall = 'top';
              newFlipped = oldFlipped;
          }
        } else {
          nx = oldL - r.bottom;
          ny = r.left;
          switch (oldWall) {
            case 'top':
              newWall = 'right';
              newFlipped = oldFlipped;
            case 'right':
              newWall = 'bottom';
              newFlipped = !oldFlipped;
            case 'bottom':
              newWall = 'left';
              newFlipped = oldFlipped;
            default: // left
              newWall = 'top';
              newFlipped = !oldFlipped;
          }
        }
        if (newWall == 'top' || newWall == 'bottom') {
          item.rotationDeg = newFlipped ? 180.0 : 0.0;
          item.xFt = nx
              .clamp(0.0, math.max(0.0, newW - item.effectiveWidthFt))
              .toDouble();
          item.yFt = newWall == 'top'
              ? 0.0
              : math.max(0.0, newL - item.effectiveDepthFt);
        } else {
          item.rotationDeg = newFlipped ? 270.0 : 90.0;
          item.xFt = newWall == 'left'
              ? 0.0
              : math.max(0.0, newW - item.effectiveWidthFt);
          item.yFt = ny
              .clamp(0.0, math.max(0.0, newL - item.effectiveDepthFt))
              .toDouble();
        }
      } else {
        if (ccw) {
          item.xFt = r.top;
          item.yFt = oldW - r.right;
          item.rotationDeg = (item.rotationDeg + 270.0) % 360.0;
        } else {
          item.xFt = oldL - r.bottom;
          item.yFt = r.left;
          item.rotationDeg = (item.rotationDeg + 90.0) % 360.0;
        }
        item.xFt = item.xFt
            .clamp(0.0, math.max(0.0, newW - item.effectiveWidthFt))
            .toDouble();
        item.yFt = item.yFt
            .clamp(0.0, math.max(0.0, newL - item.effectiveDepthFt))
            .toDouble();
      }
    }
  }

  static void _rotateSeatingElements90(
    List<SeatingElementModel> items, {
    required double oldW,
    required double oldL,
    required double newW,
    required double newL,
    required bool ccw,
  }) {
    for (final el in items) {
      final r = el.rect;
      if (ccw) {
        el.xFt = r.top;
        el.yFt = oldW - r.right;
        if (!el.isRoundTable) {
          el.rotationDeg = (el.rotationDeg + 270.0) % 360.0;
        }
      } else {
        el.xFt = oldL - r.bottom;
        el.yFt = r.left;
        if (!el.isRoundTable) {
          el.rotationDeg = (el.rotationDeg + 90.0) % 360.0;
        }
      }
      el.xFt = el.xFt
          .clamp(0.0, math.max(0.0, newW - el.effectiveWidthFt))
          .toDouble();
      el.yFt = el.yFt
          .clamp(0.0, math.max(0.0, newL - el.effectiveDepthFt))
          .toDouble();
    }
  }

  static PublishedSeatingSnapshot _rotatePublishedSnapshot90(
    PublishedSeatingSnapshot snap, {
    required bool ccw,
    required VenueOrientation nextOrientation,
  }) {
    final oldW = snap.widthFt;
    final oldL = snap.lengthFt;
    final newW = oldL;
    final newL = oldW;
    final infraCopy = snap.infrastructure.map((i) => i.copy()).toList();
    final elCopy = snap.elements.map((e) => e.copy()).toList();
    _rotateInfrastructureItems90(
      infraCopy,
      oldW: oldW,
      oldL: oldL,
      newW: newW,
      newL: newL,
      ccw: ccw,
    );
    _rotateSeatingElements90(
      elCopy,
      oldW: oldW,
      oldL: oldL,
      newW: newW,
      newL: newL,
      ccw: ccw,
    );
    return PublishedSeatingSnapshot(
      version: snap.version,
      publishedAtIso: snap.publishedAtIso,
      publishedBy: snap.publishedBy,
      guestFacingLevel: snap.guestFacingLevel,
      widthFt: newW,
      lengthFt: newL,
      heightFt: snap.heightFt,
      unit: snap.unit,
      orientation: nextOrientation,
      stageClearanceFt: snap.stageClearanceFt,
      infrastructure: infraCopy,
      elements: elCopy,
      seats: snap.seats.map((k, v) => MapEntry(k, v.copy())),
    );
  }

  // ---- Infrastructure management ----

  int countInfrastructureByType(String type) =>
      infrastructure.where((i) => i.type == type).length;

  /// Adds a new instance of [type] (supporting multiple Doors, Stages,
  /// Consoles, or Counters) with smart non-overlapping placement and returns it.
  VenueInfrastructureItem addInfrastructureInstance(
    String type, {
    VenuePhysicalConfig config = VenuePhysicalConfig.provisional,
  }) {
    final existingOfType = infrastructure.where((i) => i.type == type).toList();
    final seq = existingOfType.length + 1;
    String nextId(String base) {
      var candidate = seq == 1 ? base : '${base}_$seq';
      var n = seq;
      while (infrastructure.any((i) => i.id == candidate)) {
        n++;
        candidate = '${base}_$n';
      }
      return candidate;
    }

    final VenueInfrastructureItem item;
    if (type == 'stage') {
      final w = math.min(config.stageWidthFt, widthFt * 0.55);
      final d = math.min(config.stageDepthFt, lengthFt * 0.2);
      final offsetX = ((seq - 1) * 8.0) % math.max(1.0, widthFt - w);
      final baseX = seq == 1 ? (widthFt - w) / 2 : offsetX;
      final baseY = seq == 1
          ? 2.0
          : math.min(math.max(2.0, lengthFt - d - 2.0), 2.0 + (seq - 1) * 10.0);
      item = VenueInfrastructureItem(
        id: nextId('infra_stage'),
        type: 'stage',
        label: seq == 1 ? 'STAGE' : 'STAGE $seq',
        xFt: baseX.clamp(0.0, math.max(0.0, widthFt - w)).toDouble(),
        yFt: baseY.clamp(0.0, math.max(0.0, lengthFt - d)).toDouble(),
        widthFt: w,
        depthFt: d,
        heightFt: config.stageHeightFt,
        clearanceFt: stageClearanceFt,
      );
    } else if (type == 'door') {
      final w = math.min(config.doorWidthFt, widthFt * 0.25);
      final d = math.min(config.doorDepthFt, lengthFt * 0.12);
      final margin = math.min(4.0, math.min(widthFt, lengthFt) * 0.08);
      // Place successive doors around distinct wall positions so they never stack
      final slot = (seq - 1) % 4;
      late final double x;
      late final double y;
      late final double rot;
      if (slot == 0) {
        // Bottom-left
        x = math.max(margin, widthFt * 0.22);
        y = math.max(0.0, lengthFt - d);
        rot = 0;
      } else if (slot == 1) {
        // Bottom-right
        x = math.max(margin, widthFt * 0.72 - w / 2);
        y = math.max(0.0, lengthFt - d);
        rot = 0;
      } else if (slot == 2) {
        // Left wall
        x = 0.0;
        y = math.max(margin, lengthFt * 0.5 - w / 2);
        rot = 90;
      } else {
        // Right wall
        x = math.max(0.0, widthFt - d);
        y = math.max(margin, lengthFt * 0.5 - w / 2);
        rot = 90;
      }
      item = VenueInfrastructureItem(
        id: nextId('infra_door'),
        type: 'door',
        label: seq == 1 ? 'DOOR' : 'DOOR $seq',
        xFt: x,
        yFt: y,
        widthFt: w,
        depthFt: d,
        heightFt: config.doorHeightFt,
        rotationDeg: rot,
      );
      snapDoorToPerimeter(item, item.rect.centerX, item.rect.centerY);
    } else if (type == 'console') {
      final w = math.min(config.consoleWidthFt, widthFt * 0.3);
      final d = math.min(config.consoleDepthFt, lengthFt * 0.15);
      final rawX = (widthFt - w) / 2 + (seq - 1) * (w + 3.0);
      final wrappedX =
          rawX <= widthFt - w ? rawX : ((seq - 1) * 6.0) % math.max(1.0, widthFt - w);
      item = VenueInfrastructureItem(
        id: nextId('infra_console'),
        type: 'console',
        label: seq == 1 ? 'CONSOLE' : 'CONSOLE $seq',
        xFt: wrappedX.clamp(0.0, math.max(0.0, widthFt - w)).toDouble(),
        yFt: math.max(0.0, lengthFt - d - 6.0),
        widthFt: w,
        depthFt: d,
        heightFt: config.consoleHeightFt,
      );
    } else if (type == 'counter') {
      final w = math.min(config.counterWidthFt, widthFt * 0.32);
      final d = math.min(config.counterDepthFt, lengthFt * 0.12);
      final rawX = widthFt - w - 2.0 - (seq - 1) * (w + 3.0);
      item = VenueInfrastructureItem(
        id: nextId('infra_counter'),
        type: 'counter',
        label: seq == 1 ? 'COUNTER' : 'COUNTER $seq',
        xFt: rawX.clamp(0.0, math.max(0.0, widthFt - w)).toDouble(),
        yFt: math.max(0.0, lengthFt - d - 1.0),
        widthFt: w,
        depthFt: d,
        heightFt: config.counterHeightFt,
      );
    } else if (type == 'entry') {
      final w = math.min(config.entryWidthFt, widthFt * 0.25);
      final d = math.min(config.entryDepthFt, lengthFt * 0.12);
      item = VenueInfrastructureItem(
        id: nextId('infra_entry'),
        type: 'entry',
        label: 'ENTRY',
        xFt: 2.0,
        yFt: math.max(0.0, lengthFt - d - 1.0),
        widthFt: w,
        depthFt: d,
        heightFt: config.doorHeightFt,
      );
    } else {
      final w = math.min(config.exitWidthFt, widthFt * 0.25);
      final d = math.min(config.exitDepthFt, lengthFt * 0.12);
      item = VenueInfrastructureItem(
        id: nextId('infra_exit'),
        type: 'exit',
        label: 'EXIT',
        xFt: math.max(0.0, widthFt - w - 2.0),
        yFt: math.max(0.0, lengthFt - d - 1.0),
        widthFt: w,
        depthFt: d,
        heightFt: config.doorHeightFt,
      );
    }
    infrastructure.add(item);
    revision++;
    return item;
  }

  void removeInfrastructureById(String id) {
    final before = infrastructure.length;
    infrastructure.removeWhere((i) => i.id == id);
    if (infrastructure.length != before) {
      revision++;
    }
  }

  /// Rotates an infrastructure item by 90° (or flips Door swing hinge side).
  String? rotateInfrastructure(String id) {
    final idx = infrastructure.indexWhere((i) => i.id == id);
    if (idx == -1) return 'Infrastructure element not found.';
    final item = infrastructure[idx];

    if (item.type == 'door') {
      // Flip door swing hinge side while staying on the same wall
      final wall = item.doorWall(widthFt, lengthFt);
      final nextFlipped = !item.doorFlipped;
      if (wall == 'left' || wall == 'right') {
        item.rotationDeg = nextFlipped ? 270 : 90;
      } else {
        item.rotationDeg = nextFlipped ? 180 : 0;
      }
      revision++;
      return null;
    }

    final prevRot = item.rotationDeg;
    final prevX = item.xFt;
    final prevY = item.yFt;
    final centerX = item.rect.centerX;
    final centerY = item.rect.centerY;

    item.rotationDeg = (item.rotationDeg + 90) % 360;
    item.xFt = (centerX - item.effectiveWidthFt / 2)
        .clamp(0.0, math.max(0.0, widthFt - item.effectiveWidthFt))
        .toDouble();
    item.yFt = (centerY - item.effectiveDepthFt / 2)
        .clamp(0.0, math.max(0.0, lengthFt - item.effectiveDepthFt))
        .toDouble();

    final conflictErr = _checkInfrastructureConflict(item);
    if (conflictErr != null) {
      item.rotationDeg = prevRot;
      item.xFt = prevX;
      item.yFt = prevY;
      return conflictErr;
    }

    revision++;
    return null;
  }

  /// Read-only drop conflict check for dragging floor infrastructure to (nextXFt, nextYFt).
  String? checkInfrastructureDropConflict(
    String id,
    double nextXFt,
    double nextYFt,
  ) {
    final idx = infrastructure.indexWhere((i) => i.id == id);
    if (idx == -1) return 'Infrastructure element not found.';
    final item = infrastructure[idx];
    if (item.type == 'door' || item.type == 'entry' || item.type == 'exit') {
      return null;
    }
    final clampedX = nextXFt
        .clamp(0.0, math.max(0.0, widthFt - item.effectiveWidthFt))
        .toDouble();
    final clampedY = nextYFt
        .clamp(0.0, math.max(0.0, lengthFt - item.effectiveDepthFt))
        .toDouble();
    final probe = item.copy()
      ..xFt = clampedX
      ..yFt = clampedY;
    return _checkInfrastructureConflict(probe);
  }

  /// Checks whether floor infrastructure [probe] (or its Stage clearance)
  /// overlaps any other floor infrastructure, any Stage clearance, or seating.
  String? _checkInfrastructureConflict(VenueInfrastructureItem probe) {
    if (probe.type == 'door' || probe.type == 'entry' || probe.type == 'exit') {
      return null;
    }
    final probeRect = probe.rect;
    final probeClearance = probe.type == 'stage'
        ? probe.stageClearanceRect(
            clearanceFt: clearanceForStage(probe),
            venueWidthFt: widthFt,
            venueLengthFt: lengthFt,
          )
        : null;

    for (final other in infrastructure) {
      if (other.id == probe.id) continue;
      if (other.type == 'door' ||
          other.type == 'entry' ||
          other.type == 'exit') {
        continue;
      }
      final otherRect = other.rect;
      if (probeRect.overlaps(otherRect)) {
        return '${probe.label} cannot overlap ${other.label}.';
      }
      if (probeClearance != null && probeClearance.overlaps(otherRect)) {
        return 'Stage clearance zone cannot overlap ${other.label}.';
      }
      if (other.type == 'stage') {
        final otherClearance = other.stageClearanceRect(
          clearanceFt: clearanceForStage(other),
          venueWidthFt: widthFt,
          venueLengthFt: lengthFt,
        );
        if (probeRect.overlaps(otherClearance)) {
          return '${probe.label} cannot occupy the protected Stage clearance zone.';
        }
      }
    }

    for (final el in elements) {
      if (el.rect.overlaps(probeRect)) {
        return '${probe.label} conflicts with ${el.label}. Reposition the seating first.';
      }
      if (probeClearance != null && el.rect.overlaps(probeClearance)) {
        return 'Stage or its fixed clearance zone conflicts with ${el.label}. Reposition the seating first.';
      }
    }
    return null;
  }

  void toggleInfrastructure(
    String type, {
    VenuePhysicalConfig config = VenuePhysicalConfig.provisional,
  }) {
    final existingIdx = infrastructure.indexWhere((i) => i.type == type);
    if (existingIdx != -1) {
      infrastructure.removeAt(existingIdx);
      revision++;
      return;
    }
    addInfrastructureInstance(type, config: config);
  }

  /// Updates physical dimensions of an infrastructure item, clamping to venue bounds.
  void resizeInfrastructure(
    String id, {
    double? widthFt,
    double? depthFt,
    double? heightFt,
  }) {
    final idx = infrastructure.indexWhere((i) => i.id == id);
    if (idx == -1) return;
    final item = infrastructure[idx];
    if (widthFt != null && widthFt > 0) {
      item.widthFt = widthFt.clamp(1.0, this.widthFt).toDouble();
    }
    if (depthFt != null && depthFt > 0) {
      item.depthFt = depthFt.clamp(1.0, lengthFt).toDouble();
    }
    if (heightFt != null && heightFt > 0) {
      item.heightFt = heightFt.clamp(0.5, this.heightFt).toDouble();
    }
    if (item.type == 'door') {
      snapDoorToPerimeter(item, item.rect.centerX, item.rect.centerY);
    } else {
      item.xFt = item.xFt
          .clamp(0.0, math.max(0.0, this.widthFt - item.effectiveWidthFt))
          .toDouble();
      item.yFt = item.yFt
          .clamp(0.0, math.max(0.0, lengthFt - item.effectiveDepthFt))
          .toDouble();
    }
    revision++;
  }

  /// Snaps a door onto the closest perimeter wall (top, bottom, left, right)
  /// and slides it cleanly along that wall's axis away from rounded corners.
  void snapDoorToPerimeter(
    VenueInfrastructureItem door,
    double targetCenterX,
    double targetCenterY,
  ) {
    final cx = targetCenterX.clamp(0.0, widthFt).toDouble();
    final cy = targetCenterY.clamp(0.0, lengthFt).toDouble();
    final dTop = cy;
    final dBottom = lengthFt - cy;
    final dLeft = cx;
    final dRight = widthFt - cx;
    final minD = math.min(math.min(dTop, dBottom), math.min(dLeft, dRight));

    final flipped = door.doorFlipped;
    final cornerMargin = math.min(4.0, math.min(widthFt, lengthFt) * 0.08);
    if (minD == dBottom) {
      door.rotationDeg = flipped ? 180 : 0;
      final span = door.widthFt.clamp(2.0, math.max(2.0, widthFt - cornerMargin * 2));
      door.xFt = (cx - span / 2)
          .clamp(cornerMargin, math.max(cornerMargin, widthFt - span - cornerMargin))
          .toDouble();
      door.yFt = math.max(0.0, lengthFt - door.depthFt);
    } else if (minD == dTop) {
      door.rotationDeg = flipped ? 180 : 0;
      final span = door.widthFt.clamp(2.0, math.max(2.0, widthFt - cornerMargin * 2));
      door.xFt = (cx - span / 2)
          .clamp(cornerMargin, math.max(cornerMargin, widthFt - span - cornerMargin))
          .toDouble();
      door.yFt = 0.0;
    } else if (minD == dLeft) {
      door.rotationDeg = flipped ? 270 : 90;
      final span = door.widthFt.clamp(2.0, math.max(2.0, lengthFt - cornerMargin * 2));
      door.xFt = 0.0;
      door.yFt = (cy - span / 2)
          .clamp(cornerMargin, math.max(cornerMargin, lengthFt - span - cornerMargin))
          .toDouble();
    } else {
      door.rotationDeg = flipped ? 270 : 90;
      final span = door.widthFt.clamp(2.0, math.max(2.0, lengthFt - cornerMargin * 2));
      door.xFt = math.max(0.0, widthFt - door.depthFt);
      door.yFt = (cy - span / 2)
          .clamp(cornerMargin, math.max(cornerMargin, lengthFt - span - cornerMargin))
          .toDouble();
    }
  }

  /// Moves an infrastructure item within venue bounds.
  /// Doors snap and slide along the 4 perimeter walls of the venue.
  /// If moving Stage would cause the stage or its fixed clearance zone to
  /// overlap existing seating elements, rejects the move and returns an error.
  String? moveInfrastructure(String id, double nextXFt, double nextYFt) {
    final idx = infrastructure.indexWhere((i) => i.id == id);
    if (idx == -1) return 'Infrastructure element not found.';
    final item = infrastructure[idx];

    if (item.type == 'door') {
      snapDoorToPerimeter(item, nextXFt, nextYFt);
      revision++;
      return null;
    }

    final clampedX = nextXFt
        .clamp(0.0, math.max(0.0, widthFt - item.effectiveWidthFt))
        .toDouble();
    final clampedY = nextYFt
        .clamp(0.0, math.max(0.0, lengthFt - item.effectiveDepthFt))
        .toDouble();

    final probe = item.copy()
      ..xFt = clampedX
      ..yFt = clampedY;
    final conflictErr = _checkInfrastructureConflict(probe);
    if (conflictErr != null) {
      return conflictErr;
    }

    item.xFt = clampedX;
    item.yFt = clampedY;
    revision++;
    return null;
  }

  // ---- Seating Layout Generation (Screen 06) ----

  /// Generates all seating elements and individual SeatPositionModels from
  /// [seatingConfig] respecting physical dimensions, venue bounds, and the
  /// protected stage clearance zone. Preserves existing guest allocations for
  /// any matching stable Seat Allocation IDs when [preserveAllocations] is true.
  void generateLayoutFromConfig({
    VenuePhysicalConfig config = VenuePhysicalConfig.provisional,
    bool preserveAllocations = true,
  }) {
    final oldSeats = preserveAllocations
        ? Map<String, SeatPositionModel>.from(seats)
        : <String, SeatPositionModel>{};

    final newElements = <SeatingElementModel>[];
    final newSeats = <SeatPositionModel>[];
    layoutOverflowWarning = null;

    final margin = config.minSeatingSpacingFt;

    // Collect every forbidden obstacle zone: all Stages, all Stage Clearance
    // zones, and all non-door floor infrastructure (Consoles, Counters).
    final occupied = <VenueRectFt>[];
    for (final infra in infrastructure) {
      if (infra.type == 'door' ||
          infra.type == 'entry' ||
          infra.type == 'exit') {
        continue;
      }
      occupied.add(infra.rect);
      if (infra.type == 'stage') {
        occupied.add(
          infra.stageClearanceRect(
            clearanceFt: clearanceForStage(infra),
            venueWidthFt: widthFt,
            venueLengthFt: lengthFt,
          ),
        );
      }
    }

    // Determine Stage facing side so:
    //  1) Every seat faces the Stage (rows run parallel to Stage front edge).
    //  2) First seating line starts flush on the Stage clearance front line.
    //  3) Order away from Stage is strictly: Sofas -> Round Tables -> Theatre.
    final stageSide = primaryStageSide;
    VenueRectFt? primaryClearance;
    final primaryStage = stage;
    if (primaryStage != null) {
      primaryClearance = primaryStage.stageClearanceRect(
        clearanceFt: clearanceForStage(primaryStage),
        venueWidthFt: widthFt,
        venueLengthFt: lengthFt,
      );
    }

    final isHorizontalLines = stageSide == 'top' || stageSide == 'bottom';
    final advancePositive = stageSide == 'top' || stageSide == 'left';
    const flushEps = 1.0; // crisp visible separation from Stage Clearance line

    // Starting progression coordinate along the axis advancing away from Stage.
    double lineCursor;
    if (primaryClearance != null) {
      lineCursor = switch (stageSide) {
        'top' => primaryClearance.bottom + flushEps,
        'bottom' => primaryClearance.top - flushEps,
        'left' => primaryClearance.right + flushEps,
        _ => primaryClearance.left - flushEps, // right
      };
    } else {
      lineCursor = margin;
    }

    // Center lines along the primary Stage's span when available, else hall center.
    final double lateralSpan = isHorizontalLines ? widthFt : lengthFt;
    final double lateralCenter = primaryClearance != null
        ? (isHorizontalLines
            ? primaryClearance.centerX
            : primaryClearance.centerY)
        : lateralSpan / 2;

    // Proper generous base spacing from Stage clearance front to the last line,
    // stopping cleanly before opposite-wall obstacles (such as Console) so
    // seating rows stay aligned and never collide or jump into corners.
    final sofaLinesCount = (seatingConfig.sofa2Qty + seatingConfig.sofa3Qty) > 0
        ? ((seatingConfig.sofa2Qty + seatingConfig.sofa3Qty) /
                seatingConfig.sofasPerRow.clamp(1, 50))
            .ceil()
        : 0;
    final tableSeatsList = <int>[
      for (var i = 0; i < seatingConfig.table4Qty; i++) 4,
      for (var i = 0; i < seatingConfig.table6Qty; i++) 6,
      for (var i = 0; i < seatingConfig.table8Qty; i++) 8,
    ];
    final tablesPerRowClamped = seatingConfig.tablesPerRow.clamp(1, 30);
    final tableLinesCount = tableSeatsList.isNotEmpty
        ? (tableSeatsList.length / tablesPerRowClamped).ceil()
        : 0;
    var exactTablesDepth = 0.0;
    for (var start = 0; start < tableSeatsList.length; start += tablesPerRowClamped) {
      var rowMax = 0.0;
      final end = math.min(start + tablesPerRowClamped, tableSeatsList.length);
      for (var k = start; k < end; k++) {
        rowMax = math.max(rowMax, config.tableFootprintFt(tableSeatsList[k]));
      }
      exactTablesDepth += rowMax;
    }
    final theatreLinesCount = seatingConfig.theatreChairQty > 0
        ? (seatingConfig.theatreChairQty /
                seatingConfig.theatreChairsPerRow.clamp(1, 100))
            .ceil()
        : 0;
    final totalLinesCount = sofaLinesCount + tableLinesCount + theatreLinesCount;
    final activeSections = (sofaLinesCount > 0 ? 1 : 0) +
        (tableLinesCount > 0 ? 1 : 0) +
        (theatreLinesCount > 0 ? 1 : 0);

    final double estLatHalfSpan = math.max(
      primaryClearance != null
          ? (isHorizontalLines
                  ? primaryClearance.width
                  : primaryClearance.height) /
              2
          : lateralSpan * 0.35,
      28.0,
    );
    final double latBandMin = lateralCenter - estLatHalfSpan;
    final double latBandMax = lateralCenter + estLatHalfSpan;

    double farLimit = isHorizontalLines
        ? (advancePositive ? (lengthFt - margin) : margin)
        : (advancePositive ? (widthFt - margin) : margin);
    for (final infra in infrastructure) {
      if (infra.type == 'door' ||
          infra.type == 'entry' ||
          infra.type == 'exit' ||
          infra.id == primaryStage?.id) {
        continue;
      }
      final r = infra.rect;
      final obsLatStart = isHorizontalLines ? r.left : r.top;
      final obsLatEnd = isHorizontalLines ? r.right : r.bottom;
      if (obsLatEnd <= latBandMin || obsLatStart >= latBandMax) continue;
      final obsMainStart = isHorizontalLines ? r.top : r.left;
      final obsMainEnd = isHorizontalLines ? r.bottom : r.right;
      if (advancePositive) {
        if (obsMainStart > lineCursor + 10.0) {
          farLimit = math.min(farLimit, obsMainStart - 1.5);
        }
      } else {
        if (obsMainEnd < lineCursor - 10.0) {
          farLimit = math.max(farLimit, obsMainEnd + 1.5);
        }
      }
    }

    final double availMainDepth = math.max(
      10.0,
      advancePositive ? (farLimit - lineCursor) : (lineCursor - farLimit),
    );
    final double pureFurnitureDepth =
        sofaLinesCount * math.max(config.sofa2DepthFt, config.sofa3DepthFt) +
        exactTablesDepth +
        theatreLinesCount * config.chairDepthFt;
    final double baseSectionAisle = math.max(config.aisleClearanceFt, 4.5);
    final double baseGaps =
        math.max(0, sofaLinesCount - 1) * 3.5 +
        math.max(0, tableLinesCount - 1) * 3.5 +
        math.max(0, theatreLinesCount - 1) * 2.4 +
        math.max(0, activeSections - 1) * baseSectionAisle;
    final double estBaseDepth = pureFurnitureDepth + baseGaps;
    final double extraRowAir = (totalLinesCount > 1 && availMainDepth > estBaseDepth)
        ? ((availMainDepth - estBaseDepth) / (totalLinesCount - 1))
            .clamp(0.0, 2.2)
            .toDouble()
        : 0.0;
    final double gapScale = (baseGaps > 0 && availMainDepth < estBaseDepth)
        ? ((availMainDepth - pureFurnitureDepth) / baseGaps)
            .clamp(0.08, 1.0)
            .toDouble()
        : 1.0;

    final sofaLatGap = math.max(config.minSeatingSpacingFt, 2.5);
    final sofaRowGap = 3.5 * gapScale + extraRowAir;
    final tableLatGap = math.max(config.minSeatingSpacingFt * 1.4, 3.2);
    final tableRowGap = 3.5 * gapScale + extraRowAir;
    final theatreRowGap = 2.4 * gapScale + extraRowAir * 0.6;
    final sectionAisleGap = baseSectionAisle * gapScale;

    bool overflowDetected = false;

    bool overlapsAny(VenueRectFt r) {
      for (final o in occupied) {
        if (r.overlaps(o)) return true;
      }
      return false;
    }

    /// Places an item of effective size (effW × effH) at preferred (prefX, prefY),
    /// scanning away from Stage if an obstacle (Console/Counter/etc.) blocks it.
    (double x, double y, bool ok) findFreeSpot(
      double prefX,
      double prefY,
      double effW,
      double effH,
    ) {
      final maxValidX = math.max(0.0, widthFt - effW);
      final maxValidY = math.max(0.0, lengthFt - effH);

      bool isValidAt(double cx, double cy) {
        if (cx < -0.02 || cy < -0.02) return false;
        if (cx + effW > widthFt + 0.02 || cy + effH > lengthFt + 0.02) {
          return false;
        }
        final cand = VenueRectFt(
          left: cx.clamp(0.0, maxValidX).toDouble(),
          top: cy.clamp(0.0, maxValidY).toDouble(),
          width: effW,
          height: effH,
        );
        return !overlapsAny(cand);
      }

      if (isValidAt(prefX, prefY)) {
        return (
          prefX.clamp(0.0, maxValidX).toDouble(),
          prefY.clamp(0.0, maxValidY).toDouble(),
          true,
        );
      }

      // Try nudging laterally on the same line, then advancing away from Stage.
      final stepMain = math.max(1.5, math.min(isHorizontalLines ? effH : effW, 3.5));
      final stepLat = math.max(1.5, math.min(isHorizontalLines ? effW * 0.5 : effH * 0.5, 3.5));

      final clampedPrefX = prefX.clamp(0.0, maxValidX).toDouble();
      final clampedPrefY = prefY.clamp(0.0, maxValidY).toDouble();

      if (isHorizontalLines) {
        final dir = advancePositive ? 1.0 : -1.0;
        for (var offset = 0.0; offset <= lengthFt; offset += stepMain) {
          final cy = clampedPrefY + dir * offset;
          if (cy < 0 || cy > maxValidY) continue;
          if (isValidAt(clampedPrefX, cy)) return (clampedPrefX, cy, true);
          for (var d = stepLat; d <= widthFt; d += stepLat) {
            final rightX = clampedPrefX + d;
            if (rightX <= maxValidX && isValidAt(rightX, cy)) {
              return (rightX, cy, true);
            }
            final leftX = clampedPrefX - d;
            if (leftX >= 0 && isValidAt(leftX, cy)) {
              return (leftX, cy, true);
            }
          }
        }
      } else {
        final dir = advancePositive ? 1.0 : -1.0;
        for (var offset = 0.0; offset <= widthFt; offset += stepMain) {
          final cx = clampedPrefX + dir * offset;
          if (cx < 0 || cx > maxValidX) continue;
          if (isValidAt(cx, clampedPrefY)) return (cx, clampedPrefY, true);
          for (var d = stepLat; d <= lengthFt; d += stepLat) {
            final downY = clampedPrefY + d;
            if (downY <= maxValidY && isValidAt(cx, downY)) {
              return (cx, downY, true);
            }
            final upY = clampedPrefY - d;
            if (upY >= 0 && isValidAt(cx, upY)) {
              return (cx, upY, true);
            }
          }
        }
      }

      // Final full-floor fallback scan
      for (var y = margin; y <= maxValidY + 0.01; y += stepMain) {
        for (var x = margin; x <= maxValidX + 0.01; x += stepLat) {
          final cx = x.clamp(0.0, maxValidX).toDouble();
          final cy = y.clamp(0.0, maxValidY).toDouble();
          if (isValidAt(cx, cy)) return (cx, cy, true);
        }
      }
      return (clampedPrefX, clampedPrefY, false);
    }

    double centeredLateralStart(double totalLatLen) {
      final ideal = lateralCenter - totalLatLen / 2;
      final maxStart = math.max(margin, lateralSpan - margin - totalLatLen);
      return ideal.clamp(margin, maxStart).toDouble();
    }

    double mainPosForDepth(double depth) =>
        advancePositive ? lineCursor : (lineCursor - depth);

    void advanceLine(double maxDepth, double gap) {
      if (advancePositive) {
        lineCursor += maxDepth + gap;
      } else {
        lineCursor -= maxDepth + gap;
      }
    }

    SeatPositionModel buildSeat({
      required String seatId,
      required String elementId,
      required String seatingType,
      String? displaySeatCode,
      int? rowNumber,
      int? tableNumber,
      int? sofaNumber,
      required int chairNumber,
    }) {
      final prev = oldSeats[seatId];
      if (prev != null) {
        return SeatPositionModel(
          seatId: seatId,
          elementId: elementId,
          seatingType: seatingType,
          displaySeatCode: displaySeatCode,
          rowNumber: rowNumber,
          tableNumber: tableNumber,
          sofaNumber: sofaNumber,
          chairNumber: chairNumber,
          status: prev.status,
          allocatedGuestId: prev.allocatedGuestId,
          allocatedGuestName: prev.allocatedGuestName,
        );
      }
      return SeatPositionModel(
        seatId: seatId,
        elementId: elementId,
        seatingType: seatingType,
        displaySeatCode: displaySeatCode,
        rowNumber: rowNumber,
        tableNumber: tableNumber,
        sofaNumber: sofaNumber,
        chairNumber: chairNumber,
      );
    }

    final lineRotationDeg = isHorizontalLines ? 0.0 : 90.0;

    // 1. Sofa Seating (First line directly facing Stage, starting at clearance front)
    final allSofas = <(int seats, double w, double d)>[
      for (var i = 0; i < seatingConfig.sofa2Qty; i++)
        (2, config.sofa2WidthFt, config.sofa2DepthFt),
      for (var i = 0; i < seatingConfig.sofa3Qty; i++)
        (3, config.sofa3WidthFt, config.sofa3DepthFt),
    ];

    if (allSofas.isNotEmpty) {
      final perRow = seatingConfig.sofasPerRow.clamp(1, 50);
      var sofaRow = 1;
      for (var start = 0; start < allSofas.length; start += perRow) {
        final chunk = allSofas.sublist(
          start,
          math.min(start + perRow, allSofas.length),
        );
        final lineTotalLat = chunk.fold<double>(0, (s, e) => s + e.$2) +
            (chunk.length - 1) * sofaLatGap;
        var latPos = centeredLateralStart(lineTotalLat);
        var lineMaxDepth = 0.0;

        for (var j = 0; j < chunk.length; j++) {
          final sofa = chunk[j];
          final sofaNum = j + 1;
          final sStr = sofaNum.toString().padLeft(2, '0');
          final sofaCode = 'S${sofa.$1} R$sofaRow $sStr';
          final elId = 'el_S${sofa.$1}_R${sofaRow}_$sStr';
          final seatIds = <String>[];
          for (var c = 1; c <= sofa.$1; c++) {
            final sid = '$sofaCode#$c';
            seatIds.add(sid);
            newSeats.add(buildSeat(
              seatId: sid,
              elementId: elId,
              seatingType: '${sofa.$1}-Seater Sofa',
              displaySeatCode: sofaCode,
              rowNumber: sofaRow,
              sofaNumber: sofaNum,
              chairNumber: c,
            ));
          }

          final effW = isHorizontalLines ? sofa.$2 : sofa.$3;
          final effH = isHorizontalLines ? sofa.$3 : sofa.$2;
          final prefX = isHorizontalLines ? latPos : mainPosForDepth(effW);
          final prefY = isHorizontalLines ? mainPosForDepth(effH) : latPos;

          final spot = findFreeSpot(prefX, prefY, effW, effH);
          if (!spot.$3) overflowDetected = true;
          occupied.add(
            VenueRectFt(left: spot.$1, top: spot.$2, width: effW, height: effH),
          );

          newElements.add(SeatingElementModel(
            id: elId,
            kind: sofa.$1 == 2 ? 'sofa2' : 'sofa3',
            label: sofaCode,
            xFt: spot.$1,
            yFt: spot.$2,
            widthFt: sofa.$2,
            depthFt: sofa.$3,
            rotationDeg: lineRotationDeg,
            seatIds: seatIds,
            rowNumber: sofaRow,
            sofaNumber: sofaNum,
          ));
          latPos = (isHorizontalLines ? spot.$1 : spot.$2) + sofa.$2 + sofaLatGap;
          lineMaxDepth = math.max(lineMaxDepth, sofa.$3);
        }
        final isLastSofaRow = start + perRow >= allSofas.length;
        advanceLine(lineMaxDepth, isLastSofaRow ? sectionAisleGap : sofaRowGap);
        sofaRow++;
      }
    }

    // 2. Round Table Seating (Cabaret — behind Sofas, open arc dynamically facing Stage)
    final allTables = <int>[
      for (var i = 0; i < seatingConfig.table4Qty; i++) 4,
      for (var i = 0; i < seatingConfig.table6Qty; i++) 6,
      for (var i = 0; i < seatingConfig.table8Qty; i++) 8,
    ];

    if (allTables.isNotEmpty) {
      final perRow = seatingConfig.tablesPerRow.clamp(1, 30);
      var tableIdx = 1;
      var tableRow = 1;
      for (var start = 0; start < allTables.length; start += perRow) {
        final chunk = allTables.sublist(
          start,
          math.min(start + perRow, allTables.length),
        );
        final lineTotalLat = chunk.fold<double>(
              0,
              (s, seats) => s + config.tableFootprintFt(seats),
            ) +
            (chunk.length - 1) * tableLatGap;
        var latPos = centeredLateralStart(lineTotalLat);
        var lineMaxDepth = 0.0;

        for (final seatCount in chunk) {
          final foot = config.tableFootprintFt(seatCount);
          final elId = 'el_T${tableIdx}_R$tableRow';
          final seatIds = <String>[];
          for (var c = 1; c <= seatCount; c++) {
            final sid = 'T$tableIdx R$tableRow C$c';
            seatIds.add(sid);
            newSeats.add(buildSeat(
              seatId: sid,
              elementId: elId,
              seatingType: '$seatCount-Seater Round Table',
              displaySeatCode: sid,
              rowNumber: tableRow,
              tableNumber: tableIdx,
              chairNumber: c,
            ));
          }

          final prefX = isHorizontalLines ? latPos : mainPosForDepth(foot);
          final prefY = isHorizontalLines ? mainPosForDepth(foot) : latPos;
          final spot = findFreeSpot(prefX, prefY, foot, foot);
          if (!spot.$3) overflowDetected = true;
          occupied.add(
            VenueRectFt(left: spot.$1, top: spot.$2, width: foot, height: foot),
          );

          newElements.add(SeatingElementModel(
            id: elId,
            kind: 'table$seatCount',
            label: 'T$tableIdx',
            xFt: spot.$1,
            yFt: spot.$2,
            widthFt: foot,
            depthFt: foot,
            seatIds: seatIds,
            rowNumber: tableRow,
            tableNumber: tableIdx,
          ));

          latPos = (isHorizontalLines ? spot.$1 : spot.$2) + foot + tableLatGap;
          lineMaxDepth = math.max(lineMaxDepth, foot);
          tableIdx++;
        }
        final isLastTableRow = start + perRow >= allTables.length;
        advanceLine(
          lineMaxDepth,
          isLastTableRow ? sectionAisleGap : tableRowGap,
        );
        tableRow++;
      }
    }

    // 3. Theatre Seating (Rows behind Round Tables, oriented parallel to & facing Stage)
    if (seatingConfig.theatreChairQty > 0) {
      final perRow = seatingConfig.theatreChairsPerRow.clamp(1, 100);
      final totalChairs = seatingConfig.theatreChairQty;
      final rowCount = (totalChairs / perRow).ceil();
      const chairGap = 0.35;

      for (var r = 1; r <= rowCount; r++) {
        final chairsInRow = math.min(perRow, totalChairs - (r - 1) * perRow);
        final rowW =
            chairsInRow * config.chairWidthFt + (chairsInRow - 1) * chairGap;
        final rowD = config.chairDepthFt;
        final elId = 'el_TH_R$r';

        final seatIds = <String>[];
        for (var c = 1; c <= chairsInRow; c++) {
          final sid = 'TH-R$r C$c';
          seatIds.add(sid);
          newSeats.add(buildSeat(
            seatId: sid,
            elementId: elId,
            seatingType: 'Theatre Chair',
            displaySeatCode: sid,
            rowNumber: r,
            chairNumber: c,
          ));
        }

        final effW = isHorizontalLines ? rowW : rowD;
        final effH = isHorizontalLines ? rowD : rowW;
        final latStart = centeredLateralStart(rowW);
        final prefX = isHorizontalLines ? latStart : mainPosForDepth(effW);
        final prefY = isHorizontalLines ? mainPosForDepth(effH) : latStart;

        final spot = findFreeSpot(prefX, prefY, effW, effH);
        if (!spot.$3) overflowDetected = true;
        occupied.add(
          VenueRectFt(left: spot.$1, top: spot.$2, width: effW, height: effH),
        );

        newElements.add(SeatingElementModel(
          id: elId,
          kind: 'theatreRow',
          label: 'TH-R$r',
          xFt: spot.$1,
          yFt: spot.$2,
          widthFt: rowW,
          depthFt: rowD,
          rotationDeg: lineRotationDeg,
          seatIds: seatIds,
          rowNumber: r,
        ));

        advanceLine(rowD, theatreRowGap);
      }
    }

    elements = newElements;
    seats = {for (final s in newSeats) s.seatId: s};

    if (overflowDetected) {
      layoutOverflowWarning =
          'Configured seating (${seats.length} seats) exceeds the physical venue dimensions ($formattedDimensions). Reduce seating quantities or increase venue dimensions rather than shrinking furniture.';
    }
    revision++;
  }

  // ---- Layout editing validation & movement ----

  /// Returns which wall the primary Stage sits closest to:
  /// `'top'`, `'bottom'`, `'left'`, or `'right'`.
  String get primaryStageSide {
    final s = stage;
    if (s == null) return 'top';
    final r = s.rect;
    final distTop = r.top;
    final distBottom = lengthFt - r.bottom;
    final distLeft = r.left;
    final distRight = widthFt - r.right;
    if (r.width > r.height * 1.15) {
      return distTop <= distBottom ? 'top' : 'bottom';
    }
    if (r.height > r.width * 1.15) {
      return distLeft <= distRight ? 'left' : 'right';
    }
    if (math.min(distTop, distBottom) <= math.min(distLeft, distRight)) {
      return distTop <= distBottom ? 'top' : 'bottom';
    }
    return distLeft <= distRight ? 'left' : 'right';
  }

  /// Collects merged distinct row bands `(start, end)` along the main seating
  /// axis (Y when Stage is top/bottom; X when Stage is left/right) excluding
  /// [ignoreElementId].
  List<(double start, double end)> _rowBands({String? ignoreElementId}) {
    final horizontal = primaryStageSide == 'top' || primaryStageSide == 'bottom';
    final raw = <(double, double)>[];
    for (final e in elements) {
      if (e.id == ignoreElementId) continue;
      final r = e.rect;
      raw.add(horizontal ? (r.top, r.bottom) : (r.left, r.right));
    }
    if (raw.isEmpty) return const [];
    raw.sort((a, b) => a.$1.compareTo(b.$1));
    final merged = <(double, double)>[raw.first];
    for (var i = 1; i < raw.length; i++) {
      final cur = raw[i];
      final prev = merged.last;
      if (cur.$1 <= prev.$2 + 0.6) {
        merged[merged.length - 1] = (prev.$1, math.max(prev.$2, cur.$2));
      } else {
        merged.add(cur);
      }
    }
    return merged;
  }

  /// Snaps a dragged seating element crisply onto a nearby row line when moving
  /// from row to row (within ±1.8 ft of a row band center).
  (double x, double y) snapSeatingToRowLine(
    String elementId,
    double nextXFt,
    double nextYFt,
  ) {
    final idx = elements.indexWhere((e) => e.id == elementId);
    if (idx == -1) return (nextXFt, nextYFt);
    final el = elements[idx];
    final maxX = math.max(0.0, widthFt - el.effectiveWidthFt);
    final maxY = math.max(0.0, lengthFt - el.effectiveDepthFt);
    var cx = nextXFt.clamp(0.0, maxX).toDouble();
    var cy = nextYFt.clamp(0.0, maxY).toDouble();

    final bands = _rowBands(ignoreElementId: elementId);
    if (bands.isEmpty) return (cx, cy);
    final horizontal = primaryStageSide == 'top' || primaryStageSide == 'bottom';

    if (horizontal) {
      final candCenter = cy + el.effectiveDepthFt / 2;
      double? bestY;
      var bestDist = 1.8;
      for (final b in bands) {
        final bCenter = (b.$1 + b.$2) / 2;
        final d = (candCenter - bCenter).abs();
        if (d < bestDist) {
          bestDist = d;
          bestY = (bCenter - el.effectiveDepthFt / 2).clamp(0.0, maxY).toDouble();
        }
      }
      if (bestY != null) cy = bestY;
    } else {
      final candCenter = cx + el.effectiveWidthFt / 2;
      double? bestX;
      var bestDist = 1.8;
      for (final b in bands) {
        final bCenter = (b.$1 + b.$2) / 2;
        final d = (candCenter - bCenter).abs();
        if (d < bestDist) {
          bestDist = d;
          bestX = (bCenter - el.effectiveWidthFt / 2).clamp(0.0, maxX).toDouble();
        }
      }
      if (bestX != null) cx = bestX;
    }
    return (cx, cy);
  }

  /// Checks whether [candidate] seating rect overlaps ANY Stage, Stage Clearance,
  /// Console/Counter, another seating element, or sits illegally in the aisle
  /// between two rows.
  String? _checkSeatingRectConflict(
    VenueRectFt candidate, {
    String? ignoreElementId,
    bool enforceRowAlignment = false,
  }) {
    for (final infra in infrastructure) {
      if (infra.type == 'door' ||
          infra.type == 'entry' ||
          infra.type == 'exit') {
        continue;
      }
      if (candidate.overlaps(infra.rect)) {
        return infra.type == 'stage'
            ? 'Seating cannot overlap the Stage.'
            : 'Seating cannot overlap ${infra.label}.';
      }
      if (infra.type == 'stage') {
        final cRect = infra.stageClearanceRect(
          clearanceFt: clearanceForStage(infra),
          venueWidthFt: widthFt,
          venueLengthFt: lengthFt,
        );
        if (candidate.overlaps(cRect)) {
          return 'Seating cannot occupy the protected Stage-to-Seating clearance zone.';
        }
      }
    }
    for (final other in elements) {
      if (other.id == ignoreElementId) continue;
      if (candidate.overlaps(other.rect)) {
        return 'Seating cannot overlap ${other.label}.';
      }
    }

    // Row-to-row rule: seating can move within a row, from row to row, or
    // cleanly past the outer rows, but CANNOT be placed in the walking aisle
    // in between two existing rows.
    if (enforceRowAlignment) {
      final bands = _rowBands(ignoreElementId: ignoreElementId);
      if (bands.length >= 2) {
        final horizontal =
            primaryStageSide == 'top' || primaryStageSide == 'bottom';
        final cStart = horizontal ? candidate.top : candidate.left;
        final cEnd = horizontal ? candidate.bottom : candidate.right;
        final cCenter = (cStart + cEnd) / 2;

        final alignedToRow = bands.any((b) {
          final bCenter = (b.$1 + b.$2) / 2;
          return (cCenter - bCenter).abs() <= 1.2 ||
              (cStart >= b.$1 - 0.8 && cEnd <= b.$2 + 0.8);
        });
        final cleanlyBeforeFirst = cEnd <= bands.first.$1 - 1.5;
        final cleanlyAfterLast = cStart >= bands.last.$2 + 1.5;

        if (!alignedToRow && !cleanlyBeforeFirst && !cleanlyAfterLast) {
          return 'Cannot place seating in between rows — align on a row line.';
        }
      }
    }
    return null;
  }

  /// Read-only drop conflict check for dragging a seating element to (nextXFt, nextYFt).
  String? checkSeatingDropConflict(
    String elementId,
    double nextXFt,
    double nextYFt,
  ) {
    final idx = elements.indexWhere((e) => e.id == elementId);
    if (idx == -1) return 'Seating element not found.';
    final el = elements[idx];
    final maxX = math.max(0.0, widthFt - el.effectiveWidthFt);
    final maxY = math.max(0.0, lengthFt - el.effectiveDepthFt);
    final clampedX = nextXFt.clamp(0.0, maxX).toDouble();
    final clampedY = nextYFt.clamp(0.0, maxY).toDouble();
    final candidate = VenueRectFt(
      left: clampedX,
      top: clampedY,
      width: el.effectiveWidthFt,
      height: el.effectiveDepthFt,
    );
    return _checkSeatingRectConflict(
      candidate,
      ignoreElementId: el.id,
      enforceRowAlignment: true,
    );
  }

  /// Attempts to move a seating element; enforces venue boundary, protected
  /// stage clearance zones, infrastructure, row-to-row placement (blocking
  /// drops in between rows), and zero overlap with other seating.
  String? moveSeatingElement(String elementId, double nextXFt, double nextYFt) {
    final idx = elements.indexWhere((e) => e.id == elementId);
    if (idx == -1) return 'Seating element not found.';
    final el = elements[idx];
    final snapped = snapSeatingToRowLine(elementId, nextXFt, nextYFt);
    final clampedX = snapped.$1;
    final clampedY = snapped.$2;

    final candidate = VenueRectFt(
      left: clampedX,
      top: clampedY,
      width: el.effectiveWidthFt,
      height: el.effectiveDepthFt,
    );

    final conflictErr = _checkSeatingRectConflict(
      candidate,
      ignoreElementId: el.id,
      enforceRowAlignment: true,
    );
    if (conflictErr != null) {
      return conflictErr;
    }

    el.xFt = clampedX;
    el.yFt = clampedY;
    revision++;
    return null;
  }

  String? rotateSeatingElement(String elementId, {double deltaDeg = 90}) {
    final idx = elements.indexWhere((e) => e.id == elementId);
    if (idx == -1) return 'Seating element not found.';
    final el = elements[idx];
    final prevRot = el.rotationDeg;
    final nextRot = (el.rotationDeg + deltaDeg) % 360;
    el.rotationDeg = nextRot;

    final maxX = math.max(0.0, widthFt - el.effectiveWidthFt);
    final maxY = math.max(0.0, lengthFt - el.effectiveDepthFt);
    final clampedX = el.xFt.clamp(0.0, maxX).toDouble();
    final clampedY = el.yFt.clamp(0.0, maxY).toDouble();
    final candidate = VenueRectFt(
      left: clampedX,
      top: clampedY,
      width: el.effectiveWidthFt,
      height: el.effectiveDepthFt,
    );
    final conflictErr =
        _checkSeatingRectConflict(candidate, ignoreElementId: el.id);
    if (conflictErr != null) {
      el.rotationDeg = prevRot;
      return conflictErr;
    }
    el.xFt = clampedX;
    el.yFt = clampedY;
    revision++;
    return null;
  }

  /// Returns IDs of all seating elements currently overlapping another seating
  /// element, any stage/clearance/console/counter, or extending beyond bounds.
  Set<String> detectPlacementConflicts() {
    final conflicts = <String>{};
    for (var i = 0; i < elements.length; i++) {
      final a = elements[i];
      final ra = a.rect;
      if (!ra.isInsideVenue(widthFt, lengthFt) ||
          _checkSeatingRectConflict(ra, ignoreElementId: a.id) != null) {
        conflicts.add(a.id);
      }
    }
    return conflicts;
  }

  // ---- Transactional Seat Allocation Operations (Screen 07) ----

  SeatPositionModel? seatForGuest(String guestId) {
    for (final s in seats.values) {
      if (s.isAllocated && s.allocatedGuestId == guestId) return s;
    }
    return null;
  }

  String? allocateSeat({
    required String seatId,
    required String guestId,
    required String guestName,
    bool allowReassignGuest = true,
  }) {
    final seat = seats[seatId];
    if (seat == null) return 'Seat $seatId does not exist in this venue.';
    if (seat.status == SeatStatus.blocked) {
      return 'Seat $seatId is blocked and cannot be allocated.';
    }
    if (seat.isAllocated && seat.allocatedGuestId != guestId) {
      return 'Seat $seatId is already allocated to ${seat.allocatedGuestName}.';
    }

    final existingSeat = seatForGuest(guestId);
    if (existingSeat != null && existingSeat.seatId != seatId) {
      if (!allowReassignGuest) {
        return 'Guest $guestName is already allocated to ${existingSeat.seatId}.';
      }
      existingSeat.status = SeatStatus.available;
      existingSeat.allocatedGuestId = null;
      existingSeat.allocatedGuestName = null;
    }

    seat.status = SeatStatus.allocated;
    seat.allocatedGuestId = guestId;
    seat.allocatedGuestName = guestName;
    revision++;
    return null;
  }

  String? removeAllocation(String seatId) {
    final seat = seats[seatId];
    if (seat == null) return 'Seat $seatId not found.';
    seat.status = SeatStatus.available;
    seat.allocatedGuestId = null;
    seat.allocatedGuestName = null;
    revision++;
    return null;
  }

  String? swapSeats(String seatIdA, String seatIdB) {
    final a = seats[seatIdA];
    final b = seats[seatIdB];
    if (a == null || b == null) return 'Invalid seat selection.';
    if (a.status == SeatStatus.blocked || b.status == SeatStatus.blocked) {
      return 'Cannot swap with a blocked seat.';
    }
    final tmpStatus = a.status;
    final tmpGuestId = a.allocatedGuestId;
    final tmpGuestName = a.allocatedGuestName;

    a.status = b.status;
    a.allocatedGuestId = b.allocatedGuestId;
    a.allocatedGuestName = b.allocatedGuestName;

    b.status = tmpStatus;
    b.allocatedGuestId = tmpGuestId;
    b.allocatedGuestName = tmpGuestName;
    revision++;
    return null;
  }

  String? reserveSeat(String seatId) {
    final seat = seats[seatId];
    if (seat == null) return 'Seat $seatId not found.';
    if (seat.isAllocated) {
      return 'Remove guest allocation before reserving seat $seatId.';
    }
    seat.status = SeatStatus.reserved;
    revision++;
    return null;
  }

  String? blockSeat(String seatId) {
    final seat = seats[seatId];
    if (seat == null) return 'Seat $seatId not found.';
    if (seat.isAllocated) {
      return 'Remove guest allocation before blocking seat $seatId.';
    }
    seat.status = SeatStatus.blocked;
    revision++;
    return null;
  }

  String? releaseSeat(String seatId) {
    final seat = seats[seatId];
    if (seat == null) return 'Seat $seatId not found.';
    seat.status = SeatStatus.available;
    seat.allocatedGuestId = null;
    seat.allocatedGuestName = null;
    revision++;
    return null;
  }

  /// Checks for any unresolved allocation conflicts before publishing.
  List<String> findAllocationConflicts() {
    final issues = <String>[];
    final seenGuests = <String, String>{};
    for (final s in seats.values) {
      if (s.status == SeatStatus.blocked && s.allocatedGuestId != null) {
        issues.add('Blocked seat ${s.seatId} still references a guest.');
      }
      if (s.isAllocated) {
        final gid = s.allocatedGuestId!;
        if (seenGuests.containsKey(gid)) {
          issues.add(
              'Duplicate allocation for Guest $gid on ${seenGuests[gid]} and ${s.seatId}.');
        } else {
          seenGuests[gid] = s.seatId;
        }
      }
    }
    final placementConflicts = detectPlacementConflicts();
    if (placementConflicts.isNotEmpty) {
      issues.add(
          '${placementConflicts.length} seating element(s) have placement or clearance conflicts.');
    }
    return issues;
  }

  /// Publishes the current seating plan into an immutable [PublishedSeatingSnapshot].
  String? publishPlan({
    required String publishedBy,
    GuestFacingDetailLevel? detailLevel,
  }) {
    final conflicts = findAllocationConflicts();
    if (conflicts.isNotEmpty) {
      return conflicts.first;
    }
    if (detailLevel != null) {
      guestFacingLevel = detailLevel;
    }
    final nextVersion = (publishedSnapshot?.version ?? 0) + 1;
    publishedSnapshot = PublishedSeatingSnapshot(
      version: nextVersion,
      publishedAtIso: DateTime.now().toIso8601String(),
      publishedBy: publishedBy,
      guestFacingLevel: guestFacingLevel,
      widthFt: widthFt,
      lengthFt: lengthFt,
      heightFt: heightFt,
      unit: unit,
      orientation: orientation,
      stageClearanceFt: stageClearanceFt,
      infrastructure: infrastructure.map((e) => e.copy()).toList(),
      elements: elements.map((e) => e.copy()).toList(),
      seats: seats.map((k, v) => MapEntry(k, v.copy())),
    );
    status = VenuePublicationStatus.published;
    revision++;
    return null;
  }

  /// Reopens a published plan as draft WITHOUT clearing [publishedSnapshot],
  /// so guests continue to see the previously published seating until republished.
  void reopenAsDraft() {
    status = VenuePublicationStatus.draft;
    revision++;
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'eventId': eventId,
        'eventName': eventName,
        'clientName': clientName,
        'name': name,
        'orientation': orientation.name,
        'unit': unit.name,
        'widthFt': widthFt,
        'lengthFt': lengthFt,
        'heightFt': heightFt,
        'stageClearanceFt': stageClearanceFt,
        'status': status.name,
        'guestFacingLevel': guestFacingLevel.name,
        'revision': revision,
        'layoutOverflowWarning': layoutOverflowWarning,
        'infrastructure': infrastructure.map((e) => e.toJson()).toList(),
        'seatingConfig': seatingConfig.toJson(),
        'elements': elements.map((e) => e.toJson()).toList(),
        'seats': seats.map((k, v) => MapEntry(k, v.toJson())),
        'publishedSnapshot': publishedSnapshot?.toJson(),
      };

  factory VenueSeatingRecord.fromJson(Map<String, dynamic> j) =>
      VenueSeatingRecord(
        id: j['id'] as String,
        eventId: j['eventId'] as String? ?? 'ev_concert',
        eventName: j['eventName'] as String? ??
            'International Band Music Concert',
        clientName: j['clientName'] as String? ?? 'ABC Enterprises',
        name: j['name'] as String? ?? 'Grand Ballroom',
        orientation: VenueOrientation.values.firstWhere(
          (o) => o.name == j['orientation'],
          orElse: () => VenueOrientation.portrait,
        ),
        unit: VenueUnit.values.firstWhere(
          (u) => u.name == j['unit'],
          orElse: () => VenueUnit.feet,
        ),
        widthFt: (j['widthFt'] as num?)?.toDouble() ?? 80,
        lengthFt: (j['lengthFt'] as num?)?.toDouble() ?? 120,
        heightFt: (j['heightFt'] as num?)?.toDouble() ?? 18,
        stageClearanceFt: (j['stageClearanceFt'] as num?)?.toDouble() ?? 15,
        status: VenuePublicationStatus.values.firstWhere(
          (s) => s.name == j['status'],
          orElse: () => VenuePublicationStatus.draft,
        ),
        guestFacingLevel: GuestFacingDetailLevel.values.firstWhere(
          (l) => l.name == j['guestFacingLevel'],
          orElse: () => GuestFacingDetailLevel.tableOrRowAndSeat,
        ),
        revision: j['revision'] as int? ?? 1,
        layoutOverflowWarning: j['layoutOverflowWarning'] as String?,
        infrastructure: (j['infrastructure'] as List<dynamic>? ?? [])
            .map((e) =>
                VenueInfrastructureItem.fromJson(e as Map<String, dynamic>))
            .toList(),
        seatingConfig: j['seatingConfig'] != null
            ? SeatingConfigModel.fromJson(
                j['seatingConfig'] as Map<String, dynamic>)
            : SeatingConfigModel(),
        elements: (j['elements'] as List<dynamic>? ?? [])
            .map((e) => SeatingElementModel.fromJson(e as Map<String, dynamic>))
            .toList(),
        seats: (j['seats'] as Map<String, dynamic>? ?? {}).map(
          (k, v) => MapEntry(
            k,
            SeatPositionModel.fromJson(v as Map<String, dynamic>),
          ),
        ),
        publishedSnapshot: j['publishedSnapshot'] != null
            ? PublishedSeatingSnapshot.fromJson(
                j['publishedSnapshot'] as Map<String, dynamic>)
            : null,
      );

  VenueSeatingRecord copy() => VenueSeatingRecord.fromJson(toJson());
}
