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

/// Figma 2004:55 — Edit Event verbatim.
class EditEventScreen extends StatefulWidget {
  const EditEventScreen({super.key, this.eventId});

  final String? eventId;

  @override
  State<EditEventScreen> createState() => _EditEventScreenState();
}

class _EditEventScreenState extends State<EditEventScreen> {
  bool _initialized = false;
  late EventModel _ev;
  late TextEditingController _nameCtrl;
  late TextEditingController _descCtrl;
  String? _eventType;
  String? _start;
  String? _end;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_initialized) return;
    final store = BnzStoreProvider.of(context);
    _ev = store.events.firstWhere(
      (e) => e.id == widget.eventId,
      orElse: () => store.events.first,
    );
    _nameCtrl = TextEditingController(text: _ev.name);
    _descCtrl = TextEditingController(text: _ev.description);
    _eventType = _ev.eventType;
    _start = _ev.startDateTime;
    _end = _ev.endDateTime;
    _initialized = true;
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _descCtrl.dispose();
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
            const BnzBannerHeader(title: 'Edit Event'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Client header bar with edit shortcut
                    BnzCard(
                      onTap: () => Navigator.of(context).pushNamed(
                        AppRoutes.editClient,
                        arguments: _ev.clientId,
                      ),
                      child: Row(
                        children: [
                          BnzAvatar(
                            initials: _ev.clientName.length >= 3
                                ? _ev.clientName.substring(0, 3).toUpperCase()
                                : 'ABC',
                            size: 36,
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              _ev.clientName,
                              style: BnzTypography.cardTitle(),
                            ),
                          ),
                          const Icon(
                            Icons.edit_outlined,
                            color: BnzColors.primaryMagenta,
                            size: 18,
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    BnzTextField(
                      label: 'Event Name',
                      controller: _nameCtrl,
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Event Type',
                      placeholder: 'Choose event type',
                      options: const ['Music', 'Corporate', 'Wedding', 'Gala'],
                      value: _eventType,
                      onChanged: (v) => setState(() => _eventType = v),
                    ),
                    const SizedBox(height: 14),
                    BnzDateTimePickerField(
                      label: 'Start Date and Time',
                      value: _start,
                      placeholder: 'Select Start Date and Time',
                      onSelected: (v) => setState(() => _start = v),
                    ),
                    const SizedBox(height: 14),
                    BnzDateTimePickerField(
                      label: 'End Date and Time',
                      value: _end,
                      placeholder: 'Select End Date and Time',
                      firstDate: BnzInlineDatePicker.parseDate(_start),
                      onSelected: (v) => setState(() => _end = v),
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Event Description',
                      controller: _descCtrl,
                      maxLines: 3,
                    ),
                    const SizedBox(height: 22),
                    BnzCtaButton(
                      label: 'Save Changes',
                      width: double.infinity,
                      onPressed: () {
                        final startDt = BnzInlineTimePicker.parseDateTime(
                          _start,
                          BnzInlineDatePicker.parseDate(_start),
                        );
                        final endDt = BnzInlineTimePicker.parseDateTime(
                          _end,
                          BnzInlineDatePicker.parseDate(_end),
                        );
                        if (startDt != null &&
                            endDt != null &&
                            endDt.isBefore(startDt)) {
                          showBnzToast(
                            context,
                            'End date and time must be on or after start date and time.',
                            isError: true,
                          );
                          return;
                        }
                        _ev.name = _nameCtrl.text.trim();
                        _ev.eventType = _eventType ?? _ev.eventType;
                        _ev.startDateTime = _start ?? _ev.startDateTime;
                        _ev.endDateTime = _end ?? _ev.endDateTime;
                        _ev.description = _descCtrl.text.trim();
                        store.updateEvent(_ev);
                        showBnzToast(context, 'Changes Saved Successfully');
                        Navigator.of(context).pop();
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
