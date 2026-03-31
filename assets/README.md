# LifePulse Logo Package

## Logo Concept: Score Ring Mark
The app's own score ring IS the brand. A progress arc (partially filled) with a heartbeat pulse inside. The ring represents your life score, the pulse represents vitality and accountability.

## Files Included

### Icon Only (transparent background, 512x512)
- `lifepulse-icon-warm-paper.svg` — Sage green ring + terracotta pulse
- `lifepulse-icon-warm-espresso.svg` — Peach ring + sage pulse  
- `lifepulse-icon-neon-minimal.svg` — Vivid green ring + orange pulse
- `lifepulse-icon-mono-dark.svg` — Dark on light backgrounds
- `lifepulse-icon-mono-light.svg` — Light on dark backgrounds

### App Store Icons (with background fill, 1024x1024, rounded corners)
- `lifepulse-appicon-warm-paper.svg` — Ivory background (DEFAULT - use for App Store / Play Store)
- `lifepulse-appicon-warm-espresso.svg` — Chocolate brown background
- `lifepulse-appicon-neon-minimal.svg` — True black background

### Horizontal Lockups (icon + wordmark, 360x80)
- `lifepulse-lockup-warm-paper.svg` — For light backgrounds
- `lifepulse-lockup-warm-espresso.svg` — For dark backgrounds
- `lifepulse-lockup-neon-minimal.svg` — For dark backgrounds

### Splash Screen
- `lifepulse-splash-icon-warm-paper.svg` — Larger icon for splash/loading screen

## Color Reference

### Warm Paper (default light)
- Ring filled:    #5B8A6A (sage green)
- Ring track:     #E5E0D8 (warm gray)
- Pulse:          #D49568 (terracotta)
- Wordmark:       #2D2A26 (warm dark brown)

### Warm Espresso (default dark)
- Ring filled:    #E8A87C (terracotta peach)
- Ring track:     #3D2E22 (dark brown)
- Pulse:          #7DB88A (muted sage)
- Wordmark:       #F5E6D3 (warm cream)

### Neon Minimal (user-selectable dark)
- Ring filled:    #4ADE80 (vivid green)
- Ring track:     #2A2A2A (near-black)
- Pulse:          #FF6B35 (vivid orange)
- Wordmark:       #E8E8E8 (soft white)

## Usage Notes

- **App icon:** Use the `appicon` variants — they include the background fill and rounded corners. For iOS, the OS clips to a squircle automatically, so the rx="224" rounding is just a guide.
- **Splash screen:** Use the icon-only SVG centered on the theme's background color.
- **In-app header:** Use the horizontal lockup SVGs.
- **Favicon / small sizes:** The icon works down to 32x32 but at 16x16 consider using just the pulse line without the ring.
- **Font:** Lockups use Plus Jakarta Sans Bold (700). If the font isn't loaded, it falls back to system-ui.

## Converting to PNG

Use any SVG-to-PNG tool. For Expo/React Native app icons:
```bash
# Using librsvg (install: brew install librsvg)
rsvg-convert -w 1024 -h 1024 lifepulse-appicon-warm-paper.svg > icon.png

# Or use https://svgtopng.com for quick web conversion
```

For Expo, place the 1024x1024 PNG as `assets/icon.png` in your project.
