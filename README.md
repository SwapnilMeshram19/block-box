# Block Box

An Android app with block puzzle games. Built with Expo and TypeScript, the same way as Expense
Splitter. You do not need Android Studio.

## Test it on your phone

You need [Node.js 22](https://nodejs.org) on your computer.

1. On GitHub, open **Actions → Android dev build → Run workflow**. When it finishes, open the run and
   download **block-box-dev**. Unzip it and install the APK on your phone. You do this only once,
   and again when a native library changes.
2. In VS Code, open this folder, then open **Terminal → New Terminal** and run:

   ```bash
   npm install
   npm start
   ```

3. Open **Block Box Dev** on the phone and scan the QR code from the terminal.

When a file changes, the phone updates by itself. `npm run start:lan` is faster, if the phone and the
computer are on the same Wi-Fi.

## Commands

| Command               | What it does                                                 |
| --------------------- | ------------------------------------------------------------ |
| `npm start`           | Starts the app for your phone                                |
| `npm run web`         | Opens the app in a browser, for a quick look                 |
| `npm run check`       | Checks types and code style, and runs all tests              |
| `npm test`            | Runs the tests. They also prove that every level can be won  |
| `npm run levels:make` | Makes candidate levels and prints them. It changes no files  |

## Where things are

| Folder                | What is in it                                          |
| --------------------- | ------------------------------------------------------ |
| `src/app`             | Screens. Each file is one screen                       |
| `src/games/block-fit` | Block fit: rules, pieces, levels and play screen       |
| `src/ui`              | Shared look: colours, buttons, icons, scenes           |
| `src/progress.ts`     | Saved stars, best scores and settings                  |
| `scripts`             | Level maker and solver                                 |

In a dev build every level is open. In the store app, a level opens when you win the one before it.
