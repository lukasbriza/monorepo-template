---
name: native-performance
description: Use when writing, reviewing, or refactoring Expo / React Native screens, lists, animations (Reanimated/Gesture Handler), images, or anything performance-sensitive on the native runtime (JS↔native bridge, UI thread, Metro) in this monorepo. Not for web; that is `web-performance`. Complements `coding-conventions` (references/react-native.md).
---

# React Native / Expo performance

Rules for the **native runtime**: the JS↔native bridge, the UI (compositor) thread, and Metro.
This skill is the native performance axis. Web/Next performance is in `web-performance`; correctness and conventions are in `coding-conventions` (references/react-native.md). When your task touches one of these areas, read the matching `rules/<name>.md` for the reason and a before/after example.

## Rules

### Lists — CRITICAL
- `list-virtualize` — render long or unbounded lists with `FlatList`/`FlashList`, never with `.map()` inside a `ScrollView`.
- `list-render-item-stable` — memoize the row component and keep `renderItem` / `keyExtractor` stable (not inline).

### Animations (Reanimated) — HIGH
- `animation-gpu-props` — animate `transform` / `opacity` (compositor), not layout props (`width`/`height`/`top`).
- `animation-ui-thread` — hold animation values in `useSharedValue` / `useDerivedValue`. Never bounce them through React state.
- `scroll-position-no-state` — drive scroll-linked UI with a shared value, not `useState` (no per-frame re-renders).
- `animation-gestures` — build interactive animations with the Gesture API (`GestureDetector`), not `PanResponder`.

### Images — MEDIUM
- `image-expo-image` — load remote or large images with `expo-image` (disk and memory cache, priority, downscaling).