# Block Box

An Android app with block puzzle games. Built with Expo and TypeScript, the same way as Expense
Splitter. You do not need Android Studio.

## Test it on your phone

You need Expo Go for SDK 58 on your phone, from [expo.dev/go](https://expo.dev/go).

1. On GitHub, open **Code → Codespaces → Create codespace on main**. Wait until the setup finishes.
2. In the codespace terminal, run these. You log in only once in each codespace, with a free account from
   [expo.dev](https://expo.dev/signup).

   ```bash
   npm install
   npx expo login
   npm run start:fast
   ```

3. Scan the QR code with Expo Go. The phone can be on any network.

`npm run start:fast` runs the app at close to its real speed. Use it to judge how smooth a game feels.
`npm start` is slower, but the phone updates by itself when a file changes. Stop the app with Ctrl+C. Stop the codespace when you
finish, so it does not use up your free hours.

On your own computer, install [Node.js 22](https://nodejs.org) and run `npm install` first.
`npm run start:lan` is faster there, if the phone is on the same Wi-Fi.

### Install it as a real app

This is the best way to judge how smooth a game is. It works offline and needs no codespace.

1. GitHub builds the app after each change. Open **Actions → Android test app** and choose the newest
   run with a green tick.
2. Download **block-box-test-app**. Unzip it and install the APK.

Ads will need this test app too, because Expo Go cannot show them.

## Commands

| Command               | What it does                                                |
| --------------------- | ----------------------------------------------------------- |
| `npm run start:fast`  | Starts the app for your phone at close to its real speed    |
| `npm start`           | Starts it so that changes show at once, but slower          |
| `npm run web`         | Opens the app in a browser, for a quick look                |
| `npm run check`       | Checks types and code style, and runs all tests             |
| `npm test`            | Runs the tests. They also prove that every level can be won |
| `npm run levels:make` | Makes candidate levels and prints them. It changes no files |

## Where things are

| Folder                | What is in it                                    |
| --------------------- | ------------------------------------------------ |
| `src/app`             | Screens. Each file is one screen                 |
| `src/games/block-fit` | Block fit: rules, pieces, levels and play screen |
| `src/ui`              | Shared look: colours, buttons, icons, scenes     |
| `src/progress.ts`     | Saved stars, best scores and settings            |
| `scripts`             | Level maker and solver                           |

In Expo Go and in the test app every level is open. In the store app, a level opens when you win the one before it.
