import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

/// Figma 2173:2112 — Edit Guest verbatim.
class EditGuestScreen extends StatefulWidget {
  const EditGuestScreen({super.key, this.guestId});

  final String? guestId;

  @override
  State<EditGuestScreen> createState() => _EditGuestScreenState();
}

class _EditGuestScreenState extends State<EditGuestScreen> {
  bool _init = false;
  late GuestModel _guest;
  late TextEditingController _firstCtrl;
  late TextEditingController _lastCtrl;
  late TextEditingController _emailCtrl;
  late TextEditingController _mobileCtrl;
  String? _client;
  String? _event;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_init) return;
    final store = BnzStoreProvider.of(context);
    _guest = store.guests.firstWhere(
      (g) => g.id == widget.guestId,
      orElse: () => store.guests.first,
    );
    _firstCtrl = TextEditingController(text: _guest.firstName);
    _lastCtrl = TextEditingController(text: _guest.lastName);
    _emailCtrl = TextEditingController(text: _guest.email);
    _mobileCtrl = TextEditingController(text: _guest.mobile);
    _client = _guest.clientName;
    _event = _guest.eventName;
    _init = true;
  }

  @override
  void dispose() {
    _firstCtrl.dispose();
    _lastCtrl.dispose();
    _emailCtrl.dispose();
    _mobileCtrl.dispose();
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
            const BnzBannerHeader(title: 'Edit Guest'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  children: [
                    BnzAvatar(initials: _guest.initials, size: 56),
                    const SizedBox(height: 16),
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
                    BnzTextField(label: 'First Name', controller: _firstCtrl),
                    const SizedBox(height: 12),
                    BnzTextField(label: 'Last Name', controller: _lastCtrl),
                    const SizedBox(height: 12),
                    BnzTextField(label: 'Email', controller: _emailCtrl),
                    const SizedBox(height: 12),
                    BnzTextField(label: 'Mobile', controller: _mobileCtrl),
                    const SizedBox(height: 22),
                    BnzCtaButton(
                      label: 'Save',
                      width: double.infinity,
                      onPressed: () {
                        _guest.firstName = _firstCtrl.text.trim();
                        _guest.lastName = _lastCtrl.text.trim();
                        _guest.email = _emailCtrl.text.trim();
                        _guest.mobile = _mobileCtrl.text.trim();
                        _guest.clientName = _client ?? _guest.clientName;
                        _guest.eventName = _event ?? _guest.eventName;
                        store.updateGuest(_guest);
                        showBnzToast(context, 'Guest updated');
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
