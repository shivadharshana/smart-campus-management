import 'package:material_ui/material_ui.dart';

import '../theme/app_colors.dart';

/// Visual style variants supported by [CustomButton].
enum CustomButtonVariant { primary, secondary, outlined }

/// Reusable, rounded action button aligned with the Smart Campus theme.
class CustomButton extends StatelessWidget {
  const CustomButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon,
    this.trailingIcon,
    this.variant = CustomButtonVariant.primary,
    this.fullWidth = true,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final IconData? trailingIcon;
  final CustomButtonVariant variant;
  final bool fullWidth;

  @override
  Widget build(BuildContext context) {
    final backgroundColor = switch (variant) {
      CustomButtonVariant.primary => AppColors.primaryNavy,
      CustomButtonVariant.secondary => AppColors.teal,
      CustomButtonVariant.outlined => AppColors.white,
    };

    final foregroundColor = switch (variant) {
      CustomButtonVariant.primary || CustomButtonVariant.secondary =>
        AppColors.white,
      CustomButtonVariant.outlined => AppColors.primaryNavy,
    };

    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(14),
      side: variant == CustomButtonVariant.outlined
          ? const BorderSide(color: AppColors.border, width: 1.2)
          : BorderSide.none,
    );

    final child = Row(
      mainAxisSize: fullWidth ? MainAxisSize.max : MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (icon != null) ...[
          Icon(icon, size: 20),
          const SizedBox(width: 10),
        ],
        Flexible(
          child: Text(
            label,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w600,
              letterSpacing: 0.1,
            ),
          ),
        ),
        if (trailingIcon != null) ...[
          const SizedBox(width: 8),
          Icon(trailingIcon, size: 19),
        ],
      ],
    );

    return SizedBox(
      width: fullWidth ? double.infinity : null,
      height: 54,
      child: ElevatedButton(
        onPressed: onPressed,
        style: ElevatedButton.styleFrom(
          backgroundColor: backgroundColor,
          foregroundColor: foregroundColor,
          disabledBackgroundColor: AppColors.border,
          disabledForegroundColor: AppColors.secondaryText,
          elevation: variant == CustomButtonVariant.outlined ? 0 : 1,
          shadowColor: AppColors.shadow,
          shape: shape,
          padding: const EdgeInsets.symmetric(horizontal: 20),
        ),
        child: child,
      ),
    );
  }
}
