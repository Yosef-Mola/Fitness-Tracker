# Fitness Tracker
[Live demo](https://fitness-tracker-app-trs2.onrender.com)

Demo account: `demo` / `demo1234`

> Hosted on free tiers. The backend and the database both sleep when idle,
> so the first request after a pause can take two to three minutes.
> The demo video below shows the app without the wait.



https://github.com/user-attachments/assets/7a3ef0b3-4b6c-4762-8a0e-029f524c217f





A full-stack workout tracker. You create routines, log the weights you lift, and the server refuses a weight jump that is bigger than your own safety limit.

It started as a hackathon project. I later went back through it, connected the safety rule to the logging flow, cleaned up the repository and documented how it works.

## What it does

- Register and log in.
- Build workout routines from 78 built-in exercises, each with a muscle group and default weight, using the searchable picker.
- Log a whole routine for a given date.
- See your recent activity for the last 14 days and whether you are meeting your weekly goal.
- Choose your own **weight-jump limit** (for example +10%, +25% or +40%).

## The safety rule

When you log a workout, the server compares the weight with the **last weight you logged for the same exercise**. If the new weight is higher than `last weight x your limit` (default 1.25, which means +25%), the server rejects the log and returns a message that the UI shows in a red box.

Notes:

- The rule is enforced on the **backend**, not in React, so it also holds if someone calls the API directly.
- When logging a whole routine, the check runs for every exercise first and nothing is saved unless all of them pass.
- The rule applies when you **log** a workout. Editing the planned weight in a routine does not trigger it.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS (loaded from the CDN) |
| Backend | Java 21, Spring Boot, Spring Web, Spring Data JPA |
| Database | H2, stored in a local file |
| API | REST with JSON |

## Architecture in one picture

```
React (localhost:5173)  ->  Controller  ->  Service  ->  Repository  ->  H2 database
                            (routes)       (rules)      (queries)       (fitness_db file)
```

The Spring Boot server runs on `localhost:8080`. A CORS setting allows requests only from the React dev server.

The full details are in the docs:

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): layers, data model and every endpoint.
- [docs/FLOWS.md](docs/FLOWS.md): step-by-step traces of register, login, logging a workout and the safety rule.

## Run it locally

You need JDK 21 and Node.js. Open two terminals.

**1. Backend**, from the project root:

```bash
./mvnw spring-boot:run
```

On Windows PowerShell use `.\mvnw.cmd spring-boot:run`. The server starts on http://localhost:8080 and creates the database file `fitness_db` on first run.

**2. Frontend**, from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

Optional: the H2 console is at http://localhost:8080/h2-console. Use the JDBC URL `jdbc:h2:file:./fitness_db` and the user `sa`. The password is in `application.properties`.

## Known limitations

This is a demo-scope project, and these are the gaps I know about:

- There is no session or token. The logged-in user exists only in React state, so a page refresh logs you out.
- The server trusts the `userId` that the client sends.
- Tests cover startup, exercise seeding and exercise creation. The safety rule has no unit tests yet.

The full list is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#known-limitations).

## Next steps

- Add token-based authentication.
- Replace the hard block with a warning the user can confirm.
- Unit tests for the safety rule.
- Split `App.jsx` into smaller components and improve the design.
