import 'package:flutter/foundation.dart';
import '../../features/qr_onboarding/qr_onboarding_models.dart';
import '../../features/venue_planner/venue_seating_models.dart';
import '../models/bnz_models.dart';
import '../models/bnz_permissions.dart';
import '../services/api_service.dart';
import '../services/storage_service.dart';

/// Centralized persistent state store replacing the 1,675 Figma prototype state variables.
class BnzAppStore extends ChangeNotifier {
  BnzAppStore({
    StorageService? storage,
    BnzApiService? api,
  })  : _storage = storage ?? StorageService(),
        api = api ?? MockBnzApiService() {
    _seedDefaults();
  }

  final StorageService _storage;
  final BnzApiService api;

  // Auth & Workspace session
  WorkspaceRole activeWorkspace = WorkspaceRole.bnzAdmin;
  String activeUserId = 'tm_dilip';
  String activeUserName = 'Dilip';
  String activeAccountType = 'BNZ Member';
  String activeWorkspaceId = 'ws_bnz';
  String activeWorkspaceName = 'BNZ Luxury World';
  String? activeClientScopeName; // Non-null when logged in via Client Login
  String? activeClientId;
  String? activeVendorId;
  String currentGateNumber = 'Gate 1';
  bool notificationsEnabled = true;

  // Core collections
  List<ClientModel> clients = [];
  List<EventModel> events = [];
  List<TeamMemberModel> teamMembers = [];
  List<TaskModel> tasks = [];
  List<VendorModel> vendors = [];
  List<GuestModel> guests = [];
  List<String> guestCategories = ['VIP', 'General', 'Media'];
  List<String> taskCategories = ['Production', 'Music', 'Stage', 'Venue Setup'];
  List<CommunicationMessageModel> messages = [];
  List<VenuePlanModel> venues = [];
  List<VenueSeatingRecord> venueRecords = [];
  List<UpdateEntryModel> updates = [];
  List<String> activityHistory = [];
  List<QrInvitationRecord> qrInvitations = [];
  List<QrRegistrationAuditEntry> qrAuditLogs = [];
  List<GiftDistributionRecord> giftDistributions = [];
  int _tokenSeq = 100;

  // Draft client registration passed between Add Client -> Review -> Confirmation
  ClientModel? pendingClientDraft;

  Future<void> initialize() async {
    final saved = await _storage.loadState();
    if (saved != null) {
      try {
        _hydrateFromJson(saved);
        notifyListeners();
        return;
      } catch (_) {
        // Fallback to clean seed if schema changed
      }
    }
    _seedDefaults();
    notifyListeners();
  }

  Future<void> _persist() async {
    await _storage.saveState({
      'activeWorkspace': activeWorkspace.name,
      'activeUserId': activeUserId,
      'activeUserName': activeUserName,
      'activeAccountType': activeAccountType,
      'activeWorkspaceId': activeWorkspaceId,
      'activeWorkspaceName': activeWorkspaceName,
      'activeClientScopeName': activeClientScopeName,
      'activeClientId': activeClientId,
      'activeVendorId': activeVendorId,
      'currentGateNumber': currentGateNumber,
      'notificationsEnabled': notificationsEnabled,
      'clients': clients.map((e) => e.toJson()).toList(),
      'events': events.map((e) => e.toJson()).toList(),
      'teamMembers': teamMembers.map((e) => e.toJson()).toList(),
      'tasks': tasks.map((e) => e.toJson()).toList(),
      'vendors': vendors.map((e) => e.toJson()).toList(),
      'guests': guests.map((e) => e.toJson()).toList(),
      'guestCategories': guestCategories,
      'taskCategories': taskCategories,
      'messages': messages.map((e) => e.toJson()).toList(),
      'venues': venues.map((e) => e.toJson()).toList(),
      'venueRecords': venueRecords.map((e) => e.toJson()).toList(),
      'updates': updates.map((e) => e.toJson()).toList(),
      'activityHistory': activityHistory,
      'qrInvitations': qrInvitations.map((e) => e.toJson()).toList(),
      'qrAuditLogs': qrAuditLogs.map((e) => e.toJson()).toList(),
      'giftDistributions': giftDistributions.map((e) => e.toJson()).toList(),
    });
  }

  void _hydrateFromJson(Map<String, dynamic> j) {
    final roleName = j['activeWorkspace'] as String? ?? 'bnzAdmin';
    activeWorkspace = WorkspaceRole.values.firstWhere(
      (r) => r.name == roleName,
      orElse: () => WorkspaceRole.bnzAdmin,
    );
    activeUserId = j['activeUserId'] as String? ?? 'tm_dilip';
    activeUserName = j['activeUserName'] as String? ?? 'Dilip';
    activeAccountType = j['activeAccountType'] as String? ?? 'BNZ Member';
    activeWorkspaceId = j['activeWorkspaceId'] as String? ?? 'ws_bnz';
    activeWorkspaceName =
        j['activeWorkspaceName'] as String? ?? 'BNZ Luxury World';
    activeClientScopeName = j['activeClientScopeName'] as String?;
    activeClientId = j['activeClientId'] as String?;
    activeVendorId = j['activeVendorId'] as String?;
    currentGateNumber = j['currentGateNumber'] as String? ?? 'Gate 1';
    notificationsEnabled = j['notificationsEnabled'] as bool? ?? true;
    clients = (j['clients'] as List<dynamic>? ?? [])
        .map((e) => ClientModel.fromJson(e as Map<String, dynamic>))
        .toList();
    events = (j['events'] as List<dynamic>? ?? [])
        .map((e) => EventModel.fromJson(e as Map<String, dynamic>))
        .toList();
    teamMembers = (j['teamMembers'] as List<dynamic>? ?? [])
        .map((e) => TeamMemberModel.fromJson(e as Map<String, dynamic>))
        .toList();
    tasks = (j['tasks'] as List<dynamic>? ?? [])
        .map((e) => TaskModel.fromJson(e as Map<String, dynamic>))
        .toList();
    vendors = (j['vendors'] as List<dynamic>? ?? [])
        .map((e) => VendorModel.fromJson(e as Map<String, dynamic>))
        .toList();
    guests = (j['guests'] as List<dynamic>? ?? [])
        .map((e) => GuestModel.fromJson(e as Map<String, dynamic>))
        .toList();
    guestCategories = List<String>.from(
      j['guestCategories'] as List? ?? ['VIP', 'General', 'Media'],
    );
    taskCategories = List<String>.from(
      j['taskCategories'] as List? ?? ['Music', 'Stage', 'Venue Setup'],
    );
    messages = (j['messages'] as List<dynamic>? ?? [])
        .map((e) => CommunicationMessageModel.fromJson(e as Map<String, dynamic>))
        .toList();
    venues = (j['venues'] as List<dynamic>? ?? [])
        .map((e) => VenuePlanModel.fromJson(e as Map<String, dynamic>))
        .toList();
    venueRecords = (j['venueRecords'] as List<dynamic>? ?? [])
        .map((e) => VenueSeatingRecord.fromJson(e as Map<String, dynamic>))
        .toList();
    if (venueRecords.isEmpty) {
      venueRecords = [_buildDefaultVenueRecord()];
    }
    updates = (j['updates'] as List<dynamic>? ?? [])
        .map((e) => UpdateEntryModel.fromJson(e as Map<String, dynamic>))
        .toList();
    activityHistory = List<String>.from(j['activityHistory'] as List? ?? []);
    qrInvitations = (j['qrInvitations'] as List<dynamic>? ?? [])
        .map((e) => QrInvitationRecord.fromJson(e as Map<String, dynamic>))
        .toList();
    qrAuditLogs = (j['qrAuditLogs'] as List<dynamic>? ?? [])
        .map((e) => QrRegistrationAuditEntry.fromJson(e as Map<String, dynamic>))
        .toList();
    giftDistributions = (j['giftDistributions'] as List<dynamic>? ?? [])
        .map((e) => GiftDistributionRecord.fromJson(e as Map<String, dynamic>))
        .toList();
    if (!teamMembers.any((m) => m.id == 'tm_dilip')) {
      teamMembers.insert(0, _buildDefaultDilipMember());
    }
    if (qrInvitations.isEmpty) {
      qrInvitations = _buildDefaultQrInvitations();
    }
  }

  void _seedDefaults() {
    clients = [
      ClientModel(
        id: 'cl_abc',
        companyName: 'ABC Enterprises',
        initials: 'ABC',
        companyType: 'Pvt. Ltd.',
        addressLine1: '12 Park Road, Suite 4',
        addressLine2: 'Near City Mall',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
        location: 'Fort, Mumbai',
        mobile: '+91 98765 43210',
        email: 'contact@abcenterprises.in',
        gstNumber: '27ABCDE1234F1Z5',
        gumastaNumber: 'MH/SHOP/123456',
      ),
      ClientModel(
        id: 'cl_xyz',
        companyName: 'XYZ Industries',
        initials: 'XYZ',
        companyType: 'LLP',
        addressLine1: '45 Nariman Point',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400021',
        location: 'Nariman Point, Mumbai',
        mobile: '+91 98200 41023',
        email: 'contact@xyzindustries.in',
      ),
    ];

    events = [
      EventModel(
        id: 'ev_concert',
        name: 'International Band Music Concert',
        clientId: 'cl_abc',
        clientName: 'ABC Enterprises',
        eventType: 'Music',
        venueName: 'Mumbai Convention Centre',
        dateLabel: '16 Jan 2027',
        timeRange: '10:00 to 18:00',
        startDateTime: '16/01/2027, 10:00 AM',
        endDateTime: '16/01/2027, 06:00 PM',
        description:
            'A live international music concert featuring a full band and stage production.',
        status: 'Live',
        attendeeCountLabel: '5k+',
        coverPhoto: 'assets/images/event_banner_hall.png',
      ),
      EventModel(
        id: 'ev_summit',
        name: 'Leadership Summit',
        clientId: 'cl_bnz',
        clientName: 'BNZ',
        eventType: 'Corporate',
        venueName: 'Mumbai Convention Centre',
        dateLabel: '20 Nov 2026',
        timeRange: '09:00 to 17:00',
        startDateTime: '20/11/2026, 09:00 AM',
        endDateTime: '20/11/2026, 05:00 PM',
        description: 'Annual BNZ executive leadership summit and networking gala.',
        status: 'Completed',
        attendeeCountLabel: '5k+',
        coverPhoto: 'assets/images/event_banner_hall.png',
      ),
    ];

    teamMembers = [
      _buildDefaultDilipMember(),
      TeamMemberModel(
        id: 'tm_aarav',
        firstName: 'Aarav',
        lastName: 'Mehta',
        designation: 'Event Coordinator',
        email: 'aarav@example.com',
        mobile: '+91 98200 41021',
        teamScope: 'BNZ Team',
        accountType: 'BNZ Member',
        workspaceId: 'ws_bnz',
        workspaceName: 'BNZ Luxury World',
        employeeCode: 'BNZ-104',
        reportingManager: 'Dilip Mehta',
        reportingManagerId: 'tm_dilip',
        invitedByUserId: 'tm_dilip',
        systemAccessRole: 'Event Coordinator',
        photoAsset: 'assets/images/profile_avatar.png',
        assignedClients: ['ABC Enterprises'],
        assignedEvents: ['International Band Music Concert'],
        assignedTasks: ['Check stage setup'],
      ),
      TeamMemberModel(
        id: 'tm_priya',
        firstName: 'Priya',
        lastName: 'Shah',
        designation: 'Client Coordinator',
        email: 'priya.shah@example.com',
        mobile: '+91 98200 41022',
        teamScope: 'Client Team',
        accountType: 'Client Member',
        workspaceId: 'ws_cl_abc',
        workspaceName: 'ABC Enterprises',
        clientId: 'cl_abc',
        clientName: 'ABC Enterprises',
        employeeCode: 'ABC-102',
        reportingManager: 'ABC Enterprises Administrator',
        systemAccessRole: 'Client Workspace Lead',
        accessPermissions: UserAccessPermissions.clientAdmin(),
        assignedClients: ['ABC Enterprises'],
        assignedEvents: ['International Band Music Concert'],
        assignedTasks: ['Check stage setup'],
      ),
    ];

    qrInvitations = _buildDefaultQrInvitations();
    qrAuditLogs = [];
    giftDistributions = [];

    tasks = [
      TaskModel(
        id: 'tk_photo_op',
        name: 'Photo Op – Outdoor Area, West Wing',
        clientName: 'ABC Enterprises',
        eventName: 'International Band Music Concert',
        phase: 'Pre-Event',
        category: 'Production',
        startDateTime: '10/12/2026, 09:00',
        deadlineDateTime: '10/12/2026, 18:00',
        description:
            'Install outdoor photo op structural framework, branding panels, and directional lighting in the West Wing.',
        status: 'Not Started',
        assignedToMemberId: 'tm_aarav',
        assignedToMemberName: 'Aarav Mehta',
        assignedByMemberId: 'tm_dilip',
        assignedByMemberName: 'Dilip Mehta',
        supervisorName: 'Aarav Mehta',
        progressScore: 0,
        reviewerTeam: 'BNZ Team',
      ),
      TaskModel(
        id: 'tk_stage',
        name: 'Check stage setup',
        clientName: 'ABC Enterprises',
        eventName: 'International Band Music Concert',
        phase: 'Live',
        category: 'Stage',
        startDateTime: '16/01/2027, 12:00',
        deadlineDateTime: '16/01/2027, 17:00',
        description: 'Confirm stage access and verify the completed setup.',
        status: 'In Progress',
        assigneeVendor: 'Apex Event Services',
        assignedToMemberId: 'tm_aarav',
        assignedToMemberName: 'Aarav Mehta',
        assignedByMemberId: 'tm_dilip',
        assignedByMemberName: 'Dilip Mehta',
        supervisorName: 'Aarav Mehta',
        progressScore: 5,
        reviewerTeam: 'BNZ Team',
        updateHistory: [
          TaskUpdateLog(
            id: 'tlog_seed_1',
            summary: 'Structural framework completed',
            progressScore: 5,
            updatedById: 'tm_aarav',
            updatedByName: 'Aarav Mehta',
            timestampLabel: '10 Dec 2026 | 10:30 AM',
            timestampIso: '2026-12-10T10:30:00Z',
            mediaItems: [
              TaskMediaItem(
                id: 'tmed_seed_1',
                type: 'photo',
                fileName: 'stage_framework.png',
                description:
                    'Framework installed. Branding application pending.',
                assetPreview: 'assets/images/event_banner_hall.png',
                uploadedByName: 'Aarav Mehta',
                uploadedAtLabel: '10 Dec 2026 | 10:30 AM',
              ),
            ],
          ),
        ],
      ),
      TaskModel(
        id: 'tk_signage',
        name: 'Check guest signage',
        clientName: 'ABC Enterprises',
        eventName: 'International Band Music Concert',
        phase: 'Live',
        category: 'Venue Setup',
        startDateTime: '16/01/2027, 10:00',
        deadlineDateTime: '16/01/2027, 14:00',
        description: 'Verify entrance signage and directional standees.',
        status: 'Unassigned',
        assigneeVendor: null,
        supervisorName: null,
      ),
    ];

    vendors = [
      VendorModel(
        id: 'vn_apex',
        companyName: 'Apex Event Services',
        categoryType: 'Stage & Production',
        contactFirstName: 'Ravi',
        contactLastName: 'Kulkarni',
        mobile: '+91 98200 41025',
        email: 'ravi@apexexample.com',
        assignedTeamMember: 'Aarav Mehta',
        assignedTask: 'Check stage setup',
        taskReviewer: 'Aarav Mehta',
      ),
      VendorModel(
        id: 'vn_studio',
        companyName: 'Studio North Events',
        categoryType: 'AV & Lighting',
        contactFirstName: 'Neel',
        contactLastName: 'Shah',
        mobile: '+91 98200 42026',
        email: 'neel@studionorth.example',
        assignedTeamMember: 'Aarav Mehta',
        assignedTask: 'Unassigned',
        taskReviewer: 'Aarav Mehta',
      ),
    ];

    guests = [
      GuestModel(
        id: 'gs_1',
        firstName: 'Meera',
        lastName: 'Sharma',
        email: 'meera.sharma@example.com',
        mobile: '+91 98200 45010',
        clientName: 'ABC Enterprises',
        eventName: 'International Band Music Concert',
        category: 'VIP',
        seatTable: 'L1',
        seatNumber: 'Seat 2',
      ),
      GuestModel(
        id: 'gs_2',
        firstName: 'Rohan',
        lastName: 'Patel',
        email: 'rohan.patel@example.com',
        mobile: '+91 98200 45011',
        clientName: 'ABC Enterprises',
        eventName: 'International Band Music Concert',
        category: 'General',
        seatTable: 'R2',
        seatNumber: 'Seat 1',
      ),
      GuestModel(
        id: 'gs_3',
        firstName: 'Anika',
        lastName: 'Rao',
        email: 'anika.rao@example.com',
        mobile: '+91 98200 45012',
        clientName: 'ABC Enterprises',
        eventName: 'International Band Music Concert',
        category: 'VIP',
        seatTable: 'L2',
        seatNumber: 'Seat 5',
      ),
      GuestModel(
        id: 'gs_4',
        firstName: 'Rahul',
        lastName: 'Shah',
        email: 'rahul.shah@example.com',
        mobile: '+91 98200 45013',
        clientName: 'ABC Enterprises',
        eventName: 'International Band Music Concert',
        category: 'VIP',
        seatTable: 'L3',
        seatNumber: 'Seat 4',
        seatZone: 'Grand Ballroom · Left of centre aisle',
      ),
    ];

    messages = [
      CommunicationMessageModel(
        id: 'msg_1',
        clientName: 'ABC Enterprises',
        eventName: 'International Band Music Concert',
        title: 'Event invitation',
        channel: 'Email and WhatsApp',
        recipients: 'All guests',
        message: 'Delivery appears under Guest Profile.',
        scheduleDate: '16 Jan 2027',
        scheduleTime: '09:00 AM',
        status: 'Scheduled',
      ),
    ];

    venues = [
      VenuePlanModel(
        id: 'vn_plan_1',
        name: 'Grand Ballroom',
        eventName: 'International Band Music Concert',
        unit: 'ft',
        lengthFt: 120,
        widthFt: 80,
        ceilingHeightFt: 18,
      ),
    ];

    venueRecords = [_buildDefaultVenueRecord()];

    updates = [
      UpdateEntryModel(
        id: 'upd_1',
        type: 'Issue reported',
        taskId: 'tk_stage',
        taskName: 'Check stage setup',
        note: 'No notes yet',
        actorName: 'Aarav Mehta',
        statusLabel: 'Assigned',
        timestamp: '16 Jan 2027 · 12:15',
      ),
      UpdateEntryModel(
        id: 'upd_2',
        type: 'Photo submitted',
        taskId: 'tk_stage',
        taskName: 'Check stage setup',
        note: 'Evidence not submitted',
        actorName: 'Apex Event Services',
        statusLabel: 'Assigned',
        timestamp: '16 Jan 2027 · 12:30',
      ),
    ];

    activityHistory = [
      'Stage task assigned to Apex Event Services · BNZ Admin',
      'Event created: International Band Music Concert · BNZ Admin',
    ];
  }

  // ---- Workspace & Auth Mutations ----

  void setBnzAdminSession() {
    final dilip = teamMemberById('tm_dilip');
    activeWorkspace = WorkspaceRole.bnzAdmin;
    activeUserId = dilip?.id ?? 'tm_dilip';
    activeUserName = dilip?.firstName ?? 'Dilip';
    activeAccountType = 'BNZ Member';
    activeWorkspaceId = 'ws_bnz';
    activeWorkspaceName = 'BNZ Luxury World';
    activeClientScopeName = null;
    activeClientId = null;
    notifyListeners();
    _persist();
  }

  void setClientSession({
    String clientName = 'ABC Enterprises',
    String? clientId,
    String? userId,
    String? userName,
  }) {
    final matchingClient = clients.firstWhere(
      (c) => c.companyName == clientName || (clientId != null && c.id == clientId),
      orElse: () => clients.first,
    );
    activeWorkspace = WorkspaceRole.client;
    activeUserId = userId ?? 'tm_priya';
    activeUserName = userName ?? matchingClient.companyName;
    activeAccountType = 'Client Member';
    activeWorkspaceId = 'ws_${matchingClient.id}';
    activeWorkspaceName = matchingClient.companyName;
    activeClientScopeName = matchingClient.companyName;
    activeClientId = matchingClient.id;
    notifyListeners();
    _persist();
  }

  void setMemberSession(TeamMemberModel member) {
    final isClient = member.accountType == 'Client Member' ||
        member.teamScope == 'Client Team';
    activeWorkspace = isClient ? WorkspaceRole.client : WorkspaceRole.bnzAdmin;
    activeUserId = member.id;
    activeUserName = member.firstName;
    activeAccountType = member.accountType;
    activeWorkspaceId = member.workspaceId;
    activeWorkspaceName = member.workspaceName;
    activeClientScopeName = isClient ? member.workspaceName : null;
    activeClientId = isClient ? member.clientId : null;
    notifyListeners();
    _persist();
  }

  TeamMemberModel? teamMemberById(String? id) {
    if (id == null) return null;
    for (final m in teamMembers) {
      if (m.id == id) return m;
    }
    return null;
  }

  TeamMemberModel? get activeUser => teamMemberById(activeUserId);

  UserAccessPermissions get activePermissions =>
      activeUser?.accessPermissions ??
      (activeWorkspace == WorkspaceRole.bnzAdmin
          ? UserAccessPermissions.bnzAdminFull()
          : UserAccessPermissions.restrictedDefault());

  void setVendorSession(String vendorId) {
    activeWorkspace = WorkspaceRole.vendor;
    activeVendorId = vendorId;
    notifyListeners();
    _persist();
  }

  VendorModel get activeVendor {
    return vendors.firstWhere(
      (v) => v.id == activeVendorId,
      orElse: () => vendors.first,
    );
  }

  void setNotificationsEnabled(bool enabled) {
    if (notificationsEnabled == enabled) return;
    notificationsEnabled = enabled;
    notifyListeners();
    _persist();
  }

  /// Terminates the active workspace session cleanly on Logout.
  void signOut() {
    activeVendorId = null;
    activeClientScopeName = null;
    activeClientId = null;
    notifyListeners();
    _persist();
  }

  /// True ONLY for authorised Admin / Super Admin users.
  /// Ordinary team members can never modify Access Control or inherit manager privileges.
  bool get canManageAccessControl => activePermissions.isAdmin;

  /// Checks whether the active user holds an individual operational permission.
  bool canPerform(BnzActionPermission action) =>
      activePermissions.hasAction(action);

  /// Checks record-level authorisation for a client (independent of operational actions).
  bool isClientAuthorisedForActiveUser(String clientName) {
    if (activePermissions.isAdmin) return true;
    if (activeWorkspace == WorkspaceRole.client &&
        activeClientScopeName != null) {
      return clientName == activeClientScopeName;
    }
    final user = activeUser;
    if (user == null) return true;
    if (user.assignedClients.isNotEmpty) {
      return user.assignedClients.contains(clientName);
    }
    return true;
  }

  /// Checks record-level authorisation for an event (independent of operational actions).
  bool isEventAuthorisedForActiveUser(String eventName) {
    if (activePermissions.isAdmin) return true;
    if (activeWorkspace == WorkspaceRole.client &&
        activeClientScopeName != null) {
      final matching = events.where((e) => e.name == eventName).firstOrNull;
      return matching == null || matching.clientName == activeClientScopeName;
    }
    final user = activeUser;
    if (user == null) return true;
    if (user.assignedEvents.isNotEmpty) {
      return user.assignedEvents.contains(eventName);
    }
    if (user.assignedClients.isNotEmpty) {
      final matching = events.where((e) => e.name == eventName).firstOrNull;
      return matching == null ||
          user.assignedClients.contains(matching.clientName);
    }
    return true;
  }

  /// Combined check: operational permission AND record-level event authorisation.
  bool canPerformOnEvent(BnzActionPermission action, String eventName) =>
      canPerform(action) && isEventAuthorisedForActiveUser(eventName);

  /// Combined check: operational permission AND record-level client authorisation.
  bool canPerformOnClient(BnzActionPermission action, String clientName) =>
      canPerform(action) && isClientAuthorisedForActiveUser(clientName);

  List<ClientModel> get scopedClients {
    if (activePermissions.isAdmin) return clients;
    if (activeWorkspace == WorkspaceRole.client &&
        activeClientScopeName != null) {
      return clients
          .where((c) => c.companyName == activeClientScopeName)
          .toList();
    }
    final user = activeUser;
    if (user != null && user.assignedClients.isNotEmpty) {
      return clients
          .where((c) => user.assignedClients.contains(c.companyName))
          .toList();
    }
    return clients;
  }

  List<EventModel> get scopedEvents {
    if (activeWorkspace == WorkspaceRole.client &&
        activeClientScopeName != null) {
      return events
          .where((e) => e.clientName == activeClientScopeName)
          .toList();
    }
    if (activePermissions.isAdmin) return events;
    final user = activeUser;
    if (user != null) {
      if (user.assignedEvents.isNotEmpty) {
        return events
            .where((e) => user.assignedEvents.contains(e.name))
            .toList();
      }
      if (user.assignedClients.isNotEmpty) {
        return events
            .where((e) => user.assignedClients.contains(e.clientName))
            .toList();
      }
    }
    return events;
  }

  List<TaskModel> get scopedTasks {
    if (activePermissions.isAdmin) return tasks;
    return tasks
        .where((t) => isEventAuthorisedForActiveUser(t.eventName))
        .toList();
  }

  List<GuestModel> get scopedGuests {
    if (activePermissions.isAdmin) return guests;
    return guests
        .where((g) => isEventAuthorisedForActiveUser(g.eventName))
        .toList();
  }

  List<VenueSeatingRecord> get scopedVenueRecords {
    if (activePermissions.isAdmin) return venueRecords;
    return venueRecords
        .where((v) => isEventAuthorisedForActiveUser(v.eventName))
        .toList();
  }

  void deleteTask(String taskId) {
    final task = tasks.where((t) => t.id == taskId).firstOrNull;
    if (task == null) return;
    if (!canPerformOnEvent(BnzActionPermission.deleteTask, task.eventName)) {
      return;
    }
    tasks.removeWhere((t) => t.id == taskId);
    activityHistory.insert(0, 'Task deleted: ${task.name}');
    notifyListeners();
    _persist();
  }

  void deleteVenueRecord(String venueId) {
    final rec = venueRecords.where((v) => v.id == venueId).firstOrNull;
    if (rec == null) return;
    if (!canPerformOnEvent(BnzActionPermission.deleteVenue, rec.eventName)) {
      return;
    }
    venueRecords.removeWhere((v) => v.id == venueId);
    activityHistory.insert(0, 'Venue deleted: ${rec.name}');
    notifyListeners();
    _persist();
  }

  // ---- Client CRUD ----

  void addClient(ClientModel client) {
    clients.insert(0, client);
    activityHistory.insert(0, 'Client registered: ${client.companyName}');
    notifyListeners();
    _persist();
  }

  void updateClient(ClientModel updated) {
    final idx = clients.indexWhere((c) => c.id == updated.id);
    if (idx != -1) {
      clients[idx] = updated;
      notifyListeners();
      _persist();
    }
  }

  // ---- Event CRUD ----

  void addEvent(EventModel event) {
    events.insert(0, event);
    activityHistory.insert(0, 'Event created: ${event.name}');
    notifyListeners();
    _persist();
  }

  void updateEvent(EventModel updated) {
    final idx = events.indexWhere((e) => e.id == updated.id);
    if (idx != -1) {
      events[idx] = updated;
      notifyListeners();
      _persist();
    }
  }

  // ---- Team CRUD ----

  void addTeamMember(TeamMemberModel member) {
    teamMembers.insert(0, member);
    activityHistory.insert(0, 'Team member added: ${member.fullName}');
    notifyListeners();
    _persist();
  }

  void updateTeamMember(TeamMemberModel updated) {
    final idx = teamMembers.indexWhere((m) => m.id == updated.id);
    if (idx != -1) {
      teamMembers[idx] = updated;
      notifyListeners();
      _persist();
    }
  }

  // ---- Task CRUD & Workflow ----

  void addTaskCategory(String name) {
    if (name.trim().isNotEmpty && !taskCategories.contains(name.trim())) {
      taskCategories.add(name.trim());
      notifyListeners();
      _persist();
    }
  }

  String formatTimestampNow() {
    final now = DateTime.now();
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    final dd = now.day.toString().padLeft(2, '0');
    final mon = months[now.month - 1];
    final yyyy = now.year;
    final hour12 = now.hour == 0
        ? 12
        : (now.hour > 12 ? now.hour - 12 : now.hour);
    final hh = hour12.toString().padLeft(2, '0');
    final mm = now.minute.toString().padLeft(2, '0');
    final amPm = now.hour >= 12 ? 'PM' : 'AM';
    return '$dd $mon $yyyy | $hh:$mm $amPm';
  }

  bool isActiveUserTaskAssignee(TaskModel task) {
    final u = activeUser;
    if (u == null) return false;
    if (task.assignedToMemberId != null && task.assignedToMemberId == u.id) {
      return true;
    }
    if (task.assignedToMemberName != null &&
        task.assignedToMemberName!.toLowerCase() == u.fullName.toLowerCase()) {
      return true;
    }
    if (task.supervisorName != null &&
        task.supervisorName!.toLowerCase() == u.fullName.toLowerCase()) {
      return true;
    }
    return false;
  }

  bool isActiveUserTaskManager(TaskModel task) {
    if (activePermissions.isAdmin) return true;
    final u = activeUser;
    if (u == null) return false;
    if (task.assignedByMemberId != null && task.assignedByMemberId == u.id) {
      return true;
    }
    final assignee = teamMemberById(task.assignedToMemberId);
    if (assignee != null && assignee.reportingManagerId == u.id) {
      return true;
    }
    return false;
  }

  bool canUpdateAssignedTask(TaskModel task) =>
      isActiveUserTaskAssignee(task) ||
      canPerformOnEvent(BnzActionPermission.updateTaskProgress, task.eventName);

  bool canCompleteAssignedTask(TaskModel task) =>
      isActiveUserTaskAssignee(task) ||
      canPerformOnEvent(BnzActionPermission.completeTask, task.eventName);

  List<TaskModel> get myAssignedTasks =>
      tasks.where(isActiveUserTaskAssignee).toList();

  void addTask(TaskModel task) {
    tasks.insert(0, task);
    if (task.assignedToMemberId != null) {
      final member = teamMemberById(task.assignedToMemberId);
      if (member != null && !member.assignedTasks.contains(task.name)) {
        member.assignedTasks.add(task.name);
      }
      updates.insert(
        0,
        UpdateEntryModel(
          id: 'upd_${DateTime.now().millisecondsSinceEpoch}_asgn',
          type: 'Task assigned',
          taskId: task.id,
          taskName: task.name,
          note:
              'Assigned to ${task.assignedToMemberName ?? member?.fullName ?? 'Team Member'} under ${task.normalizedPhaseLabel} / ${task.category}.',
          actorName: task.assignedByMemberName ?? activeUserName,
          statusLabel: task.status,
          timestamp: formatTimestampNow(),
          recipientMemberId: task.assignedToMemberId,
        ),
      );
    }
    activityHistory.insert(0, 'Task created: ${task.name}');
    notifyListeners();
    _persist();
  }

  /// Records a progress update (0..10), multiple photos/videos with individual
  /// descriptions, and auto-captured timestamp + updater name.
  /// Post-completion updates are appended chronologically without altering
  /// the original completion date and time.
  ({bool ok, String? error}) addTaskExecutionUpdate({
    required String taskId,
    required int progressScore,
    required String description,
    required List<TaskMediaItem> mediaItems,
  }) {
    final task = tasks.where((t) => t.id == taskId).firstOrNull;
    if (task == null) {
      return (ok: false, error: 'Task not found.');
    }
    if (!canUpdateAssignedTask(task)) {
      return (
        ok: false,
        error: 'Only the assigned team member or authorised manager can add updates.',
      );
    }

    final clamped = progressScore.clamp(0, 10);
    final nowIso = DateTime.now().toUtc().toIso8601String();
    final nowLabel = formatTimestampNow();
    final actor = activeUser;
    final actorName = actor?.fullName ?? activeUserName;
    final isPost = task.isCompleted;

    final stampedMedia = mediaItems
        .map(
          (m) => TaskMediaItem(
            id: m.id,
            type: m.type,
            fileName: m.fileName,
            description: m.description.trim(),
            bytes: m.bytes,
            assetPreview: m.assetPreview,
            uploadedByName: actorName,
            uploadedAtLabel: nowLabel,
          ),
        )
        .toList();

    final summaryText = description.trim().isNotEmpty
        ? description.trim()
        : (stampedMedia.isNotEmpty
            ? 'Uploaded ${stampedMedia.length} media attachment(s)'
            : 'Progress updated to $clamped/10');

    final entry = TaskUpdateLog(
      id: 'tlog_${DateTime.now().millisecondsSinceEpoch}_${task.updateHistory.length + 1}',
      summary: summaryText,
      progressScore: isPost ? task.progressScore : clamped,
      updatedById: activeUserId,
      updatedByName: actorName,
      timestampLabel: nowLabel,
      timestampIso: nowIso,
      isPostCompletion: isPost,
      mediaItems: stampedMedia,
    );

    task.updateHistory.add(entry);
    if (!isPost) {
      task.progressScore = clamped;
      task.status = clamped == 0 ? 'Not Started' : 'In Progress';
    }
    if (stampedMedia.isNotEmpty) {
      task.evidencePhoto = stampedMedia.last.fileName;
    }

    // Notify assigning manager and reporting manager (deduplicated)
    final recipients = <String>{};
    if ((task.assignedByMemberId ?? '').isNotEmpty &&
        task.assignedByMemberId != activeUserId) {
      recipients.add(task.assignedByMemberId!);
    }
    final assignee = teamMemberById(task.assignedToMemberId);
    if ((assignee?.reportingManagerId ?? '').isNotEmpty &&
        assignee!.reportingManagerId != activeUserId) {
      recipients.add(assignee.reportingManagerId!);
    }
    for (final rid in recipients) {
      updates.insert(
        0,
        UpdateEntryModel(
          id: 'upd_${DateTime.now().millisecondsSinceEpoch}_$rid',
          type: isPost ? 'Post-completion update' : 'Task update',
          taskId: task.id,
          taskName: task.name,
          note:
              '$summaryText${stampedMedia.isNotEmpty ? ' · ${stampedMedia.length} media file(s)' : ''}',
          actorName: actorName,
          statusLabel: isPost ? 'Completed' : '${task.progressScore}/10',
          timestamp: nowLabel,
          recipientMemberId: rid,
        ),
      );
    }

    activityHistory.insert(
      0,
      '${isPost ? "Post-completion update" : "Progress ${task.progressScore}/10"} on ${task.name} by $actorName',
    );
    notifyListeners();
    _persist();
    return (ok: true, error: null);
  }

  /// Marks a task as Completed by the assigned team member (or authorised manager),
  /// recording the immutable original completion timestamp and notifying both
  /// the assigning manager and the team member's reporting manager.
  ({bool ok, String? error}) markTaskCompleted({
    required String taskId,
    String? note,
  }) {
    final task = tasks.where((t) => t.id == taskId).firstOrNull;
    if (task == null) {
      return (ok: false, error: 'Task not found.');
    }
    if (!canCompleteAssignedTask(task)) {
      return (
        ok: false,
        error: 'Only the assigned team member or authorised manager can complete this task.',
      );
    }
    if (task.isCompleted) {
      return (ok: true, error: null);
    }

    final nowIso = DateTime.now().toUtc().toIso8601String();
    final nowLabel = formatTimestampNow();
    final actorName = activeUser?.fullName ?? activeUserName;

    task.status = 'Completed';
    task.progressScore = 10;
    task.completedAtLabel ??= nowLabel;
    task.completedAtIso ??= nowIso;
    task.completedByName ??= actorName;

    task.updateHistory.add(
      TaskUpdateLog(
        id: 'tlog_${DateTime.now().millisecondsSinceEpoch}_done',
        summary: (note != null && note.trim().isNotEmpty)
            ? note.trim()
            : 'Task marked as Completed',
        progressScore: 10,
        updatedById: activeUserId,
        updatedByName: actorName,
        timestampLabel: nowLabel,
        timestampIso: nowIso,
        isCompletionEvent: true,
      ),
    );

    // Notify BOTH the assigning manager AND the reporting manager (deduplicated)
    final recipients = <String>{};
    if ((task.assignedByMemberId ?? '').isNotEmpty) {
      recipients.add(task.assignedByMemberId!);
    }
    final assignee = teamMemberById(task.assignedToMemberId);
    if ((assignee?.reportingManagerId ?? '').isNotEmpty) {
      recipients.add(assignee!.reportingManagerId!);
    }
    if (recipients.isEmpty) {
      recipients.add('tm_dilip');
    }

    for (final rid in recipients) {
      updates.insert(
        0,
        UpdateEntryModel(
          id: 'upd_${DateTime.now().millisecondsSinceEpoch}_done_$rid',
          type: 'Task completed',
          taskId: task.id,
          taskName: task.name,
          note:
              '$actorName marked "${task.name}" as Completed on $nowLabel.',
          actorName: actorName,
          statusLabel: 'Completed',
          timestamp: nowLabel,
          recipientMemberId: rid,
        ),
      );
    }

    activityHistory.insert(
      0,
      'Task completed: ${task.name} by $actorName on $nowLabel',
    );
    notifyListeners();
    _persist();
    return (ok: true, error: null);
  }

  void updateTask(TaskModel updated, {String? updateType, String? updateNote}) {
    final idx = tasks.indexWhere((t) => t.id == updated.id);
    if (idx != -1) {
      tasks[idx] = updated;
      if (updateType != null) {
        updates.insert(
          0,
          UpdateEntryModel(
            id: 'upd_${DateTime.now().millisecondsSinceEpoch}',
            type: updateType,
            taskId: updated.id,
            taskName: updated.name,
            note: updateNote ?? updated.status,
            actorName: updated.assigneeVendor ?? updated.supervisorName ?? 'BNZ Admin',
            statusLabel: updated.status,
            timestamp: 'Just now',
          ),
        );
        activityHistory.insert(0, '$updateType on ${updated.name}');
      }
      notifyListeners();
      _persist();
    }
  }

  // ---- Vendor CRUD ----

  // ---- Independent Gift Distribution (QR Scanner Journey 02) ----

  GiftDistributionRecord? giftDistributionForGuest({
    required String guestId,
    required String eventId,
  }) {
    for (final rec in giftDistributions) {
      if (rec.guestId == guestId && rec.eventId == eventId) {
        return rec;
      }
    }
    return null;
  }

  GiftDistributionRecord? giftDistributionByGiftId(String giftId) {
    final normalized = giftId.trim().toUpperCase();
    for (final rec in giftDistributions) {
      if (rec.giftId.trim().toUpperCase() == normalized) {
        return rec;
      }
    }
    return null;
  }

  /// Resolves a guest from the SAME registration QR payload used by Guest Entry.
  /// Validates against the selected event and NEVER mutates `guest.checkedIn`.
  ({GuestModel? guest, String? error}) resolveGuestFromRegistrationQr({
    required String rawPayload,
    required String eventId,
  }) {
    final trimmed = rawPayload.trim();
    if (trimmed.isEmpty) {
      return (guest: null, error: 'Empty QR code. Please scan a valid Guest Registration QR.');
    }
    if (trimmed.toUpperCase().startsWith('BNZONE://GIFT/') ||
        trimmed.toUpperCase().startsWith('GIFT-')) {
      return (
        guest: null,
        error: 'This is a physical Gift QR. Please scan the Guest Registration QR first.',
      );
    }

    final ev = events.where((e) => e.id == eventId).firstOrNull;
    if (ev == null) {
      return (guest: null, error: 'Selected event not found.');
    }

    String lookupKey = trimmed;
    if (trimmed.toLowerCase().startsWith('bnzone://guest/')) {
      lookupKey = trimmed.substring('bnzone://guest/'.length).trim();
    } else if (trimmed.toLowerCase().startsWith('guest:')) {
      lookupKey = trimmed.substring('guest:'.length).trim();
    }

    final lookupLower = lookupKey.toLowerCase();
    final digits = lookupKey.replaceAll(RegExp(r'\D'), '');

    final matched = guests.where((g) {
      if (g.id.toLowerCase() == lookupLower) return true;
      if (g.fullName.toLowerCase() == lookupLower) return true;
      if (digits.length >= 10 &&
          g.mobile.replaceAll(RegExp(r'\D'), '').endsWith(digits.substring(digits.length - 10))) {
        return true;
      }
      return false;
    }).firstOrNull;

    if (matched == null) {
      return (
        guest: null,
        error: 'Guest Registration QR not recognised for this workspace.',
      );
    }

    final wrongEvent =
        matched.eventName.trim().toLowerCase() != ev.name.trim().toLowerCase();
    final wrongClient = matched.clientName.trim().isNotEmpty &&
        matched.clientName.trim().toLowerCase() !=
            ev.clientName.trim().toLowerCase();
    if (wrongEvent || wrongClient) {
      return (
        guest: null,
        error:
            '${matched.fullName} is not registered for "${ev.name}" (${ev.clientName}).',
      );
    }

    return (guest: matched, error: null);
  }

  /// Searches guests strictly scoped to the selected Client AND Event
  /// by Guest ID, Guest Name, or Mobile Number.
  List<GuestModel> searchEventGuestsForGift({
    required String query,
    required String clientName,
    required String eventName,
  }) {
    final q = query.trim().toLowerCase();
    if (q.isEmpty) return const [];
    final qDigits = q.replaceAll(RegExp(r'\D'), '');
    final targetClient = clientName.trim().toLowerCase();
    final targetEvent = eventName.trim().toLowerCase();

    return guests.where((g) {
      final matchesEvent = g.eventName.trim().toLowerCase() == targetEvent;
      final matchesClient = g.clientName.trim().isEmpty ||
          g.clientName.trim().toLowerCase() == targetClient;
      if (!matchesEvent || !matchesClient) return false;

      if (g.id.toLowerCase().contains(q)) return true;
      if (g.fullName.toLowerCase().contains(q)) return true;
      if (qDigits.isNotEmpty &&
          g.mobile.replaceAll(RegExp(r'\D'), '').contains(qDigits)) {
        return true;
      }
      return false;
    }).toList();
  }

  /// Validates a physical Gift QR code against the selected event and checks
  /// that the Gift ID has not already been assigned to another guest.
  ({bool valid, String? giftId, String? error}) validateGiftQrPayload({
    required String rawPayload,
    required String eventId,
  }) {
    final trimmed = rawPayload.trim();
    if (trimmed.isEmpty) {
      return (valid: false, giftId: null, error: 'Invalid gift QR code.');
    }
    if (trimmed.toLowerCase().startsWith('bnzone://guest/') ||
        trimmed.toLowerCase().startsWith('bnzone://invite/')) {
      return (
        valid: false,
        giftId: null,
        error: 'Invalid gift QR: this is a guest/invitation QR, not a physical gift QR.',
      );
    }

    String extractedGiftId = '';
    if (trimmed.toLowerCase().startsWith('bnzone://gift/')) {
      final rest = trimmed.substring('bnzone://gift/'.length).trim();
      final parts = rest.split('/').where((p) => p.isNotEmpty).toList();
      if (parts.length == 2) {
        final qrEventId = parts[0];
        if (qrEventId.toLowerCase() != eventId.toLowerCase()) {
          return (
            valid: false,
            giftId: null,
            error: 'This gift QR belongs to a different event ($qrEventId).',
          );
        }
        extractedGiftId = parts[1].toUpperCase();
      } else if (parts.length == 1) {
        extractedGiftId = parts[0].toUpperCase();
      }
    } else if (RegExp(r'^GIFT-[A-Za-z0-9\-_]{2,}$', caseSensitive: false)
        .hasMatch(trimmed)) {
      extractedGiftId = trimmed.toUpperCase();
    }

    if (extractedGiftId.isEmpty ||
        !RegExp(r'^[A-Z0-9][A-Z0-9\-_]{2,}$').hasMatch(extractedGiftId)) {
      return (
        valid: false,
        giftId: null,
        error: 'Invalid gift QR format. Expected a valid physical Gift QR (e.g. GIFT-2027-001).',
      );
    }

    final existingGift = giftDistributionByGiftId(extractedGiftId);
    if (existingGift != null) {
      return (
        valid: false,
        giftId: extractedGiftId,
        error:
            'Gift ID $extractedGiftId has already been assigned to ${existingGift.guestName}.',
      );
    }

    return (valid: true, giftId: extractedGiftId, error: null);
  }

  /// Maps a physical Gift ID against Guest ID & Event ID, recording timestamp
  /// and operator without modifying the guest's Event Entry (`checkedIn`) status.
  ({bool ok, GiftDistributionRecord? record, String? error})
      distributeGiftToGuest({
    required String guestId,
    required String eventId,
    required String rawGiftQr,
    bool allowAuthorizedDuplicate = false,
  }) {
    final ev = events.where((e) => e.id == eventId).firstOrNull;
    if (ev == null) {
      return (ok: false, record: null, error: 'Selected event not found.');
    }
    if (!canPerformOnEvent(BnzActionPermission.qrGiftDistribution, ev.name)) {
      return (
        ok: false,
        record: null,
        error: 'You do not have Gift Distribution permission for ${ev.name}.',
      );
    }

    final guest = guests.where((g) => g.id == guestId).firstOrNull;
    if (guest == null) {
      return (ok: false, record: null, error: 'Guest not found.');
    }
    if (guest.eventName.trim().toLowerCase() != ev.name.trim().toLowerCase()) {
      return (
        ok: false,
        record: null,
        error: '${guest.fullName} does not belong to ${ev.name}.',
      );
    }

    final existingForGuest = giftDistributionForGuest(
      guestId: guest.id,
      eventId: ev.id,
    );
    if (existingForGuest != null &&
        !(allowAuthorizedDuplicate && activePermissions.isAdmin)) {
      return (
        ok: false,
        record: existingForGuest,
        error:
            'Gift already distributed to ${guest.fullName} (Gift ID: ${existingForGuest.giftId}).',
      );
    }

    final giftCheck = validateGiftQrPayload(
      rawPayload: rawGiftQr,
      eventId: ev.id,
    );
    if (!giftCheck.valid || giftCheck.giftId == null) {
      return (
        ok: false,
        record: null,
        error: giftCheck.error ?? 'Invalid gift QR code.',
      );
    }

    final nowIso = DateTime.now().toUtc().toIso8601String();
    final nowLabel = formatTimestampNow();
    final actorName = activeUser?.fullName ?? activeUserName;

    final rec = GiftDistributionRecord(
      id: 'gd_${DateTime.now().millisecondsSinceEpoch}_${giftDistributions.length + 1}',
      giftId: giftCheck.giftId!,
      guestId: guest.id,
      guestName: guest.fullName,
      eventId: ev.id,
      eventName: ev.name,
      clientName: ev.clientName,
      distributedById: activeUserId,
      distributedByName: actorName,
      distributedAtLabel: nowLabel,
      distributedAtIso: nowIso,
      overrideAuthorized: existingForGuest != null && allowAuthorizedDuplicate,
    );

    giftDistributions.insert(0, rec);
    activityHistory.insert(
      0,
      'Gift ${rec.giftId} distributed to ${guest.fullName} (${ev.name}) by $actorName',
    );
    notifyListeners();
    _persist();
    return (ok: true, record: rec, error: null);
  }

  void addVendor(VendorModel vendor) {
    vendors.add(vendor);
    activityHistory.insert(0, 'Vendor added: ${vendor.companyName}');
    notifyListeners();
    _persist();
  }

  void updateVendor(VendorModel updated) {
    final idx = vendors.indexWhere((v) => v.id == updated.id);
    if (idx != -1) {
      vendors[idx] = updated;
      notifyListeners();
      _persist();
    }
  }

  // ---- Guest CRUD & QR Check-in ----

  void addGuestCategory(String category) {
    final clean = category.trim();
    if (clean.isNotEmpty && !guestCategories.contains(clean)) {
      guestCategories.add(clean);
      notifyListeners();
      _persist();
    }
  }

  void addGuest(GuestModel guest) {
    guests.add(guest);
    notifyListeners();
    _persist();
  }

  void updateGuest(GuestModel updated) {
    final idx = guests.indexWhere((g) => g.id == updated.id);
    if (idx != -1) {
      guests[idx] = updated;
      notifyListeners();
      _persist();
    }
  }

  void moveGuestsToCategory(Set<String> guestIds, String targetCategory) {
    for (final g in guests) {
      if (guestIds.contains(g.id)) {
        g.category = targetCategory;
      }
    }
    notifyListeners();
    _persist();
  }

  void deleteGuests(Set<String> guestIds) {
    guests.removeWhere((g) => guestIds.contains(g.id));
    notifyListeners();
    _persist();
  }

  void markGuestEntered(String guestId, String gate) {
    final idx = guests.indexWhere((g) => g.id == guestId);
    if (idx != -1) {
      guests[idx].checkedIn = true;
      guests[idx].gateNumber = gate;
      activityHistory.insert(
        0,
        '${guests[idx].fullName} entered at $gate (${guests[idx].seatTable} · ${guests[idx].seatNumber})',
      );
      notifyListeners();
      _persist();
    }
  }

  // ---- Communication ----

  void addMessage(CommunicationMessageModel msg) {
    messages.insert(0, msg);
    if (msg.registrationEndDate.trim().isNotEmpty) {
      for (final ev in events) {
        if (ev.name == msg.eventName) {
          ev.registrationEndDate = msg.registrationEndDate.trim();
          ev.registrationInviteSent = true;
        }
      }
    }
    notifyListeners();
    _persist();
  }

  /// Prototype helper: toggles the demo "Registration Ended" preview state on
  /// an event so Allocation can be previewed in both locked (greyed) & open modes.
  void setEventRegistrationOverride(String eventId, bool unlocked) {
    for (final ev in events) {
      if (ev.id == eventId) {
        ev.registrationClosedOverride = unlocked;
        break;
      }
    }
    notifyListeners();
    _persist();
  }

  /// Returns guests who have completed/confirmed registration for [event].
  List<GuestModel> registeredGuestsForEvent(EventModel event) {
    final all = guestsForEvent(event);
    final registered = all
        .where((g) => g.rsvpStatus.toLowerCase() != 'declined')
        .toList();
    return registered.isNotEmpty ? registered : all;
  }

  // ---- Venue Planner (Legacy + New 9-Screen Venue & Seating Module) ----

  VenueSeatingRecord _buildDefaultVenueRecord() {
    final rec = VenueSeatingRecord(
      id: 'vn_rec_ballroom',
      eventId: 'ev_concert',
      eventName: 'International Band Music Concert',
      clientName: 'ABC Enterprises',
      name: 'Grand Ballroom',
      orientation: VenueOrientation.portrait,
      unit: VenueUnit.feet,
      widthFt: 80,
      lengthFt: 120,
      heightFt: 18,
      stageClearanceFt: VenuePhysicalConfig.provisional.defaultStageClearanceFt,
      seatingConfig: SeatingConfigModel(
        sofa2Qty: 2,
        sofa3Qty: 2,
        sofasPerRow: 4,
        table4Qty: 2,
        table6Qty: 4,
        table8Qty: 2,
        theatreChairQty: 30,
        theatreChairsPerRow: 10,
      ),
    );
    rec.toggleInfrastructure('stage');
    rec.toggleInfrastructure('entry');
    rec.toggleInfrastructure('exit');
    rec.generateLayoutFromConfig(preserveAllocations: false);
    rec.allocateSeat(
      seatId: 'T1 R1 C1',
      guestId: 'gs_1',
      guestName: 'Meera Sharma',
    );
    rec.allocateSeat(
      seatId: 'S2 R1 01#1',
      guestId: 'gs_4',
      guestName: 'Rahul Shah',
    );
    return rec;
  }

  List<VenueSeatingRecord> venuesForEvent(String eventId) {
    return venueRecords.where((v) => v.eventId == eventId).toList();
  }

  VenueSeatingRecord? venueRecordById(String venueId) {
    for (final v in venueRecords) {
      if (v.id == venueId) return v;
    }
    return null;
  }

  EventModel eventByIdOrFirst(String? eventId) {
    if (eventId != null) {
      for (final e in events) {
        if (e.id == eventId) return e;
      }
    }
    return events.first;
  }

  List<GuestModel> guestsForEvent(EventModel ev) {
    final list = guests.where((g) => g.eventName == ev.name).toList();
    return list.isNotEmpty ? list : guests;
  }

  void saveVenueRecord(VenueSeatingRecord record) {
    final idx = venueRecords.indexWhere((v) => v.id == record.id);
    if (idx != -1) {
      venueRecords[idx] = record;
    } else {
      venueRecords.insert(0, record);
    }
    activityHistory.insert(0, 'Venue saved: ${record.name} (${record.eventName})');
    notifyListeners();
    _persist();
  }

  String? publishVenueRecord(
    String venueId, {
    GuestFacingDetailLevel? detailLevel,
  }) {
    final rec = venueRecordById(venueId);
    if (rec == null) return 'Venue not found.';
    if (!canPerformOnEvent(
      BnzActionPermission.publishSeating,
      rec.eventName,
    )) {
      return 'You do not have permission to publish seating plans for this event.';
    }
    final err = rec.publishPlan(
      publishedBy: activeUserName,
      detailLevel: detailLevel,
    );
    if (err != null) return err;

    final snap = rec.publishedSnapshot!;
    for (final g in guests) {
      if (g.eventName != rec.eventName) continue;
      final seat = snap.findSeatForGuest(g.id);
      if (seat != null) {
        if (seat.tableNumber != null) {
          g.seatTable = 'T${seat.tableNumber.toString().padLeft(2, '0')}';
          g.seatNumber = 'Chair ${seat.chairNumber.toString().padLeft(2, '0')}';
        } else if (seat.sofaNumber != null) {
          g.seatTable =
              'Sofa Row ${(seat.rowNumber ?? 1).toString().padLeft(2, '0')}';
          g.seatNumber = 'Seat ${seat.chairNumber.toString().padLeft(2, '0')}';
        } else {
          g.seatTable =
              'Row ${(seat.rowNumber ?? 1).toString().padLeft(2, '0')}';
          g.seatNumber = 'Chair ${seat.chairNumber.toString().padLeft(2, '0')}';
        }
        g.seatZone =
            '${rec.name} · ${seat.guestFacingDescription(level: snap.guestFacingLevel, venueName: rec.name)}';
      }
    }

    activityHistory.insert(
      0,
      'Published seating plan v${snap.version}: ${rec.name} (${snap.allocatedCount}/${snap.totalCapacity} allocated)',
    );
    notifyListeners();
    _persist();
    return null;
  }

  /// Returns published seating information for a guest strictly from
  /// [PublishedSeatingSnapshot] (never from unpublished draft edits).
  ({VenueSeatingRecord venue, SeatPositionModel seat, String guestFacingLabel})?
      publishedSeatingForGuest(String guestId, {String? eventName}) {
    for (final v in venueRecords) {
      if (eventName != null && v.eventName != eventName) continue;
      final snap = v.publishedSnapshot;
      if (snap == null) continue;
      final seat = snap.findSeatForGuest(guestId);
      if (seat != null) {
        return (
          venue: v,
          seat: seat,
          guestFacingLabel: seat.guestFacingDescription(
            level: snap.guestFacingLevel,
            venueName: v.name,
          ),
        );
      }
    }
    return null;
  }

  void saveVenuePlan(VenuePlanModel plan) {
    final idx = venues.indexWhere((v) => v.id == plan.id);
    if (idx != -1) {
      venues[idx] = plan;
    } else {
      venues.insert(0, plan);
    }
    activityHistory.insert(0, 'Venue plan saved: ${plan.name}');
    notifyListeners();
    _persist();
  }

  // ---- QR-Based Registration, Hierarchy Mapping & Workspace Auth ----

  TeamMemberModel _buildDefaultDilipMember() => TeamMemberModel(
        id: 'tm_dilip',
        firstName: 'Dilip',
        lastName: 'Mehta',
        designation: 'Managing Director',
        email: 'dilip@bnzluxuryworld.com',
        mobile: '+91 98765 43210',
        teamScope: 'BNZ Team',
        accountType: 'BNZ Member',
        workspaceId: 'ws_bnz',
        workspaceName: 'BNZ Luxury World',
        employeeCode: 'BNZ-001',
        reportingManager: 'Founder',
        systemAccessRole: 'BNZ Admin',
        photoAsset: 'assets/images/profile_avatar.png',
        canInviteMembers: true,
        accessPermissions: UserAccessPermissions.bnzAdminFull(),
        assignedClients: ['ABC Enterprises', 'XYZ Industries'],
        assignedEvents: ['International Band Music Concert', 'Leadership Summit'],
        assignedTasks: ['Check stage setup'],
      );

  List<QrInvitationRecord> _buildDefaultQrInvitations() {
    const created = '2026-12-01T10:00:00.000Z';
    return [
      QrInvitationRecord(
        tokenId: 'BNZINV-DILIP-001',
        inviterUserId: 'tm_dilip',
        inviterName: 'Dilip',
        inviterAccountType: 'BNZ Member',
        workspaceId: 'ws_bnz',
        workspaceName: 'BNZ Luxury World',
        workspaceType: 'BNZ',
        clientId: null,
        reportingManagerId: 'tm_dilip',
        status: QrInvitationStatus.active,
        createdAtIso: created,
      ),
      QrInvitationRecord(
        tokenId: 'BNZINV-AARAV-002',
        inviterUserId: 'tm_aarav',
        inviterName: 'Aarav Mehta',
        inviterAccountType: 'BNZ Member',
        workspaceId: 'ws_bnz',
        workspaceName: 'BNZ Luxury World',
        workspaceType: 'BNZ',
        clientId: null,
        reportingManagerId: 'tm_aarav',
        status: QrInvitationStatus.active,
        createdAtIso: created,
      ),
      QrInvitationRecord(
        tokenId: 'BNZINV-PRIYA-003',
        inviterUserId: 'tm_priya',
        inviterName: 'Priya Shah',
        inviterAccountType: 'Client Member',
        workspaceId: 'ws_cl_abc',
        workspaceName: 'ABC Enterprises',
        workspaceType: 'Client',
        clientId: 'cl_abc',
        reportingManagerId: 'tm_priya',
        status: QrInvitationStatus.active,
        createdAtIso: created,
      ),
      QrInvitationRecord(
        tokenId: 'BNZINV-REVOKED-000',
        inviterUserId: 'tm_dilip',
        inviterName: 'Dilip',
        inviterAccountType: 'BNZ Member',
        workspaceId: 'ws_bnz',
        workspaceName: 'BNZ Luxury World',
        workspaceType: 'BNZ',
        clientId: null,
        reportingManagerId: 'tm_dilip',
        status: QrInvitationStatus.revoked,
        createdAtIso: created,
      ),
    ];
  }

  String _last10Digits(String raw) {
    final digits = raw.replaceAll(RegExp(r'[^0-9]'), '');
    return digits.length >= 10 ? digits.substring(digits.length - 10) : digits;
  }

  TeamMemberModel? findMemberByMobile(String rawMobile) {
    final target = _last10Digits(rawMobile);
    if (target.length < 10) return null;
    for (final m in teamMembers) {
      if (_last10Digits(m.mobile) == target) return m;
    }
    return null;
  }

  TeamMemberModel? findMemberByEmail(String rawEmail) {
    final target = rawEmail.trim().toLowerCase();
    if (target.isEmpty) return null;
    for (final m in teamMembers) {
      if (m.email.trim().toLowerCase() == target) return m;
    }
    return null;
  }

  /// Returns active reporting managers strictly scoped to the target workspace,
  /// excluding the member themselves and any candidate that would create a cycle.
  List<TeamMemberModel> eligibleManagersFor({
    required String teamScope,
    String? clientName,
    String? workspaceId,
    String? excludeMemberId,
  }) {
    final isClientScope = teamScope == 'Client Team';
    return teamMembers.where((m) {
      if (m.status != 'Active') return false;
      if (excludeMemberId != null && m.id == excludeMemberId) return false;
      final candidateIsClient =
          m.accountType == 'Client Member' || m.teamScope == 'Client Team';
      if (candidateIsClient != isClientScope) return false;
      if (isClientScope) {
        if (workspaceId != null && workspaceId.isNotEmpty) {
          if (m.workspaceId != workspaceId) return false;
        } else if (clientName != null && clientName.isNotEmpty) {
          if (m.workspaceName != clientName && m.clientName != clientName) {
            return false;
          }
        }
      }
      if (excludeMemberId != null &&
          wouldCreateReportingCycle(excludeMemberId, m.id)) {
        return false;
      }
      return true;
    }).toList();
  }

  /// Unified workspace login lookup: strictly enforces BNZ vs Client workspace
  /// isolation with no legacy bypass allowing cross-workspace login.
  Future<({OtpRequestResult otp, TeamMemberModel? member, String? error})>
      requestWorkspaceLoginOtp({
    required String mobileNumber,
    required bool isClientLogin,
  }) async {
    final member = findMemberByMobile(mobileNumber);
    if (member != null) {
      if (member.status != 'Active' || !member.mobileVerified) {
        return (
          otp: const OtpRequestResult(registered: false, maskedNumber: ''),
          member: member,
          error: 'Account is inactive or pending verification.',
        );
      }
      final memberIsClient = member.accountType == 'Client Member' ||
          member.teamScope == 'Client Team';
      if (memberIsClient != isClientLogin) {
        return (
          otp: const OtpRequestResult(registered: false, maskedNumber: ''),
          member: member,
          error: memberIsClient
              ? 'This number belongs to a Client Workspace (${member.workspaceName}). Please use Client Login.'
              : 'This number belongs to a Partner Workspace (${member.workspaceName}). Please use Partner Login.',
        );
      }
      final last10 = _last10Digits(mobileNumber);
      final last5 = last10.substring(last10.length - 5);
      return (
        otp: OtpRequestResult(
          registered: true,
          maskedNumber: '+91 ••••• $last5',
          demoOtp: '482913',
        ),
        member: member,
        error: null,
      );
    }

    final fallback = await api.requestOtp(
      mobileNumber: mobileNumber,
      isClientLogin: isClientLogin,
    );
    return (
      otp: fallback,
      member: null,
      error: fallback.registered
          ? null
          : 'Invalid Number. Enter your register mobile number.',
    );
  }

  /// Server-validated QR invitation lookup & eligibility check.
  QrVerificationResult verifyInvitationQr(String rawPayloadOrToken) {
    final tokenId = QrInvitationRecord.extractToken(rawPayloadOrToken);
    if (tokenId.isEmpty) {
      return const QrVerificationResult(
        valid: false,
        error: 'Invalid QR code. No invitation token detected.',
      );
    }

    final idx = qrInvitations.indexWhere(
      (i) => i.tokenId.toLowerCase() == tokenId.toLowerCase(),
    );
    if (idx == -1) {
      _recordAudit(
        action: 'qr_scan_rejected',
        tokenId: tokenId,
        actorUserId: 'anonymous',
        workspaceName: 'Unknown',
        summary: 'Rejected unrecognised invitation QR token.',
      );
      return const QrVerificationResult(
        valid: false,
        error: 'Invalid or unrecognised invitation QR code.',
      );
    }

    final inv = qrInvitations[idx];
    if (inv.status == QrInvitationStatus.revoked) {
      _recordAudit(
        action: 'qr_scan_rejected',
        tokenId: inv.tokenId,
        actorUserId: inv.inviterUserId,
        workspaceName: inv.workspaceName,
        summary: 'Rejected revoked QR invitation from ${inv.inviterName}.',
      );
      return const QrVerificationResult(
        valid: false,
        error: 'This invitation QR code has been revoked and is no longer valid.',
      );
    }
    if (inv.isExpired) {
      inv.status = QrInvitationStatus.expired;
      _recordAudit(
        action: 'qr_scan_rejected',
        tokenId: inv.tokenId,
        actorUserId: inv.inviterUserId,
        workspaceName: inv.workspaceName,
        summary: 'Rejected expired QR invitation from ${inv.inviterName}.',
      );
      return const QrVerificationResult(
        valid: false,
        error: 'This invitation QR code has expired. Request a new QR from your manager.',
      );
    }

    final inviter = teamMemberById(inv.inviterUserId);
    if (inviter == null ||
        inviter.status != 'Active' ||
        !inviter.canInviteMembers ||
        !inviter.accessPermissions.canInvite) {
      return const QrVerificationResult(
        valid: false,
        error: 'Inviting member is currently inactive or not authorised to invite.',
      );
    }

    if (inv.workspaceType == 'Client' &&
        inv.clientId != null &&
        !clients.any((c) => c.id == inv.clientId)) {
      return const QrVerificationResult(
        valid: false,
        error: 'Associated client workspace could not be found.',
      );
    }

    _recordAudit(
      action: 'qr_verified',
      tokenId: inv.tokenId,
      actorUserId: inv.inviterUserId,
      workspaceName: inv.workspaceName,
      summary: 'Verified invitation QR from ${inv.inviterName} (${inv.workspaceName}).',
    );
    return QrVerificationResult(valid: true, invitation: inv);
  }

  /// Returns active personal invitation QR for an eligible user, creating one if absent.
  QrInvitationRecord? personalInvitationForUser(String userId) {
    final active = qrInvitations.where(
      (i) => i.inviterUserId == userId && i.status == QrInvitationStatus.active,
    );
    if (active.isNotEmpty) return active.first;
    final any = qrInvitations.where((i) => i.inviterUserId == userId);
    if (any.isNotEmpty) return any.first;
    return ensurePersonalInvitation(userId);
  }

  QrInvitationRecord? ensurePersonalInvitation(String userId) {
    final user = teamMemberById(userId);
    if (user == null ||
        user.status != 'Active' ||
        !user.canInviteMembers ||
        !user.accessPermissions.canInvite) {
      return null;
    }
    final existing = qrInvitations
        .where((i) =>
            i.inviterUserId == userId && i.status == QrInvitationStatus.active)
        .firstOrNull;
    if (existing != null) return existing;

    _tokenSeq++;
    final cleanPrefix = user.firstName
        .toUpperCase()
        .replaceAll(RegExp(r'[^A-Z0-9]'), '');
    final tag = cleanPrefix.isEmpty
        ? 'USR'
        : cleanPrefix.substring(0, cleanPrefix.length > 5 ? 5 : cleanPrefix.length);
    final tokenId = 'BNZINV-$tag-$_tokenSeq';
    final isClient =
        user.accountType == 'Client Member' || user.teamScope == 'Client Team';
    final inv = QrInvitationRecord(
      tokenId: tokenId,
      inviterUserId: user.id,
      inviterName: user.fullName,
      inviterAccountType: isClient ? 'Client Member' : 'BNZ Member',
      workspaceId: user.workspaceId,
      workspaceName: user.workspaceName,
      workspaceType: isClient ? 'Client' : 'BNZ',
      clientId: isClient ? user.clientId : null,
      reportingManagerId: user.id,
      status: QrInvitationStatus.active,
      createdAtIso: DateTime.now().toUtc().toIso8601String(),
    );
    qrInvitations.insert(0, inv);
    notifyListeners();
    _persist();
    return inv;
  }

  void revokePersonalInvitation(String userId) {
    for (final inv in qrInvitations) {
      if (inv.inviterUserId == userId &&
          inv.status == QrInvitationStatus.active) {
        inv.status = QrInvitationStatus.revoked;
        _recordAudit(
          action: 'qr_revoked',
          tokenId: inv.tokenId,
          actorUserId: userId,
          workspaceName: inv.workspaceName,
          summary: 'Revoked personal invitation QR (${inv.tokenId}).',
        );
      }
    }
    notifyListeners();
    _persist();
  }

  QrInvitationRecord? regeneratePersonalInvitation(String userId) {
    revokePersonalInvitation(userId);
    final fresh = ensurePersonalInvitation(userId);
    if (fresh != null) {
      _recordAudit(
        action: 'qr_regenerated',
        tokenId: fresh.tokenId,
        actorUserId: userId,
        workspaceName: fresh.workspaceName,
        summary: 'Regenerated personal invitation QR (${fresh.tokenId}).',
      );
      notifyListeners();
      _persist();
    }
    return fresh;
  }

  /// Validates Screen 03 registration fields, duplicate accounts, and workspace rules.
  ({bool ok, String? error, TeamMemberModel? existingAccount, bool crossWorkspace})
      validateQrRegistrationDraft(PendingQrRegistration draft) {
    final ver = verifyInvitationQr(draft.invitation.tokenId);
    if (!ver.valid) {
      return (
        ok: false,
        error: ver.error ?? 'Invitation is no longer valid.',
        existingAccount: null,
        crossWorkspace: false,
      );
    }

    if (draft.firstName.trim().isEmpty) {
      return (
        ok: false,
        error: 'First Name is required.',
        existingAccount: null,
        crossWorkspace: false,
      );
    }
    if (draft.lastName.trim().isEmpty) {
      return (
        ok: false,
        error: 'Last Name is required.',
        existingAccount: null,
        crossWorkspace: false,
      );
    }
    if (draft.mobileDigits.length != 10) {
      return (
        ok: false,
        error: 'Please enter a valid 10-digit mobile number.',
        existingAccount: null,
        crossWorkspace: false,
      );
    }
    final emailOk = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
        .hasMatch(draft.email.trim());
    if (!emailOk) {
      return (
        ok: false,
        error: 'Please enter a valid Email ID.',
        existingAccount: null,
        crossWorkspace: false,
      );
    }

    final byMobile = findMemberByMobile(draft.mobileDigits);
    final byEmail = findMemberByEmail(draft.email);
    final existing = byMobile ?? byEmail;
    if (existing != null) {
      final sameWorkspace = existing.workspaceId == draft.invitation.workspaceId;
      return (
        ok: false,
        error: sameWorkspace
            ? 'An account with this ${byMobile != null ? "mobile number" : "email"} already exists in ${existing.workspaceName}. Verify your existing account to sign in without creating a duplicate profile.'
            : 'This ${byMobile != null ? "mobile number" : "email"} is already registered under ${existing.workspaceName}. Unauthorised cross-workspace reassignment is blocked.',
        existingAccount: existing,
        crossWorkspace: !sameWorkspace,
      );
    }

    return (ok: true, error: null, existingAccount: null, crossWorkspace: false);
  }

  /// Prevents circular reporting hierarchy (A -> B -> A).
  bool wouldCreateReportingCycle(String memberId, String candidateManagerId) {
    if (memberId == candidateManagerId) return true;
    final visited = <String>{memberId};
    String? cur = candidateManagerId;
    while (cur != null && cur.isNotEmpty) {
      if (visited.contains(cur)) return true;
      visited.add(cur);
      cur = teamMemberById(cur)?.reportingManagerId;
    }
    return false;
  }

  /// Completes QR registration ONLY AFTER mobile OTP verification succeeds.
  ({TeamMemberModel? member, String? error}) completeQrRegistrationAfterOtp(
    PendingQrRegistration draft,
  ) {
    final ver = verifyInvitationQr(draft.invitation.tokenId);
    if (!ver.valid || ver.invitation == null) {
      return (member: null, error: ver.error ?? 'Invalid invitation.');
    }
    final inv = ver.invitation!;

    if (draft.existingUserId != null) {
      final existing = teamMemberById(draft.existingUserId);
      if (existing == null) {
        return (member: null, error: 'Existing account not found.');
      }
      if (existing.workspaceId != inv.workspaceId) {
        return (
          member: null,
          error:
              'Unauthorised cross-workspace access blocked. Account belongs to ${existing.workspaceName}.',
        );
      }
      setMemberSession(existing);
      _recordAudit(
        action: 'existing_account_verified',
        tokenId: inv.tokenId,
        actorUserId: existing.id,
        workspaceName: existing.workspaceName,
        summary:
            'Verified existing user ${existing.fullName} without duplicating account or changing reporting manager.',
      );
      return (member: existing, error: null);
    }

    if (findMemberByMobile(draft.mobileDigits) != null ||
        findMemberByEmail(draft.email) != null) {
      return (
        member: null,
        error: 'Duplicate account detected. Please verify your existing account.',
      );
    }

    final isClient = inv.workspaceType == 'Client';
    final newId = 'tm_${DateTime.now().millisecondsSinceEpoch}_${teamMembers.length + 1}';

    if (wouldCreateReportingCycle(newId, inv.reportingManagerId)) {
      return (member: null, error: 'Invalid circular reporting relationship.');
    }

    final manager = teamMemberById(inv.reportingManagerId);
    final managerName = manager?.fullName ?? inv.inviterName;

    String capitalizeName(String raw) {
      final t = raw.trim();
      if (t.isEmpty) return '';
      return '${t[0].toUpperCase()}${t.substring(1)}';
    }

    final member = TeamMemberModel(
      id: newId,
      firstName: capitalizeName(draft.firstName),
      lastName: capitalizeName(draft.lastName),
      designation: isClient ? 'Client Team Member' : 'BNZ Team Member',
      email: draft.email.trim(),
      mobile: draft.formattedMobile,
      teamScope: isClient ? 'Client Team' : 'BNZ Team',
      clientName: isClient ? inv.workspaceName : null,
      status: 'Active',
      mobileVerified: true,
      maritalStatus: draft.maritalStatus,
      dateOfBirth: draft.dateOfBirth,
      dateOfAnniversary:
          draft.maritalStatus == 'Married' ? draft.dateOfAnniversary : '',
      photoBytes: draft.photoBytes,
      accountType: isClient ? 'Client Member' : 'BNZ Member',
      workspaceId: inv.workspaceId,
      workspaceName: inv.workspaceName,
      clientId: isClient ? inv.clientId : null,
      invitedByUserId: inv.inviterUserId,
      reportingManager: managerName,
      reportingManagerId: inv.reportingManagerId,
      invitationTokenRef: inv.tokenId,
      registeredAtIso: DateTime.now().toUtc().toIso8601String(),
      systemAccessRole: 'View Only (Pending Approval)',
      eventPermissions: 'View Only · Pending Manager Approval',
      canInviteMembers: true,
      accessPermissions: UserAccessPermissions.restrictedDefault(),
    );

    teamMembers.add(member);
    inv.usageCount++;
    ensurePersonalInvitation(member.id);
    setMemberSession(member);

    // Notify the Reporting Manager (QR inviter) in Updates so they can review
    // and grant module permissions in Access Control.
    final now = DateTime.now();
    final hh = now.hour.toString().padLeft(2, '0');
    final mm = now.minute.toString().padLeft(2, '0');
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    final ts = '${now.day} ${months[now.month - 1]} ${now.year} · $hh:$mm';
    updates.insert(
      0,
      UpdateEntryModel(
        id: 'upd_acc_${now.millisecondsSinceEpoch}',
        type: 'Access Request',
        taskId: '',
        taskName: '${member.fullName} joined via your QR',
        note:
            '${member.fullName} (${member.mobile}) created a ${member.accountType} account under your reporting. Grant module access in Access Control.',
        actorName: member.fullName,
        statusLabel: 'Pending Access',
        timestamp: ts,
        recipientMemberId: inv.reportingManagerId,
        targetMemberId: member.id,
      ),
    );

    activityHistory.insert(
      0,
      'QR registration completed: ${member.fullName} joined ${member.workspaceName} under $managerName',
    );
    _recordAudit(
      action: 'qr_registration_completed',
      tokenId: inv.tokenId,
      actorUserId: member.id,
      workspaceName: member.workspaceName,
      summary:
          '${member.fullName} registered as ${member.accountType} in ${member.workspaceName} reporting to $managerName.',
    );

    notifyListeners();
    _persist();
    return (member: member, error: null);
  }

  /// Returns direct reports under a manager in the unified hierarchy.
  List<TeamMemberModel> directReportsOf(String managerId) => teamMembers
      .where((m) => m.reportingManagerId == managerId)
      .toList();

  /// True when the currently signed-in member only has View-Only permissions
  /// (cannot create, edit, or delete until their Reporting Manager grants access).
  bool get isActiveUserViewOnly {
    final u = activeUser;
    if (u == null) return false;
    return u.accessPermissions.isViewOnly;
  }

  /// Saves individual granular operational permissions for a BNZ Team Member.
  /// Strictly enforced to Admin / Super Admin only (ordinary members cannot
  /// modify their own permissions, grant permissions, or touch Client Team).
  ({bool ok, String? error}) saveMemberActionPermissions(
    String memberId,
    Set<BnzActionPermission> actions,
  ) {
    if (!canManageAccessControl) {
      return (
        ok: false,
        error: 'Only Admin or Super Admin can modify Access Control permissions.',
      );
    }
    final member = teamMemberById(memberId);
    if (member == null) {
      return (ok: false, error: 'Team member not found.');
    }
    if (member.teamScope != 'BNZ Team') {
      return (
        ok: false,
        error: 'Client Team permissions are managed separately in Client Dashboard.',
      );
    }
    if (member.accessPermissions.isAdmin) {
      return (
        ok: false,
        error: 'Super Admin / BNZ Admin permissions cannot be downgraded here.',
      );
    }

    final nextPerms = UserAccessPermissions.fromGrantedActions(actions);
    member.accessPermissions = nextPerms;
    member.systemAccessRole = nextPerms.roleLabel;
    member.eventPermissions = nextPerms.isViewOnly
        ? 'View Only · Pending Manager Approval'
        : '${nextPerms.enabledCategoryCount}/14 Operational Permissions';

    for (final u in updates) {
      if (u.isAccessRequest && u.targetMemberId == memberId) {
        u.statusLabel = nextPerms.isViewOnly ? 'Pending Access' : 'Access Granted';
      }
    }

    activityHistory.insert(
      0,
      nextPerms.isViewOnly
          ? 'Access set to View Only for ${member.fullName} by $activeUserName'
          : 'Updated permissions for ${member.fullName} (${nextPerms.enabledCategoryCount}/14 categories) by $activeUserName',
    );
    _recordAudit(
      action: 'access_permissions_updated',
      tokenId: member.invitationTokenRef ?? 'MANUAL',
      actorUserId: activeUserId,
      workspaceName: member.workspaceName,
      summary:
          '$activeUserName updated ${member.fullName} operational permissions (${actions.length} actions across ${nextPerms.enabledCategoryCount}/14 categories).',
    );
    notifyListeners();
    _persist();
    return (ok: true, error: null);
  }

  /// Grants workspace module edit/create access to a direct report from Access Control
  /// and resolves any pending Access Request notification in Updates.
  void grantMemberAccess(String memberId, {UserAccessPermissions? permissions}) {
    if (!canManageAccessControl) return;
    final member = teamMemberById(memberId);
    if (member == null) return;
    final nextPerms = permissions ?? UserAccessPermissions.standardMember();
    member.accessPermissions = nextPerms;
    member.systemAccessRole = nextPerms.roleLabel;
    member.eventPermissions = nextPerms.isViewOnly
        ? 'View Only · Pending Manager Approval'
        : '${nextPerms.enabledCategoryCount}/14 Operational Permissions';
    for (final u in updates) {
      if (u.isAccessRequest && u.targetMemberId == memberId) {
        u.statusLabel = 'Access Granted';
      }
    }
    activityHistory.insert(
      0,
      'Access granted to ${member.fullName} (${nextPerms.roleLabel}) by $activeUserName',
    );
    notifyListeners();
    _persist();
  }

  /// Reverts a member back to View-Only (Pending Approval) access.
  void revokeMemberAccess(String memberId) {
    if (!canManageAccessControl) return;
    final member = teamMemberById(memberId);
    if (member == null) return;
    final restricted = UserAccessPermissions.restrictedDefault();
    member.accessPermissions = restricted;
    member.systemAccessRole = restricted.roleLabel;
    member.eventPermissions = 'View Only · Pending Manager Approval';
    for (final u in updates) {
      if (u.isAccessRequest && u.targetMemberId == memberId) {
        u.statusLabel = 'Pending Access';
      }
    }
    activityHistory.insert(
      0,
      'Access set to View Only for ${member.fullName} by $activeUserName',
    );
    notifyListeners();
    _persist();
  }

  /// Returns Updates visible to the active user, ensuring Access Request
  /// notifications are surfaced directly to the Reporting Manager (inviter)
  /// whose QR was scanned (or workspace admins).
  List<UpdateEntryModel> get visibleUpdatesForActiveUser {
    final active = activeUser;
    final isAdmin = active?.accessPermissions.isAdmin ?? false;
    return updates.where((u) {
      if ((u.recipientMemberId ?? '').isEmpty) return true;
      if (active == null) return true;
      return u.recipientMemberId == active.id || isAdmin;
    }).toList();
  }

  void _recordAudit({
    required String action,
    required String tokenId,
    required String actorUserId,
    required String workspaceName,
    required String summary,
  }) {
    qrAuditLogs.insert(
      0,
      QrRegistrationAuditEntry(
        id: 'aud_${DateTime.now().millisecondsSinceEpoch}_${qrAuditLogs.length}',
        action: action,
        tokenId: tokenId,
        actorUserId: actorUserId,
        workspaceName: workspaceName,
        summary: summary,
        timestampIso: DateTime.now().toUtc().toIso8601String(),
      ),
    );
  }
}
