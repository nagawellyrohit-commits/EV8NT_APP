import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';

/// Screen 06 (Scenario B) – Safe Temporary Client Workspace Landing Screen.
///
/// Enforces strict workspace isolation: Client Members are NEVER redirected to
/// the BNZ Team Dashboard and cannot access another client's workspace.
/// Provides access to My Profile & Personal Invitation QR while the complete
/// Client Dashboard is prepared for a future phase.
class ClientWorkspaceLandingScreen extends StatelessWidget {
  const ClientWorkspaceLandingScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final member = store.activeUser;
    final workspaceName =
        member?.workspaceName ?? store.activeWorkspaceName;
    final userName = member?.fullName ?? store.activeUserName;
    final rawFirst = (member?.firstName.trim().isNotEmpty == true)
        ? member!.firstName.trim()
        : store.activeUserName.trim();
    final firstName = rawFirst.isEmpty
        ? 'Member'
        : '${rawFirst[0].toUpperCase()}${rawFirst.substring(1)}';
    final initials = firstName[0].toUpperCase();
    final managerName = member?.reportingManager ?? 'Client Workspace Admin';
    final roleLabel = member?.accessPermissions.roleLabel ??
        'View Only (Pending Approval)';

    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            BnzBannerHeader(
              title: workspaceName,
              showBack: false,
              trailing: InkWell(
                key: const ValueKey('client_ws_my_qr_icon'),
                onTap: () => Navigator.of(context).pushNamed(
                  AppRoutes.myQrCode,
                  arguments: member?.id ?? store.activeUserId,
                ),
                borderRadius: BorderRadius.circular(18),
                child: Container(
                  width: 34,
                  height: 34,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.16),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.qr_code_2_rounded,
                    color: BnzColors.white,
                    size: 19,
                  ),
                ),
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(18, 16, 18, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Authenticated Client User Card
                    BnzCard(
                      child: Row(
                        children: [
                          BnzAvatar(
                            initials: initials,
                            imageAsset: member?.photoAsset,
                            photoBytes: member?.photoBytes,
                            size: 52,
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Hi, $firstName',
                                  style: BnzTypography.cardTitle(),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  '$userName · Client Member',
                                  style: BnzTypography.subtitle(),
                                ),
                                const SizedBox(height: 6),
                                Wrap(
                                  spacing: 6,
                                  runSpacing: 4,
                                  children: [
                                    BnzStatusPill(
                                      label: member?.status ?? 'Active',
                                      backgroundColor: BnzColors.successSurface,
                                      textColor: BnzColors.successGreen,
                                    ),
                                    BnzStatusPill(label: roleLabel),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),

                    // Workspace & Hierarchy Context
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Client Workspace Details',
                            style: BnzTypography.cardTitle(),
                          ),
                          const SizedBox(height: 10),
                          _infoRow('Organisation', workspaceName),
                          _infoRow('Workspace ID', member?.workspaceId ?? store.activeWorkspaceId),
                          _infoRow('Account Type', 'Client Member'),
                          _infoRow('Reporting Manager', managerName),
                          _infoRow('Default Access', roleLabel),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),

                    // Temporary Landing Notice
                    BnzCard(
                      backgroundColor: BnzColors.surfaceBlush,
                      borderColor: BnzColors.borderSoftPlum,
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(
                            Icons.workspaces_outline,
                            color: BnzColors.primaryMagenta,
                            size: 20,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Client Dashboard Route Ready',
                                  style: BnzTypography.fieldLabel(
                                    color: BnzColors.primaryMagenta,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  'Your account is mapped exclusively to $workspaceName. Complete Client Dashboard modules will appear here as they are enabled for your access level.',
                                  style: BnzTypography.caption(
                                    color: BnzColors.inkPrimary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Permitted Profile & Personal QR Actions
                    BnzCtaButton(
                      label: 'My QR Code',
                      width: double.infinity,
                      onPressed: () => Navigator.of(context).pushNamed(
                        AppRoutes.myQrCode,
                        arguments: member?.id ?? store.activeUserId,
                      ),
                    ),
                    const SizedBox(height: 10),
                    BnzOutlineButton(
                      label: 'Sign Out',
                      fullWidth: true,
                      borderColor: BnzColors.errorCrimson,
                      textColor: BnzColors.errorCrimson,
                      onPressed: () => Navigator.of(context)
                          .pushNamedAndRemoveUntil(AppRoutes.welcome, (_) => false),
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

  Widget _infoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          SizedBox(
            width: 126,
            child: Text(label, style: BnzTypography.subtitle()),
          ),
          Expanded(
            child: Text(
              value,
              style: BnzTypography.fieldLabel().copyWith(fontSize: 12.5),
            ),
          ),
        ],
      ),
    );
  }
}
