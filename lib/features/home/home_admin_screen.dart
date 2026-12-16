import 'dart:ui' show PointerDeviceKind;
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_event_hero_card.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_models.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';
import '../profile/bnz_profile_panels.dart';
import '../qr_onboarding/client_workspace_landing_screen.dart';

/// Figma 2554:603 (Home / admin) & 2573:94 (Quick Actions · scroll all 14).
/// Also serves as the client-scoped dashboard when logged in via Client Login.
class HomeAdminScreen extends StatefulWidget {
  const HomeAdminScreen({super.key});

  @override
  State<HomeAdminScreen> createState() => _HomeAdminScreenState();
}

class _HomeAdminScreenState extends State<HomeAdminScreen> {
  final TextEditingController _searchCtrl = TextEditingController();
  final ScrollController _quickActionsCtrl = ScrollController();
  final PageController _eventPageCtrl = PageController();
  bool _quickActionsSecondPage = false;
  bool _profilePanelOpen = false;
  bool _personalInfoOpen = false;
  int _selectedOverviewIndex = 0;
  int _activeEventPage = 0;

  @override
  void dispose() {
    _quickActionsCtrl.dispose();
    _eventPageCtrl.dispose();
    _searchCtrl.dispose();
    super.dispose();
  }

  void _toggleQuickActionsPage() {
    final next = !_quickActionsSecondPage;
    setState(() => _quickActionsSecondPage = next);
    if (!_quickActionsCtrl.hasClients) return;
    final target = next
        ? 164.0.clamp(0.0, _quickActionsCtrl.position.maxScrollExtent)
        : 0.0;
    _quickActionsCtrl.animateTo(
      target,
      duration: const Duration(milliseconds: 260),
      curve: Curves.easeOutCubic,
    );
  }

  bool _matchesQuery(String q, List<String?> fields) {
    final haystack = fields
        .whereType<String>()
        .where((s) => s.isNotEmpty)
        .join(' ')
        .toLowerCase();
    final tokens = q.split(RegExp(r'\s+')).where((t) => t.isNotEmpty);
    return tokens.every(haystack.contains);
  }

  void _openQuickSearchResults(BuildContext context, String query) {
    final q = query.trim().toLowerCase();
    if (q.isEmpty) return;
    final store = BnzStoreProvider.of(context);
    final isClient = store.activeWorkspace == WorkspaceRole.client &&
        store.activeClientScopeName != null;
    final clientScope = store.activeClientScopeName;

    // Scope every collection to the currently logged-in workspace / client DB
    final scopedEvents = store.scopedEvents;
    final scopedEventNames = scopedEvents.map((e) => e.name).toSet();

    final scopedClients = isClient
        ? store.clients.where((c) => c.companyName == clientScope).toList()
        : store.clients;

    final scopedTeam = isClient
        ? store.teamMembers
            .where((m) =>
                m.clientName == clientScope ||
                m.assignedClients.contains(clientScope) ||
                m.assignedEvents.any(scopedEventNames.contains))
            .toList()
        : store.teamMembers;

    final scopedVendors = isClient
        ? store.vendors
            .where((v) =>
                v.assignedClient == clientScope ||
                scopedEventNames.contains(v.assignedEvent))
            .toList()
        : store.vendors;

    final scopedTasks = isClient
        ? store.tasks
            .where((t) =>
                t.clientName == clientScope ||
                scopedEventNames.contains(t.eventName))
            .toList()
        : store.tasks;
    final scopedTaskIds = scopedTasks.map((t) => t.id).toSet();

    final scopedGuests = isClient
        ? store.guests
            .where((g) =>
                g.clientName == clientScope ||
                scopedEventNames.contains(g.eventName))
            .toList()
        : store.guests;

    final scopedVenues = isClient
        ? store.venues
            .where((v) => scopedEventNames.contains(v.eventName))
            .toList()
        : store.venues;

    final scopedMessages = isClient
        ? store.messages
            .where((m) =>
                m.clientName == clientScope ||
                scopedEventNames.contains(m.eventName))
            .toList()
        : store.messages;

    final scopedUpdates = isClient
        ? store.updates.where((u) => scopedTaskIds.contains(u.taskId)).toList()
        : store.updates;

    // Match across all searchable fields of each entity
    final matchedTeam = scopedTeam
        .where((m) => _matchesQuery(q, [
              m.fullName,
              m.designation,
              m.email,
              m.mobile,
              m.teamScope,
              m.employeeCode,
              m.systemAccessRole,
              m.clientName,
              m.status,
            ]))
        .toList();

    final matchedClients = scopedClients
        .where((c) => _matchesQuery(q, [
              c.companyName,
              c.companyType,
              c.location,
              c.city,
              c.state,
              c.email,
              c.mobile,
              c.gstNumber,
              ...c.people.map((p) => '${p.fullName} ${p.mobile} ${p.email}'),
            ]))
        .toList();

    final matchedEvents = scopedEvents
        .where((e) => _matchesQuery(q, [
              e.name,
              e.clientName,
              e.eventType,
              e.venueName,
              e.dateLabel,
              e.status,
              e.description,
            ]))
        .toList();

    final matchedVendors = scopedVendors
        .where((v) => _matchesQuery(q, [
              v.companyName,
              v.categoryType,
              v.contactFullName,
              v.mobile,
              v.email,
              v.assignedTask,
              v.assignedEvent,
              v.assignedClient,
              v.assignedTeamMember,
            ]))
        .toList();

    final matchedTasks = scopedTasks
        .where((t) => _matchesQuery(q, [
              t.name,
              t.clientName,
              t.eventName,
              t.phase,
              t.category,
              t.status,
              t.assigneeVendor,
              t.supervisorName,
              t.description,
            ]))
        .toList();

    final matchedGuests = scopedGuests
        .where((g) => _matchesQuery(q, [
              g.fullName,
              g.email,
              g.mobile,
              g.category,
              g.eventName,
              g.clientName,
              g.organisation,
              g.seatTable,
              g.seatNumber,
              g.rsvpStatus,
            ]))
        .toList();

    final matchedVenues = scopedVenues
        .where((v) => _matchesQuery(q, [v.name, v.eventName]))
        .toList();

    final matchedMessages = scopedMessages
        .where((m) => _matchesQuery(q, [
              m.title,
              m.message,
              m.channel,
              m.recipients,
              m.eventName,
              m.clientName,
              m.status,
            ]))
        .toList();

    final matchedUpdates = scopedUpdates
        .where((u) => _matchesQuery(q, [
              u.type,
              u.taskName,
              u.actorName,
              u.note,
              u.statusLabel,
            ]))
        .toList();

    final totalMatches = matchedTeam.length +
        matchedClients.length +
        matchedEvents.length +
        matchedVendors.length +
        matchedTasks.length +
        matchedGuests.length +
        matchedVenues.length +
        matchedMessages.length +
        matchedUpdates.length;

    Widget sectionLabel(String label) => Padding(
          padding: const EdgeInsets.only(top: 10, bottom: 4),
          child: Text(
            label,
            style: BnzTypography.caption(color: BnzColors.primaryMagenta)
                .copyWith(fontWeight: FontWeight.w700),
          ),
        );

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: BnzColors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
      ),
      builder: (ctx) => SafeArea(
        top: false,
        child: ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.of(ctx).size.height * 0.7,
            minWidth: double.infinity,
          ),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 36,
                    height: 4,
                    margin: const EdgeInsets.only(bottom: 12),
                    decoration: BoxDecoration(
                      color: BnzColors.borderDefault,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Search results for "$query"',
                        style: BnzTypography.cardTitle(),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    const SizedBox(width: 8),
                    BnzStatusPill(
                      label: '$totalMatches found',
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  isClient
                      ? 'Searching in $clientScope workspace'
                      : 'Searching across all BNZ Admin records',
                  style: BnzTypography.caption(color: BnzColors.textMuted),
                ),
                const SizedBox(height: 8),
                if (totalMatches == 0)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    child: Text(
                      'No matching clients, events, team members, vendors, guests, tasks, venues, or updates found.',
                      style: BnzTypography.subtitle(),
                    ),
                  )
                else
                  Flexible(
                    child: SingleChildScrollView(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          if (matchedTeam.isNotEmpty) ...[
                            sectionLabel('TEAM MEMBERS'),
                            for (final m in matchedTeam)
                              ListTile(
                                dense: true,
                                contentPadding: EdgeInsets.zero,
                                leading: const Icon(Icons.badge_outlined,
                                    color: BnzColors.primaryMagenta),
                                title: Text(m.fullName,
                                    style: BnzTypography.fieldLabel()),
                                subtitle: Text(
                                  '${m.designation} · ${m.teamScope} · ${m.mobile}',
                                  style: BnzTypography.subtitle(),
                                ),
                                onTap: () {
                                  Navigator.of(ctx).pop();
                                  Navigator.of(context).pushNamed(
                                    AppRoutes.memberProfile,
                                    arguments: m.id,
                                  );
                                },
                              ),
                          ],
                          if (matchedClients.isNotEmpty) ...[
                            sectionLabel('CLIENTS'),
                            for (final c in matchedClients)
                              ListTile(
                                dense: true,
                                contentPadding: EdgeInsets.zero,
                                leading: const Icon(Icons.business_outlined,
                                    color: BnzColors.primaryMagenta),
                                title: Text(c.companyName,
                                    style: BnzTypography.fieldLabel()),
                                subtitle: Text(
                                  '${c.companyType} · ${c.location.isNotEmpty ? c.location : c.city}',
                                  style: BnzTypography.subtitle(),
                                ),
                                onTap: () {
                                  Navigator.of(ctx).pop();
                                  Navigator.of(context).pushNamed(
                                    AppRoutes.editClient,
                                    arguments: c.id,
                                  );
                                },
                              ),
                          ],
                          if (matchedEvents.isNotEmpty) ...[
                            sectionLabel('EVENTS'),
                            for (final e in matchedEvents)
                              ListTile(
                                dense: true,
                                contentPadding: EdgeInsets.zero,
                                leading: const Icon(Icons.event,
                                    color: BnzColors.primaryMagenta),
                                title: Text(e.name,
                                    style: BnzTypography.fieldLabel()),
                                subtitle: Text(
                                  '${e.dateLabel} · ${e.venueName} · ${e.status}',
                                  style: BnzTypography.subtitle(),
                                ),
                                onTap: () {
                                  Navigator.of(ctx).pop();
                                  Navigator.of(context).pushNamed(
                                    AppRoutes.eventOverview,
                                    arguments: e.id,
                                  );
                                },
                              ),
                          ],
                          if (matchedVendors.isNotEmpty) ...[
                            sectionLabel('VENDORS'),
                            for (final v in matchedVendors)
                              ListTile(
                                dense: true,
                                contentPadding: EdgeInsets.zero,
                                leading: const Icon(Icons.storefront_outlined,
                                    color: BnzColors.primaryMagenta),
                                title: Text(v.companyName,
                                    style: BnzTypography.fieldLabel()),
                                subtitle: Text(
                                  '${v.categoryType} · ${v.contactFullName} · ${v.mobile}',
                                  style: BnzTypography.subtitle(),
                                ),
                                onTap: () {
                                  Navigator.of(ctx).pop();
                                  Navigator.of(context).pushNamed(
                                    AppRoutes.manageVendor,
                                    arguments: v.id,
                                  );
                                },
                              ),
                          ],
                          if (matchedTasks.isNotEmpty) ...[
                            sectionLabel('TASKS'),
                            for (final t in matchedTasks)
                              ListTile(
                                dense: true,
                                contentPadding: EdgeInsets.zero,
                                leading: const Icon(Icons.task_alt,
                                    color: BnzColors.primaryMagenta),
                                title: Text(t.name,
                                    style: BnzTypography.fieldLabel()),
                                subtitle: Text(
                                  '${t.phase} · ${t.status} · ${t.eventName}',
                                  style: BnzTypography.subtitle(),
                                ),
                                onTap: () {
                                  Navigator.of(ctx).pop();
                                  Navigator.of(context).pushNamed(
                                    AppRoutes.taskDetails,
                                    arguments: t.id,
                                  );
                                },
                              ),
                          ],
                          if (matchedGuests.isNotEmpty) ...[
                            sectionLabel('GUESTS'),
                            for (final g in matchedGuests)
                              ListTile(
                                dense: true,
                                contentPadding: EdgeInsets.zero,
                                leading: const Icon(Icons.person_outline,
                                    color: BnzColors.primaryMagenta),
                                title: Text(g.fullName,
                                    style: BnzTypography.fieldLabel()),
                                subtitle: Text(
                                  '${g.category} · ${g.eventName} · ${g.seatTable} ${g.seatNumber}',
                                  style: BnzTypography.subtitle(),
                                ),
                                onTap: () {
                                  Navigator.of(ctx).pop();
                                  Navigator.of(context).pushNamed(
                                    AppRoutes.editGuest,
                                    arguments: g.id,
                                  );
                                },
                              ),
                          ],
                          if (matchedVenues.isNotEmpty) ...[
                            sectionLabel('VENUES'),
                            for (final v in matchedVenues)
                              ListTile(
                                dense: true,
                                contentPadding: EdgeInsets.zero,
                                leading: const Icon(Icons.map_outlined,
                                    color: BnzColors.primaryMagenta),
                                title: Text(v.name,
                                    style: BnzTypography.fieldLabel()),
                                subtitle: Text(v.eventName,
                                    style: BnzTypography.subtitle()),
                                onTap: () {
                                  Navigator.of(ctx).pop();
                                  Navigator.of(context).pushNamed(
                                    AppRoutes.venuePlanner,
                                    arguments: v.id,
                                  );
                                },
                              ),
                          ],
                          if (matchedMessages.isNotEmpty) ...[
                            sectionLabel('COMMUNICATION'),
                            for (final m in matchedMessages)
                              ListTile(
                                dense: true,
                                contentPadding: EdgeInsets.zero,
                                leading: const Icon(Icons.chat_bubble_outline,
                                    color: BnzColors.primaryMagenta),
                                title: Text(m.title,
                                    style: BnzTypography.fieldLabel()),
                                subtitle: Text(
                                  '${m.channel} · ${m.eventName}',
                                  style: BnzTypography.subtitle(),
                                ),
                                onTap: () {
                                  Navigator.of(ctx).pop();
                                  Navigator.of(context)
                                      .pushNamed(AppRoutes.communication);
                                },
                              ),
                          ],
                          if (matchedUpdates.isNotEmpty) ...[
                            sectionLabel('UPDATES'),
                            for (final u in matchedUpdates)
                              ListTile(
                                dense: true,
                                contentPadding: EdgeInsets.zero,
                                leading: const Icon(
                                    Icons.notifications_none_outlined,
                                    color: BnzColors.primaryMagenta),
                                title: Text('${u.type} · ${u.taskName}',
                                    style: BnzTypography.fieldLabel()),
                                subtitle: Text(
                                  '${u.actorName} · ${u.timestamp}',
                                  style: BnzTypography.subtitle(),
                                ),
                                onTap: () {
                                  Navigator.of(ctx).pop();
                                  Navigator.of(context)
                                      .pushNamed(AppRoutes.updates);
                                },
                              ),
                          ],
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _openProfilePanel() {
    setState(() {
      _profilePanelOpen = true;
      _personalInfoOpen = false;
    });
  }

  DateTime? _parseEventStartDate(EventModel e) {
    final candidates = [e.startDateTime.trim(), e.dateLabel.trim()];
    const months = {
      'jan': 1,
      'feb': 2,
      'mar': 3,
      'apr': 4,
      'may': 5,
      'jun': 6,
      'jul': 7,
      'aug': 8,
      'sep': 9,
      'oct': 10,
      'nov': 11,
      'dec': 12,
    };

    for (final raw in candidates) {
      if (raw.isEmpty) continue;
      final parts = raw.split(',');
      final datePart = parts.first.trim();
      var hour = 0;
      var minute = 0;
      if (parts.length > 1) {
        final tm = RegExp(r'(\d{1,2}):(\d{2})\s*(AM|PM)?', caseSensitive: false)
            .firstMatch(parts[1].trim());
        if (tm != null) {
          hour = int.tryParse(tm.group(1)!) ?? 0;
          minute = int.tryParse(tm.group(2)!) ?? 0;
          final mer = tm.group(3)?.toUpperCase();
          if (mer == 'PM' && hour < 12) hour += 12;
          if (mer == 'AM' && hour == 12) hour = 0;
        }
      }

      // dd/MM/yyyy or dd-MM-yyyy
      final slash = RegExp(r'^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$')
          .firstMatch(datePart);
      if (slash != null) {
        final d = int.parse(slash.group(1)!);
        final m = int.parse(slash.group(2)!);
        final y = int.parse(slash.group(3)!);
        return DateTime(y, m, d, hour, minute);
      }

      // dd MMM yyyy (e.g. "16 Jan 2027")
      final named = RegExp(r'^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$')
          .firstMatch(datePart);
      if (named != null) {
        final d = int.parse(named.group(1)!);
        final monKey = named.group(2)!.substring(0, 3).toLowerCase();
        final m = months[monKey];
        final y = int.parse(named.group(3)!);
        if (m != null) return DateTime(y, m, d, hour, minute);
      }

      // ISO yyyy-MM-dd
      final iso = DateTime.tryParse(datePart);
      if (iso != null) {
        return DateTime(iso.year, iso.month, iso.day, hour, minute);
      }
    }
    return null;
  }

  List<EventModel> _sortedUpcomingLiveEvents(List<EventModel> source) {
    final onlyLive = source
        .where((e) => e.status.toLowerCase() == 'live')
        .toList();
    final list = onlyLive.isNotEmpty
        ? onlyLive
        : source.where((e) => e.status.toLowerCase() != 'deleted').toList();

    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);

    list.sort((a, b) {
      final da = _parseEventStartDate(a);
      final db = _parseEventStartDate(b);
      if (da == null && db == null) return 0;
      if (da == null) return 1;
      if (db == null) return -1;

      final aUpcoming = !da.isBefore(today);
      final bUpcoming = !db.isBefore(today);
      if (aUpcoming != bUpcoming) return aUpcoming ? -1 : 1;
      if (aUpcoming) {
        // Nearest upcoming date first: today -> tomorrow -> day after -> ...
        return da.compareTo(db);
      }
      // Past live events (if any) come after upcoming, most recent first
      return db.compareTo(da);
    });

    return list;
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final isClient = store.activeWorkspace == WorkspaceRole.client;
    if (isClient) {
      return const ClientWorkspaceLandingScreen();
    }
    final liveEvents = _sortedUpcomingLiveEvents(
      store.scopedEvents.isNotEmpty ? store.scopedEvents : store.events,
    );
    final safeActivePage =
        liveEvents.isEmpty ? 0 : _activeEventPage.clamp(0, liveEvents.length - 1);

    final overviewStats = [
      (
        count: store.clients.length.toString().padLeft(2, '0'),
        label: 'Clients',
        route: AppRoutes.clientDirectory,
      ),
      (
        count: store.scopedEvents.length.toString().padLeft(2, '0'),
        label: 'Events',
        route: AppRoutes.allEvents,
      ),
      (
        count: store.teamMembers.length.toString().padLeft(2, '0'),
        label: 'Team',
        route: AppRoutes.teamDirectory,
      ),
      (
        count: store.tasks.length.toString().padLeft(2, '0'),
        label: 'Tasks',
        route: AppRoutes.taskDirectory,
      ),
    ];

    final isViewOnly = store.isActiveUserViewOnly;

    final quickActions = <_QuickActionItem>[
      if (store.canPerform(BnzActionPermission.addClient))
        _QuickActionItem(
          label: 'Add Client',
          svgAsset: 'assets/images/home/qa_add_client.svg',
          iconSize: 22,
          onTap: () => Navigator.of(context).pushNamed(AppRoutes.addClient),
        ),
      if (store.canPerform(BnzActionPermission.addEvent))
        _QuickActionItem(
          label: 'Add Event',
          svgAsset: 'assets/images/home/qa_add_event.svg',
          onTap: () => Navigator.of(context).pushNamed(AppRoutes.addEvent),
        ),
      if (store.canPerform(BnzActionPermission.addTask))
        _QuickActionItem(
          label: 'Add Task',
          svgAsset: 'assets/images/home/qa_add_task.svg',
          onTap: () => Navigator.of(context).pushNamed(AppRoutes.addTask),
        ),
      if (store.canPerform(BnzActionPermission.addTeam))
        _QuickActionItem(
          label: 'Add Team',
          svgAsset: 'assets/images/home/qa_add_team.svg',
          onTap: () => Navigator.of(context).pushNamed(AppRoutes.addTeamMember),
        ),
      if (store.canPerform(BnzActionPermission.addGuest))
        _QuickActionItem(
          label: 'Add\nGuests',
          svgAsset: 'assets/images/home/qa_add_guest.svg',
          onTap: () => Navigator.of(context).pushNamed(AppRoutes.addGuest),
        ),
      _QuickActionItem(
        label: 'Vendor\nManagement',
        svgAsset: 'assets/images/home/qa_vendor_mgmt.svg',
        onTap: () => Navigator.of(context).pushNamed(AppRoutes.vendorDirectory),
      ),
      _QuickActionItem(
        label: 'Event\nManagement',
        svgAsset: 'assets/images/home/qa_event_mgmt.svg',
        onTap: () => Navigator.of(context).pushNamed(AppRoutes.allEvents),
      ),
      _QuickActionItem(
        label: 'Team\nManagement',
        svgAsset: 'assets/images/home/qa_team_mgmt.svg',
        onTap: () => Navigator.of(context).pushNamed(AppRoutes.teamDirectory),
      ),
      _QuickActionItem(
        label: 'Task\nManagement',
        svgAsset: 'assets/images/home/qa_task_mgmt.svg',
        onTap: () => Navigator.of(context).pushNamed(AppRoutes.taskDirectory),
      ),
      _QuickActionItem(
        label: 'Guest\nManagement',
        svgAsset: 'assets/images/home/qa_guest_mgmt.svg',
        onTap: () => Navigator.of(context).pushNamed(AppRoutes.guestManagement),
      ),
      if (store.canManageAccessControl)
        _QuickActionItem(
          label: 'Access\nControl',
          svgAsset: 'assets/images/home/qa_access_ctrl.svg',
          onTap: () =>
              Navigator.of(context).pushNamed(AppRoutes.accessControlHub),
        ),
      _QuickActionItem(
        label: 'Communication',
        svgAsset: 'assets/images/home/qa_comms.svg',
        onTap: () => Navigator.of(context).pushNamed(AppRoutes.communication),
      ),
      if (store.canPerform(BnzActionPermission.qrGuestEntry) ||
          store.canPerform(BnzActionPermission.qrGiftDistribution))
        _QuickActionItem(
          label: 'Scan QR',
          svgAsset: 'assets/images/home/qa_scan_qr.svg',
          onTap: () =>
              Navigator.of(context).pushNamed(AppRoutes.qrScannerMode),
        ),
      _QuickActionItem(
        label: 'Reports',
        svgAsset: 'assets/images/home/qa_reports.svg',
        onTap: () => showBnzToast(
          context,
          'Reports module is not defined in the current Figma design.',
        ),
      ),
    ];

    final dotCount = liveEvents.length < 2 ? 2 : liveEvents.length;

    final rawDisplayName = isClient
        ? (store.activeClientScopeName ?? store.activeUserName)
        : (store.activeUser?.firstName.trim().isNotEmpty == true
            ? store.activeUser!.firstName.trim()
            : store.activeUserName.trim());
    final displayFirstName = rawDisplayName.isEmpty
        ? 'User'
        : '${rawDisplayName[0].toUpperCase()}${rawDisplayName.substring(1)}';
    final avatarInitial = displayFirstName[0].toUpperCase();

    return PopScope(
      canPop: !_profilePanelOpen && !_personalInfoOpen,
      onPopInvokedWithResult: (didPop, _) {
        if (didPop) return;
        if (_personalInfoOpen) {
          setState(() => _personalInfoOpen = false);
        } else if (_profilePanelOpen) {
          setState(() => _profilePanelOpen = false);
        }
      },
      child: BnzMobileFrame(
        child: Scaffold(
          backgroundColor: BnzColors.white,
          body: Stack(
            children: [
              Column(
          children: [
            Expanded(
              child: SingleChildScrollView(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Exact Figma 2554:604 Header (238px) + overlapping Live Events card (top: 204, h: 196)
                    Stack(
                      clipBehavior: Clip.none,
                      children: [
                        // 238px Concert stage backdrop with Figma 2554:605 (#FC62FF 25% Screen blend)
                        SizedBox(
                          height: 238,
                          width: double.infinity,
                          child: Stack(
                            fit: StackFit.expand,
                            children: [
                              Container(color: BnzColors.headerBackdrop),
                              Image.asset(
                                'assets/images/header_crowd_banner.png',
                                fit: BoxFit.cover,
                                alignment: Alignment.bottomCenter,
                                color: const Color(0x40FC62FF),
                                colorBlendMode: BlendMode.screen,
                              ),
                            ],
                          ),
                        ),
                        // Top greeting, search bar, Live Events title, and overlapping 196px event card
                        SafeArea(
                          bottom: false,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              // Greeting row (Figma 2554:606: top 31, left 18, right 13)
                              Padding(
                                padding:
                                    const EdgeInsets.fromLTRB(18, 31, 13, 0),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.center,
                                  children: [
                                    GestureDetector(
                                      key: const ValueKey(
                                          'home_profile_avatar_btn'),
                                      onTap: _openProfilePanel,
                                      child: BnzAvatar(
                                        initials: avatarInitial,
                                        imageAsset:
                                            store.activeUser?.photoAsset,
                                        photoBytes:
                                            store.activeUser?.photoBytes,
                                        size: 40,
                                      ),
                                    ),
                                    const SizedBox(width: 16),
                                    Expanded(
                                      child: Text(
                                        'Hi, $displayFirstName',
                                        style: GoogleFonts.dmSans(
                                          fontSize: 24,
                                          fontWeight: FontWeight.w700,
                                          color: BnzColors.white,
                                          height: 1.2,
                                        ),
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                    Image.asset(
                                      'assets/images/ev8nt_logo_white.png',
                                      width: 96,
                                      height: 44,
                                      fit: BoxFit.contain,
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(height: 24),
                              // Search bar (Figma 2554:618: top 97, h 42, radius 12, #F5F5F6)
                              Padding(
                                padding:
                                    const EdgeInsets.symmetric(horizontal: 18),
                                child: Container(
                                  height: 42,
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 12),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFF5F5F6),
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Row(
                                    children: [
                                      GestureDetector(
                                        onTap: () => _openQuickSearchResults(
                                          context,
                                          _searchCtrl.text,
                                        ),
                                        child: SvgPicture.asset(
                                          'assets/images/home/search_icon.svg',
                                          width: 19,
                                          height: 19,
                                        ),
                                      ),
                                      const SizedBox(width: 9),
                                      Expanded(
                                        child: TextField(
                                          controller: _searchCtrl,
                                          textInputAction:
                                              TextInputAction.search,
                                          onSubmitted: (val) =>
                                              _openQuickSearchResults(
                                                  context, val),
                                          style: GoogleFonts.dmSans(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w400,
                                            color: BnzColors.inkPrimary,
                                          ),
                                          decoration: InputDecoration(
                                            hintText:
                                                'Search events, guests, tasks…',
                                            hintStyle: GoogleFonts.dmSans(
                                              fontSize: 12,
                                              fontWeight: FontWeight.w400,
                                              color: const Color(0xFF737373),
                                            ),
                                            border: InputBorder.none,
                                            isDense: true,
                                            contentPadding: EdgeInsets.zero,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                              const SizedBox(height: 29),
                              // Live Events section header (Figma 2554:622: top 168, left 22)
                              Padding(
                                padding:
                                    const EdgeInsets.symmetric(horizontal: 22),
                                child: Text(
                                  'Live Events',
                                  style: GoogleFonts.dmSans(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w700,
                                    color: BnzColors.white,
                                    height: 1.25,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 17),
                              // Featured Live Event Card (Figma 2554:624: top 204, left/right 18, h 196, r 17)
                              SizedBox(
                                height: 196,
                                child: ScrollConfiguration(
                                  behavior: ScrollConfiguration.of(context)
                                      .copyWith(
                                    scrollbars: false,
                                    dragDevices: {
                                      PointerDeviceKind.touch,
                                      PointerDeviceKind.mouse,
                                      PointerDeviceKind.trackpad,
                                    },
                                  ),
                                  child: PageView.builder(
                                    controller: _eventPageCtrl,
                                    itemCount: liveEvents.length,
                                    onPageChanged: (idx) =>
                                        setState(() => _activeEventPage = idx),
                                    itemBuilder: (context, idx) {
                                      final ev = liveEvents[idx];
                                      return Padding(
                                        padding: const EdgeInsets.symmetric(
                                            horizontal: 18),
                                        child: BnzEventHeroCard(
                                          event: ev,
                                          onViewEvent: () =>
                                              Navigator.of(context).pushNamed(
                                            AppRoutes.eventOverview,
                                            arguments: ev.id,
                                          ),
                                        ),
                                      );
                                    },
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 15),
                    // Carousel Indicators (Figma 2554:634: top 415, h 5)
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: List.generate(dotCount, (i) {
                        final isActive = i == safeActivePage;
                        return Padding(
                          padding: EdgeInsets.only(right: i < dotCount - 1 ? 5 : 0),
                          child: Container(
                            width: isActive ? 14 : 5,
                            height: 5,
                            decoration: BoxDecoration(
                              color: isActive
                                  ? BnzColors.primaryMagenta
                                  : BnzColors.trackTint,
                              borderRadius: BorderRadius.circular(4),
                            ),
                          ),
                        );
                      }),
                    ),
                    const SizedBox(height: 3),
                    // Overview section header (Figma 2554:637: top 423, left 22)
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 22),
                      child: Text(
                        'Overview',
                        style: GoogleFonts.dmSans(
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF1A161A),
                          height: 1.25,
                        ),
                      ),
                    ),
                    const SizedBox(height: 18),
                    // Overview 4 metric pills (Figma 2554:692: top 460, 4 pills fitting 100% cleanly in 345px)
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 22),
                      child: Row(
                        children: List.generate(overviewStats.length, (i) {
                          final stat = overviewStats[i];
                          final active = _selectedOverviewIndex == i;
                          return Expanded(
                            child: Padding(
                              padding: EdgeInsets.only(
                                right: i < overviewStats.length - 1 ? 12 : 0,
                              ),
                              child: GestureDetector(
                                onTap: () {
                                  setState(() => _selectedOverviewIndex = i);
                                  Navigator.of(context).pushNamed(stat.route);
                                },
                                child: Container(
                                  height: 35,
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 6),
                                  decoration: BoxDecoration(
                                    gradient: active
                                        ? const LinearGradient(
                                            begin: Alignment.topCenter,
                                            end: Alignment.bottomCenter,
                                            colors: [
                                              Color(0xFFD957A6),
                                              Color(0xFFBA2185),
                                              Color(0xFF990966),
                                            ],
                                            stops: [0.0, 0.48, 1.0],
                                          )
                                        : null,
                                    color: active ? null : BnzColors.white,
                                    borderRadius: BorderRadius.circular(10),
                                    border: active
                                        ? null
                                        : Border.all(
                                            color: const Color(0xFFB8639C),
                                            width: 1,
                                          ),
                                  ),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Container(
                                        width: 20,
                                        height: 20,
                                        decoration: BoxDecoration(
                                          shape: BoxShape.circle,
                                          color: active
                                              ? Colors.transparent
                                              : const Color(0xFF990966),
                                          border: active
                                              ? Border.all(
                                                  color: BnzColors.white,
                                                  width: 1.1,
                                                )
                                              : null,
                                        ),
                                        alignment: Alignment.center,
                                        child: Text(
                                          stat.count,
                                          style: GoogleFonts.inter(
                                            fontSize: 10,
                                            fontWeight: FontWeight.w700,
                                            color: BnzColors.white,
                                            height: 1,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 5),
                                      Flexible(
                                        child: Text(
                                          stat.label,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: GoogleFonts.inter(
                                            fontSize: 10,
                                            fontWeight: active
                                                ? FontWeight.w800
                                                : FontWeight.w400,
                                            color: active
                                                ? BnzColors.white
                                                : const Color(0xFF1A161A),
                                            height: 1.1,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          );
                        }),
                      ),
                    ),
                    const SizedBox(height: 20),
                    // Quick Actions section header (Figma 2554:764: top 515, left 22)
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 22),
                      child: Row(
                        children: [
                          Text(
                            'Quick Actions',
                            style: GoogleFonts.dmSans(
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                              color: Colors.black,
                              letterSpacing: 0.15,
                              height: 1.6,
                            ),
                          ),
                          if (isViewOnly) ...[
                            const Spacer(),
                            Container(
                              key: const ValueKey('home_view_only_badge'),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 9,
                                vertical: 3,
                              ),
                              decoration: BoxDecoration(
                                color: const Color(0xFFF7EBF2),
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.lock_outline_rounded,
                                    size: 11.5,
                                    color: BnzColors.deepPlum,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    'View Only',
                                    style: BnzTypography.caption(
                                      color: BnzColors.deepPlum,
                                    ).copyWith(
                                      fontSize: 10.5,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(height: 17),
                    // Quick Actions Notched Card (Figma 2554:720 + 2573:94: w 345, h 204, scroll all 14)
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 22),
                      child: SizedBox(
                        width: double.infinity,
                        height: 204,
                        child: Stack(
                          children: [
                            // Exact Figma notched light-grey card shape
                            Positioned.fill(
                              child: SvgPicture.asset(
                                'assets/images/home/quick_actions_bg.svg',
                                fit: BoxFit.fill,
                              ),
                            ),
                            // 4-column grid of all 14 Quick Actions (no scrollbar; controlled by chevron button)
                            Positioned(
                              top: 4,
                              left: 4,
                              right: 4,
                              height: 165,
                              child: ScrollConfiguration(
                                behavior: ScrollConfiguration.of(context)
                                    .copyWith(scrollbars: false),
                                child: GridView.builder(
                                  controller: _quickActionsCtrl,
                                  physics: const NeverScrollableScrollPhysics(),
                                  padding:
                                      const EdgeInsets.fromLTRB(4, 6, 4, 10),
                                  itemCount: quickActions.length,
                                gridDelegate:
                                    const SliverGridDelegateWithFixedCrossAxisCount(
                                  crossAxisCount: 4,
                                  mainAxisSpacing: 8,
                                  crossAxisSpacing: 4,
                                  mainAxisExtent: 74,
                                ),
                                itemBuilder: (context, index) {
                                  final item = quickActions[index];
                                  return InkWell(
                                    onTap: item.onTap,
                                    borderRadius: BorderRadius.circular(10),
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Container(
                                          width: 46.4,
                                          height: 46.4,
                                          decoration: BoxDecoration(
                                            color: BnzColors.white,
                                            borderRadius:
                                                BorderRadius.circular(8),
                                            border: Border.all(
                                              color: const Color(0x808C8C8C),
                                              width: 1,
                                            ),
                                          ),
                                          alignment: Alignment.center,
                                          child: SvgPicture.asset(
                                            item.svgAsset,
                                            width: item.iconSize,
                                            height: item.iconSize,
                                          ),
                                        ),
                                        const SizedBox(height: 5.5),
                                        Text(
                                          item.label,
                                          textAlign: TextAlign.center,
                                          maxLines: 2,
                                          overflow: TextOverflow.ellipsis,
                                          style: GoogleFonts.inter(
                                            fontSize: 8.5,
                                            fontWeight: FontWeight.w600,
                                            color: const Color(0xFF3D3D3D),
                                            height: 11 / 8.5,
                                          ),
                                        ),
                                      ],
                                    ),
                                  );
                                },
                              ),
                              ),
                            ),
                            // Bottom-center notch chevron (Figma 2554:762)
                            if (quickActions.length > 8)
                              Positioned(
                                bottom: 10,
                                left: 0,
                                right: 0,
                                child: Center(
                                  child: InkWell(
                                    onTap: _toggleQuickActionsPage,
                                    borderRadius: BorderRadius.circular(12),
                                    child: SizedBox(
                                      width: 54,
                                      height: 24,
                                      child: Icon(
                                        _quickActionsSecondPage
                                            ? Icons.keyboard_arrow_up_rounded
                                            : Icons.keyboard_arrow_down_rounded,
                                        color: const Color(0xFF990E70),
                                        size: 20,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                  ],
                ),
              ),
            ),
                  const BnzBottomNav(activeTab: BnzNavTab.home),
                ],
              ),
              BnzProfilePanelsOverlay(
                profileOpen: _profilePanelOpen,
                personalInfoOpen: _personalInfoOpen,
                onOpenPersonalInfo: () =>
                    setState(() => _personalInfoOpen = true),
                onClosePersonalInfo: () =>
                    setState(() => _personalInfoOpen = false),
                onCloseAll: () => setState(() {
                  _personalInfoOpen = false;
                  _profilePanelOpen = false;
                }),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _QuickActionItem {
  const _QuickActionItem({
    required this.label,
    required this.svgAsset,
    required this.onTap,
    this.iconSize = 25.4,
  });

  final String label;
  final String svgAsset;
  final VoidCallback onTap;
  final double iconSize;
}
