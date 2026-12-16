import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';

/// Figma 2173:634 — Vendor Workspace: My Assigned Tasks & Profile (Flow A verbatim).
class VendorWorkspaceScreen extends StatefulWidget {
  const VendorWorkspaceScreen({super.key});

  @override
  State<VendorWorkspaceScreen> createState() => _VendorWorkspaceScreenState();
}

class _VendorWorkspaceScreenState extends State<VendorWorkspaceScreen> {
  int _tab = 0; // 0 = My Tasks, 1 = Profile

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final vendor = store.activeVendor;
    final assignedTasks = store.tasks
        .where((t) => t.assigneeVendor == vendor.companyName)
        .toList();

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Vendor Workspace', showBack: false),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: _tab == 0
                    ? Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('My Assigned Tasks',
                              style: BnzTypography.screenHeading()),
                          const SizedBox(height: 6),
                          Text(vendor.companyName,
                              style: BnzTypography.subtitle()),
                          const SizedBox(height: 16),
                          if (assignedTasks.isEmpty)
                            Text('No tasks assigned yet',
                                style: BnzTypography.subtitle())
                          else
                            for (final task in assignedTasks) ...[
                              BnzCard(
                                onTap: () => Navigator.of(context).pushNamed(
                                  AppRoutes.vendorTaskDetails,
                                  arguments: task.id,
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(task.name,
                                        style: BnzTypography.cardTitle()),
                                    const SizedBox(height: 6),
                                    Text(task.status,
                                        style: BnzTypography.subtitle()),
                                    const SizedBox(height: 2),
                                    Text(task.supervisorName ?? 'Aarav Mehta',
                                        style: BnzTypography.subtitle()),
                                    const SizedBox(height: 2),
                                    Text('Deadline · ${task.deadlineDateTime}',
                                        style: BnzTypography.subtitle()),
                                  ],
                                ),
                              ),
                              const SizedBox(height: 12),
                            ],
                        ],
                      )
                    : Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Vendor Profile',
                              style: BnzTypography.screenHeading()),
                          const SizedBox(height: 16),
                          BnzCard(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    const BnzAvatar(initials: 'V', size: 48),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Text(vendor.companyName,
                                          style: BnzTypography.cardTitle()),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 14),
                                Text('Contact',
                                    style: BnzTypography.caption()),
                                Text(vendor.contactFullName,
                                    style: BnzTypography.fieldLabel()),
                                Text(vendor.email,
                                    style: BnzTypography.subtitle()),
                                Text(vendor.mobile,
                                    style: BnzTypography.subtitle()),
                                const SizedBox(height: 12),
                                Text('Assigned event',
                                    style: BnzTypography.caption()),
                                Text(vendor.assignedEvent,
                                    style: BnzTypography.fieldLabel()),
                              ],
                            ),
                          ),
                          const SizedBox(height: 18),
                          BnzOutlineButton(
                            label: 'Sign Out',
                            fullWidth: true,
                            borderColor: BnzColors.errorCrimson,
                            textColor: BnzColors.errorCrimson,
                            onPressed: () => Navigator.of(context)
                                .pushReplacementNamed(AppRoutes.vendorLogin),
                          ),
                          const SizedBox(height: 10),
                          BnzOutlineButton(
                            label: 'Return to BNZ Admin',
                            fullWidth: true,
                            onPressed: () {
                              store.setBnzAdminSession();
                              Navigator.of(context).pushNamedAndRemoveUntil(
                                AppRoutes.homeAdmin,
                                (_) => false,
                              );
                            },
                          ),
                        ],
                      ),
              ),
            ),
            BnzVendorBottomNav(
              activeIndex: _tab,
              onSelect: (idx) => setState(() => _tab = idx),
            ),
          ],
        ),
      ),
    );
  }
}
