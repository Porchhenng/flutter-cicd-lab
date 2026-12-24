# Standard for version names and delivery

This standard gives every version a correct and unique name, and nobody types a name or a number. It is for every kind of project: mobile, web and backend. A team sets it up once.

The lab in this repo is the first project that uses it. [Lesson 5](lessons.md#lesson-5-mock-delivery) shows the commands.

## Names

| Version for | Name | Example |
|---|---|---|
| Testers | `TARGET/vVERSION-BUILD` | `qa/v1.4.0-6` |
| The public | `vVERSION` | `v1.4.0` |

A name is a Git tag, so it always leads to the exact code.

## Fixed rules

These rules are the same in every project.

1. The branch gives the target. A branch such as `qa/december` belongs to qa. One branch belongs to dev, and one belongs to production.
2. No branch is called only `qa` or `uat`, because Git then refuses `qa/december`. The part after the slash never looks like a version.
3. The titles of the pull requests give the version, counted from the last production version.

   | Titles since production `1.3.0` | Version |
   |---|---|
   | Only work that users cannot see, such as `docs: ...` or `chore: ...` | 1.3.1 |
   | At least one `fix: ...` | 1.3.1 |
   | At least one `feat: ...` | 1.4.0 |
   | At least one title with `!`, such as `feat!: ...` | 2.0.0 |

4. Before the first production version, the version comes from the project file.
5. All targets share one count of build numbers. A delivery claims its number on the server before the build starts. A number is never used twice, and gaps are normal.
6. Each target gets its own build, name and tag, even when the code did not change.
7. The version and the build number are inside the app, so a tester can read them there.
8. Only one delivery of the same code for the same target can run at a time.
9. A production version comes only from the production branch. The merge into that branch is the approval.

## What each team chooses

- The list of targets
- Which branch belongs to dev, and which belongs to production
- The file that holds the first version, such as `pubspec.yaml` or `package.json`
- The build and test steps, and where the build runs
- Where testers get the version

## Merging

| Pull request | How to merge | Title |
|---|---|---|
| A feature or a fix | Squash and merge | Must start with a type, such as `feat: dark mode` |
| From one target to the next | Create a merge commit | Free |

Never squash between targets. A squash hides the titles of the features, and the version is then too low.

## The normal path

`feature/login` → `develop` → `qa/december` → `uat/december` → `master`, and then `master` back into `develop`.

Pre-release is optional, between uat and `master`. An urgent fix starts from `master` in a `hotfix/...` branch, goes back into `master`, and then into `develop`. The path is a convention, and nothing enforces it.

## Set up a project

1. Choose the targets and the two single branches.
2. Add the naming rule and its settings to the project.
3. Let the build put the version and the build number inside the app.
4. Add the title check to the pull requests, and make it a required check.
5. On GitHub, set the default message of a squash merge to the title of the pull request.
6. If the project is in production already, add a tag such as `v1.3.0` to the code that is in production. Counting starts there.
7. Run the delivery command once with `--dry-run`.

## When something goes wrong

| Problem | What happens |
|---|---|
| A test or the build fails | Nothing is published. The number stays unused, and the next try gets a new one |
| The connection to GitHub is lost | The rule tries three times and then stops. Run the command again |
| Two people deliver the same merge | The second one stops immediately |
| The same merge is delivered again later | It stops and shows the name that exists already |
| The computer stops during a delivery | The lock stays closed. The next delivery prints the command that opens it |
| Nobody delivers a merge | That merge has no version. The next delivery contains its changes |
| A name was published by mistake | Leave the tag, and publish a new version. A name never changes its meaning |

## Limits

- Two merges before one delivery give one version, which contains both.
- A number shows who claimed first, not who finished first. An app store can refuse a lower number that arrives later.
- The App Store upload is not part of this standard.
