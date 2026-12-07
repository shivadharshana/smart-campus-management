import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:smart_campus/app.dart';

void main() {
  group('Smart Campus Unified Login Screen', () {
    testWidgets('Opens directly on common login screen on compact mobile viewport', (
      tester,
    ) async {
      // Compact 320x568 viewport to verify responsive layout without overflow.
      tester.view.physicalSize = const Size(320, 568);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);

      await tester.pumpWidget(const SmartCampusApp());

      expect(find.text('Smart Campus'), findsOneWidget);
      expect(find.text('Campus Management System'), findsOneWidget);
      expect(find.text('Welcome Back!'), findsOneWidget);
      expect(
        find.text('Sign in using your institutional account.'),
        findsOneWidget,
      );
      expect(find.text('Institutional ID / Email'), findsOneWidget);
      expect(find.text('Password'), findsOneWidget);
      expect(find.text('Forgot Password?'), findsOneWidget);
      expect(find.text('Sign In'), findsOneWidget);
      expect(
        find.text('Authorized students, staff and administrators only.'),
        findsOneWidget,
      );

      // Ensure removed screens/elements are not present.
      expect(find.text('Get Started'), findsNothing);
      expect(find.text('Choose Your Campus Portal'), findsNothing);
    });

    testWidgets('Renders cleanly on wider tablet viewport without overflow', (
      tester,
    ) async {
      tester.view.physicalSize = const Size(1024, 768);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);

      await tester.pumpWidget(const SmartCampusApp());
      expect(find.text('Welcome Back!'), findsOneWidget);
      expect(find.text('Sign In'), findsOneWidget);
    });

    testWidgets(
      'Validates empty fields, toggles password visibility, and shows demo success message',
      (tester) async {
        await tester.pumpWidget(const SmartCampusApp());

        final fields = find.byType(TextFormField);

        // 1. Both fields empty -> both errors shown.
        await tester.ensureVisible(find.text('Sign In'));
        await tester.tap(find.text('Sign In'));
        await tester.pumpAndSettle();

        expect(
          find.text('Please enter your institutional ID or email.'),
          findsOneWidget,
        );
        expect(find.text('Please enter your password.'), findsOneWidget);

        // 2. Only ID entered -> password validation still triggers.
        await tester.enterText(fields.at(0), '24CS1042@campus.edu');
        await tester.tap(find.text('Sign In'));
        await tester.pumpAndSettle();

        expect(
          find.text('Please enter your institutional ID or email.'),
          findsNothing,
        );
        expect(find.text('Please enter your password.'), findsOneWidget);

        // 3. Toggle password visibility.
        expect(find.byTooltip('Show password'), findsOneWidget);
        await tester.tap(find.byTooltip('Show password'));
        await tester.pumpAndSettle();
        expect(find.byTooltip('Hide password'), findsOneWidget);

        // 4. Forgot Password dialog opens and closes cleanly.
        await tester.tap(find.text('Forgot Password?'));
        await tester.pumpAndSettle();
        expect(find.text('Forgot Password'), findsOneWidget);
        await tester.tap(find.text('Close'));
        await tester.pumpAndSettle();
        expect(find.text('Forgot Password'), findsNothing);

        // 5. Enter password and submit -> demo login success message shown.
        await tester.enterText(fields.at(1), 'demoPass123');
        await tester.tap(find.text('Sign In'));
        await tester.pumpAndSettle();

        expect(
          find.textContaining('Demo login successful for "24CS1042@campus.edu"'),
          findsOneWidget,
        );
      },
    );
  });
}
