# Flutter CI/CD Lab

A small Flutter app for learning automatic tests and delivery. It has a login screen and a dashboard, and it runs in the iPhone simulator.

The lesson plan is in [docs/lessons.md](docs/lessons.md), and the project words are in [GLOSSARY.md](GLOSSARY.md).

## Run the app

You need a Mac with Xcode and [FVM](https://fvm.app). FVM reads the Flutter version from `.fvmrc`.

```sh
fvm install
xcrun simctl boot "iPhone 17"
open -a Simulator
fvm flutter run -d "iPhone 17"
```

The app signs in with a real Google account through Firebase. The automatic tests use a fake sign-in, so they need no account and no internet.

The Firebase settings are not in the repo. Before the first run, put `lib/shared/sign_in/firebase_options.dart` on your computer. Ask the owner of the Firebase project for it, or write it from `GoogleService-Info.plist` as `docs/lessons.md` describes in lesson 6. GitHub gets the same file from the `FIREBASE_OPTIONS` secret.

## Turn on the hooks

The hooks check your code before each commit and push. Do this once after you download the project:

```sh
brew install lefthook
lefthook install
```

| Moment | What runs |
|---|---|
| Commit | Formatting and code analysis |
| Push | All tests, then the simulator build |
| Pull | A delivery, but only if you turn it on |

To give people a version, run `./deliver`. It needs [rel](https://github.com/Porchhenng/release-tool), which makes the names and publishes the app. [Lesson 5](docs/lessons.md#deliver-from-your-mac) explains the command, and the [standard](docs/version-standard.md) explains the names.

GitHub runs the same checks on every pull request. It also checks the title, because the titles give the next version.
