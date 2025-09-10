# Asset Placeholders

This folder should contain:

- `icon.png` - App icon (1024x1024)
- `adaptive-icon.png` - Android adaptive icon foreground (1024x1024)
- `splash.png` - Splash screen image (1242x2436)
- `favicon.png` - Web favicon (48x48)

For development, you can use placeholder images or generate them using Expo's asset tools.

To generate default assets:

```bash
npx expo install expo-constants
npx create-expo-app --template blank-typescript
# Copy assets from the generated template
```

Or use online tools like:

- https://makeappicon.com/ for app icons
- https://appicon.co/ for generating all sizes
- https://apetools.webprofusion.com/app/#/tools/imagegorilla for resizing
