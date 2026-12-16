import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/store/store_provider.dart';

/// Figma 2173:610 — Vendor Login (Flow A standalone Vendor Workspace entry).
class VendorLoginScreen extends StatefulWidget {
  const VendorLoginScreen({super.key});

  @override
  State<VendorLoginScreen> createState() => _VendorLoginScreenState();
}

class _VendorLoginScreenState extends State<VendorLoginScreen> {
  String? _selectedNumber;
  final _codeCtrl = TextEditingController();

  @override
  void dispose() {
    _codeCtrl.dispose();
    super.dispose();
  }

  void _signIn() {
    final store = BnzStoreProvider.of(context);
    if (_selectedNumber == null) {
      showBnzToast(context, 'Select Registered Number first.', isError: true);
      return;
    }
    final vendor = store.vendors.firstWhere(
      (v) => v.mobile == _selectedNumber,
      orElse: () => store.vendors.first,
    );
    store.setVendorSession(vendor.id);
    Navigator.of(context).pushReplacementNamed(AppRoutes.vendorWorkspace);
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final numbers = store.vendors.map((v) => v.mobile).toList();

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Vendor Workspace'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 20, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Vendor Login', style: BnzTypography.screenHeading()),
                    const SizedBox(height: 6),
                    Text(
                      'Sign in to see work assigned to your vendor account.',
                      style: BnzTypography.subtitle(),
                    ),
                    const SizedBox(height: 20),
                    BnzInlineDropdown(
                      label: 'Registered mobile number',
                      placeholder: 'Select Registered Number',
                      options: numbers,
                      value: _selectedNumber,
                      onChanged: (v) => setState(() => _selectedNumber = v),
                    ),
                    const SizedBox(height: 16),
                    BnzTextField(
                      label: 'Verification code',
                      controller: _codeCtrl,
                      hintText: 'Enter verification code',
                      keyboardType: TextInputType.number,
                    ),
                    const SizedBox(height: 24),
                    BnzCtaButton(
                      label: 'Sign In',
                      width: double.infinity,
                      onPressed: _signIn,
                    ),
                  ],
                ),
              ),
            ),
            BnzVendorBottomNav(
              activeIndex: 0,
              onSelect: (idx) {
                if (idx == 0) {
                  Navigator.of(context)
                      .pushReplacementNamed(AppRoutes.vendorWorkspace);
                }
              },
            ),
          ],
        ),
      ),
    );
  }
}
