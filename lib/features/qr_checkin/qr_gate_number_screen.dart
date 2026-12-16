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

/// Figma 2519:98 — QR · Enter Gate Number verbatim.
class QrGateNumberScreen extends StatefulWidget {
  const QrGateNumberScreen({super.key});

  @override
  State<QrGateNumberScreen> createState() => _QrGateNumberScreenState();
}

class _QrGateNumberScreenState extends State<QrGateNumberScreen> {
  final _gateCtrl = TextEditingController(text: 'Gate 1');

  @override
  void dispose() {
    _gateCtrl.dispose();
    super.dispose();
  }

  void _openScanner() {
    final store = BnzStoreProvider.of(context);
    final gate = _gateCtrl.text.trim();
    if (gate.isEmpty) {
      showBnzToast(context, 'Enter gate number first.', isError: true);
      return;
    }
    store.currentGateNumber = gate;
    Navigator.of(context).pushNamed(AppRoutes.qrScan);
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final evName = store.events.first.name.toUpperCase();

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Enter Gate Number'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 20, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(evName, style: BnzTypography.eyebrow()),
                    const SizedBox(height: 8),
                    Text('Enter your gate number',
                        style: BnzTypography.screenHeading()),
                    const SizedBox(height: 6),
                    Text('Select Event And Enter Gate Number',
                        style: BnzTypography.subtitle()),
                    const SizedBox(height: 22),
                    BnzTextField(
                      label: 'Gate number',
                      controller: _gateCtrl,
                      hintText: 'Enter gate number',
                    ),
                    const SizedBox(height: 20),
                    BnzCtaButton(
                      label: 'Open Scanner',
                      width: double.infinity,
                      onPressed: _openScanner,
                    ),
                    const SizedBox(height: 12),
                    BnzOutlineButton(
                      label: 'Open guest directory',
                      fullWidth: true,
                      onPressed: () {
                        store.currentGateNumber = _gateCtrl.text.trim().isEmpty
                            ? 'Gate 1'
                            : _gateCtrl.text.trim();
                        Navigator.of(context)
                            .pushNamed(AppRoutes.qrSearchGuests);
                      },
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
