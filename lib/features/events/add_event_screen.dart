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
import '../../data/store/store_provider.dart';

/// Figma 2002:97 — Add Event verbatim.
class AddEventScreen extends StatefulWidget {
  const AddEventScreen({
    super.key,
    this.initialClient,
    this.initialEventType,
  });

  final String? initialClient;
  final String? initialEventType;

  @override
  State<AddEventScreen> createState() => _AddEventScreenState();
}

class _AddEventScreenState extends State<AddEventScreen> {
  String? _selectedClient;
  String? _eventType;
  String? _coverPhotoFile;
  String? _startDateTime;
  String? _endDateTime;
  final _nameCtrl = TextEditingController();
  final _descCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _selectedClient = widget.initialClient;
    _eventType = widget.initialEventType;
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _descCtrl.dispose();
    super.dispose();
  }

  void _publish() {
    final store = BnzStoreProvider.of(context);
    if (_selectedClient == null) {
      showBnzToast(context, 'Please select a Client first.', isError: true);
      return;
    }
    final startDt = BnzInlineTimePicker.parseDateTime(
      _startDateTime,
      BnzInlineDatePicker.parseDate(_startDateTime),
    );
    final endDt = BnzInlineTimePicker.parseDateTime(
      _endDateTime,
      BnzInlineDatePicker.parseDate(_endDateTime),
    );
    if (startDt != null && endDt != null && endDt.isBefore(startDt)) {
      showBnzToast(
        context,
        'End date and time must be on or after start date and time.',
        isError: true,
      );
      return;
    }
    final client = store.clients.firstWhere(
      (c) => c.companyName == _selectedClient,
      orElse: () => store.clients.first,
    );
    final ev = EventModel(
      id: 'ev_${DateTime.now().millisecondsSinceEpoch}',
      name: _nameCtrl.text.trim().isEmpty
          ? 'Annual Summit'
          : _nameCtrl.text.trim(),
      clientId: client.id,
      clientName: client.companyName,
      eventType: _eventType ?? 'Music',
      venueName: 'Mumbai Convention Centre',
      dateLabel: (_startDateTime ?? '16/01/2027').split(',').first,
      timeRange: '10:00 to 18:00',
      startDateTime: _startDateTime ?? '16/01/2027, 10:00 AM',
      endDateTime: _endDateTime ?? '16/01/2027, 06:00 PM',
      description: _descCtrl.text.trim().isEmpty
          ? 'Event created via BNZ ONE.'
          : _descCtrl.text.trim(),
    );
    store.addEvent(ev);
    showBnzToast(context, 'Event created successfully');
    Navigator.of(context).pushReplacementNamed(
      AppRoutes.eventOverview,
      arguments: ev.id,
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final clientNames = store.clients.map((c) => c.companyName).toList();

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Add Event'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    BnzInlineDropdown(
                      label: 'Client*',
                      placeholder: 'Select Client',
                      options: clientNames,
                      value: _selectedClient,
                      onChanged: (v) => setState(() => _selectedClient = v),
                      trailingLabelAction: _selectedClient != null
                          ? GestureDetector(
                              onTap: () {
                                final c = store.clients.firstWhere(
                                  (x) => x.companyName == _selectedClient,
                                  orElse: () => store.clients.first,
                                );
                                Navigator.of(context).pushNamed(
                                  AppRoutes.editClient,
                                  arguments: c.id,
                                );
                              },
                              child: Text(
                                'Edit',
                                style: BnzTypography.badge(),
                              ),
                            )
                          : null,
                    ),
                    const SizedBox(height: 16),
                    BnzFileUploadBox(
                      label: '+  Add Cover Photos',
                      helperText: '',
                      attachedFileName: _coverPhotoFile,
                      onTap: () => setState(
                        () => _coverPhotoFile = 'Concert Cover.jpg',
                      ),
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Event Name*',
                      controller: _nameCtrl,
                      hintText: 'Annual Summit',
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Event Type*',
                      placeholder: 'Choose event type',
                      options: const ['Music', 'Corporate', 'Wedding', 'Gala'],
                      value: _eventType,
                      onChanged: (v) => setState(() => _eventType = v),
                    ),
                    const SizedBox(height: 14),
                    BnzDateTimePickerField(
                      label: 'Start Date and Time*',
                      value: _startDateTime,
                      placeholder: 'Select Start Date and Time',
                      onSelected: (v) => setState(() => _startDateTime = v),
                    ),
                    const SizedBox(height: 14),
                    BnzDateTimePickerField(
                      label: 'End Date and Time*',
                      value: _endDateTime,
                      placeholder: 'Select End Date And Time',
                      firstDate: BnzInlineDatePicker.parseDate(_startDateTime),
                      onSelected: (v) => setState(() => _endDateTime = v),
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Event Description*',
                      controller: _descCtrl,
                      hintText: 'Type your event description…',
                      maxLines: 3,
                    ),
                    const SizedBox(height: 22),
                    BnzCtaButton(
                      label: 'PUBLISH NOW',
                      width: double.infinity,
                      enabled: _selectedClient != null,
                      onPressed: _publish,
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
