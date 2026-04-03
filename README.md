# Sticky Notes - Windows Desktop Notes App

A beautiful Windows desktop sticky notes application built with Tauri 2 + SvelteKit + Rust.

## Features

### Core Features
- 📝 **Multi-note Instances** - Create multiple sticky notes with independent colors and titles
- 📅 **Calendar Integration** - Custom 6x7 calendar view with todo indicators
- ✅ **Todo Management** - Create, complete, archive, and delete todos
- 📊 **Statistics** - Real-time progress tracking
- 🎨 **6 Color Themes** - Yellow, Blue, Green, Pink, Purple, Orange

### Data Management
- 💾 **JSON Persistence** - All data stored locally in JSON format
- 📤 **Export/Import** - Backup and restore your data
- 🔄 **Auto Backup** - Automatic periodic backups
- ♻️ **Recycle Bin** - Soft delete with restore capability
- 📦 **Archive** - Archive completed todos

### System Integration
- 🖥️ **Desktop Layer** - Stays on desktop even after Win+D
- 🚀 **Auto Start** - Launch on system startup
- 🖱️ **Global Drag** - Drag window from any empty area
- 🪟 **Borderless Window** - Clean, modern interface

## Tech Stack

- **Frontend**: SvelteKit 5 + TypeScript
- **Backend**: Rust + Tauri 2
- **Storage**: Local JSON files
- **Styling**: CSS Variables + Custom Design System

## Development

### Prerequisites
- Node.js 18+
- Rust toolchain
- Windows OS

### Install Dependencies
```bash
npm install
```

### Run Development Server
```bash
npm run tauri:dev
```

### Build for Production
```bash
npm run tauri:build
```

## Project Structure

```
src/
├── lib/
│   ├── components/     # Svelte components
│   ├── stores/         # Svelte 5 runes stores
│   ├── styles/         # Design system CSS
│   ├── types/          # TypeScript types
│   └── utils/          # Utility functions
├── routes/
│   └── +page.svelte    # Main app page
└── app.html

src-tauri/
├── src/
│   ├── main.rs         # App entry
│   ├── commands.rs     # Tauri commands
│   ├── models.rs       # Data models
│   └── storage.rs      # JSON storage
├── Cargo.toml
└── tauri.conf.json
```

## Usage

1. **Create Todo**: Type in the input box and press Enter
2. **Complete Todo**: Click the checkbox
3. **Edit Todo**: Click on todo text
4. **Delete Todo**: Click the trash icon (moves to recycle bin)
5. **Archive Todo**: Click the archive icon
6. **Calendar**: Click calendar button to select dates
7. **Multi-note**: Click note icon to manage multiple notes
8. **Settings**: Click gear icon for app settings

## License

MIT
