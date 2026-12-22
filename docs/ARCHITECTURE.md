# Fitness Tracker - Architecture

A full-stack workout tracker. Users build workout routines, log a whole workout with one click, and review their history and a 14-day consistency view. A server-side safety rule blocks unsafe weight jumps when a workout is logged.

## Tech stack

- **Frontend:** React and Vite (Tailwind is loaded from a CDN)
- **Backend:** Java and Spring Boot (Web, Data JPA)
- **Database:** H2, stored in a local file (`./fitness_db`)

## How a request flows

```
React (App.jsx) -> Controller -> Service -> Repository -> H2
```

React runs on `localhost:5173` and the Java server runs on `localhost:8080`. Every `fetch` in `App.jsx` calls the server on port 8080. The server returns JSON, or plain text for some actions.

## Project structure

```
frontend/src/App.jsx                  the whole UI: state, fetch calls, screens
src/main/java/com/fitnesstracker/api/
  controller/                         receives HTTP requests
  service/                            business rules
  repository/                         database access (Spring Data JPA interfaces)
  model/                              entities, one per database table
  config/CorsConfig.java              allows React on ports 5173 and 3000
  DataInitializer.java                adds two starter exercises on the first run
  ApiApplication.java                 starts the server
src/main/resources/application.properties   H2 and JPA settings
```

## Layers

| Layer | Role | Marked with | Examples |
| --- | --- | --- | --- |
| Controller | Defines the URLs, reads request parameters, returns the response | `@RestController` | `AuthController`, `WorkoutController` |
| Service | Business rules and decisions | `@Service` | `AuthService`, `WorkoutService` |
| Repository | Reads and writes the database | `@Repository` (interface) | `WorkoutLogRepository`, `UserRepository` |
| Model | Describes a database table and its fields | `@Entity` | `User`, `WorkoutLog` |

The names are a convention. What tells Spring the role of a class is the annotation above it.

## Data model

| Entity | What it stores |
| --- | --- |
| `User` | Username, password, and the weight-jump threshold (`customThresholdPercentage`, default 1.25) |
| `ExerciseTarget` | 78 built-in exercises, each with a unique name and muscle group, loaded from `src/main/resources/exercises.json` at startup and shared by all users. The Service checks name uniqueness and a unique column enforces it |
| `WorkoutRoutine` | A named workout template that belongs to a user |
| `RoutineExercise` | An exercise inside a routine: default weight, sets and reps, and the date it was last changed |
| `WorkoutLog` | One history row: user, exercise, weight, sets, reps and date |

`WorkoutSession` and `ExerciseLog` exist in the code but are not used.

## API endpoints

Auth endpoints start with `/api/auth` and workout endpoints with `/api/workouts`.

| Method | Path | Parameters | Called from `App.jsx` |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | username, password | `handleRegister` |
| POST | `/api/auth/login` | username, password | `handleLogin` |
| POST | `/api/auth/rule` | userId, threshold | `handleUpdateRule` |
| GET | `/api/workouts/targets` | none | `fetchTargets` |
| POST | `/api/workouts/targets` | name | `handleCreateExercise` |
| GET | `/api/workouts/history` | userId | `fetchHistory` |
| DELETE | `/api/workouts/history/{logId}` | logId in the path | `handleDeleteLog` |
| GET | `/api/workouts/routines` | userId | `fetchRoutines` |
| POST | `/api/workouts/routines` | userId, name | `handleCreateRoutine` |
| DELETE | `/api/workouts/routines/{routineId}` | routineId in the path | `handleDeleteRoutine` |
| GET | `/api/workouts/routines/exercises` | routineId | `handleSelectRoutine` |
| POST | `/api/workouts/routines/exercise` | routineId, targetId, weight, sets, reps | `handleAddExerciseToRoutine` |
| DELETE | `/api/workouts/routines/exercises/{exerciseId}` | exerciseId in the path | `handleRemoveExercise` |
| POST | `/api/workouts/routines/log` | userId, routineId, date (optional) | `handleLogRoutine` |
| POST | `/api/workouts/log` | userId, targetId, weight, sets, reps | not used by the UI |

## Known limitations

This is a demo-scope project. These are the known gaps:

- `GET /api/workouts/targets` uses the Repository directly, without a Service.
- There is no session or token. The logged-in user lives only in React state, so refreshing the page logs the user out.
- The server trusts the `userId` sent by the client and does not check that it belongs to the caller.
- The weight-jump rule runs when a workout is logged, not when a routine is edited.
- Tests cover startup, exercise seeding and exercise creation, but not the weight-jump rule.

## Next steps

- Add token-based authentication.
- Replace the hard block with a warning that the user can confirm.
- Add unit tests for the weight-jump rule.
- Move from H2 to PostgreSQL.
- Split `App.jsx` into smaller components.
