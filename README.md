# TARS — Antigravity Void UI Theme & Live Prompt-Bar Mascot

A one-click installable **Antigravity** UI theme plugin inspired by **TARS** (*Interstellar*) and **Blue Gargantua** — featuring two high-contrast dark presets, matched 4K Blue Gargantua Home & Chat wallpapers, and a **live reactive 8-bit pixel mascot** perched right on your prompt bar that mirrors what Antigravity is doing in real time.

## One-Click Install

### Linux / macOS
```bash
curl -fsSL https://raw.githubusercontent.com/NikhilDasari6/TARS/main/install.sh | sh
```

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/NikhilDasari6/TARS/main/install.ps1 | iex
```

### Or Direct Git Clone
```bash
git clone https://github.com/NikhilDasari6/TARS.git ~/.gemini/config/plugins/tars-theme
```

After installing, open **Antigravity → Settings → Appearance → Preset** (or **Plugins → TARS — Antigravity Void**) and click **Apply** on **Antigravity Void** or **Antigravity Void OLED**.

---

## Included Presets & Wallpapers

| Preset | Surfaces | Accents | Wallpapers |
| :--- | :--- | :--- | :--- |
| **Antigravity Void** | Cosmic navy-obsidian (`#050914`), card `#0A1224`, sidebar `#070C18` | Electric cyan (`#38BDF8`), indigo (`#818CF8`), mint-cyan code (`#67E8F9`), emerald strings (`#6EE7B7`) | 4K Blue Gargantua Home + dimmed Blue Gargantua Chat + Live Prompt-Bar Mascot |
| **Antigravity Void OLED** | True OLED black (`#000000`), card `#060C18` | Same Blue Gargantua accents & WCAG AA syntax palette | 4K Blue Gargantua Home + deep OLED Gargantua Chat + Live Prompt-Bar Mascot |

---

## Live Reactive Prompt-Bar Mascot

Powered by Antigravity lifecycle hooks (`hooks.json` + `scripts/set-state.sh`), the pixel monolith perched on top of your prompt bar automatically switches states to match the agent's live work:

| Agent Activity | Lifecycle Hook | Mascot Behavior |
| :--- | :--- | :--- |
| New chat / waiting | `SessionStart` | Calm breathing & blinking monolith (`idle.svg`) |
| Thinking / reading / searching | `PreInvocation` & read tools | Animated pixel `...` thought bubble (`thinking.svg`) |
| Editing or writing files | `PreToolUse` (`edit*` / `write*`) | Taps pixel keyboard + live code diff monitor (`coding.svg`) |
| Running commands / tests | `PreToolUse` (`run_command` / shell) | Taps pixel keyboard + `>_` terminal monitor (`terminal.svg`) |
| Spawning subagents / swarm | `PreToolUse` (`invoke_subagent` / `swarm`) | 3 mini subagent monoliths on laptops + flying pixel packet (`swarm.svg`) |
| Tool or turn error | `PostToolUse` / `Stop` (`error`) | Rose-red `!!` alert pulse, then settles to idle (`alert.svg`) |
| Turn complete | `Stop` | Happy emerald `^ ^` + pixel sparkles for 4s, then settles to idle (`celebrate.svg`) |

---

## Repository Structure

```text
TARS/
├── plugin.json                        # Antigravity UI plugin manifest
├── hooks.json                         # Lifecycle hooks syncing mascot state
├── install.sh / install.ps1           # One-click installers
├── uninstall.sh                       # Clean uninstaller
├── scripts/
│   └── set-state.sh                   # Fast POSIX state switcher (~15ms)
├── themes/
│   ├── antigravity-void.json          # Cosmic navy-obsidian preset
│   └── antigravity-void-oled.json     # Pure OLED black preset
└── assets/
    ├── logo.png                       # Monolith plugin emblem
    ├── gargantua-blue-home.jpg        # 4K Blue Gargantua Home wallpaper
    ├── gargantua-blue-chat.jpg        # Dimmed Blue Gargantua Chat wallpaper
    └── states/                        # 7 reactive pixel-art mascot SVGs
        ├── idle.svg
        ├── thinking.svg
        ├── coding.svg
        ├── terminal.svg
        ├── swarm.svg
        ├── celebrate.svg
        └── alert.svg
```

## Uninstall

```bash
curl -fsSL https://raw.githubusercontent.com/NikhilDasari6/TARS/main/uninstall.sh | sh
```
