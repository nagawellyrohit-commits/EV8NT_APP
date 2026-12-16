/// Named routes for all active BNZ ONE application screens.
abstract final class AppRoutes {
  // Auth
  static const String welcome = '/';
  static const String bnzLogin = '/login/bnz';
  static const String clientLogin = '/login/client';
  static const String otpVerification = '/login/otp';

  // QR-Based Registration, Hierarchy Mapping & Personal QR
  static const String qrInviteScanner = '/qr-onboarding/scan';
  static const String qrRegistration = '/qr-onboarding/register';
  static const String qrOtpVerification = '/qr-onboarding/otp';
  static const String qrWelcomeConfirmation = '/qr-onboarding/welcome';
  static const String clientWorkspace = '/workspace/client';
  static const String myQrCode = '/profile/my-qr';

  // Dashboard
  static const String homeAdmin = '/home';

  // Clients
  static const String clientDirectory = '/clients';
  static const String addClient = '/clients/add';
  static const String reviewClient = '/clients/review';
  static const String editClient = '/clients/edit';

  // Events
  static const String allEvents = '/events';
  static const String addEvent = '/events/add';
  static const String eventOverview = '/events/overview';
  static const String editEvent = '/events/edit';
  static const String rsvp = '/events/rsvp';

  // Team
  static const String teamDirectory = '/team';
  static const String addTeamMember = '/team/add';
  static const String memberProfile = '/team/profile';
  static const String editTeamMember = '/team/edit';
  static const String assignRecords = '/team/assign';

  // Tasks & Updates
  static const String taskDirectory = '/tasks';
  static const String addTask = '/tasks/add';
  static const String taskDetails = '/tasks/details';
  static const String editTask = '/tasks/edit';
  static const String updates = '/updates';

  // Vendors & Vendor Workspace (Flow A)
  static const String vendorDirectory = '/vendors';
  static const String addVendor = '/vendors/add';
  static const String manageVendor = '/vendors/manage';
  static const String vendorLogin = '/vendor/login';
  static const String vendorWorkspace = '/vendor/workspace';
  static const String vendorTaskDetails = '/vendor/task-details';

  // Guests
  static const String guestManagement = '/guests/select';
  static const String guestDirectory = '/guests/directory';
  static const String addGuest = '/guests/add';
  static const String editGuest = '/guests/edit';

  // Communication
  static const String communication = '/communication';
  static const String composeMessage = '/communication/compose';

  // QR Check-In & Gift Distribution
  static const String qrScannerMode = '/qr/mode';
  static const String qrGiftDistribution = '/qr/gift-distribution';
  static const String qrGateNumber = '/qr/gate';
  static const String qrScan = '/qr/scan';
  static const String qrSearchGuests = '/qr/search';
  static const String qrGuestEntry = '/qr/entry';
  static const String qrEntryConfirmed = '/qr/confirmed';

  // Venue & Seating Management (9-Screen Journey)
  static const String venueDirectory = '/venue/directory';
  static const String venuePlanner = '/venue/planner';
  static const String venueAdd = '/venue/add';
  static const String venueLayoutBase = '/venue/layout-base';
  static const String venueSeatingConfig = '/venue/seating-config';
  static const String venueLayoutBuilder = '/venue/layout-builder';
  static const String venueGuestAllocation = '/venue/guest-allocation';
  static const String venueAllocationReview = '/venue/allocation-review';
  static const String venuePublishedPlan = '/venue/published';

  // Access Control (including Flow B vendor execution screens)
  static const String accessControlHub = '/access-control';
  static const String accessMemberDetail = '/access-control/member';
  static const String accessTaskDetail = '/access-control/task';
  static const String accessVendorFlow = '/access-control/vendor';
}
