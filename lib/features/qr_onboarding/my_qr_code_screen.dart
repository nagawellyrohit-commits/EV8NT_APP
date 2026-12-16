import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';
import '../venue_planner/venue_file_io.dart';
import 'qr_onboarding_models.dart';

/// Screen 07 – My Profile → Personal Invitation QR Code.
///
/// Displays the user's name, profile photo, organisation/workspace, and a
/// server-validated personal invitation QR code (with Revoke & Regenerate
/// controls and live reporting hierarchy preview).
class MyQrCodeScreen extends StatefulWidget {
  const MyQrCodeScreen({super.key, this.userId});

  final String? userId;

  @override
  State<MyQrCodeScreen> createState() => _MyQrCodeScreenState();
}

class _MyQrCodeScreenState extends State<MyQrCodeScreen> {
  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final user = store.teamMemberById(widget.userId ?? store.activeUserId) ??
        store.activeUser ??
        store.teamMembers.first;
    final invitation = store.personalInvitationForUser(user.id);
    final isRevoked =
        invitation == null || invitation.status != QrInvitationStatus.active;
    final directReports = store.directReportsOf(user.id);

    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'My QR Code',
              onBack: () => Navigator.of(context).maybePop(),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(18, 16, 18, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    // Personal QR Card (payment-app clarity in BNZ ONE design)
                    BnzCard(
                      child: Column(
                        children: [
                          BnzAvatar(
                            initials: user.initials,
                            imageAsset: user.photoAsset,
                            photoBytes: user.photoBytes,
                            size: 56,
                          ),
                          const SizedBox(height: 10),
                          Text(
                            user.fullName,
                            style: BnzTypography.cardTitle(),
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 2),
                          Text(
                            user.workspaceName,
                            style: BnzTypography.subtitle(
                              color: BnzColors.primaryMagenta,
                            ).copyWith(fontWeight: FontWeight.w600),
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 6),
                          Wrap(
                            spacing: 6,
                            alignment: WrapAlignment.center,
                            children: [
                              BnzStatusPill(label: user.accountType),
                              BnzStatusPill(
                                label: isRevoked ? 'QR Revoked' : 'QR Active',
                                backgroundColor: isRevoked
                                    ? BnzColors.errorSurface
                                    : BnzColors.successSurface,
                                textColor: isRevoked
                                    ? BnzColors.errorCrimson
                                    : BnzColors.successGreen,
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          if (invitation != null)
                            BnzQrCodeVisual(
                              data: invitation.qrPayload,
                              size: 184,
                              revoked: isRevoked,
                            )
                          else
                            Text(
                              'You are not currently authorised to invite members.',
                              style: BnzTypography.subtitle(
                                color: BnzColors.errorCrimson,
                              ),
                              textAlign: TextAlign.center,
                            ),
                          const SizedBox(height: 12),
                          Text(
                            'Scan this QR code to join my team on BNZ ONE.',
                            style: BnzTypography.body(
                              color: BnzColors.inkPrimary,
                            ).copyWith(fontWeight: FontWeight.w500),
                            textAlign: TextAlign.center,
                          ),
                          if (invitation != null) ...[
                            const SizedBox(height: 6),
                            Text(
                              'Token Ref: ${invitation.tokenId} · ${invitation.usageCount} joined',
                              style: BnzTypography.caption(),
                            ),
                            const SizedBox(height: 14),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Tooltip(
                                  message: 'Download QR',
                                  child: InkWell(
                                    key: const ValueKey('my_qr_download_icon_btn'),
                                    onTap: isRevoked
                                        ? null
                                        : () {
                                            final svg = _buildDownloadableQrSvg(
                                              userName: user.fullName,
                                              workspaceName: user.workspaceName,
                                              payload: invitation.qrPayload,
                                            );
                                            downloadBinaryFile(
                                              fileName:
                                                  'BNZ_QR_${invitation.tokenId}.svg',
                                              bytes: Uint8List.fromList(
                                                utf8.encode(svg),
                                              ),
                                              mimeType: 'image/svg+xml',
                                            );
                                            showBnzToast(
                                              context,
                                              'Downloaded BNZ_QR_${invitation.tokenId}.svg',
                                            );
                                          },
                                    borderRadius: BorderRadius.circular(12),
                                    child: Container(
                                      width: 44,
                                      height: 44,
                                      decoration: BoxDecoration(
                                        color: BnzColors.surfaceBlush,
                                        borderRadius: BorderRadius.circular(12),
                                        border: Border.all(
                                          color: BnzColors.borderSoftPlum,
                                        ),
                                      ),
                                      alignment: Alignment.center,
                                      child: const Icon(
                                        Icons.download_rounded,
                                        size: 21,
                                        color: BnzColors.primaryMagenta,
                                      ),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 16),
                                Tooltip(
                                  message: 'Refresh QR',
                                  child: InkWell(
                                    key: const ValueKey('my_qr_refresh_icon_btn'),
                                    onTap: () {
                                      store.regeneratePersonalInvitation(
                                          user.id);
                                      setState(() {});
                                      showBnzToast(
                                        context,
                                        'Personal invitation QR refreshed.',
                                      );
                                    },
                                    borderRadius: BorderRadius.circular(12),
                                    child: Container(
                                      width: 44,
                                      height: 44,
                                      decoration: BoxDecoration(
                                        color: BnzColors.surfaceBlush,
                                        borderRadius: BorderRadius.circular(12),
                                        border: Border.all(
                                          color: BnzColors.borderSoftPlum,
                                        ),
                                      ),
                                      alignment: Alignment.center,
                                      child: const Icon(
                                        Icons.refresh_rounded,
                                        size: 21,
                                        color: BnzColors.primaryMagenta,
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ],
                      ),
                    ),

                    const SizedBox(height: 14),

                    // Automatic Reporting Hierarchy Subtree Card
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(
                                  'My Team Hierarchy',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: BnzTypography.cardTitle(),
                                ),
                              ),
                              const SizedBox(width: 8),
                              BnzStatusPill(
                                label: '${directReports.length} Direct',
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Members who register using your QR are automatically assigned under you with restricted default access.',
                            style: BnzTypography.caption(),
                          ),
                          const SizedBox(height: 10),
                          _hierarchyNode(
                            context,
                            member: user,
                            depth: 0,
                            isRoot: true,
                          ),
                          if (directReports.isEmpty)
                            Padding(
                              padding: const EdgeInsets.only(top: 6, left: 20),
                              child: Text(
                                'No members have joined via your QR yet.',
                                style: BnzTypography.caption(),
                              ),
                            )
                          else
                            for (final child in directReports) ...[
                              _hierarchyNode(context, member: child, depth: 1),
                              for (final grandChild
                                  in store.directReportsOf(child.id))
                                _hierarchyNode(
                                  context,
                                  member: grandChild,
                                  depth: 2,
                                ),
                            ],
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _buildDownloadableQrSvg({
    required String userName,
    required String workspaceName,
    required String payload,
  }) {
    const grid = 25;
    const cell = 10;
    const pad = 20;
    const qrSize = grid * cell;
    const width = qrSize + pad * 2;
    const height = qrSize + pad * 2 + 48;

    final buf = StringBuffer()
      ..writeln(
          '<svg xmlns="http://www.w3.org/2000/svg" width="$width" height="$height" viewBox="0 0 $width $height">')
      ..writeln('<!-- $payload -->')
      ..writeln('<rect width="$width" height="$height" rx="16" fill="#FFFFFF"/>');

    void finder(int r0, int c0) {
      final x = pad + c0 * cell;
      final y = pad + r0 * cell;
      buf
        ..writeln(
            '<rect x="$x" y="$y" width="${7 * cell}" height="${7 * cell}" rx="6" fill="#19151B"/>')
        ..writeln(
            '<rect x="${x + cell}" y="${y + cell}" width="${5 * cell}" height="${5 * cell}" rx="4" fill="#FFFFFF"/>')
        ..writeln(
            '<rect x="${x + 2 * cell}" y="${y + 2 * cell}" width="${3 * cell}" height="${3 * cell}" rx="3" fill="#9A0D70"/>');
    }

    finder(0, 0);
    finder(0, grid - 7);
    finder(grid - 7, 0);

    var seed = 2166136261;
    for (final unit in payload.codeUnits) {
      seed ^= unit;
      seed = (seed * 16777619) & 0x7fffffff;
    }
    for (var r = 0; r < grid; r++) {
      for (var c = 0; c < grid; c++) {
        final inFinder = (r < 7 && c < 7) ||
            (r < 7 && c >= grid - 7) ||
            (r >= grid - 7 && c < 7);
        if (inFinder) continue;
        if ((r == 7 && c < 8) ||
            (c == 7 && r < 8) ||
            (r == 7 && c >= grid - 8) ||
            (c == grid - 8 && r < 8) ||
            (r == grid - 8 && c < 8) ||
            (c == 7 && r >= grid - 8)) {
          continue;
        }
        final mix =
            ((seed ^ (r * 73856093) ^ (c * 19349663)) >> ((r + c) % 7)) & 3;
        if (mix == 0 || mix == 2) {
          buf.writeln(
              '<rect x="${pad + c * cell}" y="${pad + r * cell}" width="${cell - 1}" height="${cell - 1}" rx="1.5" fill="#19151B"/>');
        }
      }
    }
    final safeName = userName.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
    final safeWs =
        workspaceName.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
    buf
      ..writeln(
          '<text x="${width ~/ 2}" y="${qrSize + pad + 22}" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#19151B">$safeName</text>')
      ..writeln(
          '<text x="${width ~/ 2}" y="${qrSize + pad + 39}" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#9A0D70">$safeWs</text>')
      ..writeln('</svg>');
    return buf.toString();
  }

  Widget _hierarchyNode(
    BuildContext context, {
    required TeamMemberModel member,
    required int depth,
    bool isRoot = false,
  }) {
    return Padding(
      padding: EdgeInsets.only(left: depth * 18.0, top: 6),
      child: Row(
        children: [
          if (depth > 0) ...[
            const Icon(
              Icons.subdirectory_arrow_right_rounded,
              size: 16,
              color: BnzColors.primaryMagenta,
            ),
            const SizedBox(width: 4),
          ],
          BnzAvatar(
            initials: member.initials,
            imageAsset: member.photoAsset,
            photoBytes: member.photoBytes,
            size: 28,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  isRoot ? '${member.fullName} (You)' : member.fullName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: BnzTypography.fieldLabel().copyWith(fontSize: 12.5),
                ),
                Text(
                  '${member.accountType} · ${member.accessPermissions.roleLabel}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: BnzTypography.caption(),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
