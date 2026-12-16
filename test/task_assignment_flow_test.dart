import 'package:bnz_one/app.dart';
import 'package:bnz_one/core/routes/app_routes.dart';
import 'package:bnz_one/data/models/bnz_models.dart';
import 'package:bnz_one/data/store/bnz_app_store.dart';
import 'package:bnz_one/features/tasks/task_details_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  group('BNZ ONE — Task Assignment & Operational Flow', () {
    test(
      '1–5 Domain Flow: Create & assign -> 0..10 progress + multi-media w/ descriptions -> Mark Completed (notifies assigning & reporting managers) -> Post-Completion update preserves original timestamp',
      () {
        final store = BnzAppStore();
        final dilip = store.teamMemberById('tm_dilip')!;
        final aarav = store.teamMemberById('tm_aarav')!;

        // Add a second manager (Assigning Manager) distinct from Aarav's Reporting Manager (Dilip)
        final managerMeera = TeamMemberModel(
          id: 'tm_meera',
          firstName: 'Meera',
          lastName: 'Kapoor',
          designation: 'Production Manager',
          email: 'meera@bnz.in',
          mobile: '+91 98200 41099',
          teamScope: 'BNZ Team',
          reportingManager: 'Dilip Mehta',
          reportingManagerId: 'tm_dilip',
        );
        store.addTeamMember(managerMeera);

        // 1. Manager creates and assigns task under Event, Pre-Event, Production
        store.setMemberSession(managerMeera);
        final created = TaskModel(
          id: 'tk_test_photo_op',
          name: 'Photo Op – Outdoor Area, West Wing',
          clientName: 'ABC Enterprises',
          eventName: 'International Band Music Concert',
          phase: 'Pre-Event',
          category: 'Production',
          startDateTime: '10/12/2026, 09:00',
          deadlineDateTime: '10/12/2026, 18:00',
          description: 'Build outdoor backdrop and lighting truss.',
          status: 'Not Started',
          assignedToMemberId: aarav.id,
          assignedToMemberName: aarav.fullName,
          assignedByMemberId: managerMeera.id,
          assignedByMemberName: managerMeera.fullName,
          supervisorName: aarav.fullName,
        );
        store.addTask(created);

        // 2. Assigned team member (Aarav) sees it in My Tasks & posts progress 6/10 with photo + video & individual descriptions
        store.setMemberSession(aarav);
        expect(
          store.myAssignedTasks.any((t) => t.id == created.id),
          isTrue,
        );

        final updRes = store.addTaskExecutionUpdate(
          taskId: created.id,
          progressScore: 6,
          description: 'Structural framework completed',
          mediaItems: [
            TaskMediaItem(
              id: 'm1',
              type: 'photo',
              fileName: 'west_wing_frame.jpg',
              description: 'Main truss anchored on outdoor deck.',
              uploadedByName: aarav.fullName,
              uploadedAtLabel: '',
            ),
            TaskMediaItem(
              id: 'm2',
              type: 'video',
              fileName: 'walkthrough_clip.mp4',
              description: '360 walkthrough of lighting rig.',
              uploadedByName: aarav.fullName,
              uploadedAtLabel: '',
            ),
          ],
        );
        expect(updRes.ok, isTrue);
        expect(created.progressScore, 6);
        expect(created.status, 'In Progress');
        expect(created.updateHistory.length, 1);
        expect(created.updateHistory.first.updatedByName, 'Aarav Mehta');
        expect(created.updateHistory.first.timestampLabel, isNotEmpty);
        expect(created.updateHistory.first.mediaItems.length, 2);
        expect(
          created.updateHistory.first.mediaItems[0].description,
          'Main truss anchored on outdoor deck.',
        );
        expect(
          created.updateHistory.first.mediaItems[1].description,
          '360 walkthrough of lighting rig.',
        );

        // 3. Assigned team member marks task as Completed -> records timestamp & notifies BOTH assigning manager (Meera) AND reporting manager (Dilip)
        final doneRes = store.markTaskCompleted(taskId: created.id);
        expect(doneRes.ok, isTrue);
        expect(created.isCompleted, isTrue);
        expect(created.status, 'Completed');
        expect(created.progressScore, 10);
        final originalCompletedLabel = created.completedAtLabel;
        final originalCompletedIso = created.completedAtIso;
        expect(originalCompletedLabel, isNotNull);
        expect(originalCompletedIso, isNotNull);

        final completionNotifs = store.updates
            .where((u) => u.taskId == created.id && u.type == 'Task completed')
            .toList();
        expect(
          completionNotifs.map((u) => u.recipientMemberId).toSet(),
          containsAll({managerMeera.id, dilip.id}),
        );

        // 4. Post-Completion Update -> appends chronologically & does NOT alter original completion date/time
        final postRes = store.addTaskExecutionUpdate(
          taskId: created.id,
          progressScore: 10,
          description: 'Added floral rim lights after final check',
          mediaItems: [
            TaskMediaItem(
              id: 'm3',
              type: 'photo',
              fileName: 'rim_lights_final.jpg',
              description: 'Warm LED wash along top arch.',
              uploadedByName: aarav.fullName,
              uploadedAtLabel: '',
            ),
          ],
        );
        expect(postRes.ok, isTrue);
        expect(created.completedAtLabel, originalCompletedLabel);
        expect(created.completedAtIso, originalCompletedIso);
        expect(created.updateHistory.length, 3);
        expect(created.updateHistory.last.isPostCompletion, isTrue);
        expect(
          created.updateHistory.last.summary,
          'Added floral rim lights after final check',
        );

        // 5. Assigning Manager (Meera) & Reporting Manager (Dilip) both have full visibility
        store.setMemberSession(managerMeera);
        expect(store.isActiveUserTaskManager(created), isTrue);
        expect(
          store.visibleUpdatesForActiveUser
              .any((u) => u.taskId == created.id && u.type == 'Task completed'),
          isTrue,
        );

        store.setMemberSession(dilip);
        expect(store.isActiveUserTaskManager(created), isTrue);
        expect(
          store.visibleUpdatesForActiveUser
              .any((u) => u.taskId == created.id && u.type == 'Task completed'),
          isTrue,
        );
      },
    );

    testWidgets(
      'UI Flow: My Tasks -> Task Details -> Progress 0..10 + Photo/Video with per-media descriptions -> Save Update -> Mark as Completed -> Edit / Add Update',
      (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        final store = BnzAppStore();
        final aarav = store.teamMemberById('tm_aarav')!;
        store.setMemberSession(aarav);

        await tester.pumpWidget(BnzOneApp(store: store));
        await tester.pumpAndSettle();

        final nav = tester.state<NavigatorState>(find.byType(Navigator));
        nav.pushNamed(AppRoutes.taskDirectory);
        await tester.pumpAndSettle();

        // Aarav lands directly on My Tasks and sees his assigned Photo Op task
        expect(find.textContaining('My Tasks'), findsOneWidget);
        expect(find.text('Photo Op – Outdoor Area, West Wing'), findsOneWidget);

        await tester.tap(find.text('Photo Op – Outdoor Area, West Wing'));
        await tester.pumpAndSettle();

        // Verify Task Details header & 0/10 progress
        expect(find.text('PRE-EVENT / PRODUCTION'), findsOneWidget);
        expect(find.text('0/10'), findsOneWidget);
        expect(find.text('Add Photos'), findsOneWidget);
        expect(find.text('Add Videos'), findsOneWidget);

        // Stage a photo and a video and give each its own individual description
        final dynamic detailsState =
            tester.state(find.byType(TaskDetailsScreen));
        detailsState.stageMediaAttachment(
          type: 'photo',
          fileName: 'backdrop_install.jpg',
        );
        detailsState.stageMediaAttachment(
          type: 'video',
          fileName: 'lighting_test.mp4',
        );
        await tester.pumpAndSettle();

        await tester.enterText(
          find.byKey(const ValueKey('staged_media_desc_0')),
          'Backdrop frame bolted in West Wing',
        );
        await tester.enterText(
          find.byKey(const ValueKey('staged_media_desc_1')),
          'Warm spotlight test video',
        );
        await tester.enterText(
          find.byKey(const ValueKey('task_update_desc_field')),
          'Phase 1 installation complete',
        );
        await tester.pumpAndSettle();

        // Save Update
        final saveUpdBtn = find.byKey(const ValueKey('task_save_update_btn'));
        await tester.ensureVisible(saveUpdBtn);
        await tester.tap(saveUpdBtn);
        await tester.pumpAndSettle();

        // Verify history displays update + per-media individual descriptions
        expect(find.text('Phase 1 installation complete'), findsOneWidget);
        expect(find.text('Backdrop frame bolted in West Wing'), findsOneWidget);
        expect(find.text('Warm spotlight test video'), findsOneWidget);

        // Dismiss toast snackbar before tapping bottom Mark as Completed button
        await tester.pump(const Duration(seconds: 4));
        await tester.pumpAndSettle();

        // Mark as Completed
        final completeBtn =
            find.byKey(const ValueKey('task_mark_completed_btn'));
        await tester.ensureVisible(completeBtn);
        await tester.tap(completeBtn);
        await tester.pumpAndSettle();

        expect(find.byKey(const ValueKey('task_completed_timestamp_banner')),
            findsOneWidget);
        expect(find.text('10/10'), findsOneWidget);

        await tester.pump(const Duration(seconds: 4));
        await tester.pumpAndSettle();

        // Post-completion Edit / Add Update button appears
        final postBtn =
            find.byKey(const ValueKey('task_post_completion_add_btn'));
        await tester.ensureVisible(postBtn);
        await tester.tap(postBtn);
        await tester.pumpAndSettle();

        expect(find.text('Add Post-Completion Update'), findsOneWidget);
        await tester.enterText(
          find.byKey(const ValueKey('task_update_desc_field')),
          'Post-completion touch-up paint applied',
        );
        final savePostBtn = find.byKey(const ValueKey('task_save_update_btn'));
        await tester.ensureVisible(savePostBtn);
        await tester.tap(savePostBtn);
        await tester.pumpAndSettle();

        expect(
          find.text('Post-completion touch-up paint applied'),
          findsOneWidget,
        );
        expect(find.text('Post-Completion'), findsOneWidget);
      },
    );
  });
}
