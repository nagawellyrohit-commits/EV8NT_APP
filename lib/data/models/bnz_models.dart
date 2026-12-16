/// Domain models for the BNZ ONE application.
/// All models support JSON serialization for persistent local state and API-ready integration.

import 'dart:convert';
import 'dart:typed_data';
import '../../features/qr_onboarding/qr_onboarding_models.dart';

enum WorkspaceRole { bnzAdmin, client, vendor }

class ClientPersonKyc {
  ClientPersonKyc({
    required this.firstName,
    required this.lastName,
    this.mobile = '',
    this.email = '',
    this.gender = 'Not selected',
    this.maritalStatus = 'Not selected',
    this.dateOfBirth = '',
    this.dateOfAnniversary = '',
    this.panNumber = '',
    this.panDocument = '',
    this.dinNumber = '',
  });

  String firstName;
  String lastName;
  String mobile;
  String email;
  String gender;
  String maritalStatus;
  String dateOfBirth;
  String dateOfAnniversary;
  String panNumber;
  String panDocument;
  String dinNumber;

  String get fullName => '$firstName $lastName'.trim();

  Map<String, dynamic> toJson() => {
        'firstName': firstName,
        'lastName': lastName,
        'mobile': mobile,
        'email': email,
        'gender': gender,
        'maritalStatus': maritalStatus,
        'dateOfBirth': dateOfBirth,
        'dateOfAnniversary': dateOfAnniversary,
        'panNumber': panNumber,
        'panDocument': panDocument,
        'dinNumber': dinNumber,
      };

  factory ClientPersonKyc.fromJson(Map<String, dynamic> j) => ClientPersonKyc(
        firstName: j['firstName'] as String? ?? '',
        lastName: j['lastName'] as String? ?? '',
        mobile: j['mobile'] as String? ?? '',
        email: j['email'] as String? ?? '',
        gender: j['gender'] as String? ?? 'Not selected',
        maritalStatus: j['maritalStatus'] as String? ?? 'Not selected',
        dateOfBirth: j['dateOfBirth'] as String? ?? '',
        dateOfAnniversary: j['dateOfAnniversary'] as String? ?? '',
        panNumber: j['panNumber'] as String? ?? '',
        panDocument: j['panDocument'] as String? ?? '',
        dinNumber: j['dinNumber'] as String? ?? '',
      );
}

class ClientModel {
  ClientModel({
    required this.id,
    required this.companyName,
    required this.initials,
    required this.companyType,
    this.brandLogoFile = '',
    this.addressLine1 = '',
    this.addressLine2 = '',
    this.country = 'India',
    this.state = 'Maharashtra',
    this.city = 'Mumbai',
    this.pincode = '400001',
    this.location = '',
    this.mobile = '',
    this.additionalMobile = '',
    this.email = '',
    this.additionalEmail = '',
    this.firmPanNumber = '',
    this.firmPanDoc = '',
    this.gstNumber = '',
    this.gstDoc = '',
    this.gumastaNumber = '',
    this.gumastaDoc = '',
    this.cinNumber = '',
    this.incorporationDoc = '',
    this.aoaMoaDoc = '',
    List<ClientPersonKyc>? people,
  }) : people = people ?? [];

  final String id;
  String companyName;
  String initials;
  String companyType; // Proprietor | Partnership | Pvt. Ltd. | LLP
  String brandLogoFile;
  String addressLine1;
  String addressLine2;
  String country;
  String state;
  String city;
  String pincode;
  String location;
  String mobile;
  String additionalMobile;
  String email;
  String additionalEmail;
  String firmPanNumber;
  String firmPanDoc;
  String gstNumber;
  String gstDoc;
  String gumastaNumber;
  String gumastaDoc;
  String cinNumber;
  String incorporationDoc;
  String aoaMoaDoc;
  List<ClientPersonKyc> people;

  Map<String, dynamic> toJson() => {
        'id': id,
        'companyName': companyName,
        'initials': initials,
        'companyType': companyType,
        'brandLogoFile': brandLogoFile,
        'addressLine1': addressLine1,
        'addressLine2': addressLine2,
        'country': country,
        'state': state,
        'city': city,
        'pincode': pincode,
        'location': location,
        'mobile': mobile,
        'additionalMobile': additionalMobile,
        'email': email,
        'additionalEmail': additionalEmail,
        'firmPanNumber': firmPanNumber,
        'firmPanDoc': firmPanDoc,
        'gstNumber': gstNumber,
        'gstDoc': gstDoc,
        'gumastaNumber': gumastaNumber,
        'gumastaDoc': gumastaDoc,
        'cinNumber': cinNumber,
        'incorporationDoc': incorporationDoc,
        'aoaMoaDoc': aoaMoaDoc,
        'people': people.map((p) => p.toJson()).toList(),
      };

  factory ClientModel.fromJson(Map<String, dynamic> j) => ClientModel(
        id: j['id'] as String,
        companyName: j['companyName'] as String? ?? '',
        initials: j['initials'] as String? ?? 'CL',
        companyType: j['companyType'] as String? ?? 'Proprietor',
        brandLogoFile: j['brandLogoFile'] as String? ?? '',
        addressLine1: j['addressLine1'] as String? ?? '',
        addressLine2: j['addressLine2'] as String? ?? '',
        country: j['country'] as String? ?? 'India',
        state: j['state'] as String? ?? 'Maharashtra',
        city: j['city'] as String? ?? 'Mumbai',
        pincode: j['pincode'] as String? ?? '',
        location: j['location'] as String? ?? '',
        mobile: j['mobile'] as String? ?? '',
        additionalMobile: j['additionalMobile'] as String? ?? '',
        email: j['email'] as String? ?? '',
        additionalEmail: j['additionalEmail'] as String? ?? '',
        firmPanNumber: j['firmPanNumber'] as String? ?? '',
        firmPanDoc: j['firmPanDoc'] as String? ?? '',
        gstNumber: j['gstNumber'] as String? ?? '',
        gstDoc: j['gstDoc'] as String? ?? '',
        gumastaNumber: j['gumastaNumber'] as String? ?? '',
        gumastaDoc: j['gumastaDoc'] as String? ?? '',
        cinNumber: j['cinNumber'] as String? ?? '',
        incorporationDoc: j['incorporationDoc'] as String? ?? '',
        aoaMoaDoc: j['aoaMoaDoc'] as String? ?? '',
        people: (j['people'] as List<dynamic>? ?? [])
            .map((e) => ClientPersonKyc.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class EventModel {
  EventModel({
    required this.id,
    required this.name,
    required this.clientId,
    required this.clientName,
    required this.eventType,
    required this.venueName,
    required this.dateLabel,
    required this.timeRange,
    required this.startDateTime,
    required this.endDateTime,
    required this.description,
    this.status = 'Live', // Live | Completed | Deleted
    this.attendeeCountLabel = '5k+',
    this.coverPhoto = 'assets/images/event_banner_hall.png',
    this.comingCount = 1,
    this.notComingCount = 1,
    this.awaitingCount = 1,
    this.registrationEndDate = '',
    this.registrationInviteSent = false,
    this.registrationClosedOverride = false,
  });

  final String id;
  String name;
  String clientId;
  String clientName;
  String eventType;
  String venueName;
  String dateLabel;
  String timeRange;
  String startDateTime;
  String endDateTime;
  String description;
  String status;
  String attendeeCountLabel;
  String coverPhoto;
  int comingCount;
  int notComingCount;
  int awaitingCount;
  String registrationEndDate; // DD/MM/YYYY set when sending Registration Communication
  bool registrationInviteSent;
  bool registrationClosedOverride; // Demo/prototype toggle to preview unlocked Allocation

  /// Returns true once the registration end date (set via Communication) has
  /// passed, or when the prototype preview override is enabled.
  bool get isRegistrationClosed {
    if (registrationClosedOverride) return true;
    if (!registrationInviteSent || registrationEndDate.trim().isEmpty) {
      return false;
    }
    final parsed = _parseSimpleDate(registrationEndDate.trim());
    if (parsed == null) return false;
    final endOfDay = DateTime(parsed.year, parsed.month, parsed.day, 23, 59, 59);
    return DateTime.now().isAfter(endOfDay);
  }

  static DateTime? _parseSimpleDate(String raw) {
    final datePart = raw.split(',').first.trim();
    final slash = datePart.split('/');
    if (slash.length == 3) {
      final d = int.tryParse(slash[0].trim());
      final m = int.tryParse(slash[1].trim());
      final y = int.tryParse(slash[2].trim());
      if (d != null && m != null && y != null && y >= 1900) {
        return DateTime(y, m, d);
      }
    }
    return DateTime.tryParse(datePart);
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'clientId': clientId,
        'clientName': clientName,
        'eventType': eventType,
        'venueName': venueName,
        'dateLabel': dateLabel,
        'timeRange': timeRange,
        'startDateTime': startDateTime,
        'endDateTime': endDateTime,
        'description': description,
        'status': status,
        'attendeeCountLabel': attendeeCountLabel,
        'coverPhoto': coverPhoto,
        'comingCount': comingCount,
        'notComingCount': notComingCount,
        'awaitingCount': awaitingCount,
        'registrationEndDate': registrationEndDate,
        'registrationInviteSent': registrationInviteSent,
        'registrationClosedOverride': registrationClosedOverride,
      };

  factory EventModel.fromJson(Map<String, dynamic> j) => EventModel(
        id: j['id'] as String,
        name: j['name'] as String? ?? '',
        clientId: j['clientId'] as String? ?? '',
        clientName: j['clientName'] as String? ?? '',
        eventType: j['eventType'] as String? ?? 'Music',
        venueName: j['venueName'] as String? ?? 'Mumbai Convention Centre',
        dateLabel: j['dateLabel'] as String? ?? '16 Jan 2027',
        timeRange: j['timeRange'] as String? ?? '10:00 to 18:00',
        startDateTime: j['startDateTime'] as String? ?? '',
        endDateTime: j['endDateTime'] as String? ?? '',
        description: j['description'] as String? ?? '',
        status: j['status'] as String? ?? 'Live',
        attendeeCountLabel: j['attendeeCountLabel'] as String? ?? '5k+',
        coverPhoto: j['coverPhoto'] as String? ??
            'assets/images/event_banner_hall.png',
        comingCount: j['comingCount'] as int? ?? 1,
        notComingCount: j['notComingCount'] as int? ?? 1,
        awaitingCount: j['awaitingCount'] as int? ?? 1,
        registrationEndDate: j['registrationEndDate'] as String? ?? '',
        registrationInviteSent: j['registrationInviteSent'] as bool? ?? false,
        registrationClosedOverride:
            j['registrationClosedOverride'] as bool? ?? false,
      );
}

class TeamMemberModel {
  TeamMemberModel({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.designation,
    required this.email,
    required this.mobile,
    required this.teamScope, // BNZ Team | Client Team
    this.clientName,
    this.employeeCode = '',
    this.status = 'Active', // Active | Inactive
    this.reportingManager = 'BNZ Admin',
    this.systemAccessRole = 'Event Coordinator',
    this.eventPermissions = 'Tasks · Venue · Guest',
    this.photoAsset,
    this.photoBytes,
    this.mobileVerified = true,
    this.maritalStatus = '',
    this.dateOfBirth = '',
    this.dateOfAnniversary = '',
    String? accountType,
    String? workspaceId,
    String? workspaceName,
    this.clientId,
    this.invitedByUserId,
    this.reportingManagerId,
    this.invitationTokenRef,
    this.registeredAtIso,
    this.canInviteMembers = true,
    UserAccessPermissions? accessPermissions,
    List<String>? assignedClients,
    List<String>? assignedEvents,
    List<String>? assignedTasks,
  })  : accountType =
            accountType ?? (teamScope == 'Client Team' ? 'Client Member' : 'BNZ Member'),
        workspaceId = workspaceId ??
            (teamScope == 'Client Team'
                ? 'ws_${clientId ?? "cl_abc"}'
                : 'ws_bnz'),
        workspaceName = workspaceName ??
            (teamScope == 'Client Team'
                ? (clientName ?? 'Client Workspace')
                : 'BNZ Luxury World'),
        accessPermissions =
            accessPermissions ?? UserAccessPermissions.restrictedDefault(),
        assignedClients = assignedClients ?? [],
        assignedEvents = assignedEvents ?? [],
        assignedTasks = assignedTasks ?? [];

  final String id;
  String firstName;
  String lastName;
  String designation;
  String email;
  String mobile;
  String teamScope;
  String? clientName;
  String employeeCode;
  String status;
  String reportingManager;
  String systemAccessRole;
  String eventPermissions;
  String? photoAsset;
  Uint8List? photoBytes;
  bool mobileVerified;
  String maritalStatus;
  String dateOfBirth;
  String dateOfAnniversary;
  String accountType; // 'BNZ Member' | 'Client Member'
  String workspaceId;
  String workspaceName;
  String? clientId;
  String? invitedByUserId;
  String? reportingManagerId;
  String? invitationTokenRef;
  String? registeredAtIso;
  bool canInviteMembers;
  UserAccessPermissions accessPermissions;
  List<String> assignedClients;
  List<String> assignedEvents;
  List<String> assignedTasks;

  String get fullName => '$firstName $lastName'.trim();
  String get initials {
    final a = firstName.isNotEmpty ? firstName[0] : '';
    final b = lastName.isNotEmpty ? lastName[0] : '';
    return (a + b).toUpperCase();
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'firstName': firstName,
        'lastName': lastName,
        'designation': designation,
        'email': email,
        'mobile': mobile,
        'teamScope': teamScope,
        'clientName': clientName,
        'employeeCode': employeeCode,
        'status': status,
        'reportingManager': reportingManager,
        'systemAccessRole': systemAccessRole,
        'eventPermissions': eventPermissions,
        'photoAsset': photoAsset,
        if (photoBytes != null && photoBytes!.length <= 512 * 1024)
          'photoBase64': base64Encode(photoBytes!),
        'mobileVerified': mobileVerified,
        'maritalStatus': maritalStatus,
        'dateOfBirth': dateOfBirth,
        'dateOfAnniversary': dateOfAnniversary,
        'accountType': accountType,
        'workspaceId': workspaceId,
        'workspaceName': workspaceName,
        'clientId': clientId,
        'invitedByUserId': invitedByUserId,
        'reportingManagerId': reportingManagerId,
        'invitationTokenRef': invitationTokenRef,
        'registeredAtIso': registeredAtIso,
        'canInviteMembers': canInviteMembers,
        'accessPermissions': accessPermissions.toJson(),
        'assignedClients': assignedClients,
        'assignedEvents': assignedEvents,
        'assignedTasks': assignedTasks,
      };

  factory TeamMemberModel.fromJson(Map<String, dynamic> j) => TeamMemberModel(
        id: j['id'] as String,
        firstName: j['firstName'] as String? ?? '',
        lastName: j['lastName'] as String? ?? '',
        designation: j['designation'] as String? ?? '',
        email: j['email'] as String? ?? '',
        mobile: j['mobile'] as String? ?? '',
        teamScope: j['teamScope'] as String? ?? 'BNZ Team',
        clientName: j['clientName'] as String?,
        employeeCode: j['employeeCode'] as String? ?? '',
        status: j['status'] as String? ?? 'Active',
        reportingManager: j['reportingManager'] as String? ?? 'Unassigned',
        systemAccessRole: j['systemAccessRole'] as String? ?? 'Event Coordinator',
        eventPermissions:
            j['eventPermissions'] as String? ?? 'Tasks · Venue · Guest',
        photoAsset: j['photoAsset'] as String?,
        photoBytes: j['photoBase64'] is String &&
                (j['photoBase64'] as String).isNotEmpty
            ? base64Decode(j['photoBase64'] as String)
            : null,
        mobileVerified: j['mobileVerified'] as bool? ?? true,
        maritalStatus: j['maritalStatus'] as String? ?? '',
        dateOfBirth: j['dateOfBirth'] as String? ?? '',
        dateOfAnniversary: j['dateOfAnniversary'] as String? ?? '',
        accountType: j['accountType'] as String?,
        workspaceId: j['workspaceId'] as String?,
        workspaceName: j['workspaceName'] as String?,
        clientId: j['clientId'] as String?,
        invitedByUserId: j['invitedByUserId'] as String?,
        reportingManagerId: j['reportingManagerId'] as String?,
        invitationTokenRef: j['invitationTokenRef'] as String?,
        registeredAtIso: j['registeredAtIso'] as String?,
        canInviteMembers: j['canInviteMembers'] as bool? ?? true,
        accessPermissions: UserAccessPermissions.fromJson(
          j['accessPermissions'] as Map<String, dynamic>?,
        ),
        assignedClients: List<String>.from(j['assignedClients'] as List? ?? []),
        assignedEvents: List<String>.from(j['assignedEvents'] as List? ?? []),
        assignedTasks: List<String>.from(j['assignedTasks'] as List? ?? []),
      );
}

class TaskMediaItem {
  TaskMediaItem({
    required this.id,
    required this.type, // 'photo' | 'video'
    required this.fileName,
    this.description = '',
    this.bytes,
    this.assetPreview,
    required this.uploadedByName,
    required this.uploadedAtLabel,
  });

  final String id;
  final String type;
  final String fileName;
  String description;
  final Uint8List? bytes;
  final String? assetPreview;
  final String uploadedByName;
  final String uploadedAtLabel;

  bool get isVideo => type == 'video';

  Map<String, dynamic> toJson() => {
        'id': id,
        'type': type,
        'fileName': fileName,
        'description': description,
        if (bytes != null && bytes!.length <= 512 * 1024)
          'bytesBase64': base64Encode(bytes!),
        'assetPreview': assetPreview,
        'uploadedByName': uploadedByName,
        'uploadedAtLabel': uploadedAtLabel,
      };

  factory TaskMediaItem.fromJson(Map<String, dynamic> j) => TaskMediaItem(
        id: j['id'] as String? ?? 'tm_media',
        type: j['type'] as String? ?? 'photo',
        fileName: j['fileName'] as String? ?? 'attachment',
        description: j['description'] as String? ?? '',
        bytes: j['bytesBase64'] is String &&
                (j['bytesBase64'] as String).isNotEmpty
            ? base64Decode(j['bytesBase64'] as String)
            : null,
        assetPreview: j['assetPreview'] as String?,
        uploadedByName: j['uploadedByName'] as String? ?? '',
        uploadedAtLabel: j['uploadedAtLabel'] as String? ?? '',
      );
}

class TaskUpdateLog {
  TaskUpdateLog({
    required this.id,
    required this.summary,
    required this.progressScore,
    required this.updatedById,
    required this.updatedByName,
    required this.timestampLabel,
    required this.timestampIso,
    this.isPostCompletion = false,
    this.isCompletionEvent = false,
    List<TaskMediaItem>? mediaItems,
  }) : mediaItems = mediaItems ?? [];

  final String id;
  final String summary;
  final int progressScore;
  final String updatedById;
  final String updatedByName;
  final String timestampLabel;
  final String timestampIso;
  final bool isPostCompletion;
  final bool isCompletionEvent;
  final List<TaskMediaItem> mediaItems;

  Map<String, dynamic> toJson() => {
        'id': id,
        'summary': summary,
        'progressScore': progressScore,
        'updatedById': updatedById,
        'updatedByName': updatedByName,
        'timestampLabel': timestampLabel,
        'timestampIso': timestampIso,
        'isPostCompletion': isPostCompletion,
        'isCompletionEvent': isCompletionEvent,
        'mediaItems': mediaItems.map((m) => m.toJson()).toList(),
      };

  factory TaskUpdateLog.fromJson(Map<String, dynamic> j) => TaskUpdateLog(
        id: j['id'] as String? ?? 'upd',
        summary: j['summary'] as String? ?? '',
        progressScore: j['progressScore'] as int? ?? 0,
        updatedById: j['updatedById'] as String? ?? '',
        updatedByName: j['updatedByName'] as String? ?? '',
        timestampLabel: j['timestampLabel'] as String? ?? '',
        timestampIso: j['timestampIso'] as String? ?? '',
        isPostCompletion: j['isPostCompletion'] as bool? ?? false,
        isCompletionEvent: j['isCompletionEvent'] as bool? ?? false,
        mediaItems: (j['mediaItems'] as List? ?? [])
            .map((e) => TaskMediaItem.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class TaskModel {
  TaskModel({
    required this.id,
    required this.name,
    required this.clientName,
    required this.eventName,
    required this.phase, // Pre-Event | Live | Post-Event (legacy Pre | Post)
    required this.category,
    required this.startDateTime,
    required this.deadlineDateTime,
    this.description = '',
    this.status = 'Not Started', // Unassigned | Not Started | Assigned | In Progress | Completed | Complete | Correction requested
    this.assigneeVendor,
    this.supervisorName,
    this.assignedToMemberId,
    this.assignedToMemberName,
    this.assignedByMemberId,
    this.assignedByMemberName,
    this.progressScore = 0,
    this.completedAtLabel,
    this.completedAtIso,
    this.completedByName,
    this.reviewerTeam = 'BNZ Team',
    this.evidencePhoto,
    this.reviewerFeedback,
    List<String>? notes,
    List<TaskUpdateLog>? updateHistory,
  })  : notes = notes ?? [],
        updateHistory = updateHistory ?? [];

  final String id;
  String name;
  String clientName;
  String eventName;
  String phase;
  String category;
  String startDateTime;
  String deadlineDateTime;
  String description;
  String status;
  String? assigneeVendor;
  String? supervisorName;
  String? assignedToMemberId;
  String? assignedToMemberName;
  String? assignedByMemberId;
  String? assignedByMemberName;
  int progressScore; // 0..10 scale
  String? completedAtLabel; // Immutable once marked completed
  String? completedAtIso; // Immutable once marked completed
  String? completedByName;
  String reviewerTeam;
  String? evidencePhoto;
  String? reviewerFeedback;
  List<String> notes;
  List<TaskUpdateLog> updateHistory;

  bool get isCompleted =>
      status == 'Completed' || status == 'Complete' || completedAtIso != null;

  bool get isAssigned =>
      ((assignedToMemberName != null && assignedToMemberName!.isNotEmpty) ||
          (assigneeVendor != null && assigneeVendor!.isNotEmpty)) &&
      status != 'Unassigned';

  String get normalizedPhaseLabel {
    switch (phase.toLowerCase()) {
      case 'pre':
      case 'pre-event':
        return 'Pre-Event';
      case 'post':
      case 'post-event':
        return 'Post-Event';
      default:
        return phase;
    }
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'clientName': clientName,
        'eventName': eventName,
        'phase': phase,
        'category': category,
        'startDateTime': startDateTime,
        'deadlineDateTime': deadlineDateTime,
        'description': description,
        'status': status,
        'assigneeVendor': assigneeVendor,
        'supervisorName': supervisorName,
        'assignedToMemberId': assignedToMemberId,
        'assignedToMemberName': assignedToMemberName,
        'assignedByMemberId': assignedByMemberId,
        'assignedByMemberName': assignedByMemberName,
        'progressScore': progressScore,
        'completedAtLabel': completedAtLabel,
        'completedAtIso': completedAtIso,
        'completedByName': completedByName,
        'reviewerTeam': reviewerTeam,
        'evidencePhoto': evidencePhoto,
        'reviewerFeedback': reviewerFeedback,
        'notes': notes,
        'updateHistory': updateHistory.map((e) => e.toJson()).toList(),
      };

  factory TaskModel.fromJson(Map<String, dynamic> j) => TaskModel(
        id: j['id'] as String,
        name: j['name'] as String? ?? '',
        clientName: j['clientName'] as String? ?? '',
        eventName: j['eventName'] as String? ?? '',
        phase: j['phase'] as String? ?? 'Pre-Event',
        category: j['category'] as String? ?? 'Production',
        startDateTime: j['startDateTime'] as String? ?? '',
        deadlineDateTime: j['deadlineDateTime'] as String? ?? '',
        description: j['description'] as String? ?? '',
        status: j['status'] as String? ?? 'Not Started',
        assigneeVendor: j['assigneeVendor'] as String?,
        supervisorName: j['supervisorName'] as String?,
        assignedToMemberId: j['assignedToMemberId'] as String?,
        assignedToMemberName: j['assignedToMemberName'] as String?,
        assignedByMemberId: j['assignedByMemberId'] as String?,
        assignedByMemberName: j['assignedByMemberName'] as String?,
        progressScore: j['progressScore'] as int? ?? 0,
        completedAtLabel: j['completedAtLabel'] as String?,
        completedAtIso: j['completedAtIso'] as String?,
        completedByName: j['completedByName'] as String?,
        reviewerTeam: j['reviewerTeam'] as String? ?? 'BNZ Team',
        evidencePhoto: j['evidencePhoto'] as String?,
        reviewerFeedback: j['reviewerFeedback'] as String?,
        notes: List<String>.from(j['notes'] as List? ?? []),
        updateHistory: (j['updateHistory'] as List? ?? [])
            .map((e) => TaskUpdateLog.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class VendorModel {
  VendorModel({
    required this.id,
    required this.companyName,
    required this.categoryType,
    required this.contactFirstName,
    required this.contactLastName,
    required this.mobile,
    required this.email,
    this.logoFile = '',
    this.assignedTeamMember = 'Aarav Mehta',
    this.assignedTask = 'Check stage setup',
    this.taskReviewer = 'Aarav Mehta',
    this.assignedClient = 'ABC Enterprises',
    this.assignedEvent = 'International Band Music Concert',
  });

  final String id;
  String companyName;
  String categoryType;
  String contactFirstName;
  String contactLastName;
  String mobile;
  String email;
  String logoFile;
  String assignedTeamMember;
  String assignedTask;
  String taskReviewer;
  String assignedClient;
  String assignedEvent;

  String get contactFullName => '$contactFirstName $contactLastName'.trim();

  Map<String, dynamic> toJson() => {
        'id': id,
        'companyName': companyName,
        'categoryType': categoryType,
        'contactFirstName': contactFirstName,
        'contactLastName': contactLastName,
        'mobile': mobile,
        'email': email,
        'logoFile': logoFile,
        'assignedTeamMember': assignedTeamMember,
        'assignedTask': assignedTask,
        'taskReviewer': taskReviewer,
        'assignedClient': assignedClient,
        'assignedEvent': assignedEvent,
      };

  factory VendorModel.fromJson(Map<String, dynamic> j) => VendorModel(
        id: j['id'] as String,
        companyName: j['companyName'] as String? ?? '',
        categoryType: j['categoryType'] as String? ?? 'Stage & Production',
        contactFirstName: j['contactFirstName'] as String? ?? '',
        contactLastName: j['contactLastName'] as String? ?? '',
        mobile: j['mobile'] as String? ?? '',
        email: j['email'] as String? ?? '',
        logoFile: j['logoFile'] as String? ?? '',
        assignedTeamMember: j['assignedTeamMember'] as String? ?? 'Unassigned',
        assignedTask: j['assignedTask'] as String? ?? 'Unassigned',
        taskReviewer: j['taskReviewer'] as String? ?? 'Unassigned',
        assignedClient: j['assignedClient'] as String? ?? 'ABC Enterprises',
        assignedEvent: j['assignedEvent'] as String? ??
            'International Band Music Concert',
      );
}

class GuestCustomField {
  GuestCustomField({
    required this.fieldType, // Text | Date of Birth | Anniversary
    required this.fieldName,
    required this.value,
  });

  String fieldType;
  String fieldName;
  String value;

  Map<String, dynamic> toJson() => {
        'fieldType': fieldType,
        'fieldName': fieldName,
        'value': value,
      };

  factory GuestCustomField.fromJson(Map<String, dynamic> j) => GuestCustomField(
        fieldType: j['fieldType'] as String? ?? 'Text',
        fieldName: j['fieldName'] as String? ?? '',
        value: j['value'] as String? ?? '',
      );
}

class GuestModel {
  GuestModel({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.email,
    required this.mobile,
    required this.clientName,
    required this.eventName,
    required this.category,
    this.organisation = '',
    this.rsvpStatus = 'Confirmed',
    this.checkedIn = false,
    this.gateNumber = 'Gate 1',
    this.seatTable = 'L3',
    this.seatNumber = 'Seat 4',
    this.seatZone = 'Grand Ballroom · Left of centre aisle',
    List<GuestCustomField>? customFields,
  }) : customFields = customFields ?? [];

  final String id;
  String firstName;
  String lastName;
  String email;
  String mobile;
  String clientName;
  String eventName;
  String category;
  String organisation;
  String rsvpStatus;
  bool checkedIn;
  String gateNumber;
  String seatTable;
  String seatNumber;
  String seatZone;
  List<GuestCustomField> customFields;

  String get fullName => '$firstName $lastName'.trim();
  String get initials {
    final a = firstName.isNotEmpty ? firstName[0] : '';
    final b = lastName.isNotEmpty ? lastName[0] : '';
    return (a + b).toUpperCase();
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'firstName': firstName,
        'lastName': lastName,
        'email': email,
        'mobile': mobile,
        'clientName': clientName,
        'eventName': eventName,
        'category': category,
        'organisation': organisation,
        'rsvpStatus': rsvpStatus,
        'checkedIn': checkedIn,
        'gateNumber': gateNumber,
        'seatTable': seatTable,
        'seatNumber': seatNumber,
        'seatZone': seatZone,
        'customFields': customFields.map((e) => e.toJson()).toList(),
      };

  factory GuestModel.fromJson(Map<String, dynamic> j) => GuestModel(
        id: j['id'] as String,
        firstName: j['firstName'] as String? ?? '',
        lastName: j['lastName'] as String? ?? '',
        email: j['email'] as String? ?? '',
        mobile: j['mobile'] as String? ?? '',
        clientName: j['clientName'] as String? ?? '',
        eventName: j['eventName'] as String? ?? '',
        category: j['category'] as String? ?? 'General',
        organisation: j['organisation'] as String? ?? '',
        rsvpStatus: j['rsvpStatus'] as String? ?? 'Confirmed',
        checkedIn: j['checkedIn'] as bool? ?? false,
        gateNumber: j['gateNumber'] as String? ?? 'Gate 1',
        seatTable: j['seatTable'] as String? ?? 'L3',
        seatNumber: j['seatNumber'] as String? ?? 'Seat 4',
        seatZone: j['seatZone'] as String? ??
            'Grand Ballroom · Left of centre aisle',
        customFields: (j['customFields'] as List<dynamic>? ?? [])
            .map((e) => GuestCustomField.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class CommunicationMessageModel {
  CommunicationMessageModel({
    required this.id,
    required this.clientName,
    required this.eventName,
    required this.title,
    required this.channel,
    required this.recipients,
    required this.message,
    required this.scheduleDate,
    required this.scheduleTime,
    this.status = 'Scheduled',
    this.imageFile = '',
    this.registrationEndDate = '',
  });

  final String id;
  String clientName;
  String eventName;
  String title;
  String channel;
  String recipients;
  String message;
  String scheduleDate;
  String scheduleTime;
  String status;
  String imageFile;
  String registrationEndDate;

  Map<String, dynamic> toJson() => {
        'id': id,
        'clientName': clientName,
        'eventName': eventName,
        'title': title,
        'channel': channel,
        'recipients': recipients,
        'message': message,
        'scheduleDate': scheduleDate,
        'scheduleTime': scheduleTime,
        'status': status,
        'imageFile': imageFile,
        'registrationEndDate': registrationEndDate,
      };

  factory CommunicationMessageModel.fromJson(Map<String, dynamic> j) =>
      CommunicationMessageModel(
        id: j['id'] as String,
        clientName: j['clientName'] as String? ?? '',
        eventName: j['eventName'] as String? ?? '',
        title: j['title'] as String? ?? '',
        channel: j['channel'] as String? ?? 'Email and WhatsApp',
        recipients: j['recipients'] as String? ?? 'All guests',
        message: j['message'] as String? ?? '',
        scheduleDate: j['scheduleDate'] as String? ?? '',
        scheduleTime: j['scheduleTime'] as String? ?? '',
        status: j['status'] as String? ?? 'Scheduled',
        imageFile: j['imageFile'] as String? ?? '',
        registrationEndDate: j['registrationEndDate'] as String? ?? '',
      );
}

class VenueItemModel {
  VenueItemModel({
    required this.name,
    required this.kind, // element | aisle | seating
    required this.widthFt,
    required this.depthFt,
    this.positionIndex = 0, // 0 = Default, 1 = Alternate
    this.chairsPerTable = 6, // 4 | 6 | 8 for Round Tables
  });

  String name;
  String kind;
  double widthFt;
  double depthFt;
  int positionIndex;
  int chairsPerTable;

  double get areaSqFt => widthFt * depthFt;

  int get plannedSeats {
    if (kind != 'seating') return 0;
    if (name == 'Sofa') return 18;
    if (name == 'Theatre') return 120;
    if (name == 'Round Tables') return 8 * chairsPerTable;
    return 0;
  }

  Map<String, dynamic> toJson() => {
        'name': name,
        'kind': kind,
        'widthFt': widthFt,
        'depthFt': depthFt,
        'positionIndex': positionIndex,
        'chairsPerTable': chairsPerTable,
      };

  factory VenueItemModel.fromJson(Map<String, dynamic> j) => VenueItemModel(
        name: j['name'] as String? ?? '',
        kind: j['kind'] as String? ?? 'element',
        widthFt: (j['widthFt'] as num?)?.toDouble() ?? 12,
        depthFt: (j['depthFt'] as num?)?.toDouble() ?? 8,
        positionIndex: j['positionIndex'] as int? ?? 0,
        chairsPerTable: j['chairsPerTable'] as int? ?? 6,
      );
}

class VenuePlanModel {
  VenuePlanModel({
    required this.id,
    required this.name,
    required this.eventName,
    this.unit = 'ft', // ft | m
    this.lengthFt = 120,
    this.widthFt = 80,
    this.ceilingHeightFt = 18,
    List<VenueItemModel>? items,
  }) : items = items ?? [];

  final String id;
  String name;
  String eventName;
  String unit;
  double lengthFt;
  double widthFt;
  double? ceilingHeightFt;
  List<VenueItemModel> items;

  double get totalSqFt => lengthFt * widthFt;
  double get elementsArea => items
      .where((i) => i.kind == 'element')
      .fold(0.0, (s, i) => s + i.areaSqFt);
  double get aislesArea => items
      .where((i) => i.kind == 'aisle')
      .fold(0.0, (s, i) => s + i.areaSqFt);
  double get seatingArea => items
      .where((i) => i.kind == 'seating')
      .fold(0.0, (s, i) => s + i.areaSqFt);
  double get freeSqFt =>
      (totalSqFt - elementsArea - aislesArea - seatingArea).clamp(0, totalSqFt);
  int get plannedSeats => items.fold(0, (s, i) => s + i.plannedSeats);

  int get elementCount => items.where((i) => i.kind == 'element').length;
  int get aisleCount => items.where((i) => i.kind == 'aisle').length;
  int get seatingCount => items.where((i) => i.kind == 'seating').length;

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'eventName': eventName,
        'unit': unit,
        'lengthFt': lengthFt,
        'widthFt': widthFt,
        'ceilingHeightFt': ceilingHeightFt,
        'items': items.map((e) => e.toJson()).toList(),
      };

  factory VenuePlanModel.fromJson(Map<String, dynamic> j) => VenuePlanModel(
        id: j['id'] as String,
        name: j['name'] as String? ?? 'Grand Ballroom',
        eventName: j['eventName'] as String? ??
            'International Band Music Concert',
        unit: j['unit'] as String? ?? 'ft',
        lengthFt: (j['lengthFt'] as num?)?.toDouble() ?? 120,
        widthFt: (j['widthFt'] as num?)?.toDouble() ?? 80,
        ceilingHeightFt: (j['ceilingHeightFt'] as num?)?.toDouble(),
        items: (j['items'] as List<dynamic>? ?? [])
            .map((e) => VenueItemModel.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class UpdateEntryModel {
  UpdateEntryModel({
    required this.id,
    required this.type, // Issue reported | Photo submitted | Reviewer update | Access Request
    required this.taskId,
    required this.taskName,
    required this.note,
    required this.actorName,
    required this.statusLabel,
    required this.timestamp,
    this.recipientMemberId,
    this.targetMemberId,
  });

  final String id;
  final String type;
  final String taskId;
  final String taskName;
  final String note;
  final String actorName;
  String statusLabel;
  final String timestamp;
  /// Optional Reporting Manager member ID notified by this update (e.g. QR inviter).
  final String? recipientMemberId;
  /// Optional newly registered member ID linked for quick Access Control approval.
  final String? targetMemberId;

  bool get isAccessRequest => type == 'Access Request';

  Map<String, dynamic> toJson() => {
        'id': id,
        'type': type,
        'taskId': taskId,
        'taskName': taskName,
        'note': note,
        'actorName': actorName,
        'statusLabel': statusLabel,
        'timestamp': timestamp,
        if (recipientMemberId != null) 'recipientMemberId': recipientMemberId,
        if (targetMemberId != null) 'targetMemberId': targetMemberId,
      };

  factory UpdateEntryModel.fromJson(Map<String, dynamic> j) => UpdateEntryModel(
        id: j['id'] as String,
        type: j['type'] as String? ?? 'Reviewer update',
        taskId: j['taskId'] as String? ?? '',
        taskName: j['taskName'] as String? ?? '',
        note: j['note'] as String? ?? '',
        actorName: j['actorName'] as String? ?? '',
        statusLabel: j['statusLabel'] as String? ?? '',
        timestamp: j['timestamp'] as String? ?? '',
        recipientMemberId: j['recipientMemberId'] as String?,
        targetMemberId: j['targetMemberId'] as String?,
      );
}

/// Independent Gift Distribution record mapped against Guest ID and Event ID.
/// Kept completely separate from Guest Entry check-in status.
class GiftDistributionRecord {
  GiftDistributionRecord({
    required this.id,
    required this.giftId,
    required this.guestId,
    required this.guestName,
    required this.eventId,
    required this.eventName,
    required this.clientName,
    required this.distributedById,
    required this.distributedByName,
    required this.distributedAtLabel,
    required this.distributedAtIso,
    this.overrideAuthorized = false,
  });

  final String id;
  final String giftId;
  final String guestId;
  final String guestName;
  final String eventId;
  final String eventName;
  final String clientName;
  final String distributedById;
  final String distributedByName;
  final String distributedAtLabel;
  final String distributedAtIso;
  final bool overrideAuthorized;

  Map<String, dynamic> toJson() => {
        'id': id,
        'giftId': giftId,
        'guestId': guestId,
        'guestName': guestName,
        'eventId': eventId,
        'eventName': eventName,
        'clientName': clientName,
        'distributedById': distributedById,
        'distributedByName': distributedByName,
        'distributedAtLabel': distributedAtLabel,
        'distributedAtIso': distributedAtIso,
        'overrideAuthorized': overrideAuthorized,
      };

  factory GiftDistributionRecord.fromJson(Map<String, dynamic> j) =>
      GiftDistributionRecord(
        id: j['id'] as String? ?? 'gd',
        giftId: j['giftId'] as String? ?? '',
        guestId: j['guestId'] as String? ?? '',
        guestName: j['guestName'] as String? ?? '',
        eventId: j['eventId'] as String? ?? '',
        eventName: j['eventName'] as String? ?? '',
        clientName: j['clientName'] as String? ?? '',
        distributedById: j['distributedById'] as String? ?? '',
        distributedByName: j['distributedByName'] as String? ?? '',
        distributedAtLabel: j['distributedAtLabel'] as String? ?? '',
        distributedAtIso: j['distributedAtIso'] as String? ?? '',
        overrideAuthorized: j['overrideAuthorized'] as bool? ?? false,
      );
}
