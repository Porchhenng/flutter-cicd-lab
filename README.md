# Flutter CI/CD Lab

A small Flutter app for learning automatic tests and delivery. It has a login screen and a dashboard, and it runs in the iPhone simulator.

The project words are in [GLOSSARY.md](GLOSSARY.md).

## Run the app

You need a Mac with Xcode and [FVM](https://fvm.app). FVM reads the Flutter version from `.fvmrc`.

```sh
fvm install
xcrun simctl boot "iPhone 17"
open -a Simulator
fvm flutter run -d "iPhone 17"
```

The app uses a fake sign-in for now, so the login button always signs in a sample user.
