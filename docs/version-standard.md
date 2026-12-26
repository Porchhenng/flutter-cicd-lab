# Standard for version names and delivery

You write a good pull request title and merge it. The project works out the version name, such as `qa/v1.4.0-6`, and publishes it. Nobody types a name or a number.

| I want to | Go to |
|---|---|
| Release my work in a project that has this already | [Do this every day](#do-this-every-day) |
| Add this to a new project | [Set up a project](#set-up-a-project) |
| Fix a problem | [When something goes wrong](#when-something-goes-wrong) |
| Look up a rule | [The rules](#the-rules) |

## Do this every day

### Release a change

1. Open a pull request into `develop`. Start the title with a type:

   | Your change | Title |
   |---|---|
   | Something new | `feat: dark mode` |
   | A repair | `fix: login button` |
   | Users cannot see it | `chore: update packages` |
   | It breaks something old | `feat!: new account system` |

2. Wait until "Tests" and "Title" are green.
3. Press "Squash and merge".
4. If GitHub builds the project, stop here. The version appears by itself.
5. If your own computer builds it, such as a Mac for an iPhone app, run:

   ```sh
   git switch develop
   git pull
   rel
   ```

The last line shows the name, such as `Published dev/v1.4.0-6`.

### Give a round to qa

1. Create the branch:

   ```sh
   git switch develop
   git pull
   git switch -c qa/december
   git push -u origin qa/december
   ```

2. If your own computer builds the project, run `rel`.

To repair something in the round, open a pull request into `qa/december`, and use "Squash and merge".

### Move the round to uat

1. The first time, create the branch from the qa round:

   ```sh
   git fetch
   git push origin origin/qa/december:refs/heads/uat/december
   ```

2. For each later repair, open a pull request from `qa/december` into `uat/december`. The title is free. Press "Create a merge commit". Never squash here, because the version is then too low.
3. If your own computer builds the project, switch to `uat/december`, pull, and run `rel`.

### Release to the public

1. Open a pull request from `uat/december` into `master`.
2. Ask the person who approves releases. The merge is the approval.
3. Press "Create a merge commit".
4. If your own computer builds the project, switch to `master`, pull, and run `rel`. The name is short, such as `v1.4.0`.
5. Open a pull request from `master` into `develop`, and press "Create a merge commit".

### Repair production quickly

1. Create the branch from `master`:

   ```sh
   git switch master
   git pull
   git switch -c hotfix/crash
   ```

2. Open a pull request into `master` with a title such as `fix: crash at start`.
3. Press "Squash and merge", and deliver as in "Release to the public", from step 4.

## Set up a project

The tool [rel](https://github.com/Porchhenng/release-tool) follows this standard. Each project has only its settings, and no copy of the program.

| Project | Does it fit? |
|---|---|
| npm, such as NestJS or a web page | Yes |
| Flutter and Python | Yes. `rel init` finds the commands |
| Another language | Yes, but you write the test and build commands yourself |
| A project without its code on GitHub | No |
| Several apps in one repo, each with its own version | No |
| Upload to TestFlight, the App Store or Google Play | No. You need another tool for that step |
| Work on Windows | Not tested |

You need Git, Node 22 or newer, and the GitHub command `gh`. If the project is in production already, first mark the code that is in production now:

```sh
git tag v1.3.0 COMMIT
git push origin v1.3.0
```

1. Install `rel`, as its [README](https://github.com/Porchhenng/release-tool#install-it) shows. Each person who delivers from their own computer needs it.
2. In the project, run `rel init`. If GitHub must deliver after each merge, run `rel init --github`.
3. Open `delivery.json`, and correct the targets, the branches, and the test and build commands. The build command gets `VERSION` and `BUILD`, so put them inside the product.
4. Try a delivery that publishes nothing:

   ```sh
   rel qa --dry-run
   ```

   The last lines must contain a name, such as `The name would be qa/v1.0.0-1.`

Then follow the steps that `rel init` showed. They include two settings on GitHub: the pull request title for squash merges, and the required checks "Tests" and "Title". The [guide of rel](https://github.com/Porchhenng/release-tool/blob/main/docs/new-project.md) shows every step with its output. It also explains how to deliver after a pull, and how to put a version on a server.

### Make sure that it works

Do these actions once. The setup is finished when every result is correct.

| Do this | Correct result |
|---|---|
| Open a pull request with the title `Dark mode` | "Title" fails |
| Change the title to `feat: dark mode` | "Title" passes |
| Merge it and deliver | A version such as `dev/v1.4.0-6` |
| Look at the version inside the product | The same version and build number |
| Deliver the same code again | Refused, and it shows the existing name |
| Let two people deliver at the same moment | One version |
| Break a test and deliver | Nothing is published |

## When something goes wrong

| You see | Do this |
|---|---|
| "Title" is red | Change the title so that it starts with `feat: `, `fix: ` or another type |
| `Commit your changes first` | Commit, then run the command again |
| `Pull or push first` | Run `git pull`. If you have your own commits, run `git push` |
| `This code is published already as ...` | Nothing. The version exists |
| `Another delivery of this code ... is running` | Wait a few minutes. If that delivery stopped, run the command in the message |
| `does not belong to a target` | Switch to the right branch, or name the target: `rel qa` |
| `The Git server did not answer well` | Run the command again |
| `only a part of the Git history` | Run `git fetch --unshallow`. In a workflow, use `fetch-depth: 0` |
| A test or the build fails | Repair it, then run the command again. A missing build number is normal |
| A wrong version is published | Leave it, repair the code, and publish a new version |

## The rules

### Names

| Version for | Form | Example |
|---|---|---|
| Testers | `TARGET/vVERSION-BUILD` | `qa/v1.4.0-6` |
| The public | `vVERSION` | `v1.4.0` |

A target is who the version is for. The name is a Git tag on the code that was built, and it never moves.

### Branches

| Branch | Target |
|---|---|
| `develop` | dev |
| `qa/december` | qa |
| `uat/december` | uat |
| `pre-release/december` | pre-release, optional between uat and production |
| `master` | production |
| `feature/...`, `hotfix/...` | None |

- Never create a branch called only `qa` or `uat`. Git then refuses `qa/december`.
- Never give a branch a name that looks like a version, such as `qa/v1.4.0-6`.
- Never use `build`, `production`, `feature`, `hotfix` or a command of `rel`, such as `deploy`, as the name of a target.

### Versions

Count from the last production version, and use the largest step.

| Titles since production `1.3.0` | Next version |
|---|---|
| Only `docs: `, `chore: ` and similar types | 1.3.1 |
| At least one `fix: ` | 1.3.1 |
| At least one `feat: ` | 1.4.0 |
| At least one title with `!` | 2.0.0 |

- One feature and five fixes still give 1.4.0. Only the build number changes.
- Before the first production version, the version comes from the project file, such as `package.json`.
- As an exception, you can choose the version: `rel qa 2.0.0`.
- The types are `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `build`, `ci`, `chore`, `style` and `revert`.

### Builds

- All targets share one count of build numbers, and no number is used twice.
- Each target gets its own build, name and tag, even when the code did not change.
- A production version comes only from the production branch.
- If nobody delivers a merge, it has no version. The next delivery contains its changes.
- Never connect a personal computer to a public repo as a runner. A stranger can try to run code on it.

## How it works inside

`rel` does all of this for you. Read it only if you want to change `rel`, or write it again in another language.

### Steps of a delivery

The order matters.

1. Find the target from the branch. Stop if the branch has none and nobody named one.
2. Stop if there are changes that are not committed, or if the server has newer commits on this branch.
3. Close the lock for this commit and target. Stop if it is closed already.
4. Stop if this commit has a version for this target. Show its name.
5. Work out the version.
6. Claim the build number.
7. Test, and build with the version and the build number inside.
8. Publish under the name, and create the tag on the commit that you built.
9. If the target has a deploy command, run it. Only one deploy for each target can run at a time.
10. Open the lock. Do this also after a failure.

### Work out the version

1. Read all tags from the server. Do not trust the tags on the computer, because they can be old.
2. Find the highest tag with only a version, such as `v1.3.0`. Compare the numbers, not the text, because 1.10.0 is higher than 1.9.0.
3. Read all commits that are in the current branch but not in that tag: `git log v1.3.0..HEAD`.
4. For a normal commit, read the first line. For a merge commit from GitHub, read the first line of the body, because GitHub puts the title there.
5. Take the largest step. A body line that starts with `BREAKING CHANGE: ` counts the same as `!`.

This needs the whole Git history. In GitHub Actions, use `fetch-depth: 0`. Stop if the copy has only a part of the history.

### Claim a build number

A tag such as `build/7` is the claim. Git creates a tag only if it does not exist, so two computers can never both create it.

1. Find the highest build number in all tags on the server.
2. Create an annotated tag for the next number, with random text in its message. Push it.
3. If the push is refused because the tag exists, try the next number.
4. If the push fails for another reason, stop.

The random text is necessary. If two people push a tag that is exactly equal, Git reports success to both of them.

Never delete a `build/...` tag. It is the memory of the count.

### Close the lock

The lock works like the claim. It is a ref on the server with the name `refs/deliveries/TARGET/COMMIT`, and it also contains random text.

To open it, delete it only if it is still your own: `git push --force-with-lease=REF:OBJECT origin :REF`. If a computer stops in the middle, the lock stays closed. The message of the next delivery must then show the command that opens it.

### Problems to avoid

The lab found these problems in tests, in real deliveries or in research.

| Problem | Cause | What to do |
|---|---|---|
| Two people get the same build number | The script reads the highest number and adds one, but reserves nothing | Claim the number on the server |
| The same merge is published twice | GitHub creates the tag of a release only after the upload | Close a lock before the build |
| A push waits forever | The connection died, and Git has no time limit | Stop each network step after 30 seconds and try three times |
| A lost answer looks like a failure | The server created the ref, but the answer never arrived | After a failed push, read the ref and compare it with your own |
| A hook runs the tests again for each claim | The push hook runs on every push | Skip the hook for the claim and the lock, because they send no code |
| Git commands in a hook use the wrong repo | Git gives a hook its own `GIT_...` variables | Remove those variables before the hook starts other tools |

## What is tested

These deliveries published real versions with `rel` in December 2026:

- The [Flutter CI/CD lab](https://github.com/Porchhenng/flutter-cicd-lab) published an iPhone simulator app for qa with the button on GitHub.
- Test projects, one of them with NestJS, published versions for dev, qa and production. GitHub also delivered by itself after a merge.

These parts are not tested yet:

- A deploy to a real server on the internet
- Python and Flutter for Android with a real published version
- Daily use in a real project
- Windows

This standard does not cover the upload to an app store. A store can refuse a build number that is lower than the last one it received.
