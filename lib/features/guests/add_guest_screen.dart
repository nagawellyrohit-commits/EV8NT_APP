import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/services/api_service.dart';
import '../../data/store/store_provider.dart';

/// Figma 2173:2716 (Add Guest), 2943:94 (Upload Excel), 2714:106 (Re-upload modal),
/// and 2214:79 (Guest creation · Popup).
class AddGuestScreen extends StatefulWidget {
  const AddGuestScreen({super.key});

  @override
  State<AddGuestScreen> createState() => _AddGuestScreenState();
}

class _AddGuestScreenState extends State<AddGuestScreen> {
  String? _client;
  String? _event;
  String? _category;
  String? _method; // Manual | Upload Excel

  final _firstCtrl = TextEditingController();
  final _lastCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _mobileCtrl = TextEditingController();
  final _orgCtrl = TextEditingController();

  final List<_CustomFieldDraft> _customFields = [];
  ExcelImportPreviewResult? _excelPreview;

  @override
  void dispose() {
    _firstCtrl.dispose();
    _lastCtrl.dispose();
    _emailCtrl.dispose();
    _mobileCtrl.dispose();
    _orgCtrl.dispose();
    for (final f in _customFields) {
      f.dispose();
    }
    super.dispose();
  }

  Future<void> _showGuestCreatedPopup() async {
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title: Text('Guest created', style: BnzTypography.cardTitle()),
        content: Text(
          'The guest was added to this category.',
          style: BnzTypography.body(),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () {
              Navigator.of(ctx).pop();
              Navigator.of(context)
                  .pushReplacementNamed(AppRoutes.guestDirectory);
            },
            child: Text(
              'View Guests',
              style: BnzTypography.fieldLabel(color: BnzColors.primaryMagenta),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _chooseExcelFileModal() async {
    final chosen = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title: Text('Choose Excel file', style: BnzTypography.cardTitle()),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Recent files', style: BnzTypography.caption()),
            const SizedBox(height: 8),
            for (final f in ['Guest List Updated.xlsx', 'Guest List.xlsx'])
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.table_chart_outlined,
                    color: BnzColors.successGreen),
                title: Text(f, style: BnzTypography.body()),
                onTap: () => Navigator.of(ctx).pop(f),
              ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
        ],
      ),
    );
    if (chosen != null && mounted) {
      final preview =
          await BnzStoreProvider.of(context).api.parseGuestExcelFile(chosen);
      if (mounted) setState(() => _excelPreview = preview);
    }
  }

  void _createManualGuest() {
    if (_firstCtrl.text.trim().isEmpty) {
      showBnzToast(context, 'Enter First Name.', isError: true);
      return;
    }
    final store = BnzStoreProvider.of(context);
    store.addGuest(
      GuestModel(
        id: 'gs_${DateTime.now().millisecondsSinceEpoch}',
        firstName: _firstCtrl.text.trim(),
        lastName: _lastCtrl.text.trim(),
        email: _emailCtrl.text.trim(),
        mobile: _mobileCtrl.text.trim(),
        organisation: _orgCtrl.text.trim(),
        clientName: _client ?? 'ABC Enterprises',
        eventName: _event ?? 'International Band Music Concert',
        category: _category ?? 'VIP',
        customFields: _customFields.map((e) => e.toModel()).toList(),
      ),
    );
    _showGuestCreatedPopup();
  }

  void _importExcelGuests() {
    final store = BnzStoreProvider.of(context);
    final preview = _excelPreview;
    if (preview == null) return;
    for (final fullName in preview.readyNames) {
      final parts = fullName.split(' ');
      store.addGuest(
        GuestModel(
          id: 'gs_${DateTime.now().millisecondsSinceEpoch}_${parts.first}',
          firstName: parts.first,
          lastName: parts.length > 1 ? parts.sublist(1).join(' ') : '',
          email: '${parts.first.toLowerCase()}@example.com',
          mobile: '+91 98200 45099',
          clientName: _client ?? 'ABC Enterprises',
          eventName: _event ?? 'International Band Music Concert',
          category: _category ?? 'VIP',
        ),
      );
    }
    _showGuestCreatedPopup();
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Add Guest'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    BnzInlineDropdown(
                      label: 'Client',
                      placeholder: 'Select Client',
                      options: store.clients.map((c) => c.companyName).toList(),
                      value: _client,
                      onChanged: (v) => setState(() => _client = v),
                    ),
                    const SizedBox(height: 12),
                    BnzInlineDropdown(
                      label: 'Event',
                      placeholder: 'Select Event',
                      options: store.events.map((e) => e.name).toList(),
                      value: _event,
                      onChanged: (v) => setState(() => _event = v),
                    ),
                    const SizedBox(height: 12),
                    BnzInlineDropdown(
                      label: 'Category',
                      placeholder: 'Select Category',
                      options: store.guestCategories,
                      value: _category,
                      onChanged: (v) => setState(() => _category = v),
                    ),
                    const SizedBox(height: 12),
                    BnzInlineDropdown(
                      label: 'Guest List',
                      placeholder: 'Select Method',
                      options: const ['Manual', 'Upload Excel'],
                      value: _method,
                      onChanged: (v) => setState(() => _method = v),
                    ),
                    if (_method == 'Manual') ...[
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: BnzTextField(
                              label: 'First Name',
                              controller: _firstCtrl,
                              hintText: 'Enter first name',
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: BnzTextField(
                              label: 'Last Name',
                              controller: _lastCtrl,
                              hintText: 'Enter last name',
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      BnzTextField(
                        label: 'Email ID',
                        controller: _emailCtrl,
                        hintText: 'Enter email id',
                        keyboardType: TextInputType.emailAddress,
                      ),
                      const SizedBox(height: 12),
                      BnzTextField(
                        label: 'Mobile Number',
                        controller: _mobileCtrl,
                        hintText: 'Enter mobile number',
                        keyboardType: TextInputType.phone,
                      ),
                      const SizedBox(height: 12),
                      BnzTextField(
                        label: 'Organisation',
                        controller: _orgCtrl,
                        hintText: 'Enter organisation',
                      ),
                      const SizedBox(height: 12),
                      for (var i = 0; i < _customFields.length; i++) ...[
                        BnzCard(
                          backgroundColor: BnzColors.surfaceMuted,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              BnzInlineDropdown(
                                label: 'Custom Field ${i + 1}',
                                placeholder: 'Select Field Type',
                                options: const [
                                  'Text',
                                  'Date of Birth',
                                  'Anniversary',
                                ],
                                value: _customFields[i].fieldType,
                                onChanged: (v) => setState(
                                    () => _customFields[i].fieldType = v),
                              ),
                              const SizedBox(height: 8),
                              BnzTextField(
                                label: 'Field Name',
                                controller: _customFields[i].nameCtrl,
                                hintText: 'Enter field name',
                              ),
                              const SizedBox(height: 8),
                              if (_customFields[i].fieldType == 'Text')
                                BnzTextField(
                                  label: 'Value',
                                  controller: _customFields[i].valueCtrl,
                                  hintText: 'Enter value',
                                )
                              else
                                BnzDateTimePickerField(
                                  label: 'Date',
                                  value: _customFields[i].dateValue,
                                  placeholder: 'DD / MM / YYYY',
                                  includeTime: false,
                                  historical: true,
                                  onSelected: (v) => setState(
                                      () => _customFields[i].dateValue = v),
                                ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 10),
                      ],
                      Align(
                        alignment: Alignment.centerLeft,
                        child: BnzOutlineButton(
                          label: '+ Add Field',
                          onPressed: () =>
                              setState(() => _customFields.add(_CustomFieldDraft())),
                        ),
                      ),
                      const SizedBox(height: 18),
                      BnzCtaButton(
                        label: 'Create Guest',
                        width: double.infinity,
                        onPressed: _createManualGuest,
                      ),
                    ],
                    if (_method == 'Upload Excel') ...[
                      const SizedBox(height: 16),
                      BnzCard(
                        backgroundColor: BnzColors.surfaceMuted,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Template Guidelines',
                                style: BnzTypography.fieldLabel()),
                            const SizedBox(height: 6),
                            Text(
                              '• Download the predefined Excel template.\n• Do not modify the template structure or column headings.',
                              style: BnzTypography.subtitle(),
                            ),
                            const SizedBox(height: 10),
                            BnzOutlineButton(
                              label: 'Download Template',
                              onPressed: () => showBnzToast(
                                context,
                                'Downloaded Guest List Template.xlsx',
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 12),
                      BnzCard(
                        backgroundColor: BnzColors.surfaceMuted,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Guest List Upload Guidelines',
                                style: BnzTypography.fieldLabel()),
                            const SizedBox(height: 6),
                            Text(
                              '• Upload only the provided Excel template with guest data filled in.\n• File name must begin with “Guest List”, followed by a name of your choice (e.g. Guest List - Annual Conference.xlsx).\n• Do not modify the template structure or column headings.',
                              style: BnzTypography.subtitle(),
                            ),
                            const SizedBox(height: 10),
                            BnzCtaButton(
                              label: 'Upload Guest List',
                              compact: true,
                              onPressed: _chooseExcelFileModal,
                            ),
                          ],
                        ),
                      ),
                      if (_excelPreview != null) ...[
                        const SizedBox(height: 14),
                        BnzCard(
                          borderColor: BnzColors.primaryMagenta,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Attached — ${_excelPreview!.fileName}',
                                  style: BnzTypography.fieldLabel(
                                      color: BnzColors.successGreen)),
                              const SizedBox(height: 6),
                              Text(
                                '${_excelPreview!.readyNames.length} of ${_excelPreview!.totalRowsDetected} ready · ${_excelPreview!.mappedFieldCount} guest fields mapped',
                                style: BnzTypography.subtitle(),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                '${_excelPreview!.readyNames.length} Ready to Import: ${_excelPreview!.readyNames.join(' · ')}',
                                style: BnzTypography.body(),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                '1 Duplicate Entry: ${_excelPreview!.duplicateMessage}',
                                style: BnzTypography.subtitle(
                                    color: BnzColors.errorCrimson),
                              ),
                              const SizedBox(height: 12),
                              Row(
                                children: [
                                  Expanded(
                                    child: BnzOutlineButton(
                                      label: 'Re-upload',
                                      onPressed: _chooseExcelFileModal,
                                    ),
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: BnzCtaButton(
                                      label: 'Import',
                                      compact: true,
                                      onPressed: _importExcelGuests,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ],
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

class _CustomFieldDraft {
  String fieldType = 'Text';
  final nameCtrl = TextEditingController();
  final valueCtrl = TextEditingController();
  String? dateValue;

  GuestCustomField toModel() => GuestCustomField(
        fieldType: fieldType,
        fieldName: nameCtrl.text.trim(),
        value: fieldType == 'Text' ? valueCtrl.text.trim() : (dateValue ?? ''),
      );

  void dispose() {
    nameCtrl.dispose();
    valueCtrl.dispose();
  }
}
