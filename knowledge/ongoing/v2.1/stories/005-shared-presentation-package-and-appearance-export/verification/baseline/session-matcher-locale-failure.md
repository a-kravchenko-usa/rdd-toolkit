# Evidence: the environment-dependent failure in the first baseline run

Story `v3/005`, Slice 1, 2026-12-17. Commit `5a4aeb0732108e4dd2272c1ebbeb2c462ab05516`. No test or production code was changed before, between or after the runs below.

## 1. The failure, under the Python wrapper

Full `npm test`, started 09:21:47-06:00 as a child of a `python3 -I` script that enforced the time allowance. Verbatim from the run's output (full log SHA-256 `71dad109d1a7dc6b070d9a8c6ce01e4fae54feded9625faf4d5ed7bd31d1e697`):

```text
 FAIL  test/session-matcher.test.ts > recognizing the project in a process listing > finds the controlled leftover by its ASCII fragment, which the literal path alone cannot, and matches no unrelated process
AssertionError: expected true to be false // Object.is equality

- Expected
+ Received

- false
+ true

 ❯ test/session-matcher.test.ts:32:75
     30|       expect(named(sibling)).toEqual([shells[2]]);
     31|       // The literal path alone is blind to the process (what the firs…
     32|       expect(table.some((candidate) => candidate.command.includes(mine…
       |                                                                           ^
     33|       // No ordinary process of the machine matches.
     34|       expect(processTable().filter((candidate) => namesPath(candidate,…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 38 passed (39)
      Tests  1 failed | 663 passed (664)
   Start at  09:28:42
   Duration  283.68s (tests 98%, import 2%)
```

## 2. The successful isolated rerun, in the ordinary shell

`npm test -- --workspace tools/distribution -- session-matcher`, started 09:34:36-06:00, no wrapper, `LANG`, `LC_ALL` and `LC_CTYPE` unset. Summary lines from the run's output (full log SHA-256 `b4f1224c462adba944c69c0354d53b05d1d7f1cbf840907786fd1c8d5a59ef12`):

```text
> turbo run build && node tests/reporter/dist/cli.js --workspace tools/distribution -- session-matcher
 ✓ test/session-matcher.test.ts (2 tests) 599ms
   ✓ recognizing the project in a process listing (2)
     ✓ finds the controlled leftover by its ASCII fragment, which the literal path alone cannot, and matches no unrelated process 597ms
 Test Files  1 passed (1)
      Tests  2 passed (2)
   Duration  3.67s (tests 96%, import 2%, transform 2%)
Recorded 2 executed tests (2 passed, 0 failed) at 5a4aeb073210 / clean.
```

## 3. The trigger, shown without the test

The same `/bin/sh` process with a non-ASCII path in its command line, listed by `/bin/ps -ww -o command=`, once with the environment Python gives its children and once with only `LC_CTYPE` removed:

```text
environment given by python      LC_CTYPE=C.UTF-8  LC_ALL=None   -> /bin/sh -c sleep 5; : /tmp/probe-ü-é-日本/project
same, without LC_CTYPE           LC_CTYPE=None     LC_ALL=None   -> /bin/sh -c sleep 5; : /tmp/probe-M-CM-<-M-CM-)-M-fM^WM-%M-fM^\M-,/project
```

Line 32 of the test asserts that the literal path does not appear in the listing. The first environment makes that assertion false; the second makes it true.

## Classification

**Environment-dependent, not flaky.** The outcome is determined by the caller's locale. The mechanism was reproduced directly (section 3); the test itself was executed once in each environment and was not deliberately rerun under UTF-8.
