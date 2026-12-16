import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';

/// Figma 2173:168 — Vendor Directory verbatim.
class VendorDirectoryScreen extends StatelessWidget {
  const VendorDirectoryScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Vendor Directory'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 0),
                child: Column(
                  children: [
                    BnzOutlineButton(
                      label: 'Open Vendor Workspace',
                      fullWidth: true,
                      onPressed: () =>
                          Navigator.of(context).pushNamed(AppRoutes.vendorLogin),
                    ),
                    const SizedBox(height: 14),
                    Expanded(
                      child: ListView.separated(
                        itemCount: store.vendors.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 12),
                        itemBuilder: (context, i) {
                          final v = store.vendors[i];
                          return BnzCard(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(
                                        v.companyName,
                                        style: BnzTypography.cardTitle(),
                                      ),
                                    ),
                                    if (store.canPerform(
                                        BnzActionPermission.manageVendor))
                                      GestureDetector(
                                        onTap: () =>
                                            Navigator.of(context).pushNamed(
                                          AppRoutes.manageVendor,
                                          arguments: v.id,
                                        ),
                                        child:
                                            const BnzStatusPill(label: 'Manage'),
                                      ),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Text(v.categoryType,
                                    style: BnzTypography.subtitle()),
                                const SizedBox(height: 4),
                                Text(
                                  '${v.contactFullName} · ${v.mobile}',
                                  style: BnzTypography.caption(),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                    if (store.canPerform(BnzActionPermission.addVendor))
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        child: BnzCtaButton(
                          label: 'Add Vendor',
                          width: 200,
                          onPressed: () => Navigator.of(context)
                              .pushNamed(AppRoutes.addVendor),
                        ),
                      ),
                  ],
                ),
              ),
            ),
            const BnzBottomNav(activeTab: BnzNavTab.events),
          ],
        ),
      ),
    );
  }
}
