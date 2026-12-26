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
6. Merge into `master`.

To give people a version after a merge, pull the branch on a Mac and run `./deliver`. Lesson 5 explains it. The titles of the pull requests give the version, so start each title with a type, such as `feat: dark mode` or `fix: login button`.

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

A mock delivery is a numbered GitHub release with the simulator app. The rules for the names are in the [standard](version-standard.md). This lesson shows how to use them here.

A tester installs a version like this:

```sh
gh release download qa/v1.0.0-6 --repo Porchhenng/flutter-cicd-lab
ditto -x -k simulator-app.zip .
xcrun simctl install booted Runner.app
```

Merge into `develop` first, and only then from `develop` into `master`. A pull request merges what its branch contains when you press Merge. So if you merge into `master` first, the newest change from `develop` is left behind.

### Deliver from your Mac

GitHub sometimes has no free Mac, so your own Mac builds the app. You need [rel](https://github.com/Porchhenng/release-tool) and the GitHub command `gh`. After a merge into a branch of a target:

```sh
git switch qa/december
git pull
./deliver
```

You type no target, version or number. `./deliver` is a short name for `rel`, the release tool. It does these steps:

1. It takes the target from the branch. `develop` is for dev, and `master` is for production.
2. It closes a lock, so that nobody else delivers the same merge at the same time.
3. It works out the version from the titles of the pull requests.
4. It claims the next build number with a small tag, such as `build/7`.
5. It runs the tests and builds the app with this version and build number inside.
6. It publishes the app under its name, such as `qa/v1.0.0-7`, and opens the lock.

To try it first, add `--dry-run`. It shows the name, runs the tests and builds the app, but it sends nothing to GitHub. It also works before you commit. A real delivery needs a branch that is pushed to GitHub.

On a branch without a target, such as `feature/login`, name the target yourself. As an exception, you can also type a version:

```sh
./deliver qa
./deliver uat 2.0.0
```

### Deliver after each pull

If you do not want to run the command, let Git run it after each pull that brings new commits:

```sh
git config delivery.afterPull true
```

This is only for your copy of the project. The pull then takes longer, because it tests, builds and publishes. If a delivery fails, run `./deliver` yourself, because a second pull has nothing new.

If you turned on the hooks before December 2026, run `lefthook install` again.

### The release page

If you do not want to type a command, open the release page:

```sh
./deliver --page
```

It runs only on your Mac. You choose the target, see the version and the name, and start a dry run. "Release" stays locked until a dry run of the same target, version and commit passes. The page runs `./deliver` for you, so both ways give the same result.

To add a target, such as `sit`, press "Add" on the page, or write its name in `delivery.json`. That file is the only list of targets, and `./deliver`, the page and the button all read it. Commit the file before you release. To remove a target, delete its name from the list.

### Test several features together

Make one branch for the round, and merge the features into it with pull requests:

```sh
git switch -c qa/december develop
git push -u origin qa/december
```

When qa is finished, open a pull request from `qa/december` into `uat/december`, and merge it with a merge commit. Then deliver again. uat gets its own build, even if the code is the same.

### Deliver from GitHub

A person without a Mac can use the button:

1. Open Actions, then Delivery, then "Run workflow".
2. Choose the branch, such as `qa/december`. It gives the target, and the titles give the version.
3. Press the button.

The button cannot use another target or a version that you choose. On a Mac, `./deliver uat 2.0.0` can.

The button needs a free Mac at GitHub, so it can fail. It then publishes nothing. A push, a merge or a tag does not start a delivery on GitHub.

### The naming rule

`rel` holds the whole rule, and nothing else makes a name. Its own repo has the tests. To see what it would use now, ask it:

```sh
rel version
rel build-number
rel target qa/december
```

`delivery.json` holds the parts that are different in each project: the targets, the branches, and the commands that test and build. The lab had its own copy of the delivery programs until 26 December 2026. Now every project uses the same ones from `rel`.

Do not create a branch called only `qa` or `uat`. Git then refuses every branch that starts with `qa/` or `uat/`. Do not give a branch a version name such as `qa/v1.0.0-23`, because Git cannot tell it from the tag.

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
| The branch gives the target, and the pull request titles give the version | Nobody types a name or a number |
| A delivery claims its build number and closes a lock before it builds | In a trial on 24 December 2026, two people published the same merge at the same time |
| No own Mac works as a GitHub runner | This repo is public, and a stranger could try to run code on that Mac |
| Only "Tests" is required for a merge, for now | The other two checks need a GitHub Mac, and there was often none free. To require them again, add "iPhone simulator build" and "Integration test" to the "Checks must pass" rule |
| `./deliver` builds on your own Mac | GitHub had no free Mac for four tries in a row on 23 and 24 December 2026. The app then comes from your computer, so GitHub's checks still matter |
| Firebase settings in a GitHub secret, the client ID in `Info.plist` | GitHub's secret scanning reports the API key in a public repo. The client ID must be in `Info.plist` |
