import 'dart:convert';
import 'dart:math' as math;
import 'dart:typed_data';
import 'package:bnz_one/app.dart';
import 'package:bnz_one/core/routes/app_routes.dart';
import 'package:bnz_one/data/models/bnz_models.dart';
import 'package:bnz_one/data/store/bnz_app_store.dart';
import 'package:bnz_one/features/venue_planner/venue_excel_service.dart';
import 'package:bnz_one/features/venue_planner/venue_interactive_canvas.dart';
import 'package:bnz_one/features/venue_planner/venue_seating_models.dart';
import 'package:excel/excel.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('BNZ ONE Venue & Seating Management — 25 Mandatory Acceptance Tests', () {
    test('4 & 5: Portrait/Landscape orientation & Feet/Metres/Inches exact unit conversions', () {
      expect(VenueUnitConverter.convert(10, VenueUnit.feet, VenueUnit.inches), closeTo(120.0, 1e-6));
      expect(VenueUnitConverter.convert(10, VenueUnit.feet, VenueUnit.metres), closeTo(3.048, 1e-6));
      expect(VenueUnitConverter.convert(100, VenueUnit.inches, VenueUnit.metres), closeTo(2.54, 1e-6));
      expect(VenueUnitConverter.convert(3.048, VenueUnit.metres, VenueUnit.feet), closeTo(10.0, 1e-6));

      final v = VenueSeatingRecord(
        id: 'vn_unit',
        eventId: 'ev_concert',
        eventName: 'International Band Music Concert',
        clientName: 'ABC Enterprises',
        name: 'Hall A',
        orientation: VenueOrientation.landscape,
        unit: VenueUnit.feet,
        widthFt: 100,
        lengthFt: 60,
        heightFt: 20,
      );
      expect(v.orientation, VenueOrientation.landscape);
      expect(VenueUnitConverter.fromFeet(v.widthFt, VenueUnit.metres), closeTo(30.48, 1e-6));
      expect(VenueUnitConverter.fromFeet(v.lengthFt, VenueUnit.inches), closeTo(720.0, 1e-6));

      // Rigid 90° Portrait <-> Landscape rotation preserves Stage, Clearance,
      // Doors (wall & hinge flip), Console, Counter, Seating & Allocations.
      final rotVenue = VenueSeatingRecord(
        id: 'vn_rot',
        eventId: 'ev_concert',
        eventName: 'International Band Music Concert',
        clientName: 'ABC Enterprises',
        name: 'Ball Room',
        orientation: VenueOrientation.portrait,
        widthFt: 80,
        lengthFt: 120,
        heightFt: 18,
        seatingConfig: SeatingConfigModel(
          sofa2Qty: 2,
          sofa3Qty: 2,
          sofasPerRow: 4,
          table6Qty: 4,
          tablesPerRow: 2,
          theatreChairQty: 20,
          theatreChairsPerRow: 10,
        ),
      );
      rotVenue.addInfrastructureInstance('stage');
      rotVenue.addInfrastructureInstance('door');
      rotVenue.addInfrastructureInstance('door');
      rotVenue.addInfrastructureInstance('console');
      rotVenue.addInfrastructureInstance('counter');
      rotVenue.generateLayoutFromConfig();
      expect(
        rotVenue.allocateSeat(seatId: 'T1 R1 C1', guestId: 'gs_rot', guestName: 'Aarav'),
        isNull,
      );

      final origStage = rotVenue.stage!.rect;
      final origDoor0 = rotVenue.infrastructure.firstWhere((i) => i.type == 'door');
      final origDoorWall = origDoor0.doorWall(rotVenue.widthFt, rotVenue.lengthFt);
      final origDoorFlipped = origDoor0.doorFlipped;
      final origT01 = rotVenue.elements.firstWhere((e) => e.label == 'T1').rect;
      final origTr01 = rotVenue.elements.firstWhere((e) => e.label == 'TH-R1').rect;

      // Rotate Portrait -> Landscape (90° CCW)
      expect(rotVenue.setOrientation(VenueOrientation.landscape), isTrue);
      expect(rotVenue.widthFt, closeTo(120, 1e-6));
      expect(rotVenue.lengthFt, closeTo(80, 1e-6));
      // Every item remains strictly inside rotated venue bounds with zero conflicts
      for (final infra in rotVenue.infrastructure) {
        expect(infra.rect.isInsideVenue(rotVenue.widthFt, rotVenue.lengthFt), isTrue);
      }
      for (final el in rotVenue.elements) {
        expect(el.rect.isInsideVenue(rotVenue.widthFt, rotVenue.lengthFt), isTrue);
      }
      expect(rotVenue.detectPlacementConflicts(), isEmpty);
      expect(rotVenue.seats['T1 R1 C1']!.allocatedGuestId, 'gs_rot');

      // Rotate Landscape -> Portrait (90° CW exact inverse)
      expect(rotVenue.setOrientation(VenueOrientation.portrait), isTrue);
      expect(rotVenue.widthFt, closeTo(80, 1e-6));
      expect(rotVenue.lengthFt, closeTo(120, 1e-6));
      expect(rotVenue.stage!.rect.left, closeTo(origStage.left, 1e-4));
      expect(rotVenue.stage!.rect.top, closeTo(origStage.top, 1e-4));
      expect(rotVenue.stage!.rect.width, closeTo(origStage.width, 1e-4));
      expect(rotVenue.stage!.rect.height, closeTo(origStage.height, 1e-4));
      final restoredDoor0 = rotVenue.infrastructure.firstWhere((i) => i.id == origDoor0.id);
      expect(restoredDoor0.doorWall(rotVenue.widthFt, rotVenue.lengthFt), origDoorWall);
      expect(restoredDoor0.doorFlipped, origDoorFlipped);
      final restoredT01 = rotVenue.elements.firstWhere((e) => e.label == 'T1').rect;
      expect(restoredT01.left, closeTo(origT01.left, 1e-4));
      expect(restoredT01.top, closeTo(origT01.top, 1e-4));
      final restoredTr01 = rotVenue.elements.firstWhere((e) => e.label == 'TH-R1').rect;
      expect(restoredTr01.left, closeTo(origTr01.left, 1e-4));
      expect(restoredTr01.top, closeTo(origTr01.top, 1e-4));
      expect(restoredTr01.width, closeTo(origTr01.width, 1e-4));
      expect(restoredTr01.height, closeTo(origTr01.height, 1e-4));
      expect(rotVenue.seats['T1 R1 C1']!.allocatedGuestId, 'gs_rot');

      // In-orientation 4-direction (90° CW) Rotate keeps Portrait (80x120),
      // cycles Stage through all 4 walls (top -> right -> bottom -> left -> top),
      // preserves bounds & guest allocations, and round-trips after 4 taps.
      expect(rotVenue.primaryStageSide, 'top');
      rotVenue.rotateLayout90();
      expect(rotVenue.orientation, VenueOrientation.portrait);
      expect(rotVenue.widthFt, closeTo(80, 1e-6));
      expect(rotVenue.lengthFt, closeTo(120, 1e-6));
      expect(rotVenue.primaryStageSide, 'right');
      expect(rotVenue.detectPlacementConflicts(), isEmpty);
      expect(rotVenue.seats['T1 R1 C1']!.allocatedGuestId, 'gs_rot');

      rotVenue.rotateLayout90();
      expect(rotVenue.primaryStageSide, 'bottom');
      expect(rotVenue.stage!.rect.top, greaterThan(rotVenue.lengthFt / 2));
      expect(rotVenue.detectPlacementConflicts(), isEmpty);
      expect(rotVenue.seats['T1 R1 C1']!.allocatedGuestId, 'gs_rot');

      rotVenue.rotateLayout90();
      expect(rotVenue.primaryStageSide, 'left');
      expect(rotVenue.detectPlacementConflicts(), isEmpty);
      expect(rotVenue.seats['T1 R1 C1']!.allocatedGuestId, 'gs_rot');

      rotVenue.rotateLayout90();
      expect(rotVenue.primaryStageSide, 'top');
      expect(rotVenue.stage!.rect.left, closeTo(origStage.left, 1e-4));
      expect(rotVenue.stage!.rect.top, closeTo(origStage.top, 1e-4));
      expect(rotVenue.detectPlacementConflicts(), isEmpty);
      expect(rotVenue.seats['T1 R1 C1']!.allocatedGuestId, 'gs_rot');

      // Dense 342-seat 100x150 Portrait hall with Stage (15 ft clearance),
      // Door, Console & Counter must stay cleanly aligned across all 4 sides
      // with zero theatre rows pushed out of alignment by Console.
      final dense = VenueSeatingRecord(
        id: 'vn_dense_rot',
        eventId: 'ev_concert',
        eventName: 'Concert',
        clientName: 'ABC',
        name: 'Dense Ballroom',
        orientation: VenueOrientation.portrait,
        widthFt: 100,
        lengthFt: 150,
        heightFt: 18,
        stageClearanceFt: 15,
        seatingConfig: SeatingConfigModel(
          sofa2Qty: 6,
          sofa3Qty: 6,
          sofasPerRow: 6,
          table4Qty: 6,
          table6Qty: 18,
          tablesPerRow: 6,
          theatreChairQty: 180,
          theatreChairsPerRow: 30,
        ),
      );
      final denseStage = dense.addInfrastructureInstance('stage');
      dense.resizeInfrastructure(denseStage.id, widthFt: 70, depthFt: 12);
      dense.moveInfrastructure(denseStage.id, 15, 2);
      dense.addInfrastructureInstance('door');
      final denseConsole = dense.addInfrastructureInstance('console');
      dense.moveInfrastructure(denseConsole.id, 44, 141);
      final denseCounter = dense.addInfrastructureInstance('counter');
      dense.moveInfrastructure(denseCounter.id, 80, 141);
      dense.generateLayoutFromConfig(preserveAllocations: false);

      for (final expectedSide in ['right', 'bottom', 'left', 'top']) {
        dense.rotateLayout90();
        expect(dense.primaryStageSide, expectedSide);
        expect(dense.detectPlacementConflicts(), isEmpty);
        final rows = dense.elements.where((e) => e.isTheatreRow).toList();
        expect(rows.length, 6);
        final isHoriz = expectedSide == 'top' || expectedSide == 'bottom';
        final firstLat = isHoriz ? rows.first.rect.centerX : rows.first.rect.centerY;
        for (final r in rows) {
          final lat = isHoriz ? r.rect.centerX : r.rect.centerY;
          expect(lat, closeTo(firstLat, 0.25));
        }
      }
    });

    test('7, 8, 9 & 10: Movable Stage/Entry/Exit, clearance follows stage, seating blocked inside clearance', () {
      final v = VenueSeatingRecord(
        id: 'vn_infra',
        eventId: 'ev_concert',
        eventName: 'International Band Music Concert',
        clientName: 'ABC Enterprises',
        name: 'Grand Hall',
        widthFt: 80,
        lengthFt: 120,
        heightFt: 18,
      );
      v.toggleInfrastructure('stage');
      v.toggleInfrastructure('entry');
      v.toggleInfrastructure('exit');
      expect(v.stage, isNotNull);
      expect(v.entry, isNotNull);
      expect(v.exit, isNotNull);

      final initialClearance = v.stageClearanceRect!;
      expect(initialClearance.height, closeTo(15.0, 0.01));

      // Move stage freely
      final moveErr = v.moveInfrastructure('infra_stage', 12, 8);
      expect(moveErr, isNull);
      expect(v.stage!.xFt, closeTo(12, 0.01));
      expect(v.stage!.yFt, closeTo(8, 0.01));

      // Independent per-stage clearance when multiple stages exist
      final stage2 = v.addInfrastructureInstance('stage');
      v.setStageClearance('infra_stage', 15.0);
      v.setStageClearance(stage2.id, 5.0);
      expect(v.clearanceForStage(v.stage!), closeTo(15.0, 0.01));
      expect(v.clearanceForStage(stage2), closeTo(5.0, 0.01));
      v.removeInfrastructureById(stage2.id);

      // Clearance follows stage automatically
      final movedClearance = v.stageClearanceRect!;
      expect(movedClearance.left, closeTo(12, 0.01));
      expect(movedClearance.top, closeTo(v.stage!.rect.bottom, 0.01));

      // Move entry & exit independently
      expect(v.moveInfrastructure('infra_entry', 4, 50), isNull);
      expect(v.moveInfrastructure('infra_exit', 68, 50), isNull);

      // Generate seating and verify moving seating into clearance zone is blocked
      v.seatingConfig = SeatingConfigModel(table6Qty: 2, sofa2Qty: 1, theatreChairQty: 10);
      v.generateLayoutFromConfig();
      final firstTable = v.elements.firstWhere((e) => e.isRoundTable);
      final conflictErr = v.moveSeatingElement(
        firstTable.id,
        movedClearance.left + 1,
        movedClearance.top + 1,
      );
      expect(conflictErr, isNotNull);
      expect(conflictErr!.toLowerCase(), contains('clearance'));
    });

    test('11, 12, 13, 14 & 15: Capacity math, Cabaret 4/6/8 open stage-facing side, unique stable IDs & allocation preservation', () {
      // Exact illustrative table from specification:
      // 4x2-sofa(8) + 4x3-sofa(12) + 5x4-table(20) + 5x6-table(30) + 10x8-table(80) + 100 theatre = 250
      final cfg = SeatingConfigModel(
        sofa2Qty: 4,
        sofa3Qty: 4,
        sofasPerRow: 4,
        table4Qty: 5,
        table6Qty: 5,
        table8Qty: 10,
        theatreChairQty: 100,
        theatreChairsPerRow: 20,
      );
      expect(cfg.sofa2Capacity, 8);
      expect(cfg.sofa3Capacity, 12);
      expect(cfg.table4Capacity, 20);
      expect(cfg.table6Capacity, 30);
      expect(cfg.table8Capacity, 80);
      expect(cfg.theatreCapacity, 100);
      expect(cfg.totalCapacity, 250);

      final v = VenueSeatingRecord(
        id: 'vn_cap',
        eventId: 'ev_concert',
        eventName: 'International Band Music Concert',
        clientName: 'ABC Enterprises',
        name: 'Convention Hall',
        widthFt: 120,
        lengthFt: 180,
        heightFt: 24,
        seatingConfig: cfg,
      );
      v.toggleInfrastructure('stage');
      v.generateLayoutFromConfig();

      expect(v.seats.length, 250);
      expect(v.seats.keys.toSet().length, 250); // All 250 IDs unique

      // Verify exact seat numbering conventions:
      // 2-Seater Sofa: S2 R1 01 (2 seats) · 3-Seater Sofa: S3 R2 01 (3 seats)
      // Round Table: T1 R1 C1..T1 R1 C4, T2 R1 C1...
      // Theatre: TH-R1 C1..TH-R1 C20, TH-R5 C20
      expect(v.seats.containsKey('S2 R1 01#1'), isTrue);
      expect(v.seats.containsKey('S2 R1 01#2'), isTrue);
      expect(v.seats['S2 R1 01#1']!.seatNumber, 'S2 R1 01');
      expect(v.seats['S2 R1 01#2']!.seatNumber, 'S2 R1 01');
      expect(v.seats.containsKey('S3 R2 01#1'), isTrue);
      expect(v.seats.containsKey('S3 R2 01#3'), isTrue);
      expect(v.seats['S3 R2 01#1']!.seatNumber, 'S3 R2 01');
      expect(v.seats.containsKey('T1 R1 C1'), isTrue);
      expect(v.seats.containsKey('T1 R1 C4'), isTrue);
      expect(v.seats.containsKey('T2 R1 C1'), isTrue);
      expect(v.seats.containsKey('TH-R1 C1'), isTrue);
      expect(v.seats.containsKey('TH-R5 C20'), isTrue);

      // Verify cabaret round table open stage-facing side for 4, 6, and 8 chair tables
      final stageCenterFt = Offset(v.stage!.rect.centerX, v.stage!.rect.centerY);
      for (final kind in ['table4', 'table6', 'table8']) {
        final expectedChairs = int.parse(kind.replaceAll('table', ''));
        final tableEl = v.elements.firstWhere((e) => e.kind == kind);
        expect(tableEl.seatIds.length, expectedChairs);

        final centers = computeElementSeatCentersPx(
          element: tableEl,
          venueRectPx: const Rect.fromLTWH(0, 0, 600, 900),
          pxPerFt: 5.0,
          stageCenterFt: stageCenterFt,
        );
        expect(centers.length, expectedChairs);

        final tableCenterPx = Offset(
          tableEl.rect.centerX * 5.0,
          tableEl.rect.centerY * 5.0,
        );
        final angleToStage = math.atan2(
          stageCenterFt.dy - tableEl.rect.centerY,
          stageCenterFt.dx - tableEl.rect.centerX,
        );

        // No chair may lie within +-45 deg directly on the stage-facing side
        for (final pos in centers.values) {
          final chairAngle = math.atan2(
            pos.dy - tableCenterPx.dy,
            pos.dx - tableCenterPx.dx,
          );
          var diff = (chairAngle - angleToStage).abs();
          if (diff > math.pi) diff = 2 * math.pi - diff;
          expect(diff, greaterThan(45 * math.pi / 180));
        }
      }

      // Allocate a guest, move & rotate the table -> ID & allocation MUST remain preserved
      expect(
        v.allocateSeat(seatId: 'T1 R1 C1', guestId: 'gs_1', guestName: 'Meera Sharma'),
        isNull,
      );
      final t01 = v.elements.firstWhere((e) => e.label == 'T1');
      final t02 = v.elements.firstWhere((e) => e.label == 'T2');
      // Overlapping another table is strictly rejected
      expect(v.moveSeatingElement(t01.id, t02.xFt, t02.yFt), isNotNull);
      // Moving into open floor space succeeds and preserves ID & guest allocation
      expect(v.moveSeatingElement(t01.id, 4, 150), isNull);
      expect(v.rotateSeatingElement(t01.id), isNull);
      expect(v.seats['T1 R1 C1']!.allocatedGuestId, 'gs_1');
      expect(v.seats['T1 R1 C1']!.allocatedGuestName, 'Meera Sharma');
    });

    test('16, 17, 18, 19, 20 & 21: Seating Master XLSX, Guest List columns, 1,050-guest bulk XLSX upload, duplicate/invalid rejection & sync', () {
      // Create a 1,050-seat venue & 1,050 guests
      final v = VenueSeatingRecord(
        id: 'vn_1000',
        eventId: 'ev_concert',
        eventName: 'International Band Music Concert',
        clientName: 'ABC Enterprises',
        name: 'Mega Arena',
        widthFt: 220,
        lengthFt: 300,
        heightFt: 35,
        seatingConfig: SeatingConfigModel(
          sofa2Qty: 5, // 10
          sofa3Qty: 10, // 30
          table8Qty: 50, // 400
          theatreChairQty: 610, // 610 -> total 1,050 seats
          theatreChairsPerRow: 25,
        ),
      );
      v.toggleInfrastructure('stage');
      v.generateLayoutFromConfig();
      expect(v.seats.length, 1050);

      final bigGuests = List.generate(
        1050,
        (i) => GuestModel(
          id: 'G${(i + 1).toString().padLeft(4, '0')}',
          firstName: 'Guest${i + 1}',
          lastName: 'Corp',
          email: 'guest${i + 1}@corp.in',
          mobile: '+91 98200 ${(10000 + i).toString().padLeft(5, '0')}',
          clientName: 'ABC Enterprises',
          eventName: 'International Band Music Concert',
          category: i < 100 ? 'VIP' : 'General',
          organisation: 'Corp Inc',
        ),
      );

      // 16: Generate Seating Master XLSX and verify all 1,050 IDs match
      final masterXlsx = VenueExcelService.generateSeatingMasterXlsx(v);
      final decodedMaster = Excel.decodeBytes(masterXlsx);
      expect(decodedMaster.tables.containsKey('Seating Master'), isTrue);
      expect(decodedMaster.tables['Seating Master']!.rows.length, 1051); // header + 1050

      // 17: Generate Guest List Workbook XLSX -> retains existing columns + Seating Master sheet
      final guestWorkbookBytes = VenueExcelService.generateGuestListWorkbookXlsx(
        guests: bigGuests,
        venue: v,
      );
      final decodedWb = Excel.decodeBytes(guestWorkbookBytes);
      expect(decodedWb.tables.containsKey('Guest List'), isTrue);
      expect(decodedWb.tables.containsKey('Seating Master'), isTrue);
      final headerRow = decodedWb.tables['Guest List']!.rows.first
          .map((c) => c?.value?.toString() ?? '')
          .toList();
      expect(headerRow, containsAll([
        'Guest ID',
        'First Name',
        'Last Name',
        'Email',
        'Mobile No.',
        'Category',
        'Organisation',
        'RSVP Status',
        'Seat Allocation ID',
      ]));

      // 18: Populate all 1,050 guests with unique Seat Allocation IDs in native XLSX and upload
      final sortedSeatIds = v.seats.keys.toList()..sort();
      final uploadExcel = Excel.createExcel();
      uploadExcel.rename(uploadExcel.getDefaultSheet() ?? 'Sheet1', 'Guest List');
      final sheet = uploadExcel['Guest List'];
      sheet.appendRow([
        TextCellValue('Guest ID'),
        TextCellValue('First Name'),
        TextCellValue('Last Name'),
        TextCellValue('Email'),
        TextCellValue('Mobile No.'),
        TextCellValue('Seat Allocation ID'),
      ]);
      for (var i = 0; i < 1050; i++) {
        sheet.appendRow([
          TextCellValue(bigGuests[i].id),
          TextCellValue(bigGuests[i].firstName),
          TextCellValue(bigGuests[i].lastName),
          TextCellValue(bigGuests[i].email),
          TextCellValue(bigGuests[i].mobile),
          TextCellValue(sortedSeatIds[i]),
        ]);
      }
      final uploadBytes = Uint8List.fromList(uploadExcel.encode()!);

      final sw = Stopwatch()..start();
      final preview = VenueExcelService.parseAndValidateAllocation(
        bytes: uploadBytes,
        fileName: 'bulk_1050.xlsx',
        venue: v,
        eventGuests: bigGuests,
      );
      expect(preview.valid, isTrue);
      expect(preview.errors, isEmpty);
      expect(preview.newAllocations, 1050);

      VenueExcelService.applyValidatedAllocation(
        venue: v,
        eventGuests: bigGuests,
        preview: preview,
      );
      sw.stop();
      expect(v.allocatedCount, 1050);
      expect(v.availableCount, 0);
      expect(sw.elapsedMilliseconds, lessThan(5000)); // fast bulk operation

      // 19: Reject duplicate seat, duplicate guest, invalid guest ID, invalid seat ID, blocked seat
      v.removeAllocation(sortedSeatIds[0]);
      v.blockSeat(sortedSeatIds[0]);
      final badCsv = [
        'Guest ID,First Name,Last Name,Seat Allocation ID',
        'G0001,Guest1,Corp,${sortedSeatIds[0]}', // blocked seat
        'G0002,Guest2,Corp,INVALID_SEAT', // invalid seat
        'G9999,Unknown,User,${sortedSeatIds[2]}', // invalid guest
        'G0003,Guest3,Corp,${sortedSeatIds[3]}',
        'G0003,Guest3,Corp,${sortedSeatIds[4]}', // duplicate guest
        'G0004,Guest4,Corp,${sortedSeatIds[3]}', // duplicate seat
      ].join('\n');
      final badPreview = VenueExcelService.parseAndValidateAllocation(
        bytes: Uint8List.fromList(utf8.encode(badCsv)),
        fileName: 'bad.csv',
        venue: v,
        eventGuests: bigGuests,
      );
      expect(badPreview.valid, isFalse);
      expect(badPreview.errors.length, greaterThanOrEqualTo(5));
      final errCsv = VenueExcelService.generateErrorReportCsv(badPreview.errors);
      expect(errCsv, contains('INVALID_SEAT'));

      // 20: Manual allocation change reflects in subsequent Excel export
      v.releaseSeat(sortedSeatIds[0]);
      v.allocateSeat(
        seatId: sortedSeatIds[0],
        guestId: 'G0001',
        guestName: 'Guest1 Corp',
      );
      final reExportCsv = VenueExcelService.generateGuestListCsv(
        guests: [bigGuests.first],
        venue: v,
      );
      expect(reExportCsv, contains(v.seats[sortedSeatIds[0]]!.seatNumber));

      // Verify Seat-Number-first template with empty Guest ID column & Sofa capacity mapping
      final allocWorkbook = VenueExcelService.generateSeatingAllocationWorkbookXlsx(
        registeredGuests: bigGuests.take(5).toList(),
        venue: v,
      );
      final decodedAlloc = Excel.decodeBytes(allocWorkbook);
      expect(decodedAlloc.tables.containsKey('Seating Allocation'), isTrue);
      expect(decodedAlloc.tables.containsKey('Registered Guests'), isTrue);
      final allocHeaders = decodedAlloc.tables['Seating Allocation']!.rows.first
          .map((c) => c?.value?.toString() ?? '')
          .toList();
      expect(allocHeaders.take(2).toList(), ['Seat Number', 'Guest ID']);
      // First two data rows are both S2 R1 01 (2-seater sofa)
      expect(
        decodedAlloc.tables['Seating Allocation']!.rows[1][0]?.value?.toString(),
        'S2 R1 01',
      );
      expect(
        decodedAlloc.tables['Seating Allocation']!.rows[2][0]?.value?.toString(),
        'S2 R1 01',
      );
    });

    test('22, 23 & 24: Publish, Draft isolation on reopen, module integration & persistence', () {
      final store = BnzAppStore();
      final venue = store.venueRecords.first;

      // Before publish: publishedSeatingForGuest must be null (draft is NOT live to guests)
      expect(
        store.publishedSeatingForGuest('gs_1', eventName: venue.eventName),
        isNull,
      );

      // Publish v1
      final err = store.publishVenueRecord(
        venue.id,
        detailLevel: GuestFacingDetailLevel.tableOrRowAndSeat,
      );
      expect(err, isNull);
      expect(venue.status, VenuePublicationStatus.published);
      expect(venue.publishedSnapshot?.version, 1);

      // Guest Management / Communication / QR integration reads published seating
      final pubMeera =
          store.publishedSeatingForGuest('gs_1', eventName: venue.eventName);
      expect(pubMeera, isNotNull);
      expect(pubMeera!.seat.seatId, 'T1 R1 C1');
      expect(pubMeera.guestFacingLabel, 'Table 01 – Chair 01');

      final pubRahul =
          store.publishedSeatingForGuest('gs_4', eventName: venue.eventName);
      expect(pubRahul, isNotNull);
      expect(pubRahul!.seat.seatId, 'S2 R1 01#1');
      expect(pubRahul.seat.seatNumber, 'S2 R1 01');
      expect(pubRahul.guestFacingLabel, 'Sofa – Row 01');

      // Reopen as draft & modify draft -> published guest-facing info MUST remain v1 until republished
      venue.reopenAsDraft();
      expect(venue.status, VenuePublicationStatus.draft);
      venue.removeAllocation('T1 R1 C1');
      final stillPubMeera =
          store.publishedSeatingForGuest('gs_1', eventName: venue.eventName);
      expect(stillPubMeera, isNotNull);
      expect(stillPubMeera!.seat.seatId, 'T1 R1 C1');

      // JSON round-trip persistence preserves full venue layout & published snapshot
      final restored = VenueSeatingRecord.fromJson(venue.toJson());
      expect(restored.name, venue.name);
      expect(restored.elements.length, venue.elements.length);
      expect(restored.seats.length, venue.seats.length);
      expect(restored.publishedSnapshot?.version, 1);
    });

    testWidgets('1, 2, 3, 6 & 25: Full 9-screen connected widget navigation journey',
        (tester) async {
      // Standard phone viewport; scale Ahem monospace test font to approximate Inter metrics
      tester.view.physicalSize = const Size(430, 932);
      tester.view.devicePixelRatio = 1.0;
      tester.platformDispatcher.textScaleFactorTestValue = 0.65;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);

      final store = BnzAppStore();
      await tester.pumpWidget(BnzOneApp(store: store));
      await tester.pumpAndSettle();

      // Navigate directly via app routes from Event Overview (Screen 01) through all 9 screens
      final nav = tester.state<NavigatorState>(find.byType(Navigator));
      nav.pushNamed(AppRoutes.eventOverview, arguments: 'ev_concert');
      await tester.pumpAndSettle();

      // Screen 01 -> Tap existing Venue action
      final venueAction = find.text('Venue');
      expect(venueAction, findsOneWidget);
      await tester.ensureVisible(venueAction);
      await tester.pumpAndSettle();
      await tester.tap(venueAction);
      await tester.pumpAndSettle();

      // Screen 02 -> Venue Directory
      expect(find.text('Venue Directory'), findsAtLeastNWidgets(1));
      expect(find.text('Grand Ballroom'), findsOneWidget);

      // Tap + Add Venue -> Screen 03 (Add Venue)
      final addVenueBtn = find.text('+ Add Venue');
      await tester.ensureVisible(addVenueBtn);
      await tester.tap(addVenueBtn);
      await tester.pumpAndSettle();
      expect(find.text('Live Empty Venue Preview'), findsOneWidget);
      expect(find.text('Portrait'), findsOneWidget);
      expect(find.text('Landscape'), findsOneWidget);

      Future<void> scrollAndTap(Finder finder) async {
        await tester.ensureVisible(finder);
        await tester.pumpAndSettle();
        await tester.tap(finder);
        await tester.pumpAndSettle();
      }

      // Enter Venue Name and tap Next -> Screen 04 (Venue Layout Base)
      await tester.enterText(find.byType(TextField).first, 'Crystal Hall');
      await tester.pumpAndSettle();
      await scrollAndTap(find.text('Next'));
      expect(find.text('Venue Layout Base'), findsAtLeastNWidgets(1));
      expect(find.text('Stage'), findsAtLeastNWidgets(1));
      expect(find.text('Door'), findsAtLeastNWidgets(1));
      expect(find.text('Console'), findsAtLeastNWidgets(1));
      expect(find.text('Counter'), findsAtLeastNWidgets(1));

      // Add Stage -> verify clearance label appears
      await scrollAndTap(find.text('Stage').first);
      expect(find.textContaining('Stage to Seating'), findsOneWidget);

      // Tapping Confirm with 0 seats shows No Seating Selected note with Skip toggle
      await scrollAndTap(find.text('Confirm'));
      expect(find.text('No Seating Selected'), findsOneWidget);
      expect(find.byKey(const ValueKey('skip_seating_toggle')), findsOneWidget);
      await tester.tap(find.byKey(const ValueKey('no_seating_add_btn')));
      await tester.pumpAndSettle();

      // Add 2-Seater Sofas directly inside Venue Layout Base Seating panel
      await scrollAndTap(find.byIcon(Icons.add_rounded).first);

      // Tap Confirm -> goes directly to Allocation (greyed & locked until registration ends)
      await scrollAndTap(find.text('Confirm'));
      expect(find.text('Allocation'), findsAtLeastNWidgets(1));
      expect(find.text('Allocation Locked Until Registration Ends'), findsOneWidget);

      // Demo unlock opens Download/Upload card + Interactive Seating Plan + Manage button
      await scrollAndTap(find.byKey(const ValueKey('allocation_demo_unlock_btn')));
      expect(find.text('Download Sheet'), findsOneWidget);
      expect(find.text('Upload Filled'), findsOneWidget);
      expect(find.text('Seating Plan'), findsOneWidget);
      expect(find.text('Manage'), findsOneWidget);

      // Open top-right Manage inline scroller (Allocate Seat | Swap Seat | Block Seat)
      await scrollAndTap(find.byKey(const ValueKey('allocation_manage_btn')));
      expect(find.byKey(const ValueKey('manage_mode_allocate')), findsOneWidget);
      expect(find.byKey(const ValueKey('manage_mode_swap')), findsOneWidget);
      expect(find.byKey(const ValueKey('manage_mode_block')), findsOneWidget);

      // Switch across Swap Seat and Block Seat modes in the scroller
      await scrollAndTap(find.byKey(const ValueKey('manage_mode_swap')));
      expect(find.textContaining('Tap a seat on the layout to start swapping'), findsOneWidget);
      await scrollAndTap(find.byKey(const ValueKey('manage_mode_block')));
      expect(find.textContaining('Tap multiple green vacant seats to block'), findsOneWidget);

      // Exit Manage mode (Done)
      await scrollAndTap(find.byKey(const ValueKey('allocation_manage_btn')));
      expect(find.text('Manage'), findsOneWidget);
      await tester.pumpAndSettle();

      // Review Allocation -> Allocation Review
      await scrollAndTap(find.text('Review Allocation'));
      expect(find.text('Allocation Review'), findsAtLeastNWidgets(1));

      // Acknowledge unallocated guests checkbox & Publish Seating Plan -> returns directly to Venue Directory
      await scrollAndTap(find.byType(Checkbox));
      await scrollAndTap(find.text('Publish Seating Plan'));
      expect(find.text('Venue Directory'), findsAtLeastNWidgets(1));
      expect(find.text('Crystal Hall'), findsOneWidget);
      expect(find.text('Published'), findsAtLeastNWidgets(1));

      // Tapping published venue opens Allocation Review; verify full back journey
      Future<void> tapHeaderBack() async {
        await tester.tap(find.byIcon(Icons.chevron_left).first);
        await tester.pumpAndSettle();
      }

      await scrollAndTap(find.text('Crystal Hall'));
      expect(find.text('Allocation Review'), findsAtLeastNWidgets(1));
      await tapHeaderBack();
      expect(find.text('Allocation'), findsAtLeastNWidgets(1));
      await tapHeaderBack();
      expect(find.text('Venue Layout Base'), findsAtLeastNWidgets(1));
      await tapHeaderBack();
      expect(find.text('Add Venue'), findsAtLeastNWidgets(1));
      await tapHeaderBack();
      expect(find.text('Venue Directory'), findsAtLeastNWidgets(1));
      await tapHeaderBack();
      expect(find.text('Venue'), findsOneWidget);

      // Verify multiple venues now exist for this event (Screen 02 check #2)
      expect(store.venuesForEvent('ev_concert').length, 2);
    });
  });
}
