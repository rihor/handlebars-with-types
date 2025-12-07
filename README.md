# VS Code Extension Boilerplate with Bun

A minimal VS Code extension boilerplate using Bun as the package manager.

## Setup

1. Install dependencies:
   ```bash
   bun install
   ```

2. Compile TypeScript:
   ```bash
   bun run compile
   ```

3. Run in development:
   - Open this folder in VS Code
   - Press F5 to launch a new Extension Development Host window
   - Run the "Hello World" command from the Command Palette (Ctrl+Shift+P)

## Scripts

- `bun run compile` - Compile TypeScript to JavaScript
- `bun run watch` - Watch for changes and compile automatically

## Structure

- `src/extension.ts` - Main extension entry point
- `out/` - Compiled JavaScript output
- `package.json` - Extension manifest and dependencies