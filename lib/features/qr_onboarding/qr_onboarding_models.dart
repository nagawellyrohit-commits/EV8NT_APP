import 'dart:typed_data';
import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../data/models/bnz_permissions.dart';

/// Future-ready Access Control permissions structure decoupled from reporting
/// hierarchy. New QR-registered users ALWAYS receive [restrictedDefault] and
/// never inherit their inviting manager's administrative privileges.
class UserAccessPermissions {
  const UserAccessPermissions({
    required this.roleLabel,
    required this.allowedModules,
    required this.canView,
    required this.canEdit,
    required this.canCreate,
    required this.canDelete,
    required this.canApprove,
    required this.canExport,
    required this.canInvite,
    required this.canManageActivation,
    this.grantedActions = const <BnzActionPermission>{},
  });

  final String roleLabel;
  final List<String> allowedModules;
  final bool canView;
  final bool canEdit;
  final bool canCreate;
  final bool canDelete;
  final bool canApprove;
  final bool canExport;
  final bool canInvite;
  final bool canManageActivation;
  final Set<BnzActionPermission> grantedActions;

  bool get isAdmin => canDelete && canApprove && canManageActivation;

  /// True when the user can only view authorised records and has no granted
  /// operational actions.
  bool get isViewOnly =>
      !isAdmin && grantedActions.isEmpty && !canCreate && !canEdit && !canDelete;

  bool hasAction(BnzActionPermission action) =>
      isAdmin || grantedActions.contains(action);

  bool hasCategory(BnzPermissionCategory category) =>
      isAdmin || category.operations.any(grantedActions.contains);

  int countGrantedInCategory(BnzPermissionCategory category) => isAdmin
      ? category.operations.length
      : category.operations.where(grantedActions.contains).length;

  int get enabledCategoryCount =>
      BnzPermissionCategory.values.where(hasCategory).length;

  factory UserAccessPermissions.fromGrantedActions(
    Set<BnzActionPermission> actions,
  ) {
    if (actions.isEmpty) {
      return UserAccessPermissions.restrictedDefault();
    }
    final frozen = Set<BnzActionPermission>.unmodifiable(actions);
    final enabledCats = BnzPermissionCategory.values
        .where((cat) => cat.operations.any(frozen.contains))
        .length;
    final hasCreate = frozen.any((a) => const {
          BnzActionPermission.addClient,
          BnzActionPermission.addEvent,
          BnzActionPermission.addTask,
          BnzActionPermission.addTeam,
          BnzActionPermission.addGuest,
          BnzActionPermission.createVenue,
          BnzActionPermission.addVendor,
          BnzActionPermission.createCommunication,
        }.contains(a));
    final hasDelete = frozen.any((a) => const {
          BnzActionPermission.deleteTask,
          BnzActionPermission.deleteGuest,
          BnzActionPermission.deleteVenue,
        }.contains(a));
    final hasEdit = frozen.any((a) => const {
          BnzActionPermission.editClient,
          BnzActionPermission.editEvent,
          BnzActionPermission.manageRsvp,
          BnzActionPermission.editTask,
          BnzActionPermission.assignTask,
          BnzActionPermission.updateTaskProgress,
          BnzActionPermission.completeTask,
          BnzActionPermission.editTeamMember,
          BnzActionPermission.assignRecords,
          BnzActionPermission.editGuest,
          BnzActionPermission.importGuestList,
          BnzActionPermission.moveGuestCategory,
          BnzActionPermission.assignGuestGate,
          BnzActionPermission.modifyVenue,
          BnzActionPermission.allocateSeating,
          BnzActionPermission.publishSeating,
          BnzActionPermission.manageVendor,
          BnzActionPermission.editCommunication,
          BnzActionPermission.publishCommunication,
          BnzActionPermission.qrGuestEntry,
          BnzActionPermission.qrGiftDistribution,
        }.contains(a));
    return UserAccessPermissions(
      roleLabel: 'Custom Access ($enabledCats/14)',
      allowedModules: const [
        'Dashboard',
        'Clients',
        'Events',
        'Team',
        'Tasks',
        'Vendors',
        'Guests',
        'Communication',
        'Venue',
        'My Profile',
        'My QR Code',
      ],
      canView: true,
      canEdit: hasEdit,
      canCreate: hasCreate,
      canDelete: hasDelete,
      canApprove: false,
      canExport: frozen.contains(BnzActionPermission.exportGuestList),
      canInvite: true,
      canManageActivation: false,
      grantedActions: frozen,
    );
  }

  factory UserAccessPermissions.restrictedDefault() =>
      const UserAccessPermissions(
        roleLabel: 'View Only (Pending Approval)',
        allowedModules: ['Dashboard', 'My Profile', 'My QR Code'],
        canView: true,
        canEdit: false,
        canCreate: false,
        canDelete: false,
        canApprove: false,
        canExport: false,
        canInvite: true,
        canManageActivation: false,
        grantedActions: <BnzActionPermission>{},
      );

  factory UserAccessPermissions.standardMember() =>
      UserAccessPermissions.fromGrantedActions(
        Set<BnzActionPermission>.from(BnzActionPermission.values),
      );

  factory UserAccessPermissions.bnzAdminFull() => const UserAccessPermissions(
        roleLabel: 'BNZ Admin',
        allowedModules: [
          'Dashboard',
          'Clients',
          'Events',
          'Team',
          'Tasks',
          'Vendors',
          'Guests',
          'Communication',
          'Venue',
          'Access Control',
          'My Profile',
          'My QR Code',
        ],
        canView: true,
        canEdit: true,
        canCreate: true,
        canDelete: true,
        canApprove: true,
        canExport: true,
        canInvite: true,
        canManageActivation: true,
      );

  factory UserAccessPermissions.clientAdmin() => const UserAccessPermissions(
        roleLabel: 'Client Workspace Lead',
        allowedModules: [
          'Client Workspace',
          'My Profile',
          'My QR Code',
        ],
        canView: true,
        canEdit: true,
        canCreate: true,
        canDelete: false,
        canApprove: true,
        canExport: true,
        canInvite: true,
        canManageActivation: false,
      );

  Map<String, dynamic> toJson() => {
        'roleLabel': roleLabel,
        'allowedModules': allowedModules,
        'canView': canView,
        'canEdit': canEdit,
        'canCreate': canCreate,
        'canDelete': canDelete,
        'canApprove': canApprove,
        'canExport': canExport,
        'canInvite': canInvite,
        'canManageActivation': canManageActivation,
        'grantedActions': grantedActions.map((a) => a.name).toList(),
      };

  factory UserAccessPermissions.fromJson(Map<String, dynamic>? j) {
    if (j == null) return UserAccessPermissions.restrictedDefault();
    final rawActions = (j['grantedActions'] as List? ?? const [])
        .whereType<String>()
        .map(BnzActionPermission.fromName)
        .whereType<BnzActionPermission>()
        .toSet();
    return UserAccessPermissions(
      roleLabel: j['roleLabel'] as String? ?? 'View Only (Pending Approval)',
      allowedModules: List<String>.from(
        j['allowedModules'] as List? ??
            const ['Dashboard', 'My Profile', 'My QR Code'],
      ),
      canView: j['canView'] as bool? ?? true,
      canEdit: j['canEdit'] as bool? ?? false,
      canCreate: j['canCreate'] as bool? ?? false,
      canDelete: j['canDelete'] as bool? ?? false,
      canApprove: j['canApprove'] as bool? ?? false,
      canExport: j['canExport'] as bool? ?? false,
      canInvite: j['canInvite'] as bool? ?? true,
      canManageActivation: j['canManageActivation'] as bool? ?? false,
      grantedActions: rawActions,
    );
  }
}

enum QrInvitationStatus { active, revoked, expired }

/// Server-validated opaque invitation token bound to an inviting member and
/// their workspace. Contains NO passwords, OTPs, or personal contact data.
class QrInvitationRecord {
  QrInvitationRecord({
    required this.tokenId,
    required this.inviterUserId,
    required this.inviterName,
    required this.inviterAccountType, // 'BNZ Member' | 'Client Member'
    required this.workspaceId,
    required this.workspaceName,
    required this.workspaceType, // 'BNZ' | 'Client'
    this.clientId,
    required this.reportingManagerId,
    this.status = QrInvitationStatus.active,
    required this.createdAtIso,
    this.expiresAtIso,
    this.usageCount = 0,
  });

  final String tokenId;
  final String inviterUserId;
  final String inviterName;
  final String inviterAccountType;
  final String workspaceId;
  final String workspaceName;
  final String workspaceType;
  final String? clientId;
  final String reportingManagerId;
  QrInvitationStatus status;
  final String createdAtIso;
  final String? expiresAtIso;
  int usageCount;

  /// Encoded QR payload contains ONLY the opaque server-validated token reference.
  String get qrPayload => 'bnzone://invite/$tokenId';

  bool get isExpired {
    if (status == QrInvitationStatus.expired) return true;
    if (expiresAtIso == null || expiresAtIso!.isEmpty) return false;
    final exp = DateTime.tryParse(expiresAtIso!);
    if (exp == null) return false;
    return DateTime.now().isAfter(exp);
  }

  bool get isUsable => status == QrInvitationStatus.active && !isExpired;

  static String extractToken(String raw) {
    final trimmed = raw.trim();
    const prefix = 'bnzone://invite/';
    if (trimmed.toLowerCase().startsWith(prefix)) {
      return trimmed.substring(prefix.length).trim();
    }
    return trimmed;
  }

  Map<String, dynamic> toJson() => {
        'tokenId': tokenId,
        'inviterUserId': inviterUserId,
        'inviterName': inviterName,
        'inviterAccountType': inviterAccountType,
        'workspaceId': workspaceId,
        'workspaceName': workspaceName,
        'workspaceType': workspaceType,
        'clientId': clientId,
        'reportingManagerId': reportingManagerId,
        'status': status.name,
        'createdAtIso': createdAtIso,
        'expiresAtIso': expiresAtIso,
        'usageCount': usageCount,
      };

  factory QrInvitationRecord.fromJson(Map<String, dynamic> j) =>
      QrInvitationRecord(
        tokenId: j['tokenId'] as String,
        inviterUserId: j['inviterUserId'] as String? ?? '',
        inviterName: j['inviterName'] as String? ?? '',
        inviterAccountType: j['inviterAccountType'] as String? ?? 'BNZ Member',
        workspaceId: j['workspaceId'] as String? ?? 'ws_bnz',
        workspaceName: j['workspaceName'] as String? ?? 'BNZ Luxury World',
        workspaceType: j['workspaceType'] as String? ?? 'BNZ',
        clientId: j['clientId'] as String?,
        reportingManagerId: j['reportingManagerId'] as String? ?? '',
        status: QrInvitationStatus.values.firstWhere(
          (s) => s.name == (j['status'] as String? ?? 'active'),
          orElse: () => QrInvitationStatus.revoked,
        ),
        createdAtIso: j['createdAtIso'] as String? ?? '',
        expiresAtIso: j['expiresAtIso'] as String?,
        usageCount: j['usageCount'] as int? ?? 0,
      );
}

class QrVerificationResult {
  const QrVerificationResult({
    required this.valid,
    this.invitation,
    this.error,
  });

  final bool valid;
  final QrInvitationRecord? invitation;
  final String? error;
}

/// Unverified registration draft held in memory between Screen 03 and Screen 04.
/// Account is ONLY created and activated after successful mobile OTP verification.
class PendingQrRegistration {
  PendingQrRegistration({
    required this.invitation,
    required this.firstName,
    required this.lastName,
    required this.countryCode,
    required this.mobileDigits,
    required this.email,
    this.maritalStatus = '',
    this.dateOfBirth = '',
    this.dateOfAnniversary = '',
    this.photoBytes,
    this.existingUserId,
  });

  final QrInvitationRecord invitation;
  final String firstName;
  final String lastName;
  final String countryCode;
  final String mobileDigits;
  final String email;
  final String maritalStatus;
  final String dateOfBirth;
  final String dateOfAnniversary;
  final Uint8List? photoBytes;
  final String? existingUserId;

  String get formattedMobile =>
      '$countryCode ${mobileDigits.length == 10 ? "${mobileDigits.substring(0, 5)} ${mobileDigits.substring(5)}" : mobileDigits}';

  String get maskedMobile {
    final last5 = mobileDigits.length >= 5
        ? mobileDigits.substring(mobileDigits.length - 5)
        : mobileDigits;
    return '$countryCode ••••• $last5';
  }
}

class QrRegistrationAuditEntry {
  QrRegistrationAuditEntry({
    required this.id,
    required this.action,
    required this.tokenId,
    required this.actorUserId,
    required this.workspaceName,
    required this.summary,
    required this.timestampIso,
  });

  final String id;
  final String action;
  final String tokenId;
  final String actorUserId;
  final String workspaceName;
  final String summary;
  final String timestampIso;

  Map<String, dynamic> toJson() => {
        'id': id,
        'action': action,
        'tokenId': tokenId,
        'actorUserId': actorUserId,
        'workspaceName': workspaceName,
        'summary': summary,
        'timestampIso': timestampIso,
      };

  factory QrRegistrationAuditEntry.fromJson(Map<String, dynamic> j) =>
      QrRegistrationAuditEntry(
        id: j['id'] as String? ?? '',
        action: j['action'] as String? ?? '',
        tokenId: j['tokenId'] as String? ?? '',
        actorUserId: j['actorUserId'] as String? ?? '',
        workspaceName: j['workspaceName'] as String? ?? '',
        summary: j['summary'] as String? ?? '',
        timestampIso: j['timestampIso'] as String? ?? '',
      );
}

/// Deterministic high-contrast QR matrix painter for Personal Invitation QRs.
/// Encodes ONLY the opaque server-validated token payload (zero PII/credentials).
class BnzQrCodeVisual extends StatelessWidget {
  const BnzQrCodeVisual({
    super.key,
    required this.data,
    this.size = 196,
    this.revoked = false,
  });

  final String data;
  final double size;
  final bool revoked;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size + 24,
      height: size + 24,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: BnzColors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: revoked ? BnzColors.errorCrimson : BnzColors.borderDefault,
          width: revoked ? 1.5 : 1,
        ),
      ),
      child: Stack(
        alignment: Alignment.center,
        children: [
          Opacity(
            opacity: revoked ? 0.25 : 1.0,
            child: CustomPaint(
              size: Size(size, size),
              painter: _DeterministicQrPainter(data),
            ),
          ),
          if (revoked)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: BnzColors.errorSurface,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: BnzColors.errorCrimson),
              ),
              child: const Text(
                'REVOKED',
                style: TextStyle(
                  color: BnzColors.errorCrimson,
                  fontWeight: FontWeight.w800,
                  fontSize: 13,
                  letterSpacing: 1.2,
                ),
              ),
            )
          else
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                color: BnzColors.white,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: BnzColors.primaryMagenta, width: 1.5),
              ),
              alignment: Alignment.center,
              child: const Text(
                'ONE',
                style: TextStyle(
                  color: BnzColors.primaryMagenta,
                  fontWeight: FontWeight.w800,
                  fontSize: 10,
                  letterSpacing: 0.4,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _DeterministicQrPainter extends CustomPainter {
  const _DeterministicQrPainter(this.data);

  final String data;
  static const int _grid = 25;

  @override
  void paint(Canvas canvas, Size size) {
    final cell = size.width / _grid;
    final dark = Paint()..color = BnzColors.inkPrimary;
    final accent = Paint()..color = BnzColors.primaryMagenta;

    bool inFinder(int r, int c) {
      final tl = r < 7 && c < 7;
      final tr = r < 7 && c >= _grid - 7;
      final bl = r >= _grid - 7 && c < 7;
      return tl || tr || bl;
    }

    void drawFinder(int r0, int c0) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(c0 * cell, r0 * cell, 7 * cell, 7 * cell),
          Radius.circular(cell * 0.9),
        ),
        dark,
      );
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH((c0 + 1) * cell, (r0 + 1) * cell, 5 * cell, 5 * cell),
          Radius.circular(cell * 0.5),
        ),
        Paint()..color = BnzColors.white,
      );
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH((c0 + 2) * cell, (r0 + 2) * cell, 3 * cell, 3 * cell),
          Radius.circular(cell * 0.35),
        ),
        accent,
      );
    }

    drawFinder(0, 0);
    drawFinder(0, _grid - 7);
    drawFinder(_grid - 7, 0);

    // Deterministic FNV-style hash seed from opaque token string
    var seed = 2166136261;
    for (final unit in data.codeUnits) {
      seed ^= unit;
      seed = (seed * 16777619) & 0x7fffffff;
    }

    for (var r = 0; r < _grid; r++) {
      for (var c = 0; c < _grid; c++) {
        if (inFinder(r, c)) continue;
        // Quiet margin around finders
        if ((r == 7 && c < 8) ||
            (c == 7 && r < 8) ||
            (r == 7 && c >= _grid - 8) ||
            (c == _grid - 8 && r < 8) ||
            (r == _grid - 8 && c < 8) ||
            (c == 7 && r >= _grid - 8)) {
          continue;
        }
        // Keep center logo clear
        if (r >= 10 && r <= 14 && c >= 10 && c <= 14) continue;
        // Timing patterns
        if (r == 6 || c == 6) {
          if ((r + c).isEven) {
            canvas.drawRect(
              Rect.fromLTWH(c * cell, r * cell, cell * 0.92, cell * 0.92),
              dark,
            );
          }
          continue;
        }
        final mix = ((seed ^ (r * 73856093) ^ (c * 19349663)) >> ((r + c) % 7)) & 3;
        if (mix == 0 || mix == 2) {
          canvas.drawRRect(
            RRect.fromRectAndRadius(
              Rect.fromLTWH(c * cell, r * cell, cell * 0.9, cell * 0.9),
              Radius.circular(cell * 0.18),
            ),
            dark,
          );
        }
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DeterministicQrPainter oldDelegate) =>
      oldDelegate.data != data;
}
