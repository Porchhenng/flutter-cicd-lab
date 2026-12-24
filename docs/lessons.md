# Lessons

This project teaches how a mobile app is tested and delivered automatically. The words "check", "delivery", "mock delivery" and "release" have exact meanings here, and [GLOSSARY.md](../GLOSSARY.md) defines them.

## Progress

Each number links to the ticket for that lesson.

| Lesson | Subject | Status |
|---|---|---|
| [1](https://github.com/Porchhenng/flutter-cicd-lab/issues/3) | The app with a fake sign-in | Done |
| [2](https://github.com/Porchhenng/flutter-cicd-lab/issues/4) | Tests | Done |
| [3](https://github.com/Porchhenng/flutter-cicd-lab/issues/5) | Git hooks | Done |
| [4](https://github.com/Porchhenng/flutter-cicd-lab/issues/6) | GitHub checks and the merge rule | Done |
| [5](https://github.com/Porchhenng/flutter-cicd-lab/issues/7) | Mock delivery | Done |
| [6](https://github.com/Porchhenng/flutter-cicd-lab/issues/8) | Real Google sign-in | Not started |

Lesson 4 came before lesson 3, because we wanted to see the pipeline early.

## The path of a change

1. Create a feature branch from `develop`.
2. Commit. The hook checks the formatting and analyzes the code.
3. Push. The hook runs the tests and then the simulator build.
4. Open a pull request into `develop`. GitHub runs the same checks, and a failed test blocks the merge.
5. Open a pull request from `develop` into `master`. GitHub runs the checks again, plus the integration test.
6. Merge into `master`. GitHub makes a mock delivery.

To give testers a version before it reaches `master`, run `./deliver`. Lesson 5 explains it.

## Lesson 1: the app

The app has a login screen and a dashboard. Both screens know only the contract in `lib/shared/sign_in/sign_in_service.dart`. They do not know which service is behind it, so a fake can replace the real one.

## Lesson 2: tests

| Kind | File | What it checks |
|---|---|---|
| Unit | `test/login/message_for_test.dart` | One function |
| Widget | `test/login/login_screen_test.dart`, `test/dashboard/dashboard_screen_test.dart` | One screen |
| Whole app | `test/app_test.dart` | That the app shows the right screen |
| Structure | `test/structure_test.dart` | That the code is in the right place |

A widget test has three steps: set up the screen, act on it, and check the result. Some tests do not need the second step.

Three points to remember:

- Check what the app produced, not the data that the test created.
- With `findsNothing`, use the exact text from the app. A misspelled text is never on the screen, so the test always passes.
- Break the app on purpose once. If the test still passes, it protects nothing.

The structure test applies three rules:

1. Each feature has its own folder in `lib`.
2. A feature does not import another feature. Shared code goes in `lib/shared`.
3. Only the code in `lib/shared/sign_in` imports Firebase or Google packages.

Each new feature brings its own tests, and all old tests must still pass. Change an old test only when you change that behavior on purpose.

## Lesson 3: Git hooks

`lefthook.yml` lists the commands that run on your computer before a commit and before a push.

1. Replace the four `TODO` words in `lefthook.yml` with commands from `.github/workflows/checks.yml`. Write `fvm` in front of each command.
2. Try both hooks:

   ```sh
   lefthook run pre-commit --force
   lefthook run pre-push --force
   ```

3. Make a bad change, and see the hook refuse it.
4. Commit, push, and open a pull request into `develop`.

After each new copy of the project, run `lefthook install` once. Without it, the hooks do nothing.

## Lesson 4: GitHub checks and the merge rule

`.github/workflows/checks.yml` runs two jobs. `Tests` runs on Linux. `iPhone simulator build` runs on a Mac, and only if `Tests` passes.

The merge rule on `develop` and `master` refuses direct pushes, and it blocks a merge until the "Tests" job passes. The iPhone build and the integration test still run, but since 24 December 2026 they do not block a merge. It does not require a review, because one person works here and GitHub does not let you approve your own pull request.

The workflow saves the packages between runs, but not Flutter itself. In our measurements, loading the large saved copy was not clearly faster than a new download.

The integration test in `integration_test/sign_in_test.dart` runs the app in a simulator. It signs in with the fake service, sees the dashboard and signs out. A widget test draws the screens in a test program, but this test builds the real iPhone app, so it also catches problems in the native part of the app. It runs only for pull requests into `master`, because the build makes it slow.

1. Replace `TODO-1` to `TODO-4` in `sign_in_test.dart`. `test/app_test.dart` has examples of each step.
2. Run it in the simulator:

   ```sh
   fvm flutter test integration_test -d "iPhone 17"
   ```

3. Break the sign-out on purpose, and see the test fail. Then undo the break.
4. Replace `TODO-5` in `checks.yml`, so the job runs only for pull requests into `master`.
5. Add "Integration test" to the required checks. A skipped job counts as passed, so pull requests into `develop` are not blocked. This check is not required for now. The decisions at the end give the reason.

## Lesson 5: mock delivery

`.github/workflows/deliver.yml` starts after a merge into `master`. It calls `checks.yml`, so the commands stay in one place. When the checks pass, it publishes the same app that they built, as a numbered GitHub pre-release.

1. Replace the five `TODO` words in `deliver.yml`. The comment above each part explains what it needs.
2. Commit, push, and open a pull request into `develop`.
3. Merge `develop` into `master`, and see the first delivery appear.
4. Download that version and install it in your simulator, as a tester does.

The first delivery was `v1.0.0-build.1`. A tester installs a version like this:

```sh
gh release download v1.0.0-build.1 --repo Porchhenng/flutter-cicd-lab
ditto -x -k simulator-app.zip .
xcrun simctl install booted Runner.app
```

Merge into `develop` first, and only then from `develop` into `master`. A pull request merges what its branch contains when you press Merge. So if you merge into `master` first, the newest change from `develop` is left behind.

### Deliver from your Mac

GitHub sometimes has no free Mac, and then a delivery waits or stops. This command builds the app on your own Mac and publishes it on the same kind of release page:

```sh
./deliver
```

It pushes your branch, so the push hook runs the tests and the build. Then it makes the name, such as `qa/v1.0.0-24`, and uploads the app. The version comes from `pubspec.yaml`, and the build number is the next free one. You can also choose the target and the version:

```sh
./deliver uat
./deliver qa 1.4.0
```

To try it first, add `--dry-run`. It shows the name, runs the tests and builds the app, but it sends nothing to GitHub. It also works before you commit:

```sh
./deliver uat 1.4.0 --dry-run
```

If you do not want to type a command, open the release page:

```sh
./deliver --page
```

It runs only on your Mac. You choose the target and the version, see the name, and start a dry run. "Release" stays locked until a dry run of the same target, version and commit passes. The page runs `./deliver` for you, so both ways give the same result.

To add a target, such as `sit`, press "Add" on the page, or type this command:

```sh
tool/targets.sh add sit
```

Both ways change the `options` line in `deliver.yml`, which is the only list of targets. `./deliver`, the page and the button all read it. Commit the file before you release. The button on GitHub shows the new target after the change is in `master`. To remove a target, delete its name from that line.

To test several features together, merge them into one `qa/...` branch and deliver once:

```sh
git switch -c qa/december-features develop
git merge feature/one
git merge feature/two
git merge feature/three
./deliver
```

A normal `git push` publishes nothing. For a `qa/...` or `hotfix/...` branch, GitHub runs the checks after the push.

### Deliver from GitHub

A person without a Mac can use the button:

1. Open Actions, then Delivery, then "Run workflow".
2. Choose the branch, which can be a feature branch.
3. Choose the target, such as `qa` or `uat`.
4. Type the version, such as `1.4.0`, and press the button.

The button appears only after this workflow file is in `master`. A merge into `master` or a pushed tag also starts a delivery on GitHub.

### Delivery names

Every target uses the same format: who gets it, the version, and the build number.

| Target | Name |
|---|---|
| `qa` | `qa/v1.0.0-24` |
| `pre-release` | `pre-release/v1.0.0-25` |
| `uat` | `uat/v1.0.0-26` |
| `dev` | `dev/v1.0.0-27` |

`./deliver` and the button make a name in these steps:

1. Take the target that you choose. `./deliver` uses `qa` if you choose nothing.
2. Take the version that you type. If you type nothing, take it from `pubspec.yaml`.
3. Find the highest build number in the version tags on GitHub, and add one. All targets share this count.
4. Join the three parts into the name.
5. Stop if the name exists already.
6. Build the app with this version and build number inside, and publish it under the name.

If you push a tag yourself, the name is the tag, and the version and build number come from it.

A tag in any other format starts nothing. GitHub runs the workflow file from the commit that you tag or the branch that you choose, so an older branch needs the newest `develop` first.

The release title says which branch the app came from, such as `qa/v1.0.0-24 from qa/login`. You can have many `qa/...` and `hotfix/...` branches at the same time.

Do not create a branch called only `qa` or `hotfix`. Git then refuses every branch that starts with `qa/` or `hotfix/`. Do not give a branch a version name such as `qa/v1.0.0-23`, because Git cannot tell it from the tag.

## Lesson 6: real Google sign-in

The app now signs in with a real Google account through Firebase. `lib/shared/sign_in/firebase_sign_in_service.dart` follows the same contract as the fake, so the screens did not change. The automatic tests still use the fake.

1. Create a Firebase project, turn on Google sign-in, and add the iOS app with the bundle ID `com.porchhenng.fluttercicdlab`.
2. Download `GoogleService-Info.plist`. Copy its values into `lib/shared/sign_in/firebase_options.dart`, and copy `CLIENT_ID` and `REVERSED_CLIENT_ID` into `ios/Runner/Info.plist`.
3. Give the settings file to GitHub as a secret. The secret holds the file in base64, a text form that keeps every character exactly:

   ```sh
   base64 -i lib/shared/sign_in/firebase_options.dart | gh secret set FIREBASE_OPTIONS
   ```
4. Sign in by hand in the simulator. Close the app, open it again, and see that it remembers you.
5. Make sure that all old tests still pass without changes.

`firebase_options.dart` is not in the repo. Each job in `checks.yml` writes it from the secret before it starts. The values are not real secrets, because every copy of the app contains them, but GitHub's secret scanning reports the API key in a public repo. A secret keeps the key out of the repo. The Google client ID in `Info.plist` stays in the repo, because the app reads it from there.

Restrict the API key in the Google Cloud console, so that it works only for this app and only for Firebase. A restriction protects the key even after somebody copies it out of an installed app.

## Decisions

| Decision | Reason |
|---|---|
| iPhone simulator only | It needs no paid Apple account and no signing |
| Public repo | GitHub's standard Mac computers are free for public repos |
| Tests before the build | The tests are faster, so you see a mistake sooner |
| A fake sign-in in tests | A real Google login in an automatic test is unreliable |
| One exact Flutter version in `.fvmrc` | Your Mac and GitHub then use the same version |
| No coverage target | A percentage is easy to reach with weak tests |
| Two workflow files, one for checks and one for delivery | Checks run on code that nobody approved yet, so they must not be able to publish |
| Delivery names that start with the target, such as `qa/v1.0.0-23` | Testers can get a feature before it reaches `master`, and the name says who it is for |
| Only "Tests" is required for a merge, for now | The other two checks need a GitHub Mac, and there was often none free. To require them again, add "iPhone simulator build" and "Integration test" to the "Checks must pass" rule |
| `./deliver` builds on your own Mac | GitHub had no free Mac for four tries in a row on 23 and 24 December 2026. The app then comes from your computer, so GitHub's checks still matter |
| Firebase settings in a GitHub secret, the client ID in `Info.plist` | GitHub's secret scanning reports the API key in a public repo. The client ID must be in `Info.plist` |
