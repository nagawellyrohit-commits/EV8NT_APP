import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';

/// Figma 2173:511 — Updates (Reviewer updates feed) verbatim.
class UpdatesScreen extends StatelessWidget {
  const UpdatesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);

    final visibleUpdates = store.visibleUpdatesForActiveUser;

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Updates'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Updates & Notifications',
                        style: BnzTypography.cardTitle()),
                    const SizedBox(height: 14),
                    Expanded(
                      child: ListView.separated(
                        itemCount: visibleUpdates.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 12),
                        itemBuilder: (context, i) {
                          final u = visibleUpdates[i];
                          final isAccessReq = u.isAccessRequest;
                          final isPending = u.statusLabel == 'Pending Access';
                          return BnzCard(
                            onTap: () {
                              if (isAccessReq &&
                                  (u.targetMemberId ?? '').isNotEmpty) {
                                Navigator.of(context).pushNamed(
                                  AppRoutes.accessMemberDetail,
                                  arguments: u.targetMemberId,
                                );
                              } else {
                                Navigator.of(context).pushNamed(
                                  AppRoutes.taskDetails,
                                  arguments: u.taskId,
                                );
                              }
                            },
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    BnzStatusPill(
                                      label: u.type,
                                      backgroundColor:
                                          u.type == 'Issue reported'
                                              ? BnzColors.errorSurface
                                              : isAccessReq
                                                  ? const Color(0xFFF7EBF2)
                                                  : BnzColors.surfaceLavender,
                                      textColor: u.type == 'Issue reported'
                                          ? BnzColors.errorCrimson
                                          : isAccessReq
                                              ? BnzColors.deepPlum
                                              : BnzColors.primaryMagenta,
                                    ),
                                    if (isAccessReq)
                                      BnzStatusPill(
                                        label: u.statusLabel,
                                        backgroundColor: isPending
                                            ? BnzColors.errorSurface
                                            : BnzColors.successSurface,
                                        textColor: isPending
                                            ? BnzColors.errorCrimson
                                            : BnzColors.successGreen,
                                      )
                                    else
                                      Text(u.statusLabel,
                                          style: BnzTypography.caption()),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Text(u.taskName,
                                    style: BnzTypography.cardTitle()),
                                const SizedBox(height: 4),
                                Text(u.note, style: BnzTypography.subtitle()),
                                const SizedBox(height: 4),
                                Text(
                                  '${u.actorName} · ${u.timestamp}',
                                  style: BnzTypography.caption(),
                                ),
                                if (isAccessReq &&
                                    (u.targetMemberId ?? '').isNotEmpty) ...[
                                  const SizedBox(height: 10),
                                  Align(
                                    alignment: Alignment.centerRight,
                                    child: Text(
                                      isPending
                                          ? 'Grant Access in Access Control →'
                                          : 'Manage Access →',
                                      style: BnzTypography.caption(
                                        color: BnzColors.deepPlum,
                                      ).copyWith(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const BnzBottomNav(activeTab: BnzNavTab.updates),
          ],
        ),
      ),
    );
  }
}
