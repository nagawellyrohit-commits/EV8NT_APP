import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../core/widgets/bnz_inline_date_picker.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

/// Figma 2389:22 — Compose Message verbatim.
class ComposeMessageScreen extends StatefulWidget {
  const ComposeMessageScreen({super.key});

  @override
  State<ComposeMessageScreen> createState() => _ComposeMessageScreenState();
}

class _ComposeMessageScreenState extends State<ComposeMessageScreen> {
  String? _client;
  String? _event;
  String? _channel;
  String? _recipients;
  String? _schedule;
  String? _registrationEndDate;
  String? _imageFile;
  bool _includePublishedSeating = false;
  final _titleCtrl = TextEditingController();
  final _msgCtrl = TextEditingController();

  @override
  void dispose() {
    _titleCtrl.dispose();
    _msgCtrl.dispose();
    super.dispose();
  }

  void _create() {
    if (_titleCtrl.text.trim().isEmpty || _msgCtrl.text.trim().isEmpty) {
      showBnzToast(context, 'Enter Title and Message.', isError: true);
      return;
    }
    final store = BnzStoreProvider.of(context);
    final parts = (_schedule ?? '16/01/2027, 10:00 AM').split(',');
    final targetEvent = _event ?? 'International Band Music Concert';
    String resolvedMsg = _msgCtrl.text.trim();
    String? samplePublishedSeat;
    for (final g in store.guests.where((g) => g.eventName == targetEvent)) {
      final pub = store.publishedSeatingForGuest(g.id, eventName: targetEvent);
      if (pub != null) {
        samplePublishedSeat = '${pub.guestFacingLabel} (${pub.venue.name})';
        break;
      }
    }
    if (resolvedMsg.contains('{{seat_allocation}}')) {
      resolvedMsg = resolvedMsg.replaceAll(
        '{{seat_allocation}}',
        samplePublishedSeat ?? 'Published seat allocation pending',
      );
    }
    final bodyText = _includePublishedSeating
        ? '$resolvedMsg\n[Published Seat: ${samplePublishedSeat ?? 'Guest-facing allocation included'}]'
        : resolvedMsg;
    store.addMessage(
      CommunicationMessageModel(
        id: 'msg_${DateTime.now().millisecondsSinceEpoch}',
        clientName: _client ?? 'ABC Enterprises',
        eventName: targetEvent,
        title: _titleCtrl.text.trim(),
        channel: _channel ?? 'Email and WhatsApp',
        recipients: _recipients ?? 'All guests',
        message: bodyText,
        scheduleDate: parts.first.trim(),
        scheduleTime: parts.length > 1 ? parts[1].trim() : '10:00 AM',
        imageFile: _imageFile ?? '',
        registrationEndDate: _registrationEndDate ?? '',
      ),
    );
    showBnzToast(
      context,
      (_registrationEndDate ?? '').isNotEmpty
          ? 'Message Created · Registration End Date set to $_registrationEndDate'
          : 'Message Created',
    );
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Compose Message'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    BnzInlineDropdown(
                      label: 'Client*',
                      placeholder: 'Select Client',
                      options: store.clients.map((c) => c.companyName).toList(),
                      value: _client,
                      onChanged: (v) => setState(() => _client = v),
                    ),
                    const SizedBox(height: 12),
                    BnzInlineDropdown(
                      label: 'Event*',
                      placeholder: 'Select Event',
                      options: store.events.map((e) => e.name).toList(),
                      value: _event,
                      onChanged: (v) => setState(() => _event = v),
                    ),
                    const SizedBox(height: 12),
                    BnzTextField(
                      label: 'Title*',
                      controller: _titleCtrl,
                      hintText: 'Enter Title',
                    ),
                    const SizedBox(height: 12),
                    BnzInlineDropdown(
                      label: 'Channel*',
                      placeholder: 'Select Channel',
                      options: const [
                        'Email',
                        'WhatsApp',
                        'Email and WhatsApp',
                      ],
                      value: _channel,
                      onChanged: (v) => setState(() => _channel = v),
                    ),
                    const SizedBox(height: 12),
                    BnzFileUploadBox(
                      label: 'Upload Image',
                      helperText: 'Pixel Dimensions: To Be Defined',
                      attachedFileName: _imageFile,
                      onTap: () =>
                          setState(() => _imageFile = 'Event Invite.png'),
                    ),
                    const SizedBox(height: 12),
                    BnzTextField(
                      label: 'Message*',
                      controller: _msgCtrl,
                      hintText: 'Enter message description',
                      maxLines: 3,
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 4,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        ActionChip(
                          label: const Text(
                            '+ {{seat_allocation}}',
                            style: TextStyle(
                              fontSize: 11,
                              color: BnzColors.primaryMagenta,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          backgroundColor: BnzColors.surfaceBlush,
                          side: const BorderSide(color: BnzColors.borderSoftPlum),
                          onPressed: () {
                            final cur = _msgCtrl.text;
                            final sep = cur.isEmpty || cur.endsWith(' ') ? '' : ' ';
                            _msgCtrl.text = '$cur$sep{{seat_allocation}}';
                            setState(() {});
                          },
                        ),
                      ],
                    ),
                    CheckboxListTile(
                      contentPadding: EdgeInsets.zero,
                      dense: true,
                      activeColor: BnzColors.primaryMagenta,
                      value: _includePublishedSeating,
                      onChanged: (v) =>
                          setState(() => _includePublishedSeating = v ?? false),
                      title: const Text(
                        'Include published guest-facing seating info',
                        style: TextStyle(fontSize: 12),
                      ),
                    ),
                    Builder(
                      builder: (_) {
                        final targetEv =
                            _event ?? 'International Band Music Concert';
                        String? previewLabel;
                        for (final g in store.guests
                            .where((g) => g.eventName == targetEv)) {
                          final pub = store.publishedSeatingForGuest(
                            g.id,
                            eventName: targetEv,
                          );
                          if (pub != null) {
                            previewLabel =
                                '${g.fullName}: ${pub.guestFacingLabel} · ${pub.venue.name}';
                            break;
                          }
                        }
                        if (!_includePublishedSeating &&
                            !_msgCtrl.text.contains('{{seat_allocation}}')) {
                          return const SizedBox.shrink();
                        }
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 6),
                          child: Text(
                            previewLabel != null
                                ? 'Live published preview — $previewLabel'
                                : 'No published seating plan for this event yet (draft edits stay isolated).',
                            style: const TextStyle(
                              fontSize: 11,
                              color: BnzColors.textSecondary,
                            ),
                          ),
                        );
                      },
                    ),
                    const SizedBox(height: 12),
                    BnzInlineDropdown(
                      label: 'Category or team',
                      placeholder: 'Select Category or Team',
                      options: [
                        'All guests',
                        ...store.guestCategories,
                        'ABC Enterprises Team',
                        'BNZ Team',
                      ],
                      value: _recipients,
                      onChanged: (v) => setState(() => _recipients = v),
                    ),
                    const SizedBox(height: 12),
                    BnzDateTimePickerField(
                      label: 'Schedule Date And Time',
                      value: _schedule,
                      placeholder: 'Select Start Date and Time',
                      onSelected: (v) => setState(() => _schedule = v),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDatePicker(
                      label: 'Registration End Date',
                      value: _registrationEndDate,
                      onChanged: (v) =>
                          setState(() => _registrationEndDate = v),
                    ),
                    const SizedBox(height: 5),
                    const Text(
                      'Note: Seating Allocation stays greyed out and locked until guest registrations are received and this Registration End Date ends.',
                      style: TextStyle(
                        fontSize: 10.5,
                        height: 1.35,
                        color: BnzColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 22),
                    BnzCtaButton(
                      label: 'Create',
                      width: double.infinity,
                      onPressed: _create,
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
