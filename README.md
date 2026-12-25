# Block Box

An Android app with block puzzle games. Built with Expo and TypeScript, the same way as Expense
Splitter. You do not need Android Studio.

## Test it on your phone

You need Expo Go for SDK 58 on your phone, from [expo.dev/go](https://expo.dev/go).

1. On GitHub, open **Code → Codespaces → Create codespace on main**. Wait until the setup finishes.
2. In the codespace terminal, run:

   ```bash
   npm start
   ```

3. Scan the QR code with Expo Go. The phone can be on any network.

When a file changes, the phone updates by itself. Stop the app with Ctrl+C. Stop the codespace when you
finish, so it does not use up your free hours.

On your own computer, install [Node.js 22](https://nodejs.org) and run `npm install` first.
`npm run start:lan` is faster there, if the phone is on the same Wi-Fi.

Expo Go cannot show AdMob ads. When ads are added, run **Actions → Android dev build** on GitHub,
install the APK it makes, and use `npm run start:dev-build`.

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
