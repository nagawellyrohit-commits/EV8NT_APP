import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';

/// Screen 05 – Welcome Confirmation after QR registration & mobile OTP verification.
///
/// Displays Welcome, [First Name]!, Workspace, Reporting Manager, Account Status,
/// and routes automatically to the respective workspace dashboard on Enter Workspace
/// (never directly to My Profile).
class QrWelcomeConfirmationScreen extends StatelessWidget {
  const QrWelcomeConfirmationScreen({super.key, this.memberId});

  final String? memberId;

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final member =
        store.teamMemberById(memberId) ?? store.activeUser ?? store.teamMembers.first;
    final isClient = member.accountType == 'Client Member' ||
        member.teamScope == 'Client Team';

    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            const BnzBannerHeader(
              title: 'Registration Complete',
              showBack: false,
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(20, 22, 20, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    Container(
                      width: 68,
                      height: 68,
                      decoration: const BoxDecoration(
                        color: BnzColors.successSurface,
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
                        Icons.verified_user_rounded,
                        color: BnzColors.successGreen,
                        size: 36,
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      'Welcome, ${member.firstName}!',
                      style: BnzTypography.screenHeading(),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Your mobile number is verified and your workspace account is now active.',
                      style: BnzTypography.subtitle(),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 20),
                    BnzCard(
                      child: Column(
                        children: [
                          _detailRow('Workspace', member.workspaceName),
                          const Divider(height: 18, color: BnzColors.borderDivider),
                          _detailRow('Reporting Manager', member.reportingManager),
                          const Divider(height: 18, color: BnzColors.borderDivider),
                          _detailRow('Account Type', member.accountType),
                          const Divider(height: 18, color: BnzColors.borderDivider),
                          _detailRow('Access Level', member.accessPermissions.roleLabel),
                          const Divider(height: 18, color: BnzColors.borderDivider),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text('Account Status',
                                  style: BnzTypography.subtitle()),
                              BnzStatusPill(
                                label: member.status,
                                backgroundColor: BnzColors.successSurface,
                                textColor: BnzColors.successGreen,
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    if (member.accessPermissions.isViewOnly) ...[
                      const SizedBox(height: 14),
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFDF5FA),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: const Color(0xFFEBD7E5)),
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Padding(
                              padding: EdgeInsets.only(top: 1),
                              child: Icon(
                                Icons.lock_outline_rounded,
                                size: 18,
                                color: BnzColors.deepPlum,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'View-Only Access Until Approved',
                                    style: BnzTypography.fieldLabel(
                                      color: BnzColors.deepPlum,
                                    ).copyWith(fontSize: 13),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    'You can explore workspace modules in view-only mode. Creating, editing, or modifying records stays locked until your Reporting Manager (${member.reportingManager}) grants access in Access Control.',
                                    style: BnzTypography.caption(
                                      color: BnzColors.textSecondary,
                                    ).copyWith(fontSize: 11.5, height: 1.4),
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    '${member.reportingManager} has been notified in Updates.',
                                    style: BnzTypography.caption(
                                      color: BnzColors.primaryMagenta,
                                    ).copyWith(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                    const SizedBox(height: 22),
                    BnzCtaButton(
                      label: 'Enter Workspace',
                      width: double.infinity,
                      onPressed: () {
                        store.setMemberSession(member);
                        // Automatic workspace routing:
                        // BNZ Member -> Existing BNZ Dashboard
                        // Client Member -> Future Client Dashboard route (never BNZ Dashboard)
                        Navigator.of(context).pushNamedAndRemoveUntil(
                          isClient
                              ? AppRoutes.clientWorkspace
                              : AppRoutes.homeAdmin,
                          (_) => false,
                        );
                      },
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

  Widget _detailRow(String label, String value) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: BnzTypography.subtitle()),
        const SizedBox(width: 12),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: BnzTypography.fieldLabel(),
          ),
        ),
      ],
    );
  }
}
