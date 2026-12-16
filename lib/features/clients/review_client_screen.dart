import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

/// Figma 2775:94 & 2795:* (Review Details before confirmation),
/// 2054:22/118/249/395 (Registration Confirmation),
/// and 2248:6 (Client Registration · Download Preview).
class ReviewClientScreen extends StatefulWidget {
  const ReviewClientScreen({super.key});

  @override
  State<ReviewClientScreen> createState() => _ReviewClientScreenState();
}

class _ReviewClientScreenState extends State<ReviewClientScreen> {
  bool _confirmed = false;

  Future<void> _showDownloadPreview(ClientModel client) async {
    final store = BnzStoreProvider.of(context);
    final fileName =
        await store.api.generateClientRegistrationPdf(client.companyName);
    if (!mounted) return;
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title: Text('Download registration', style: BnzTypography.cardTitle()),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(client.companyName, style: BnzTypography.fieldLabel()),
            const SizedBox(height: 6),
            Text('PDF download preview', style: BnzTypography.subtitle()),
            const SizedBox(height: 8),
            Text(fileName,
                style: BnzTypography.caption(color: BnzColors.primaryMagenta)),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: Text(
              'Done',
              style: BnzTypography.fieldLabel(color: BnzColors.primaryMagenta),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final client = store.pendingClientDraft ?? store.clients.first;

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Client Registration'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: _confirmed
                    ? _buildConfirmationView(context, client)
                    : _buildReviewView(context, store, client),
              ),
            ),
            const BnzBottomNav(activeTab: BnzNavTab.clients),
          ],
        ),
      ),
    );
  }

  Widget _buildReviewView(
    BuildContext context,
    dynamic store,
    ClientModel client,
  ) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Review Details', style: BnzTypography.screenHeading()),
        const SizedBox(height: 6),
        Text(
          'Please review the information below before proceeding.',
          style: BnzTypography.subtitle(),
        ),
        const SizedBox(height: 16),
        _reviewSection('Company Details', [
          ('Company Name', client.companyName),
          ('Type of Company', client.companyType),
          ('Brand Logo', client.brandLogoFile),
        ]),
        const SizedBox(height: 12),
        _reviewSection('Address', [
          ('Address Line 1', client.addressLine1),
          ('Address Line 2', client.addressLine2),
          ('City', client.city),
          ('State', client.state),
          ('Country', client.country),
          ('Pincode', client.pincode),
          ('Location', client.location),
        ]),
        const SizedBox(height: 12),
        _reviewSection('Contact Details', [
          ('Mobile No.', client.mobile),
          if (client.additionalMobile.isNotEmpty)
            ('Additional Mobile No.', client.additionalMobile),
          ('Email ID', client.email),
          if (client.additionalEmail.isNotEmpty)
            ('Additional Email ID', client.additionalEmail),
        ]),
        const SizedBox(height: 12),
        // Preserves Figma's "Gumastha" spelling on Review Details verbatim
        _reviewSection('Company KYC', [
          if (client.firmPanNumber.isNotEmpty)
            ('PAN Card No.', client.firmPanNumber),
          ('GST Number', client.gstNumber),
          ('GST document', client.gstDoc),
          ('Gumastha Licence No.', client.gumastaNumber),
          ('Licence document', client.gumastaDoc),
          if (client.companyType == 'Pvt. Ltd.') ...[
            ('Firm CIN No.', client.cinNumber),
            ('Incorporation Certificate', client.incorporationDoc),
            ('AOA / MOA', client.aoaMoaDoc),
          ],
        ]),
        for (var i = 0; i < client.people.length; i++) ...[
          const SizedBox(height: 12),
          _reviewSection(
            client.companyType == 'Proprietor'
                ? 'Proprietor Details'
                : '${client.companyType == 'Partnership' ? 'Partner' : 'Director'} Details ${i + 1}',
            [
              ('Name', client.people[i].fullName),
              ('Gender', client.people[i].gender),
              ('Date of Birth', client.people[i].dateOfBirth),
              ('Marital Status', client.people[i].maritalStatus),
              ('Date of Anniversary', client.people[i].dateOfAnniversary),
              ('PAN Card No.', client.people[i].panNumber),
              if (client.companyType == 'Pvt. Ltd.')
                ('DIN', client.people[i].dinNumber),
            ],
          ),
        ],
        const SizedBox(height: 20),
        Row(
          children: [
            Expanded(
              child: BnzOutlineButton(
                label: 'Edit',
                onPressed: () => Navigator.of(context).pop(),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: BnzCtaButton(
                label: 'Confirm',
                onPressed: () {
                  BnzStoreProvider.of(context).addClient(client);
                  setState(() => _confirmed = true);
                },
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildConfirmationView(BuildContext context, ClientModel client) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        const SizedBox(height: 8),
        const Icon(
          Icons.check_circle,
          color: BnzColors.successGreen,
          size: 56,
        ),
        const SizedBox(height: 12),
        Text('Registration Confirmed', style: BnzTypography.screenHeading()),
        const SizedBox(height: 6),
        Text(
          'Your client details have been successfully saved.',
          textAlign: TextAlign.center,
          style: BnzTypography.subtitle(),
        ),
        const SizedBox(height: 18),
        BnzCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _kvRow('Company Name', client.companyName),
              _kvRow('Type of Company', client.companyType),
              _kvRow(
                'Address',
                '${client.addressLine1}, ${client.city} - ${client.pincode}, ${client.state}',
              ),
              _kvRow('Contact', client.mobile),
              _kvRow('Email Id', client.email),
              const SizedBox(height: 8),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: BnzColors.surfaceBlush,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  'This will be the primary number to login',
                  style: BnzTypography.badge(color: BnzColors.primaryMagenta),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        BnzOutlineButton(
          label: 'Download registration',
          fullWidth: true,
          onPressed: () => _showDownloadPreview(client),
        ),
        const SizedBox(height: 12),
        BnzCtaButton(
          label: 'Continue',
          width: double.infinity,
          onPressed: () {
            showBnzToast(context, 'Client Created Successfully');
            Navigator.of(context).pushNamedAndRemoveUntil(
              AppRoutes.clientDirectory,
              (r) => r.settings.name == AppRoutes.homeAdmin || r.isFirst,
            );
          },
        ),
      ],
    );
  }

  Widget _reviewSection(String title, List<(String, String)> rows) {
    return BnzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: BnzTypography.cardTitle()),
          const SizedBox(height: 8),
          for (final row in rows) _kvRow(row.$1, row.$2),
        ],
      ),
    );
  }

  Widget _kvRow(String k, String v) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 132,
            child: Text(k, style: BnzTypography.subtitle()),
          ),
          Text(':  ', style: BnzTypography.subtitle()),
          Expanded(
            child: Text(
              v.isEmpty ? 'Not provided' : v,
              style: BnzTypography.body(),
            ),
          ),
        ],
      ),
    );
  }
}
