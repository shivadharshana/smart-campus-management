import 'package:material_ui/material_ui.dart';

/// Centralized color palette for the Smart Campus Management System.
///
/// Keeping all brand and semantic colors in one class ensures visual
/// consistency across every screen and makes future theme updates effortless.
abstract final class AppColors {
  /// Deep institutional navy used for primary actions, headers, and branding.
  static const Color primaryNavy = Color(0xFF142B4A);

  /// Modern campus teal used for secondary highlights and interactive accents.
  static const Color teal = Color(0xFF16A6A1);

  /// Pure white surface color for cards, inputs, and elevated containers.
  static const Color white = Color(0xFFFFFFFF);

  /// Soft cool-tinted background for scaffolds and subtle container fills.
  static const Color lightBlueGrey = Color(0xFFEAF1F7);

  /// Warm academic gold accent for badges, crests, and subtle highlights.
  static const Color softGold = Color(0xFFE9B95B);

  /// High-contrast slate color for headings and primary body copy.
  static const Color mainText = Color(0xFF1E293B);

  /// Muted slate color for subtitles, labels, and supporting copy.
  static const Color secondaryText = Color(0xFF64748B);

  /// Subtle hairline border color derived from the light blue-grey palette.
  static const Color border = Color(0xFFD5E1EC);

  /// Subtle shadow tint for soft elevation without harsh dark drop shadows.
  static const Color shadow = Color(0x14142B4A);

  /// Semantic error color for form validation messages.
  static const Color error = Color(0xFFDC2626);
}
