# Automatic version names and delivery

The map in `.scratch/automatic-versions/map.md` holds the current state of this plan. It is a local file that is not on GitHub. This file records what was agreed on 24 December 2026.

## Goal

A written standard for version names and delivery, and a working setup in this lab that proves it. A team sets it up once. After that, every version is checked, built, named and published with nobody typing a name or a number.

## Decisions

| Decision | Reason |
|---|---|
| A pull request into a target's branch runs the checks, and each merge gets its own published version | Testers can always get the merged code |
| The standard is for every kind of project | Other teams have the same problem. The lab tests it with a mobile app first |
| The build step uses a local Mac for now | GitHub's Macs were not reliably free |
| The first word of a branch gives its target, such as `qa/december`. No branch is called only `qa` | Nobody has to choose the target, and Git refuses `qa/december` if `qa` exists |
| The normal path is `feature/...`, `develop`, `qa/...`, `uat/...`, `master`, and then `master` back into `develop` | What reaches `master` is the set of features that testers approved together |
| Nothing enforces that path for now | We want to establish the path first, without blocking anyone |
| Each target gets a new build with its own name, number and tag, even when the code did not change | The number inside the app always matches its name |
| After a merge, someone pulls the branch on a Mac and runs `./deliver`, which reads the target from the branch. A hook can run it after a pull, if that person turns it on | It builds exactly the merged code, keeps all the logic in one command, and needs no program that always runs |
| The version comes from pull request titles such as `fix: ...` and `feat: ...`, counted from the last production version | People describe the change, and nobody chooses a number |
| The version always goes up by at least a fix number | A test version never looks like the version that is in production |
| A production version is called `v1.4.0`, and the merge into `master` is its approval | The name is short for the public, and the version count needs a clean tag to start from |
| The rule is one Node file without packages, and other projects get it as an npm package | It works on Mac, Windows and any Git host, and each project can choose when it updates |
| The lab runs the same program files that the standard shows, and only `delivery.json` is its own | Two versions of one program were confusing, and the general one had no real use |
| No self-hosted runner goes on a personal Mac | The project owner ruled it out. GitHub also advises against runners for public repos |
| A release is a version approved for the public. Versions for testers are deliveries | The two need different names and different approval |
| The App Store upload is not included | It needs a paid Apple account, and the naming rule does not depend on it |
| The Lefthook proposal is not included | Its content is decided, and only the presentation is left |

## Steps

1. (Done) Research version tools, build numbers, builds from a local Mac and ways to share the rule.
2. (Done) Decide the target branches, the start of the build, the source of the version number and the production version.
3. (Done) Try automatic deliveries to qa and uat from start to finish.
4. (Done) Write the [standard](version-standard.md).
5. Publish the rule as a package, and try it in a second project.

The research files are in `.scratch/automatic-versions/research/`.
