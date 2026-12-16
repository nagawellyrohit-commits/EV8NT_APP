import 'dart:convert';
import 'dart:typed_data';
import 'package:excel/excel.dart';
import '../../data/models/bnz_models.dart';
import 'venue_seating_models.dart';

/// Row-level validation error reported before applying any bulk upload.
class ExcelAllocationError {
  const ExcelAllocationError({
    required this.rowNumber,
    required this.guestId,
    required this.guestName,
    required this.seatId,
    required this.reason,
  });

  final int rowNumber;
  final String guestId;
  final String guestName;
  final String seatId;
  final String reason;
}

/// Summary of validated bulk allocation changes before committing.
class ExcelAllocationPreview {
  const ExcelAllocationPreview({
    required this.valid,
    required this.errors,
    required this.intendedMappings,
    required this.newAllocations,
    required this.changedAllocations,
    required this.removedAllocations,
    required this.unchangedAllocations,
    required this.blankUnallocatedCount,
    required this.totalRowsProcessed,
  });

  final bool valid;
  final List<ExcelAllocationError> errors;

  /// guestId -> seatId (null means intentionally blank / unallocated).
  final Map<String, String?> intendedMappings;
  final int newAllocations;
  final int changedAllocations;
  final int removedAllocations;
  final int unchangedAllocations;
  final int blankUnallocatedCount;
  final int totalRowsProcessed;
}

/// Native XLSX & CSV generator, parser, validator, and printable HTML/PDF
/// exporter for the BNZ ONE Venue & Seating Management module.
/// Designed for O(N) performance on 1,000+ guest events.
abstract final class VenueExcelService {
  // ---- 1. Seating Master Export (XLSX & CSV) ----

  static Uint8List generateSeatingMasterXlsx(
    VenueSeatingRecord venue, {
    bool usePublished = false,
  }) {
    final excel = Excel.createExcel();
    const sheetName = 'Seating Master';
    excel.rename(excel.getDefaultSheet() ?? 'Sheet1', sheetName);
    final sheet = excel[sheetName];

    final seats = _sortedSeats(
      usePublished && venue.publishedSnapshot != null
          ? venue.publishedSnapshot!.seats.values
          : venue.seats.values,
    );

    _writeSeatingMasterRows(sheet, seats);
    final bytes = excel.encode();
    return Uint8List.fromList(bytes ?? const []);
  }

  static String generateSeatingMasterCsv(
    VenueSeatingRecord venue, {
    bool usePublished = false,
  }) {
    final seats = _sortedSeats(
      usePublished && venue.publishedSnapshot != null
          ? venue.publishedSnapshot!.seats.values
          : venue.seats.values,
    );
    final buf = StringBuffer();
    buf.writeln(
      'Seat Number,Guest ID,Seating Type,Row Number,Table Number,Sofa Number,Chair / Seat Number,Allocation Status,Allocated Guest Name',
    );
    for (final s in seats) {
      buf.writeln([
        _csvEsc(s.seatNumber),
        _csvEsc(s.allocatedGuestId ?? ''),
        _csvEsc(s.seatingType),
        s.rowNumber?.toString() ?? '',
        s.tableNumber?.toString() ?? '',
        s.sofaNumber?.toString() ?? '',
        s.chairNumber.toString(),
        _csvEsc(s.status.name),
        _csvEsc(s.allocatedGuestName ?? ''),
      ].join(','));
    }
    return buf.toString();
  }

  /// Generates a 2-worksheet Seating Allocation template workbook:
  /// - Sheet 1: `Seating Allocation` — every `Seat Number` (`S2 R1 01`,
  ///   `S3 R2 01`, `T1 R1 C1`, `TH-R1 C1`…) with an empty `Guest ID` column
  ///   directly beside it for filling registered guest IDs.
  /// - Sheet 2: `Registered Guests` — complete list of registered guests and
  ///   their auto-generated `Guest ID`s.
  static Uint8List generateSeatingAllocationWorkbookXlsx({
    required List<GuestModel> registeredGuests,
    required VenueSeatingRecord venue,
    bool usePublished = false,
  }) {
    final excel = Excel.createExcel();
    final defaultSheet = excel.getDefaultSheet() ?? 'Sheet1';
    excel.rename(defaultSheet, 'Seating Allocation');

    final allocSheet = excel['Seating Allocation'];
    final regSheet = excel['Registered Guests'];

    final seatMap = usePublished && venue.publishedSnapshot != null
        ? venue.publishedSnapshot!.seats
        : venue.seats;
    _writeSeatingMasterRows(allocSheet, _sortedSeats(seatMap.values));

    final guestToSeat = <String, String>{};
    for (final s in seatMap.values) {
      if (s.isAllocated && s.allocatedGuestId != null) {
        guestToSeat[s.allocatedGuestId!] = s.seatNumber;
      }
    }
    regSheet.appendRow([
      TextCellValue('Guest ID'),
      TextCellValue('First Name'),
      TextCellValue('Last Name'),
      TextCellValue('Email'),
      TextCellValue('Mobile No.'),
      TextCellValue('Category'),
      TextCellValue('Organisation'),
      TextCellValue('Registration Status'),
      TextCellValue('Seat Number'),
    ]);
    for (final g in registeredGuests) {
      regSheet.appendRow([
        TextCellValue(g.id),
        TextCellValue(g.firstName),
        TextCellValue(g.lastName),
        TextCellValue(g.email),
        TextCellValue(g.mobile),
        TextCellValue(g.category),
        TextCellValue(g.organisation),
        TextCellValue(g.rsvpStatus),
        TextCellValue(guestToSeat[g.id] ?? ''),
      ]);
    }

    final bytes = excel.encode();
    return Uint8List.fromList(bytes ?? const []);
  }

  /// Generates a standalone downloadable Registered Guest List workbook (.xlsx).
  static Uint8List generateRegisteredGuestListXlsx({
    required List<GuestModel> registeredGuests,
    required VenueSeatingRecord venue,
    bool usePublished = false,
  }) {
    final excel = Excel.createExcel();
    final defaultSheet = excel.getDefaultSheet() ?? 'Sheet1';
    excel.rename(defaultSheet, 'Registered Guests');
    final sheet = excel['Registered Guests'];

    final seatMap = usePublished && venue.publishedSnapshot != null
        ? venue.publishedSnapshot!.seats
        : venue.seats;
    final guestToSeat = <String, String>{};
    for (final s in seatMap.values) {
      if (s.isAllocated && s.allocatedGuestId != null) {
        guestToSeat[s.allocatedGuestId!] = s.seatNumber;
      }
    }

    sheet.appendRow([
      TextCellValue('Guest ID'),
      TextCellValue('First Name'),
      TextCellValue('Last Name'),
      TextCellValue('Email'),
      TextCellValue('Mobile No.'),
      TextCellValue('Category'),
      TextCellValue('Organisation'),
      TextCellValue('Registration Status'),
      TextCellValue('Seat Number'),
    ]);
    for (final g in registeredGuests) {
      sheet.appendRow([
        TextCellValue(g.id),
        TextCellValue(g.firstName),
        TextCellValue(g.lastName),
        TextCellValue(g.email),
        TextCellValue(g.mobile),
        TextCellValue(g.category),
        TextCellValue(g.organisation),
        TextCellValue(g.rsvpStatus),
        TextCellValue(guestToSeat[g.id] ?? ''),
      ]);
    }
    final bytes = excel.encode();
    return Uint8List.fromList(bytes ?? const []);
  }

  // ---- 2. Consolidated Guest List + Seating Master Workbook (XLSX & CSV) ----

  /// Generates a 2-worksheet Excel workbook:
  /// - Worksheet 01: `Guest List` (retaining all existing guest columns + `Seat Allocation ID`)
  /// - Worksheet 02: `Seating Master` (all individual seat positions)
  static Uint8List generateGuestListWorkbookXlsx({
    required List<GuestModel> guests,
    required VenueSeatingRecord venue,
    bool usePublished = false,
  }) {
    final excel = Excel.createExcel();
    final defaultSheet = excel.getDefaultSheet() ?? 'Sheet1';
    excel.rename(defaultSheet, 'Guest List');

    final guestSheet = excel['Guest List'];
    final masterSheet = excel['Seating Master'];

    final seatMap = usePublished && venue.publishedSnapshot != null
        ? venue.publishedSnapshot!.seats
        : venue.seats;
    final guestToSeat = <String, String>{};
    for (final s in seatMap.values) {
      if (s.isAllocated && s.allocatedGuestId != null) {
        guestToSeat[s.allocatedGuestId!] = s.seatNumber;
      }
    }

    // Retain all existing Guest Management columns + append Seat Allocation ID
    guestSheet.appendRow([
      TextCellValue('Guest ID'),
      TextCellValue('First Name'),
      TextCellValue('Last Name'),
      TextCellValue('Email'),
      TextCellValue('Mobile No.'),
      TextCellValue('Category'),
      TextCellValue('Organisation'),
      TextCellValue('RSVP Status'),
      TextCellValue('Seat Allocation ID'),
    ]);

    for (final g in guests) {
      guestSheet.appendRow([
        TextCellValue(g.id),
        TextCellValue(g.firstName),
        TextCellValue(g.lastName),
        TextCellValue(g.email),
        TextCellValue(g.mobile),
        TextCellValue(g.category),
        TextCellValue(g.organisation),
        TextCellValue(g.rsvpStatus),
        TextCellValue(guestToSeat[g.id] ?? ''),
      ]);
    }

    _writeSeatingMasterRows(masterSheet, _sortedSeats(seatMap.values));

    final bytes = excel.encode();
    return Uint8List.fromList(bytes ?? const []);
  }

  static String generateGuestListCsv({
    required List<GuestModel> guests,
    required VenueSeatingRecord venue,
    bool usePublished = false,
  }) {
    final seatMap = usePublished && venue.publishedSnapshot != null
        ? venue.publishedSnapshot!.seats
        : venue.seats;
    final guestToSeat = <String, String>{};
    for (final s in seatMap.values) {
      if (s.isAllocated && s.allocatedGuestId != null) {
        guestToSeat[s.allocatedGuestId!] = s.seatNumber;
      }
    }
    final buf = StringBuffer();
    buf.writeln(
      'Guest ID,First Name,Last Name,Email,Mobile No.,Category,Organisation,RSVP Status,Seat Allocation ID',
    );
    for (final g in guests) {
      buf.writeln([
        _csvEsc(g.id),
        _csvEsc(g.firstName),
        _csvEsc(g.lastName),
        _csvEsc(g.email),
        _csvEsc(g.mobile),
        _csvEsc(g.category),
        _csvEsc(g.organisation),
        _csvEsc(g.rsvpStatus),
        _csvEsc(guestToSeat[g.id] ?? ''),
      ].join(','));
    }
    return buf.toString();
  }

  // ---- 3. Parse & Validate Uploaded XLSX or CSV Workbook ----

  static ExcelAllocationPreview parseAndValidateAllocation({
    required Uint8List bytes,
    required String fileName,
    required VenueSeatingRecord venue,
    required List<GuestModel> eventGuests,
  }) {
    final lower = fileName.toLowerCase();
    final List<List<String>> rows;
    try {
      if (lower.endsWith('.csv')) {
        rows = _parseCsv(utf8.decode(bytes, allowMalformed: true));
      } else {
        rows = _parseXlsx(bytes);
      }
    } catch (e) {
      return ExcelAllocationPreview(
        valid: false,
        errors: [
          ExcelAllocationError(
            rowNumber: 1,
            guestId: '',
            guestName: '',
            seatId: '',
            reason: 'Could not read file "$fileName": $e',
          ),
        ],
        intendedMappings: const {},
        newAllocations: 0,
        changedAllocations: 0,
        removedAllocations: 0,
        unchangedAllocations: 0,
        blankUnallocatedCount: 0,
        totalRowsProcessed: 0,
      );
    }

    if (rows.isEmpty) {
      return const ExcelAllocationPreview(
        valid: false,
        errors: [
          ExcelAllocationError(
            rowNumber: 1,
            guestId: '',
            guestName: '',
            seatId: '',
            reason: 'Uploaded workbook is empty.',
          ),
        ],
        intendedMappings: {},
        newAllocations: 0,
        changedAllocations: 0,
        removedAllocations: 0,
        unchangedAllocations: 0,
        blankUnallocatedCount: 0,
        totalRowsProcessed: 0,
      );
    }

    final header = rows.first.map((c) => c.trim().toLowerCase()).toList();
    final guestIdCol = _findColumnIndex(
      header,
      ['guest id', 'guest_id', 'guestid', 'allocated guest id'],
    );
    final seatIdCol = _findColumnIndex(
      header,
      [
        'seat number',
        'seat_number',
        'seat no',
        'seat no.',
        'seat allocation id',
        'seat_allocation_id',
        'seating id',
        'seat id',
      ],
    );
    final firstNameCol = _findColumnIndex(header, ['first name', 'firstname']);
    final lastNameCol = _findColumnIndex(header, ['last name', 'lastname']);

    if (guestIdCol == -1 || seatIdCol == -1) {
      return ExcelAllocationPreview(
        valid: false,
        errors: [
          ExcelAllocationError(
            rowNumber: 1,
            guestId: '',
            guestName: '',
            seatId: '',
            reason:
                'Missing required columns: ${guestIdCol == -1 ? "Guest ID " : ""}${seatIdCol == -1 ? "Seat Number / Seat Allocation ID" : ""}'
                    .trim(),
          ),
        ],
        intendedMappings: const {},
        newAllocations: 0,
        changedAllocations: 0,
        removedAllocations: 0,
        unchangedAllocations: 0,
        blankUnallocatedCount: 0,
        totalRowsProcessed: 0,
      );
    }

    // Seat-first template puts Seat Number column BEFORE Guest ID column (so
    // rows with empty Guest ID simply represent unassigned seats).
    final isSeatFirstSheet = seatIdCol < guestIdCol;

    final guestsById = {for (final g in eventGuests) g.id.trim(): g};
    final seatsById = venue.seats;
    // Map normalized display Seat Numbers (e.g. "S2 R1 01", "T1 R1 C1",
    // "TH-R1 C1") -> ordered list of internal seatIds sharing that Seat Number.
    // Sofas have 2 or 3 internal seats per code; Tables & Theatre have 1.
    final seatsByCode = <String, List<SeatPositionModel>>{};
    for (final s in _sortedSeats(seatsById.values)) {
      final normCode = _normSeatCode(s.seatNumber);
      seatsByCode.putIfAbsent(normCode, () => []).add(s);
      final normId = _normSeatCode(s.seatId);
      if (normId != normCode) {
        seatsByCode.putIfAbsent(normId, () => []).add(s);
      }
    }

    final availableCapacity =
        seatsById.values.where((s) => s.status != SeatStatus.blocked).length;

    final errors = <ExcelAllocationError>[];
    final seenGuestRows = <String, int>{};
    final seenSeatRows = <String, int>{};
    final intendedMappings = <String, String?>{};
    var allocatedInWorkbook = 0;
    var blankCount = 0;
    var processedRows = 0;

    for (var i = 1; i < rows.length; i++) {
      final row = rows[i];
      if (row.every((c) => c.trim().isEmpty)) continue;
      processedRows++;
      final excelRowNum = i + 1;
      final guestId = guestIdCol < row.length ? row[guestIdCol].trim() : '';
      final rawSeatCode =
          seatIdCol < row.length ? row[seatIdCol].trim() : '';
      final normSeat = _normSeatCode(rawSeatCode);
      final rawName = [
        if (firstNameCol != -1 && firstNameCol < row.length)
          row[firstNameCol].trim(),
        if (lastNameCol != -1 && lastNameCol < row.length)
          row[lastNameCol].trim(),
      ].where((s) => s.isNotEmpty).join(' ');

      if (guestId.isEmpty) {
        if (isSeatFirstSheet) {
          // Unassigned seat row in Seat-Number-first template — completely valid!
          blankCount++;
          continue;
        }
        errors.add(ExcelAllocationError(
          rowNumber: excelRowNum,
          guestId: '',
          guestName: rawName,
          seatId: rawSeatCode,
          reason: 'Missing Guest ID (guests must be matched by Guest ID).',
        ));
        continue;
      }

      final guest = guestsById[guestId];
      if (guest == null) {
        errors.add(ExcelAllocationError(
          rowNumber: excelRowNum,
          guestId: guestId,
          guestName: rawName,
          seatId: rawSeatCode,
          reason:
              'Invalid Guest ID — guest does not belong to event "${venue.eventName}".',
        ));
        continue;
      }

      final displayGuestName = guest.fullName;

      if (seenGuestRows.containsKey(guestId)) {
        errors.add(ExcelAllocationError(
          rowNumber: excelRowNum,
          guestId: guestId,
          guestName: displayGuestName,
          seatId: rawSeatCode,
          reason:
              'Duplicate Guest ID (already listed at row ${seenGuestRows[guestId]}).',
        ));
        continue;
      }
      seenGuestRows[guestId] = excelRowNum;

      if (normSeat.isEmpty) {
        intendedMappings[guestId] = null;
        blankCount++;
        continue;
      }

      final matchingSeats = seatsByCode[normSeat];
      if (matchingSeats == null || matchingSeats.isEmpty) {
        errors.add(ExcelAllocationError(
          rowNumber: excelRowNum,
          guestId: guestId,
          guestName: displayGuestName,
          seatId: rawSeatCode,
          reason:
              'Invalid Seat Number — "$rawSeatCode" does not exist in venue "${venue.name}".',
        ));
        continue;
      }

      // Pick the first seat matching this Seat Number that isn't blocked or
      // already claimed in this workbook (supports 2/3-seater sofas sharing one code).
      SeatPositionModel? pickedSeat;
      var anyBlocked = false;
      var firstClaimedRow = 0;
      for (final candidate in matchingSeats) {
        if (candidate.status == SeatStatus.blocked) {
          anyBlocked = true;
          continue;
        }
        if (seenSeatRows.containsKey(candidate.seatId)) {
          firstClaimedRow =
              firstClaimedRow == 0 ? seenSeatRows[candidate.seatId]! : firstClaimedRow;
          continue;
        }
        pickedSeat = candidate;
        break;
      }

      if (pickedSeat == null) {
        if (firstClaimedRow > 0) {
          errors.add(ExcelAllocationError(
            rowNumber: excelRowNum,
            guestId: guestId,
            guestName: displayGuestName,
            seatId: rawSeatCode,
            reason: matchingSeats.length > 1
                ? 'Sofa "$rawSeatCode" capacity (${matchingSeats.length} seats) exceeded (already filled starting row $firstClaimedRow).'
                : 'Duplicate Seat Number (already assigned at row $firstClaimedRow).',
          ));
        } else if (anyBlocked) {
          errors.add(ExcelAllocationError(
            rowNumber: excelRowNum,
            guestId: guestId,
            guestName: displayGuestName,
            seatId: rawSeatCode,
            reason: 'Seat $rawSeatCode is blocked / unavailable.',
          ));
        }
        continue;
      }

      seenSeatRows[pickedSeat.seatId] = excelRowNum;
      allocatedInWorkbook++;
      intendedMappings[guestId] = pickedSeat.seatId;
    }

    if (allocatedInWorkbook > availableCapacity) {
      errors.add(ExcelAllocationError(
        rowNumber: 1,
        guestId: '',
        guestName: '',
        seatId: '',
        reason:
            'Allocated guests ($allocatedInWorkbook) exceed available non-blocked seating capacity ($availableCapacity).',
      ));
    }

    // Second pass: detect conflicts with existing seat occupants who were NOT
    // included/moved in this workbook (prevents silent eviction on partial uploads).
    if (errors.isEmpty) {
      for (final entry in intendedMappings.entries) {
        final gid = entry.key;
        final sid = entry.value;
        if (sid == null) continue;
        final existingSeat = seatsById[sid]!;
        if (existingSeat.isAllocated &&
            existingSeat.allocatedGuestId != null &&
            existingSeat.allocatedGuestId != gid) {
          final prevOccupant = existingSeat.allocatedGuestId!;
          if (!intendedMappings.containsKey(prevOccupant)) {
            final rowNum = seenGuestRows[gid] ?? 2;
            errors.add(ExcelAllocationError(
              rowNumber: rowNum,
              guestId: gid,
              guestName: guestsById[gid]?.fullName ?? '',
              seatId: sid,
              reason:
                  'Conflict: Seat $sid is already allocated to ${existingSeat.allocatedGuestName} ($prevOccupant), who is not updated in this file.',
            ));
          }
        }
      }
    }

    // Compute diff summary (new / changed / removed / unchanged)
    var newCount = 0;
    var changedCount = 0;
    var removedCount = 0;
    var unchangedCount = 0;

    final currentGuestSeat = <String, String>{};
    for (final s in seatsById.values) {
      if (s.isAllocated && s.allocatedGuestId != null) {
        currentGuestSeat[s.allocatedGuestId!] = s.seatId;
      }
    }

    for (final entry in intendedMappings.entries) {
      final gid = entry.key;
      final nextSid = entry.value;
      final prevSid = currentGuestSeat[gid];
      if (prevSid == null && nextSid != null) {
        newCount++;
      } else if (prevSid != null && nextSid == null) {
        removedCount++;
      } else if (prevSid != null && nextSid != null && prevSid != nextSid) {
        changedCount++;
      } else if (prevSid != null && nextSid == prevSid) {
        unchangedCount++;
      }
    }

    return ExcelAllocationPreview(
      valid: errors.isEmpty,
      errors: errors,
      intendedMappings: intendedMappings,
      newAllocations: newCount,
      changedAllocations: changedCount,
      removedAllocations: removedCount,
      unchangedAllocations: unchangedCount,
      blankUnallocatedCount: blankCount,
      totalRowsProcessed: processedRows,
    );
  }

  /// Applies a validated [ExcelAllocationPreview] atomically in a single bulk pass.
  static void applyValidatedAllocation({
    required VenueSeatingRecord venue,
    required List<GuestModel> eventGuests,
    required ExcelAllocationPreview preview,
  }) {
    if (!preview.valid) {
      throw StateError('Cannot apply an invalid allocation preview.');
    }
    final guestsById = {for (final g in eventGuests) g.id.trim(): g};

    // Clear existing allocations for all guests present in the uploaded workbook
    for (final s in venue.seats.values) {
      if (s.isAllocated &&
          s.allocatedGuestId != null &&
          preview.intendedMappings.containsKey(s.allocatedGuestId)) {
        s.status = SeatStatus.available;
        s.allocatedGuestId = null;
        s.allocatedGuestName = null;
      }
    }

    // Apply all intended seat allocations atomically
    for (final entry in preview.intendedMappings.entries) {
      final gid = entry.key;
      final sid = entry.value;
      if (sid == null) continue;
      final seat = venue.seats[sid]!;
      final guest = guestsById[gid]!;
      seat.status = SeatStatus.allocated;
      seat.allocatedGuestId = guest.id;
      seat.allocatedGuestName = guest.fullName;
    }
    venue.revision++;
  }

  static String generateErrorReportCsv(List<ExcelAllocationError> errors) {
    final buf = StringBuffer();
    buf.writeln(
        'Excel Row Number,Guest ID,Guest Name,Seat Allocation ID,Error Description');
    for (final e in errors) {
      buf.writeln([
        e.rowNumber.toString(),
        _csvEsc(e.guestId),
        _csvEsc(e.guestName),
        _csvEsc(e.seatId),
        _csvEsc(e.reason),
      ].join(','));
    }
    return buf.toString();
  }

  /// Generates a clean printable HTML document (for Browser Print / Save as PDF)
  /// showing the venue metadata, summary stats, and full published register.
  static String generatePrintableAllocationHtml({
    required VenueSeatingRecord venue,
    required List<GuestModel> eventGuests,
    bool includeLayoutDiagram = true,
  }) {
    final snap = venue.publishedSnapshot;
    final seats = _sortedSeats(
      snap != null ? snap.seats.values : venue.seats.values,
    );
    final level = snap?.guestFacingLevel ?? venue.guestFacingLevel;
    final guestById = {for (final g in eventGuests) g.id: g};
    final allocated = seats.where((s) => s.isAllocated).toList();

    final rowsHtml = StringBuffer();
    for (final s in allocated) {
      final g = guestById[s.allocatedGuestId];
      rowsHtml.writeln('''
        <tr>
          <td><strong>${_htmlEsc(s.seatNumber)}</strong></td>
          <td>${_htmlEsc(s.guestFacingDescription(level: level, venueName: venue.name))}</td>
          <td>${_htmlEsc(s.seatingType)}</td>
          <td>${_htmlEsc(s.allocatedGuestId ?? '')}</td>
          <td>${_htmlEsc(s.allocatedGuestName ?? '')}</td>
          <td>${_htmlEsc(g?.mobile ?? '')}</td>
          <td>${_htmlEsc(g?.category ?? '')}</td>
        </tr>
      ''');
    }

    return '''<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>BNZ ONE — Seating Plan · ${_htmlEsc(venue.name)}</title>
  <style>
    body { font-family: 'Segoe UI', Inter, sans-serif; color: #19151B; margin: 28px; }
    .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #9A0D70; padding-bottom: 12px; margin-bottom: 18px; }
    .badge { display: inline-block; background: #F4E9F1; color: #9A0D70; padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 12px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
    .kpi { border: 1px solid #E4DFE4; border-radius: 10px; padding: 10px; background: #F8F6F5; }
    .kpi .val { font-size: 20px; font-weight: 700; color: #9A0D70; }
    .kpi .lbl { font-size: 11px; color: #645E67; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #F4E9F1; color: #781A61; text-align: left; padding: 8px; border: 1px solid #E4DFE4; }
    td { padding: 7px 8px; border: 1px solid #E4DFE4; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <h2 style="margin:0;color:#20222C;">${_htmlEsc(venue.name)} — Seating Allocation Plan</h2>
      <div style="color:#645E67;font-size:13px;margin-top:4px;">
        Event: ${_htmlEsc(venue.eventName)} · Client: ${_htmlEsc(venue.clientName)} · Dimensions: ${_htmlEsc(venue.formattedDimensions)} (${venue.orientation.name.toUpperCase()})
      </div>
    </div>
    <div>
      <span class="badge">${snap != null ? 'PUBLISHED v${snap.version}' : 'DRAFT'}</span>
      <button class="no-print" onclick="window.print()" style="margin-left:8px;padding:6px 12px;background:#9A0D70;color:#fff;border:none;border-radius:8px;cursor:pointer;">Print / Save PDF</button>
    </div>
  </div>
  <div class="kpis">
    <div class="kpi"><div class="val">${seats.length}</div><div class="lbl">Total Capacity</div></div>
    <div class="kpi"><div class="val">${allocated.length}</div><div class="lbl">Allocated Guests</div></div>
    <div class="kpi"><div class="val">${seats.where((s) => s.status == SeatStatus.available).length}</div><div class="lbl">Available Seats</div></div>
    <div class="kpi"><div class="val">${seats.where((s) => s.status == SeatStatus.blocked).length}</div><div class="lbl">Blocked Seats</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Internal Seat ID</th>
        <th>Guest-Facing Seat</th>
        <th>Seating Type</th>
        <th>Guest ID</th>
        <th>Guest Name</th>
        <th>Mobile</th>
        <th>Category</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml.isEmpty ? '<tr><td colspan="7" style="text-align:center;color:#79747C;">No allocated seats yet.</td></tr>' : rowsHtml.toString()}
    </tbody>
  </table>
</body>
</html>''';
  }

  // ---- Internal helpers ----

  static String _normSeatCode(String raw) =>
      raw.trim().replaceAll(RegExp(r'\s+'), ' ').toUpperCase();

  static int _seatSectionRank(SeatPositionModel s) {
    if (s.sofaNumber != null) return 0;
    if (s.tableNumber != null) return 1;
    return 2;
  }

  static List<SeatPositionModel> _sortedSeats(
      Iterable<SeatPositionModel> seats) {
    final list = seats.toList();
    list.sort((a, b) {
      final sec = _seatSectionRank(a).compareTo(_seatSectionRank(b));
      if (sec != 0) return sec;
      final row = (a.rowNumber ?? 0).compareTo(b.rowNumber ?? 0);
      if (row != 0) return row;
      final table = (a.tableNumber ?? 0).compareTo(b.tableNumber ?? 0);
      if (table != 0) return table;
      final sofa = (a.sofaNumber ?? 0).compareTo(b.sofaNumber ?? 0);
      if (sofa != 0) return sofa;
      final chair = a.chairNumber.compareTo(b.chairNumber);
      if (chair != 0) return chair;
      return a.seatId.compareTo(b.seatId);
    });
    return list;
  }

  static void _writeSeatingMasterRows(
    Sheet sheet,
    List<SeatPositionModel> seats,
  ) {
    sheet.appendRow([
      TextCellValue('Seat Number'),
      TextCellValue('Guest ID'),
      TextCellValue('Seating Type'),
      TextCellValue('Row Number'),
      TextCellValue('Table Number'),
      TextCellValue('Sofa Number'),
      TextCellValue('Chair / Seat Number'),
      TextCellValue('Allocation Status'),
      TextCellValue('Allocated Guest Name'),
    ]);
    for (final s in seats) {
      sheet.appendRow([
        TextCellValue(s.seatNumber),
        TextCellValue(s.allocatedGuestId ?? ''),
        TextCellValue(s.seatingType),
        TextCellValue(s.rowNumber?.toString() ?? ''),
        TextCellValue(s.tableNumber?.toString() ?? ''),
        TextCellValue(s.sofaNumber?.toString() ?? ''),
        IntCellValue(s.chairNumber),
        TextCellValue(s.status.name),
        TextCellValue(s.allocatedGuestName ?? ''),
      ]);
    }
  }

  static List<List<String>> _parseXlsx(Uint8List bytes) {
    final excel = Excel.decodeBytes(bytes);
    final sheetName = excel.tables.containsKey('Seating Allocation')
        ? 'Seating Allocation'
        : excel.tables.containsKey('Guest List')
            ? 'Guest List'
            : excel.tables.containsKey('Seating Master')
                ? 'Seating Master'
                : excel.tables.keys.first;
    final table = excel.tables[sheetName];
    if (table == null) return const [];
    return table.rows
        .map((r) => r.map((c) => c?.value?.toString() ?? '').toList())
        .toList();
  }

  static List<List<String>> _parseCsv(String content) {
    final rows = <List<String>>[];
    final lines = const LineSplitter().convert(content);
    for (final line in lines) {
      if (line.trim().isEmpty) continue;
      rows.add(_splitCsvLine(line));
    }
    return rows;
  }

  static List<String> _splitCsvLine(String line) {
    final out = <String>[];
    final cur = StringBuffer();
    var inQuotes = false;
    for (var i = 0; i < line.length; i++) {
      final ch = line[i];
      if (ch == '"') {
        if (inQuotes && i + 1 < line.length && line[i + 1] == '"') {
          cur.write('"');
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch == ',' && !inQuotes) {
        out.add(cur.toString());
        cur.clear();
      } else {
        cur.write(ch);
      }
    }
    out.add(cur.toString());
    return out;
  }

  static int _findColumnIndex(List<String> header, List<String> names) {
    for (var i = 0; i < header.length; i++) {
      final h = header[i].replaceAll(RegExp(r'\s+'), ' ').trim();
      if (names.contains(h)) return i;
    }
    return -1;
  }

  static String _csvEsc(String v) {
    if (v.contains(',') || v.contains('"') || v.contains('\n')) {
      return '"${v.replaceAll('"', '""')}"';
    }
    return v;
  }

  static String _htmlEsc(String v) => v
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
}
