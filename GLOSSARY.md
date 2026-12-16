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
Publishing a version to the public in an app store. This project does not do releases.
_Avoid_: Deploy, delivery
