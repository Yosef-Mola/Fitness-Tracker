# Fitness Tracker - Flows

Each flow is one path of a single action, from the click on the screen to the result. The file structure and the full endpoint list are in [ARCHITECTURE.md](ARCHITECTURE.md).

Every flow follows the same route:

```
React (App.jsx) -> Controller -> Service -> Repository -> H2
```

## How to trace a request in the code

1. In `App.jsx`, find the `fetch` call and read its URL and method. With no `method`, the request is a `GET`.
2. In the `controller` folder, search for the end of that URL, for example `/history`.
3. The method with the matching `@GetMapping`, `@PostMapping` or `@DeleteMapping` handles it. It calls a method in the Service.

---

## Flow 1: Register

1. **React:** `handleRegister` checks that the username and password are not empty, then sends `POST /api/auth/register`.
2. **Controller:** `AuthController.register` passes the values to `authService.register`.
3. **Service:** `AuthService.register` asks the Repository whether the name exists (`userRepository.findByUsername(...).isPresent()`).
   - If the name is taken, it throws `RuntimeException("Username already exists!")`.
   - If the name is free, it hashes the password with BCrypt and creates a `User`.
4. **Repository:** `userRepository.save(user)` writes a new row to the `users` table.
5. **Back to the screen:** the server returns the `User` as JSON, or status 500 if an exception was thrown.
   - Success (`res.ok` is `true`): an alert says the account was created and the screen switches to the login form.
   - Failure: an alert shows "Username already exists or error occurred." The message is generic.

```
handleRegister -> POST /api/auth/register -> AuthController.register
-> AuthService.register (is the name taken?) -> userRepository.save -> users
-> alert and switch to the login form
```

---

## Flow 2: Login

1. **React:** `handleLogin` sends `POST /api/auth/login` with the username and password.
2. **Controller:** `AuthController.login` passes them to `authService.login`.
3. **Service:** `AuthService.login` looks up the user by name and verifies the password with the encoder.
   - Unknown user: it throws `RuntimeException("User not found")`.
   - Wrong password: it throws `RuntimeException("Invalid password")`.
   - Otherwise it returns the `User`.
4. **Back to the screen:**
   - Failure: an alert shows "Invalid username or password". The Java error messages stay in the server log.
   - Success: React reads the `User` from the JSON and calls `setCurrentUser(user)`. The state changes from `null` to the user, React redraws, the login form disappears and the dashboard appears.
   - React then loads the user's data: `fetchTargets()` (the shared exercise list), `fetchHistory(user.id)` and `fetchRoutines(user.id)` (data that belongs to this user).

```
handleLogin -> POST /api/auth/login -> AuthController.login
-> AuthService.login (user exists? password matches?) -> returns User
-> setCurrentUser -> the screen changes -> load the user's data
```

---

## Flow 3: Log a whole workout

1. **React:** the user clicks "LOG ENTIRE ROUTINE NOW". `handleLogRoutine` sends `POST /api/workouts/routines/log` with `userId`, `routineId` and a date. With no date, today is used.
2. **Controller:** `WorkoutController.logRoutine` passes the request to `WorkoutService.logEntireRoutine`.
3. **Service:** `logEntireRoutine` loads the user and the exercises of the routine, then works in two passes:
   - If the routine is empty, it returns "WARNING: Routine is empty!".
   - **First loop (check only):** for every exercise, `findWeightJumpWarning` is called with the routine's default weight (see Flow 4). If any exercise has a warning, the method returns `"WARNING: <exercise name> - <warning>"` and nothing is saved.
   - **Second loop (save):** for every exercise it creates a `WorkoutLog` with the user, the exercise, the default weight, sets and reps, and the date, then calls `workoutLogRepository.save(log)`.
4. **Back to the screen:** the server returns a text message. `handleLogRoutine` shows a red box when the message contains `WARNING`. After that, `fetchHistory` reloads the history and the screen updates.

The check runs in a separate loop before saving so the logging is all-or-nothing. With one loop, a failing exercise in the middle would leave the earlier exercises saved and the workout half logged.

```
button -> handleLogRoutine -> POST /api/workouts/routines/log
-> WorkoutController.logRoutine
-> WorkoutService.logEntireRoutine
     loop 1: findWeightJumpWarning for every exercise (return WARNING and stop)
     loop 2: workoutLogRepository.save for every exercise
-> response -> red box if WARNING, otherwise fetchHistory -> the screen updates
```

---

## Flow 4: The weight-jump safety rule

The rule compares the weight about to be logged with the weight of the last logged workout of the same exercise. It lives in one private method, `WorkoutService.findWeightJumpWarning(user, exercise, weight)`.

1. **Find the last workout:** `workoutLogRepository.findFirstByUser_IdAndExercise_IdOrderByDateDescIdDesc` returns the most recent log of this exercise for this user. With no previous log, there is no warning.
2. **Get the threshold:** the user's `customThresholdPercentage`. The user picks 10% (1.10), 25% (1.25) or 40% (1.40) in the "Safety Rule Engine" box, and 1.25 is used when no value is set.
3. **Compare:** if `weight > lastWeight * threshold`, the method returns the warning text "Safety Alert: Weight jump exceeds your custom rule ...". Otherwise it returns `null`, which means the weight is fine.
4. **The callers decide what to do with it:**
   - `logEntireRoutine` returns `"WARNING: <exercise> - <warning>"` and saves nothing (Flow 3). This is the path the UI uses.
   - `recordExercise` (`POST /api/workouts/log`, not used by the UI) throws a `400 Bad Request`.

Example: the last logged squat was 80 kg and the threshold is 1.25. The limit is 80 x 1.25 = 100 kg, so 95 kg is saved and 105 kg is blocked.

The rule is enforced on the server and not in React, so it also applies to requests that do not come from the UI. It runs when a workout is logged. Editing the default weights of a routine is not checked.

---

## Template for a new flow

```
## Flow N: <name of the action>

1. React: which function in App.jsx, which request (method and URL)
2. Controller: which method receives it
3. Service: what is checked and what is decided
4. Repository: what is saved or loaded, and in which table
5. Back to the screen: what the server returns and what the user sees

One-line route:
```
