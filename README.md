# Antigravity Mascot — `LIFT` (Zero-G Floating Monolith)

A complete multi-platform mascot & IDE theme kit for **Antigravity**, inspired by **TARS** (*Interstellar*) and **Clawd** (Claude Code), styled in **Antigravity Void** (obsidian titanium + luminous cyan-indigo plasma) paired with **4K Cosmic Blue Gargantua** wallpapers.

## What's Inside

| Package / Asset | Description |
| :--- | :--- |
| `packages/core` | Zero-dependency TypeScript kinematic solver for all 8 states (`idle`, `walk`, `pinwheel`, `zerog`, `thinking`, `working`, `celebrate`, `alert`), 16×5 LED dot-matrix engine, 5 Gargantua/Void themes, TARS humor quips, and dual-style (`pixel` / `monolith`) SVG generator. |
| `packages/react` | `<AntigravityMascot />` 60fps interactive React SVG component with shortest-angle pose blending, hover magnetic tilt, and click-to-burst zero-G pulse. |
| `packages/cli` | Clawd-style terminal SDK (`renderMascotBanner`, `createMascotSpinner`) and `ag-mascot` CLI supporting both 20×7 **Clawd Compact** Unicode block art and 34×17 **HD TrueColor Half-Block** kinematic rendering. |
| `packages/vscode-theme` | Installable **Antigravity IDE / VS Code** extension featuring **Antigravity Void (Blue Gargantua)** & **OLED Event Horizon** themes, matched 16-color terminal palette, and a live **LIFT Mascot** Activity Bar sidebar + status bar companion. |
| `apps/playground` | Interactive Vite + React studio with 4K Blue & Gold Gargantua backdrops, live Clawd CLI mirror, TARS calibration dials, SVG export, and 1-click `3840×2160` 4K PNG wallpaper composer. |
| `dist/antigravity-void-gargantua-1.0.0.vsix` | Ready-to-install Antigravity IDE / VS Code theme & mascot extension package. |
| `exports/` | 16 standalone transparent `.svg` poses (8 Chunky 8-Bit + 8 Hi-Bit Monolith in **Antigravity Void**). |
| `wallpapers/` | True 4K (`3840×2160` landscape right/left & `2160×3840` portrait) **Blue Gargantua** & **Gold Gargantua** wallpapers. |

## Quick Start

```bash
pnpm install
pnpm build
pnpm test
```

### Run the Interactive Playground
```bash
pnpm dev
```

### Run the Clawd-Style CLI
```bash
# Welcome banner (Antigravity Void default)
pnpm cli banner

# Interactive keyboard-driven showcase (keys 1-8, m = HD/Compact, t = Theme)
pnpm cli demo

# Single deterministic frame preview
pnpm cli preview --state pinwheel --mode hd --theme antigravity
```

### Install the Antigravity IDE / VS Code Theme & Live Mascot
```bash
# Antigravity IDE
agy --install-extension dist/antigravity-void-gargantua-1.0.0.vsix

# VS Code
code --install-extension dist/antigravity-void-gargantua-1.0.0.vsix
```
Then press `Ctrl+K Ctrl+T` (`Cmd+K Cmd+T` on macOS) and pick **Antigravity Void (Blue Gargantua)** or **Antigravity Void (OLED Event Horizon)**, and click the 4-slab monolith icon in the Activity Bar to launch the live `LIFT` companion!
