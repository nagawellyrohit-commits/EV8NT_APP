import 'package:flutter/material.dart';
import 'core/routes/app_routes.dart';
import 'core/theme/bnz_colors.dart';
import 'core/theme/bnz_theme.dart';
import 'core/theme/bnz_typography.dart';
import 'core/widgets/bnz_banner_header.dart';
import 'core/widgets/bnz_buttons.dart';
import 'core/widgets/bnz_feedback.dart';
import 'data/models/bnz_models.dart';
import 'data/models/bnz_permissions.dart';
import 'data/store/bnz_app_store.dart';
import 'data/store/store_provider.dart';
import 'features/access_control/access_control_hub_screen.dart';
import 'features/access_control/access_member_detail_screen.dart';
import 'features/access_control/access_task_detail_screen.dart';
import 'features/access_control/access_vendor_flow_screen.dart';
import 'features/auth/login_screen.dart';
import 'features/auth/otp_verification_screen.dart';
import 'features/auth/welcome_screen.dart';
import 'features/clients/add_client_screen.dart';
import 'features/clients/client_directory_screen.dart';
import 'features/clients/edit_client_screen.dart';
import 'features/clients/review_client_screen.dart';
import 'features/communication/communication_screen.dart';
import 'features/communication/compose_message_screen.dart';
import 'features/events/add_event_screen.dart';
import 'features/events/all_events_screen.dart';
import 'features/events/edit_event_screen.dart';
import 'features/events/event_overview_screen.dart';
import 'features/events/rsvp_screen.dart';
import 'features/guests/add_guest_screen.dart';
import 'features/guests/edit_guest_screen.dart';
import 'features/guests/guest_directory_screen.dart';
import 'features/guests/guest_management_screen.dart';
import 'features/home/home_admin_screen.dart';
import 'features/qr_checkin/qr_entry_confirmed_screen.dart';
import 'features/qr_checkin/qr_gate_number_screen.dart';
import 'features/qr_checkin/qr_gift_distribution_screen.dart';
import 'features/qr_checkin/qr_guest_entry_screen.dart';
import 'features/qr_checkin/qr_scan_screen.dart';
import 'features/qr_checkin/qr_scanner_mode_screen.dart';
import 'features/qr_checkin/qr_search_guests_screen.dart';
import 'features/qr_onboarding/client_workspace_landing_screen.dart';
import 'features/qr_onboarding/my_qr_code_screen.dart';
import 'features/qr_onboarding/qr_invite_scanner_screen.dart';
import 'features/qr_onboarding/qr_onboarding_models.dart';
import 'features/qr_onboarding/qr_otp_verification_screen.dart';
import 'features/qr_onboarding/qr_registration_screen.dart';
import 'features/qr_onboarding/qr_welcome_confirmation_screen.dart';
import 'features/tasks/add_task_screen.dart';
import 'features/tasks/edit_task_screen.dart';
import 'features/tasks/task_details_screen.dart';
import 'features/tasks/task_directory_screen.dart';
import 'features/tasks/updates_screen.dart';
import 'features/team/add_team_member_screen.dart';
import 'features/team/assign_records_screen.dart';
import 'features/team/edit_team_member_screen.dart';
import 'features/team/member_profile_screen.dart';
import 'features/team/team_directory_screen.dart';
import 'features/vendors/add_vendor_screen.dart';
import 'features/vendors/manage_vendor_screen.dart';
import 'features/vendors/vendor_directory_screen.dart';
import 'features/vendors/vendor_login_screen.dart';
import 'features/vendors/vendor_task_details_screen.dart';
import 'features/vendors/vendor_workspace_screen.dart';
import 'features/venue_planner/venue_add_screen.dart';
import 'features/venue_planner/venue_allocation_review_screen.dart';
import 'features/venue_planner/venue_directory_screen.dart';
import 'features/venue_planner/venue_guest_allocation_screen.dart';
import 'features/venue_planner/venue_layout_base_screen.dart';
import 'features/venue_planner/venue_planner_screen.dart';
import 'features/venue_planner/venue_published_plan_screen.dart';

class BnzOneApp extends StatelessWidget {
  const BnzOneApp({super.key, required this.store});

  final BnzAppStore store;

  @override
  Widget build(BuildContext context) {
    return BnzStoreProvider(
      store: store,
      child: MaterialApp(
        title: 'BNZ ONE',
        debugShowCheckedModeBanner: false,
        scrollBehavior: const MaterialScrollBehavior().copyWith(
          scrollbars: false,
        ),
        theme: BnzTheme.light,
        initialRoute: AppRoutes.welcome,
        onGenerateRoute: _onGenerateRoute,
        builder: (context, child) {
          if (child == null) return const SizedBox.shrink();
          return LayoutBuilder(
            builder: (context, constraints) {
              if (constraints.maxWidth <= 440) {
                return child;
              }
              const double frameWidth = 390;
              final double frameHeight = constraints.maxHeight > 880
                  ? 844
                  : (constraints.maxHeight - 24).floorToDouble();
              final double left =
                  ((constraints.maxWidth - frameWidth) / 2).floorToDouble();
              final double top =
                  ((constraints.maxHeight - frameHeight) / 2).floorToDouble();
              final mq = MediaQuery.of(context);
              return ColoredBox(
                color: const Color(0xFF1A121E),
                child: Stack(
                  children: [
                    Positioned(
                      left: left,
                      top: top,
                      width: frameWidth,
                      height: frameHeight,
                      child: Container(
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(24),
                          boxShadow: const [
                            BoxShadow(
                              color: Color(0x66000000),
                              blurRadius: 30,
                              offset: Offset(0, 12),
                            ),
                          ],
                        ),
                        foregroundDecoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(24),
                          border: Border.all(
                            color: const Color(0xFF1A121E),
                            width: 1.5,
                          ),
                        ),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(24),
                          clipBehavior: Clip.antiAlias,
                          child: MediaQuery(
                            data: mq.copyWith(
                              size: Size(frameWidth, frameHeight),
                            ),
                            child: child,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }

  static const Set<String> _adminOnlyRoutes = {
    AppRoutes.accessControlHub,
    AppRoutes.accessMemberDetail,
    AppRoutes.accessTaskDetail,
    AppRoutes.accessVendorFlow,
  };

  static const Map<String, BnzActionPermission> _routePermissionMap = {
    AppRoutes.addClient: BnzActionPermission.addClient,
    AppRoutes.reviewClient: BnzActionPermission.addClient,
    AppRoutes.editClient: BnzActionPermission.editClient,
    AppRoutes.addEvent: BnzActionPermission.addEvent,
    AppRoutes.editEvent: BnzActionPermission.editEvent,
    AppRoutes.addTeamMember: BnzActionPermission.addTeam,
    AppRoutes.editTeamMember: BnzActionPermission.editTeamMember,
    AppRoutes.assignRecords: BnzActionPermission.assignRecords,
    AppRoutes.addTask: BnzActionPermission.addTask,
    AppRoutes.editTask: BnzActionPermission.editTask,
    AppRoutes.addVendor: BnzActionPermission.addVendor,
    AppRoutes.manageVendor: BnzActionPermission.manageVendor,
    AppRoutes.addGuest: BnzActionPermission.addGuest,
    AppRoutes.editGuest: BnzActionPermission.editGuest,
    AppRoutes.composeMessage: BnzActionPermission.createCommunication,
    AppRoutes.venueAdd: BnzActionPermission.createVenue,
    AppRoutes.venuePlanner: BnzActionPermission.modifyVenue,
    AppRoutes.venueLayoutBase: BnzActionPermission.modifyVenue,
    AppRoutes.venueLayoutBuilder: BnzActionPermission.modifyVenue,
    AppRoutes.venueSeatingConfig: BnzActionPermission.allocateSeating,
    AppRoutes.venueGuestAllocation: BnzActionPermission.allocateSeating,
    AppRoutes.qrGiftDistribution: BnzActionPermission.qrGiftDistribution,
    AppRoutes.qrGateNumber: BnzActionPermission.qrGuestEntry,
    AppRoutes.qrScan: BnzActionPermission.qrGuestEntry,
    AppRoutes.qrGuestEntry: BnzActionPermission.qrGuestEntry,
    AppRoutes.qrEntryConfirmed: BnzActionPermission.qrGuestEntry,
  };

  Route<dynamic> _onGenerateRoute(RouteSettings settings) {
    final args = settings.arguments;
    final routeName = settings.name;

    // 0. Scanner Mode Selection requires EITHER Guest Entry OR Gift Distribution
    if (routeName == AppRoutes.qrScannerMode &&
        !store.canPerform(BnzActionPermission.qrGuestEntry) &&
        !store.canPerform(BnzActionPermission.qrGiftDistribution)) {
      final managerName =
          store.activeUser?.reportingManager ?? 'your BNZ Administrator';
      return MaterialPageRoute(
        settings: settings,
        builder: (_) => _ViewOnlyRestrictedScreen(
          managerName: managerName,
          customReason:
              'Your account does not currently have Guest Entry or Gift Distribution QR Scanner permission. Contact $managerName to request access.',
        ),
      );
    }

    // 1. Admin / Super Admin ONLY routes (Access Control)
    if (routeName != null &&
        _adminOnlyRoutes.contains(routeName) &&
        !store.canManageAccessControl) {
      final managerName =
          store.activeUser?.reportingManager ?? 'your BNZ Administrator';
      return MaterialPageRoute(
        settings: settings,
        builder: (_) => _ViewOnlyRestrictedScreen(
          managerName: managerName,
          customReason:
              'Only authorised Admin and Super Admin users can view or modify Access Control permissions.',
        ),
      );
    }

    // 2. Granular operational permission check per route
    final requiredPerm =
        routeName != null ? _routePermissionMap[routeName] : null;
    if (requiredPerm != null && !store.canPerform(requiredPerm)) {
      final managerName =
          store.activeUser?.reportingManager ?? 'your BNZ Administrator';
      return MaterialPageRoute(
        settings: settings,
        builder: (_) => _ViewOnlyRestrictedScreen(
          managerName: managerName,
          customReason:
              'Your account does not currently have "${requiredPerm.label}" permission. Contact $managerName to request access.',
        ),
      );
    }

    Widget page = switch (settings.name) {
      AppRoutes.welcome => const WelcomeScreen(),
      AppRoutes.bnzLogin => const LoginScreen(isClientLogin: false),
      AppRoutes.clientLogin => const LoginScreen(isClientLogin: true),
      AppRoutes.otpVerification => () {
          final m = args as Map<String, dynamic>? ?? {};
          return OtpVerificationScreen(
            mobile: m['mobile'] as String? ?? '9876543210',
            maskedNumber: m['maskedNumber'] as String? ?? '+91 ••••• 43210',
            isClientLogin: m['isClientLogin'] as bool? ?? false,
          );
        }(),
      AppRoutes.homeAdmin => store.activeWorkspace == WorkspaceRole.client
          ? const ClientWorkspaceLandingScreen()
          : const HomeAdminScreen(),
      AppRoutes.clientDirectory => const ClientDirectoryScreen(),
      AppRoutes.addClient => const AddClientScreen(),
      AppRoutes.reviewClient => const ReviewClientScreen(),
      AppRoutes.editClient => EditClientScreen(clientId: args as String?),
      AppRoutes.allEvents => const AllEventsScreen(),
      AppRoutes.addEvent => () {
          final m = args as Map<String, dynamic>?;
          return AddEventScreen(
            initialClient: m?['clientName'] as String?,
            initialEventType: m?['eventType'] as String?,
          );
        }(),
      AppRoutes.eventOverview => EventOverviewScreen(eventId: args as String?),
      AppRoutes.editEvent => EditEventScreen(eventId: args as String?),
      AppRoutes.rsvp => RsvpScreen(eventId: args as String?),
      AppRoutes.teamDirectory => const TeamDirectoryScreen(),
      AppRoutes.addTeamMember => const AddTeamMemberScreen(),
      AppRoutes.memberProfile =>
        MemberProfileScreen(memberId: args as String?),
      AppRoutes.editTeamMember =>
        EditTeamMemberScreen(memberId: args as String?),
      AppRoutes.assignRecords => () {
          final m = args as Map<String, dynamic>? ?? {};
          return AssignRecordsScreen(
            memberId: m['memberId'] as String? ?? 'tm_aarav',
            kind: m['kind'] as String? ?? 'clients',
          );
        }(),
      AppRoutes.taskDirectory => const TaskDirectoryScreen(),
      AppRoutes.addTask => const AddTaskScreen(),
      AppRoutes.taskDetails => TaskDetailsScreen(taskId: args as String?),
      AppRoutes.editTask => EditTaskScreen(taskId: args as String?),
      AppRoutes.updates => const UpdatesScreen(),
      AppRoutes.vendorDirectory => const VendorDirectoryScreen(),
      AppRoutes.addVendor => const AddVendorScreen(),
      AppRoutes.manageVendor => ManageVendorScreen(vendorId: args as String?),
      AppRoutes.vendorLogin => const VendorLoginScreen(),
      AppRoutes.vendorWorkspace => const VendorWorkspaceScreen(),
      AppRoutes.vendorTaskDetails =>
        VendorTaskDetailsScreen(taskId: args as String?),
      AppRoutes.guestManagement => const GuestManagementScreen(),
      AppRoutes.guestDirectory => () {
          final m = args as Map<String, dynamic>?;
          return GuestDirectoryScreen(
            initialCategory: m?['category'] as String?,
          );
        }(),
      AppRoutes.addGuest => const AddGuestScreen(),
      AppRoutes.editGuest => EditGuestScreen(guestId: args as String?),
      AppRoutes.communication => const CommunicationScreen(),
      AppRoutes.composeMessage => const ComposeMessageScreen(),
      AppRoutes.qrScannerMode => const QrScannerModeScreen(),
      AppRoutes.qrGiftDistribution => const QrGiftDistributionScreen(),
      AppRoutes.qrGateNumber => const QrGateNumberScreen(),
      AppRoutes.qrScan => const QrScanScreen(),
      AppRoutes.qrSearchGuests => const QrSearchGuestsScreen(),
      AppRoutes.qrGuestEntry => QrGuestEntryScreen(guestId: args as String?),
      AppRoutes.qrEntryConfirmed =>
        QrEntryConfirmedScreen(guestId: args as String?),
      AppRoutes.venueDirectory =>
        VenueDirectoryScreen(eventId: args as String?),
      AppRoutes.venuePlanner =>
        VenuePlannerScreen(venueId: args as String?),
      AppRoutes.venueAdd => () {
          final m = args as Map<String, dynamic>?;
          return VenueAddScreen(
            eventId: m?['eventId'] as String?,
            venueId: m?['venueId'] as String?,
          );
        }(),
      AppRoutes.venueLayoutBase =>
        VenueLayoutBaseScreen(venueId: args as String?),
      AppRoutes.venueSeatingConfig =>
        VenueGuestAllocationScreen(venueId: args as String?),
      AppRoutes.venueLayoutBuilder =>
        VenueLayoutBaseScreen(venueId: args as String?),
      AppRoutes.venueGuestAllocation =>
        VenueGuestAllocationScreen(venueId: args as String?),
      AppRoutes.venueAllocationReview =>
        VenueAllocationReviewScreen(venueId: args as String?),
      AppRoutes.venuePublishedPlan =>
        VenuePublishedPlanScreen(venueId: args as String?),
      AppRoutes.qrInviteScanner => const QrInviteScannerScreen(),
      AppRoutes.qrRegistration => () {
          if (args is QrInvitationRecord) {
            return QrRegistrationScreen(invitation: args);
          }
          final m = args as Map<String, dynamic>?;
          final inv = m?['invitation'] as QrInvitationRecord? ??
              store.qrInvitations.first;
          final draft = m?['draft'] as PendingQrRegistration?;
          return QrRegistrationScreen(invitation: inv, initialDraft: draft);
        }(),
      AppRoutes.qrOtpVerification => QrOtpVerificationScreen(
          draft: args as PendingQrRegistration,
        ),
      AppRoutes.qrWelcomeConfirmation => QrWelcomeConfirmationScreen(
          memberId: args as String?,
        ),
      AppRoutes.clientWorkspace => const ClientWorkspaceLandingScreen(),
      AppRoutes.myQrCode => MyQrCodeScreen(userId: args as String?),
      AppRoutes.accessControlHub => const AccessControlHubScreen(),
      AppRoutes.accessMemberDetail =>
        AccessMemberDetailScreen(memberId: args as String?),
      AppRoutes.accessTaskDetail =>
        AccessTaskDetailScreen(taskId: args as String?),
      AppRoutes.accessVendorFlow =>
        AccessVendorFlowScreen(vendorId: args as String?),
      _ => const WelcomeScreen(),
    };

    return MaterialPageRoute<void>(
      settings: settings,
      builder: (_) => page,
    );
  }
}

/// Clean branded guard screen shown whenever a View-Only (Pending Approval)
/// member attempts to open any Add, Edit, Modify, or Admin route before their
/// Reporting Manager grants access in Access Control.
class _ViewOnlyRestrictedScreen extends StatelessWidget {
  const _ViewOnlyRestrictedScreen({
    required this.managerName,
    this.customReason,
  });

  final String managerName;
  final String? customReason;

  @override
  Widget build(BuildContext context) {
    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Access Restricted'),
            Expanded(
              child: Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: BnzCard(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 60,
                          height: 60,
                          decoration: const BoxDecoration(
                            color: Color(0xFFF7EBF2),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(
                            Icons.lock_outline_rounded,
                            size: 30,
                            color: BnzColors.deepPlum,
                          ),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          'View-Only Access',
                          style: BnzTypography.sectionTitle(),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 8),
                        Text(
                          customReason ??
                              'You can view workspace modules, but adding, editing, or modifying records is locked until your Reporting Manager ($managerName) grants access in Access Control.',
                          style: BnzTypography.subtitle(),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 20),
                        BnzCtaButton(
                          label: 'Go Back',
                          width: double.infinity,
                          onPressed: () => Navigator.of(context).pop(),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
