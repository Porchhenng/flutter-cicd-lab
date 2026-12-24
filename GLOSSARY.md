# Flutter CI/CD Lab

A personal project for learning how a mobile app is tested and handed over automatically. The app is small on purpose: the automation is the subject.

## Language

**Check**:
An automatic test of whether a change is good enough to continue. Formatting, code analysis, tests and the build are all checks.
_Avoid_: Deploy, validation

**Delivery**:
Handing a new installable version of the app to testers, without publishing it to the public.
_Avoid_: Deploy, release, publish

**Mock delivery**:
A delivery that stops at an installable simulator version, with no real tester phone or store involved.
_Avoid_: Fake deploy, test deploy

**Release**:
A version approved for the public. How it reaches an app store is a separate subject.
_Avoid_: Deploy, delivery

**Target**:
Who or what a version is for, such as qa, uat or production.
_Avoid_: Environment, stage

**Round**:
A set of features that testers check together and that moves from target to target as one, such as the December round.
_Avoid_: Sprint, batch
