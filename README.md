# OpenWeb Desktop Link Launcher

OpenWeb is a small desktop link launcher built with Electron. It provides an address/search field, quick links, bookmarks, and a local history list. When you choose a URL, OpenWeb hands it to the operating system's default browser using Electron's `shell.openExternal` function. It does **not** display websites inside its own window.

## Features

- Address field for website URLs or search phrases
- Opens links in the operating system's default browser
- Quick links for common websites
- Bookmarks bar (left-click to open; right-click a bookmark to remove it)
- Local history list and clear-history action
- Bookmarks and history saved on the device
- Linux ARM64, Linux x64, Windows, and macOS packaging targets

## Important

This is intentionally a link launcher, not an alternate web browser engine. It does not use a proxy, VPN, alternate DNS resolver, embedded remote web engine, or filtering-bypass feature. On a school-managed or otherwise managed device, follow the administrator's software and website rules. Use the approved managed browser for schoolwork; do not use this project to get around a blocked site. The operating system's default browser and its policies determine how a link is handled.

## Requirements

- Node.js 20.19+ or 22.12+ recommended
- npm
- A supported desktop environment

On ChromeOS, Linux development environment access must be enabled and permitted by the device administrator. A managed Chromebook may not permit Linux apps or separate software installation. The Chromebook model previously described uses an ARM-based MediaTek processor, so use the ARM64 package only if the Linux terminal reports `aarch64`/`arm64`.

## Run from source

```bash
npm install
npm start
```

## Build installers

Linux ARM64:

```bash
npm run dist:linux-arm64
```

Linux x64:

```bash
npm run dist:linux-x64
```

Windows:

```bash
npm run dist:windows
```

macOS:

```bash
npm run dist:mac
```

Build output is written to `release/`.

## ChromeOS architecture check

Inside the Linux terminal:

```bash
uname -m
```

- `aarch64` means ARM64.
- `x86_64` means x64.

If Linux is disabled or restricted by the Chromebook administrator, do not try to work around that restriction.

## Project structure

```text
openweb-desktop/
├── package.json
├── README.md
└── src/
    ├── main.js       # Main process, link opening, and local data
    ├── preload.js    # Small, explicit IPC bridge
    ├── index.html    # Launcher interface
    ├── renderer.js   # Address field, bookmarks, and history
    └── styles.css    # Dark interface styling
```

## Security notes

The app does not load remote websites into an Electron renderer. It uses a local interface with context isolation enabled, Node integration disabled, and sandboxing enabled. Links are normalized and limited to HTTP and HTTPS before being handed to the system browser. Review the [Electron security checklist](https://www.electronjs.org/docs/latest/tutorial/security) before extending the project.
