import 'package:flutter/material.dart';

/// Granular operational permissions assignable individually to BNZ Team Members.
///
/// Designed for clean JSON serialization (`enum.name`) so permissions can be
/// enforced identically by a future backend API and persisted locally today.
enum BnzActionPermission {
  // 01 Add Client
  addClient('Add Client'),

  // 02 Client Management
  editClient('Edit Client'),

  // 03 Add Event
  addEvent('Add Event'),

  // 04 Event Management
  editEvent('Edit Event'),
  manageRsvp('Manage RSVP'),

  // 05 Add Task
  addTask('Add Task'),

  // 06 Task Management
  editTask('Edit Task'),
  assignTask('Assign Task'),
  updateTaskProgress('Update Task Progress'),
  completeTask('Complete Task'),
  deleteTask('Delete Task'),

  // 07 Add Team
  addTeam('Add Team'),

  // 08 Team Management
  editTeamMember('Edit Team Member'),
  assignRecords('Assign Records'),

  // 09 Add Guest
  addGuest('Add Guest'),

  // 10 Guest Management
  editGuest('Edit Guest'),
  deleteGuest('Delete Guest'),
  importGuestList('Import Guest List'),
  exportGuestList('Export Guest List'),
  moveGuestCategory('Move Category'),
  assignGuestGate('Assign Gate'),

  // 11 Venue & Seating
  createVenue('Create Venue'),
  modifyVenue('Modify Venue'),
  allocateSeating('Allocate Seating'),
  publishSeating('Publish Seating'),
  deleteVenue('Delete Venue'),

  // 12 Vendor Management
  addVendor('Add Vendor'),
  manageVendor('Manage Vendor'),

  // 13 Communication
  createCommunication('Create Communication'),
  editCommunication('Edit Communication'),
  publishCommunication('Publish Communication'),

  // 14 QR Scanner (independent Guest Entry & Gift Distribution)
  qrGuestEntry('Guest Entry'),
  qrGiftDistribution('Gift Distribution');

  const BnzActionPermission(this.label);
  final String label;

  static BnzActionPermission? fromName(String raw) {
    if (raw == 'qrScanner') return BnzActionPermission.qrGuestEntry;
    for (final v in values) {
      if (v.name == raw) return v;
    }
    return null;
  }
}

/// The 14 independently selectable operational permission categories shown in
/// Access Control -> Team -> BNZ Team -> Select Member.
enum BnzPermissionCategory {
  addClient(
    label: 'Add Client',
    icon: Icons.person_add_alt_1_outlined,
    isCreationAction: true,
    operations: [BnzActionPermission.addClient],
  ),
  clientManagement(
    label: 'Client Management',
    icon: Icons.assignment_ind_outlined,
    isCreationAction: false,
    operations: [BnzActionPermission.editClient],
  ),
  addEvent(
    label: 'Add Event',
    icon: Icons.event_available_outlined,
    isCreationAction: true,
    operations: [BnzActionPermission.addEvent],
  ),
  eventManagement(
    label: 'Event Management',
    icon: Icons.calendar_today_outlined,
    isCreationAction: false,
    operations: [
      BnzActionPermission.editEvent,
      BnzActionPermission.manageRsvp,
    ],
  ),
  addTask(
    label: 'Add Task',
    icon: Icons.add_box_outlined,
    isCreationAction: true,
    operations: [BnzActionPermission.addTask],
  ),
  taskManagement(
    label: 'Task Management',
    icon: Icons.assignment_outlined,
    isCreationAction: false,
    operations: [
      BnzActionPermission.editTask,
      BnzActionPermission.assignTask,
      BnzActionPermission.updateTaskProgress,
      BnzActionPermission.completeTask,
      BnzActionPermission.deleteTask,
    ],
  ),
  addTeam(
    label: 'Add Team',
    icon: Icons.person_add_outlined,
    isCreationAction: true,
    operations: [BnzActionPermission.addTeam],
  ),
  teamManagement(
    label: 'Team Management',
    icon: Icons.groups_outlined,
    isCreationAction: false,
    operations: [
      BnzActionPermission.editTeamMember,
      BnzActionPermission.assignRecords,
    ],
  ),
  addGuest(
    label: 'Add Guest',
    icon: Icons.person_add_alt_outlined,
    isCreationAction: true,
    operations: [BnzActionPermission.addGuest],
  ),
  guestManagement(
    label: 'Guest Management',
    icon: Icons.badge_outlined,
    isCreationAction: false,
    operations: [
      BnzActionPermission.editGuest,
      BnzActionPermission.deleteGuest,
      BnzActionPermission.importGuestList,
      BnzActionPermission.exportGuestList,
      BnzActionPermission.moveGuestCategory,
      BnzActionPermission.assignGuestGate,
    ],
  ),
  venueAndSeating(
    label: 'Venue & Seating',
    icon: Icons.weekend_outlined,
    isCreationAction: false,
    operations: [
      BnzActionPermission.createVenue,
      BnzActionPermission.modifyVenue,
      BnzActionPermission.allocateSeating,
      BnzActionPermission.publishSeating,
      BnzActionPermission.deleteVenue,
    ],
  ),
  vendorManagement(
    label: 'Vendor Management',
    icon: Icons.work_outline_rounded,
    isCreationAction: false,
    operations: [
      BnzActionPermission.addVendor,
      BnzActionPermission.manageVendor,
    ],
  ),
  communication(
    label: 'Communication',
    icon: Icons.chat_bubble_outline_rounded,
    isCreationAction: false,
    operations: [
      BnzActionPermission.createCommunication,
      BnzActionPermission.editCommunication,
      BnzActionPermission.publishCommunication,
    ],
  ),
  qrScanner(
    label: 'QR Scanner',
    icon: Icons.qr_code_scanner_rounded,
    isCreationAction: false,
    operations: [
      BnzActionPermission.qrGuestEntry,
      BnzActionPermission.qrGiftDistribution,
    ],
  );

  const BnzPermissionCategory({
    required this.label,
    required this.icon,
    required this.isCreationAction,
    required this.operations,
  });

  final String label;
  final IconData icon;
  final bool isCreationAction;
  final List<BnzActionPermission> operations;

  bool get hasMultipleOperations => operations.length > 1;
}
