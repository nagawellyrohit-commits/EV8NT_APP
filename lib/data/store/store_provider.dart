import 'package:flutter/widgets.dart';
import 'bnz_app_store.dart';

class BnzStoreProvider extends InheritedNotifier<BnzAppStore> {
  const BnzStoreProvider({
    super.key,
    required BnzAppStore store,
    required super.child,
  }) : super(notifier: store);

  static BnzAppStore of(BuildContext context) {
    final provider =
        context.dependOnInheritedWidgetOfExactType<BnzStoreProvider>();
    assert(provider != null, 'No BnzStoreProvider found in context');
    return provider!.notifier!;
  }
}
