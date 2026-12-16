import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

/// Figma 2649:100 / 2649:179 / 2649:258 — Edit Client verbatim (including "Save chnages").
class EditClientScreen extends StatefulWidget {
  const EditClientScreen({super.key, this.clientId});

  final String? clientId;

  @override
  State<EditClientScreen> createState() => _EditClientScreenState();
}

class _EditClientScreenState extends State<EditClientScreen> {
  bool _initialized = false;
  late ClientModel _client;
  late TextEditingController _nameCtrl;
  late TextEditingController _addr1Ctrl;
  late TextEditingController _addr2Ctrl;
  late TextEditingController _countryCtrl;
  late TextEditingController _stateCtrl;
  late TextEditingController _cityCtrl;
  late TextEditingController _pincodeCtrl;
  String? _companyType;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_initialized) return;
    final store = BnzStoreProvider.of(context);
    _client = store.clients.firstWhere(
      (c) => c.id == widget.clientId,
      orElse: () => store.clients.first,
    );
    _nameCtrl = TextEditingController(text: _client.companyName);
    _addr1Ctrl = TextEditingController(text: _client.addressLine1);
    _addr2Ctrl = TextEditingController(text: _client.addressLine2);
    _countryCtrl = TextEditingController(text: _client.country);
    _stateCtrl = TextEditingController(text: _client.state);
    _cityCtrl = TextEditingController(text: _client.city);
    _pincodeCtrl = TextEditingController(text: _client.pincode);
    _companyType = _client.companyType;
    _initialized = true;
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _addr1Ctrl.dispose();
    _addr2Ctrl.dispose();
    _countryCtrl.dispose();
    _stateCtrl.dispose();
    _cityCtrl.dispose();
    _pincodeCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Edit Client'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Column(
                        children: [
                          Text('Company Details',
                              style: BnzTypography.cardTitle()),
                          const SizedBox(height: 12),
                          BnzAvatar(initials: _client.initials, size: 56),
                          const SizedBox(height: 6),
                          Text('Client Logo · PNG Less than 5MB',
                              style: BnzTypography.caption()),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    BnzTextField(
                      label: 'Company Name*',
                      controller: _nameCtrl,
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Company Type*',
                      placeholder: 'Select Company Type',
                      options: const [
                        'Proprietor',
                        'Partnership',
                        'Pvt. Ltd.',
                        'LLP',
                      ],
                      value: _companyType,
                      onChanged: (v) => setState(() => _companyType = v),
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Address Line 1',
                      controller: _addr1Ctrl,
                      hintText: 'Enter Address Line 1',
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Address Line 2',
                      controller: _addr2Ctrl,
                      hintText: 'Enter Address Line 2',
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Country',
                      controller: _countryCtrl,
                      hintText: 'Enter Country',
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'State',
                      controller: _stateCtrl,
                      hintText: 'Enter State',
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'City',
                      controller: _cityCtrl,
                      hintText: 'Enter City',
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Pincode',
                      controller: _pincodeCtrl,
                      hintText: 'Enter Pincode',
                    ),
                    const SizedBox(height: 22),
                    // Verbatim Figma copy from 2649:100 ("Save chnages")
                    BnzCtaButton(
                      label: 'Save chnages',
                      width: double.infinity,
                      onPressed: () {
                        _client.companyName = _nameCtrl.text.trim();
                        _client.companyType = _companyType ?? _client.companyType;
                        _client.addressLine1 = _addr1Ctrl.text.trim();
                        _client.addressLine2 = _addr2Ctrl.text.trim();
                        _client.country = _countryCtrl.text.trim();
                        _client.state = _stateCtrl.text.trim();
                        _client.city = _cityCtrl.text.trim();
                        _client.pincode = _pincodeCtrl.text.trim();
                        store.updateClient(_client);
                        showBnzToast(context, 'Changes Saved Successfully');
                        Navigator.of(context).pop();
                      },
                    ),
                  ],
                ),
              ),
            ),
            const BnzBottomNav(activeTab: BnzNavTab.clients),
          ],
        ),
      ),
    );
  }
}
