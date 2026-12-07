import 'package:material_ui/material_ui.dart';

import 'routes/app_routes.dart';
import 'screens/authentication/login_screen.dart';
import 'theme/app_theme.dart';

/// Root application widget configuring theme and initial route.
class SmartCampusApp extends StatelessWidget {
  const SmartCampusApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Smart Campus',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      initialRoute: AppRoutes.login,
      routes: {
        AppRoutes.login: (_) => const LoginScreen(),
      },
    );
  }
}
