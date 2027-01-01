import { useState } from 'react';
import './App.css';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [authView, setAuthView] = useState('login'); // 'login' | 'register'
  const [activeView, setActiveView] = useState('Today');

  const [targets, setTargets] = useState([]);
  const [threshold, setThreshold] = useState('1.10');

  const [history, setHistory] = useState([]);
  const [resultMessage, setResultMessage] = useState(null);
  const [resultType, setResultType] = useState('');

  const [routines, setRoutines] = useState([]);
  const [selectedRoutine, setSelectedRoutine] = useState(null);
  const [routineExercises, setRoutineExercises] = useState([]);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [rTarget, setRTarget] = useState('');
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [exerciseMuscleGroup, setExerciseMuscleGroup] = useState('All');
  const [exercisePickerOpen, setExercisePickerOpen] = useState(false);
  const [rWeight, setRWeight] = useState('');
  const [rSets, setRSets] = useState('');
  const [rReps, setRReps] = useState('');
  const [routineExerciseFormOpen, setRoutineExerciseFormOpen] = useState(false);
  const [editingRoutineExerciseId, setEditingRoutineExerciseId] = useState(null);

  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [newExerciseName, setNewExerciseName] = useState('');
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showWakeMessage, setShowWakeMessage] = useState(false);

  const editingRoutineExercise = routineExercises.find(ex => ex.id === editingRoutineExerciseId);
  const selectedTarget = targets.find(target => String(target.id) === String(rTarget));
  const searchTerm = exerciseSearch.trim().toLowerCase();
  const exerciseMuscleGroups = ['All', 'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Glutes', 'Core', 'Cardio'];
  const filteredTargets = targets.filter(target =>
    target.name.toLowerCase().includes(searchTerm) &&
    (exerciseMuscleGroup === 'All' || target.muscleGroup === exerciseMuscleGroup)
  );

  const [weeklyGoal, setWeeklyGoal] = useState(() => {
    return parseInt(localStorage.getItem('weeklyGoal')) || 3;
  });

  const handleGoalChange = (e) => {
    const val = parseInt(e.target.value);
    setWeeklyGoal(val);
    localStorage.setItem('weeklyGoal', val);
  };

  const daysList = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateString = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const displayLabel = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    daysList.push({ dateString, displayLabel });
  }

  const recentHistory = history.filter(log => daysList.some(dayObj => dayObj.dateString === log?.date));
  const achieved14Days = daysList.filter(dayObj => history.some(log => log?.date === dayObj.dateString)).length;
  const target14Days = weeklyGoal * 2;
  const isGoalMet = achieved14Days >= target14Days;

  // Login handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    const wakeTimer = setTimeout(() => setShowWakeMessage(true), 2000);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      if (res.ok) {
        const user = await res.json();
        setCurrentUser(user);
        setThreshold(user?.customThresholdPercentage || 1.10);
        fetchTargets();
        fetchHistory(user?.id);
        fetchRoutines(user?.id);
      } else { alert("Invalid username or password"); }
    } catch (err) { console.error(err); alert("Error connecting to server"); }
    finally {
      setBusy(false);
      clearTimeout(wakeTimer);
      setShowWakeMessage(false);
    }
  };

  // Register handler
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!username || !password) { alert("Please enter username and password."); return; }
    setBusy(true);
    const wakeTimer = setTimeout(() => setShowWakeMessage(true), 2000);
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      if (res.ok) {
        alert("Account created successfully! Please log in.");
        setAuthView('login');
      } else {
        alert("Username already exists or error occurred.");
      }
    } catch (err) { console.error(err); }
    finally {
      setBusy(false);
      clearTimeout(wakeTimer);
      setShowWakeMessage(false);
    }
  };

  const fetchTargets = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/workouts/targets`);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setTargets(data);
        if (!rTarget) setRTarget(data[0].id);
      }
    } catch (err) { console.error(err); }
  };

  const fetchHistory = async (userId) => {
    try {
      const res = await fetch(`${API_BASE}/api/workouts/history?userId=${userId}`);
      const data = await res.json();
      if (Array.isArray(data)) setHistory(data);
    } catch (err) { console.error(err); }
  };

  const handleCreateExercise = async (e) => {
    e.preventDefault();
    if (!newExerciseName) return;
    try {
      const res = await fetch(`${API_BASE}/api/workouts/targets?name=${encodeURIComponent(newExerciseName)}`, { method: 'POST' });
      if (res.ok) {
        const created = await res.json();
        setNewExerciseName('');
        setShowAddExercise(false);
        setRoutineExerciseFormOpen(false);
        setEditingRoutineExerciseId(null);
        setRWeight('');
        setRSets('');
        setRReps('');
        setUpdateError('');
        fetchTargets();
        setRTarget(created.id);
      }
    } catch (err) { console.error(err); }
  };

  const fetchRoutines = async (userId) => {
    try {
      const res = await fetch(`${API_BASE}/api/workouts/routines?userId=${userId}`);
      const data = await res.json();
      setRoutines(data);
      if (data.length > 0) {
        handleSelectRoutine(data[0]);
      } else {
        setSelectedRoutine(null);
        setRoutineExercises([]);
      }
    } catch (err) { console.error(err); }
  };

  const handleSelectRoutine = async (routine) => {
    if (!routine) return;
    setSelectedRoutine(routine);
    setRoutineExerciseFormOpen(false);
    setEditingRoutineExerciseId(null);
    setShowAddExercise(false);
    setUpdateError('');
    try {
      const res = await fetch(`${API_BASE}/api/workouts/routines/exercises?routineId=${routine.id}`);
      const data = await res.json();
      setRoutineExercises(data);
    } catch (err) { console.error(err); }
  };

  const handleCreateRoutine = async (e) => {
    e.preventDefault();
    if (!newRoutineName) return;
    try {
      const res = await fetch(`${API_BASE}/api/workouts/routines?userId=${currentUser.id}&name=${encodeURIComponent(newRoutineName)}`, { method: 'POST' });
      if (res.ok) {
        setNewRoutineName('');
        fetchRoutines(currentUser.id);
      }
    } catch (err) { console.error(err); }
  };

  const handleAddExerciseToRoutine = async (e) => {
    e.preventDefault();
    if (!selectedRoutine || !rTarget || !rWeight || !rSets || !rReps) return;

    // 1. איפוס הודעת השגיאה בכל פעם שלוחצים Update
    setUpdateError("");

    try {
      const res = await fetch(`${API_BASE}/api/workouts/routines/exercise?routineId=${selectedRoutine.id}&targetId=${rTarget}&weight=${rWeight}&sets=${rSets}&reps=${rReps}`, { method: 'POST' });

      if (res.ok) {
        handleSelectRoutine(selectedRoutine);
        setRWeight('');
        setRSets('');
        setRReps('');
        setRoutineExerciseFormOpen(false);
        setEditingRoutineExerciseId(null);
        setShowAddExercise(false);
      } else {
        // 2. תפיסת שגיאת 400 ממנוע הבטיחות בשרת
        if (res.status === 400) {
          // Spring Boot מחזיר אובייקט JSON שמכיל את השדה message
          const errorData = await res.json();
          setUpdateError(errorData.message);
        } else {
          setUpdateError("אירעה שגיאה בעדכון התרגיל.");
        }
      }
    } catch (err) {
      console.error(err);
      setUpdateError("שגיאת תקשורת עם השרת.");
    }
  };

  const handleEditExerciseClick = (ex) => {
    setRTarget(ex.exercise.id);
    setRWeight(ex.defaultWeight);
    setRSets(ex.defaultSets);
    setRReps(ex.defaultReps);
    setRoutineExerciseFormOpen(true);
    setEditingRoutineExerciseId(ex.id);
    setShowAddExercise(false);
    setUpdateError('');
  };

  const handleLogRoutine = async () => {
    if (!selectedRoutine) return;
    setBusy(true);
    const wakeTimer = setTimeout(() => setShowWakeMessage(true), 2000);
    try {
      const res = await fetch(`${API_BASE}/api/workouts/routines/log?userId=${currentUser.id}&routineId=${selectedRoutine.id}&date=${logDate}`, { method: 'POST' });
      const msg = await res.text();

      if (msg.includes('WARNING')) {
        setResultMessage(msg);
        setResultType('error');
      } else {
        setResultMessage(null);
        setResultType('');
      }

      fetchHistory(currentUser.id);
    } catch (err) { console.error(err); }
    finally {
      setBusy(false);
      clearTimeout(wakeTimer);
      setShowWakeMessage(false);
    }
  };

  const handleUpdateRule = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`${API_BASE}/api/auth/rule?userId=${currentUser.id}&threshold=${threshold}`, { method: 'POST' });
      if (res.ok) {
        const updated = await res.json();
        setCurrentUser(updated);
        alert("Custom rule updated successfully!");
      }
    } catch (err) { alert("Failed to update rule"); }
  };

  const handleDeleteRoutine = async (routineId) => {
    if (!window.confirm("Are you sure you want to delete this ENTIRE routine?")) return;
    try {
      const res = await fetch(`${API_BASE}/api/workouts/routines/${routineId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchRoutines(currentUser.id);
      }
    } catch (err) { console.error(err); }
  };

  const handleRemoveExercise = async (exerciseId) => {
    if (!window.confirm("Remove this exercise from the routine?")) return;
    try {
      const res = await fetch(`${API_BASE}/api/workouts/routines/exercises/${exerciseId}`, { method: 'DELETE' });
      if (res.ok) {
        handleSelectRoutine(selectedRoutine);
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteLog = async (logId) => {
    if (!window.confirm("Are you sure you want to delete this workout log?")) return;
    try {
      const res = await fetch(`${API_BASE}/api/workouts/history/${logId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchHistory(currentUser.id);
      }
    } catch (err) { console.error(err); }
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 px-4 py-6 sm:px-6">
      <div className="max-w-2xl w-full mx-auto space-y-4">
        <header className="flex items-center justify-between gap-4 border-b border-neutral-200 pb-4">
          <h1 className="text-xl font-bold tracking-tight">Fitness Tracker</h1>
          {currentUser && (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-neutral-600">{currentUser?.username}</span>
              <button onClick={() => setCurrentUser(null)} className="bg-white hover:bg-neutral-50 border border-neutral-300 px-3 py-1.5 rounded-lg">Logout</button>
            </div>
          )}
        </header>

        {!currentUser ? (
          <div className="bg-white rounded-xl shadow-sm p-5 border border-neutral-200 max-w-md mx-auto text-center space-y-4">
            {authView === 'login' && (
              <>
                <h2 className="text-xl font-bold tracking-tight">Login</h2>
                <form onSubmit={handleLogin} className="space-y-3">
                  <input type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full bg-white border border-neutral-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-blue-600" required />
                  <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-white border border-neutral-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-blue-600" required />
                  {showWakeMessage && (
                    <div className="p-4 rounded-lg text-sm font-medium bg-blue-50 border border-blue-200 text-blue-700">
                      Waking up the server. On the free tier this can take up to three minutes.
                    </div>
                  )}
                  <button type="submit" disabled={busy} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition text-sm disabled:opacity-50 disabled:cursor-not-allowed">Log in</button>
                </form>
                <div className="border-t border-neutral-200 pt-4 space-y-2">
                  <p className="text-xs text-neutral-500">Don't have an account?</p>
                  <button type="button" onClick={() => setAuthView('register')} className="bg-white hover:bg-neutral-50 text-neutral-700 font-semibold px-3 py-2 rounded-lg transition text-xs border border-neutral-300">Create new account</button>
                </div>
              </>
            )}

            {authView === 'register' && (
              <>
                <h2 className="text-xl font-bold tracking-tight">Create New Account</h2>
                <form onSubmit={handleRegister} className="space-y-3">
                  <input type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full bg-white border border-neutral-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-blue-600" required />
                  <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-white border border-neutral-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-blue-600" required />
                  {showWakeMessage && (
                    <div className="p-4 rounded-lg text-sm font-medium bg-blue-50 border border-blue-200 text-blue-700">
                      Waking up the server. On the free tier this can take up to three minutes.
                    </div>
                  )}
                  <button type="submit" disabled={busy} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition text-sm disabled:opacity-50 disabled:cursor-not-allowed">Register</button>
                </form>
                <div className="border-t border-neutral-200 pt-4">
                  <button onClick={() => setAuthView('login')} className="text-xs text-neutral-500 hover:underline bg-transparent border-none cursor-pointer">Already have an account? Log in</button>
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            <nav aria-label="Main navigation" className="flex flex-wrap gap-2 border-b border-neutral-200 pb-2">
              {['Today', 'Routines', 'History'].map(view => (
                <button
                  key={view}
                  type="button"
                  onClick={() => setActiveView(view)}
                  aria-current={activeView === view ? 'page' : undefined}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeView === view
                    ? 'bg-blue-600 text-white'
                    : 'text-neutral-600 hover:bg-neutral-100'
                    }`}
                >
                  {view}
                </button>
              ))}
            </nav>

            {activeView === 'Today' && (
              <div className="space-y-4">
                <section className="bg-white rounded-xl shadow-sm p-4 border border-neutral-200">
                  <h2 className="text-base font-semibold mb-3">Today</h2>
                  {routines.length > 0 ? (
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-neutral-600 mb-1">Select Routine</label>
                      <select
                        className="max-w-full bg-white border border-neutral-300 rounded-lg px-3 py-2 text-sm"
                        value={selectedRoutine?.id || ''}
                        onChange={(e) => handleSelectRoutine(routines.find(r => r.id === parseInt(e.target.value)))}
                      >
                        {routines.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                    </div>
                  ) : (
                    <p className="text-sm text-neutral-500 mb-4">Create a routine in Routines to get started.</p>
                  )}

                  {selectedRoutine && (
                    <>
                      <h3 className="text-sm font-medium mb-2">{selectedRoutine.name}</h3>
                      {routineExercises.length > 0 ? (
                        <ul className="divide-y divide-neutral-200 border-y border-neutral-200 mb-4">
                          {routineExercises.map(ex => (
                            <li key={ex.id} className="py-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm">
                              <span className="font-medium">{ex.exercise.name}</span>
                              <span className="text-neutral-500">
                                {ex.defaultWeight}kg, {ex.defaultSets} sets, {ex.defaultReps} reps
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-neutral-500 mb-4">No exercises in this routine yet.</p>
                      )}

                      <label className="block text-sm font-medium text-neutral-600 mb-1">Workout Date (Retroactive Logging):</label>
                      <input
                        type="date"
                        value={logDate}
                        onChange={(e) => setLogDate(e.target.value)}
                        className="max-w-full bg-white border border-neutral-300 rounded-lg px-3 py-2 text-sm mb-2 cursor-pointer focus:outline-none focus:border-blue-600"
                      />
                      {showWakeMessage && (
                        <div className="p-4 rounded-lg text-sm font-medium bg-blue-50 border border-blue-200 text-blue-700">
                          Waking up the server. On the free tier this can take up to three minutes.
                        </div>
                      )}
                      <button onClick={handleLogRoutine} disabled={busy} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition text-sm disabled:opacity-50 disabled:cursor-not-allowed">
                        LOG ENTIRE ROUTINE NOW
                      </button>
                    </>
                  )}
                </section>

                {resultMessage && resultType === 'error' && (
                  <div className="p-4 rounded-lg text-sm font-medium bg-red-50 border border-red-200 text-red-700">
                    {resultMessage}
                  </div>
                )}
              </div>
            )}

            {activeView === 'Routines' && (
              <div className="space-y-3">
                <section className="bg-white rounded-xl shadow-sm p-4 border border-neutral-200">
                  <h2 className="text-base font-semibold mb-3">My Workout Routines</h2>
                  {routines.length > 0 ? (
                    <div className="flex items-center gap-2 mb-3">
                      <select
                        className="min-w-0 flex-1 bg-white border border-neutral-300 rounded-lg px-3 py-2 text-sm"
                        value={selectedRoutine?.id || ''}
                        onChange={(e) => handleSelectRoutine(routines.find(r => r.id === parseInt(e.target.value)))}
                      >
                        {routines.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                      {selectedRoutine && (
                        <button onClick={() => handleDeleteRoutine(selectedRoutine.id)} title="Delete Routine" className="shrink-0 bg-white text-neutral-600 border border-neutral-300 hover:bg-neutral-100 px-2.5 py-1.5 rounded-lg transition text-xs">
                          Delete
                        </button>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-neutral-500 mb-3">No routines yet.</p>
                  )}
                  <form onSubmit={handleCreateRoutine} className="flex items-center gap-2">
                    <input type="text" placeholder="New routine name" value={newRoutineName} onChange={e => setNewRoutineName(e.target.value)} className="min-w-0 flex-1 bg-white border border-neutral-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-600" />
                    <button type="submit" className="shrink-0 bg-white hover:bg-neutral-100 border border-neutral-300 px-3 py-2 rounded-lg text-sm font-medium">Create</button>
                  </form>
                </section>

                <section className="bg-white rounded-xl shadow-sm p-4 border border-neutral-200">
                  <h2 className="text-base font-semibold mb-3">
                    Edit Exercises: {selectedRoutine ? selectedRoutine.name : 'Select a routine in Today'}
                  </h2>
                  {selectedRoutine ? (
                    <>
                      <div className="flex min-w-0 items-center gap-2 mb-3">
                        <select
                          aria-label="Select an exercise to edit"
                          value={editingRoutineExerciseId == null ? '' : String(editingRoutineExerciseId)}
                          onChange={(e) => {
                            const exercise = routineExercises.find(ex => String(ex.id) === e.target.value);
                            if (exercise) {
                              handleEditExerciseClick(exercise);
                            } else {
                              setRoutineExerciseFormOpen(false);
                              setEditingRoutineExerciseId(null);
                              setRWeight('');
                              setRSets('');
                              setRReps('');
                              setUpdateError('');
                            }
                          }}
                          className="min-w-0 flex-1 bg-white border border-neutral-300 rounded-lg px-2 py-2 text-sm"
                        >
                          <option value="">Select an exercise to edit</option>
                          {routineExercises.map(ex => (
                            <option key={ex.id} value={ex.id}>{ex.exercise.name}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            setRoutineExerciseFormOpen(true);
                            setEditingRoutineExerciseId(null);
                            setShowAddExercise(false);
                            setExerciseSearch('');
                            setExerciseMuscleGroup('All');
                            setExercisePickerOpen(true);
                            setNewExerciseName('');
                            setRWeight('');
                            setRSets('');
                            setRReps('');
                            setUpdateError('');
                          }}
                          className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-semibold transition"
                        >
                          Add exercise
                        </button>
                      </div>
                      {(editingRoutineExercise || routineExerciseFormOpen) ? (
                        <div className="pt-2 border-t border-neutral-200">
                          {updateError && (
                            <div className="p-2 mb-2 rounded-lg text-sm font-medium bg-red-50 border border-red-200 text-red-700">
                              {updateError}
                            </div>
                          )}
                          <form
                            onSubmit={showAddExercise ? handleCreateExercise : handleAddExerciseToRoutine}
                            className="space-y-2"
                          >
                            {editingRoutineExercise ? (
                              <h3 className="text-sm font-medium">{editingRoutineExercise.exercise.name}</h3>
                            ) : (
                              <>
                                {!showAddExercise && exercisePickerOpen && (
                                  <div className="space-y-2">
                                    <input
                                      type="text"
                                      placeholder="Search exercise..."
                                      value={exerciseSearch}
                                      onChange={(e) => setExerciseSearch(e.target.value)}
                                      className="w-full min-w-0 bg-white border border-neutral-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                                    />
                                    <div className="flex flex-wrap gap-1.5">
                                      {exerciseMuscleGroups.map(muscleGroup => (
                                        <button
                                          key={muscleGroup}
                                          type="button"
                                          aria-pressed={exerciseMuscleGroup === muscleGroup}
                                          onClick={() => setExerciseMuscleGroup(muscleGroup)}
                                          className={`flex items-center gap-1 rounded-full border px-2 py-1 text-xs transition ${exerciseMuscleGroup === muscleGroup
                                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                                            : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                                            }`}
                                        >
                                          {muscleGroup !== 'All' && muscleGroup !== 'Cardio' && (
                                            <img
                                              src={`/muscles/${muscleGroup.toLowerCase()}.png`}
                                              alt=""
                                              className="h-5 w-5 object-contain"
                                              onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                            />
                                          )}
                                          <span>{muscleGroup}</span>
                                        </button>
                                      ))}
                                    </div>
                                    <div className="max-h-64 min-w-0 overflow-y-auto rounded-lg border border-neutral-200 bg-white">
                                      {filteredTargets.length > 0 ? (
                                        filteredTargets.map(exercise => (
                                          <button
                                            key={exercise.id}
                                            type="button"
                                            onClick={() => {
                                              setRTarget(exercise.id);
                                              setExercisePickerOpen(false);
                                            }}
                                            className="flex w-full min-w-0 items-center justify-between gap-3 border-b border-neutral-100 px-3 py-2 text-sm text-neutral-700 last:border-b-0 hover:bg-blue-50"
                                          >
                                            <span className="min-w-0 break-words text-left">{exercise.name}</span>
                                            <span className="shrink-0 text-xs text-neutral-500">{exercise.muscleGroup}</span>
                                          </button>
                                        ))
                                      ) : (
                                        <p className="px-3 py-2 text-sm text-neutral-500">No exercise found</p>
                                      )}
                                    </div>
                                  </div>
                                )}
                                {!showAddExercise && !exercisePickerOpen && selectedTarget && (
                                  <p className="text-sm font-medium text-neutral-700">{selectedTarget.name}</p>
                                )}
                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextShowAddExercise = !showAddExercise;
                                      setShowAddExercise(nextShowAddExercise);
                                      setNewExerciseName('');
                                      setExercisePickerOpen(!nextShowAddExercise);
                                    }}
                                    className="text-blue-700 hover:text-blue-900 text-xs"
                                  >
                                    {showAddExercise ? 'Use existing' : 'New exercise'}
                                  </button>
                                </div>
                              </>
                            )}
                            {showAddExercise && !editingRoutineExercise && (
                              <input
                                type="text"
                                placeholder="Exercise name"
                                required
                                value={newExerciseName}
                                onChange={e => setNewExerciseName(e.target.value)}
                                className="w-full min-w-0 bg-white border border-neutral-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                              />
                            )}
                            <div className="grid grid-cols-3 gap-2">
                              <input
                                type="number"
                                step="0.5"
                                placeholder="Kg"
                                required={!showAddExercise}
                                value={rWeight}
                                onChange={(e) => setRWeight(e.target.value)}
                                className="w-full min-w-0 bg-white border border-neutral-300 rounded-lg px-2 py-2 text-sm"
                              />
                              <input
                                type="number"
                                placeholder="Sets"
                                required={!showAddExercise}
                                value={rSets}
                                onChange={(e) => setRSets(e.target.value)}
                                className="w-full min-w-0 bg-white border border-neutral-300 rounded-lg px-2 py-2 text-sm"
                              />
                              <input
                                type="number"
                                placeholder="Reps"
                                required={!showAddExercise}
                                value={rReps}
                                onChange={(e) => setRReps(e.target.value)}
                                className="w-full min-w-0 bg-white border border-neutral-300 rounded-lg px-2 py-2 text-sm"
                              />
                            </div>
                            <div className="flex justify-end gap-2">
                              <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-semibold transition">
                                Save
                              </button>
                              {editingRoutineExercise ? (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveExercise(editingRoutineExercise.id)}
                                  className="text-neutral-600 hover:text-neutral-900 px-2 py-2 text-sm"
                                >
                                  Remove
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRoutineExerciseFormOpen(false);
                                    setEditingRoutineExerciseId(null);
                                    setShowAddExercise(false);
                                    setNewExerciseName('');
                                    setRWeight('');
                                    setRSets('');
                                    setRReps('');
                                    setUpdateError('');
                                  }}
                                  className="text-neutral-500 hover:text-neutral-900 px-2 py-2 text-sm"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          </form>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <p className="text-sm text-neutral-500">Create a routine to add exercises.</p>
                  )}
                </section>

                <section className="bg-white rounded-xl shadow-sm p-4 border border-neutral-200">
                  <h3 className="text-xs font-semibold mb-1">Safety Rule Engine</h3>
                  <p className="text-xs text-neutral-500 mb-3">Max weight jump threshold</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <select value={threshold} onChange={(e) => setThreshold(e.target.value)} className="bg-white border border-neutral-300 rounded-lg px-3 py-2 text-sm">
                      <option value="1.05">5% (Strict)</option>
                      <option value="1.10">10% (Standard)</option>
                      <option value="1.20">20% (Aggressive)</option>
                    </select>
                    <button onClick={handleUpdateRule} className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition">Save</button>
                  </div>
                </section>
              </div>
            )}

            {activeView === 'History' && (
              <div className="space-y-3">
                <section className="bg-white rounded-xl shadow-sm p-4 border border-neutral-200">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-3 gap-3">
                    <div>
                      <h2 className="text-base font-semibold">Recent Activity (Last 14 Days)</h2>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-neutral-500">Weekly Goal:</span>
                        <select
                          value={weeklyGoal}
                          onChange={handleGoalChange}
                          className="bg-white border border-neutral-300 rounded text-xs px-2 py-1"
                        >
                          {[1, 2, 3, 4, 5, 6, 7].map(num => (
                            <option key={num} value={num}>{num} workouts / week</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${isGoalMet
                      ? 'bg-blue-50 border-blue-200 text-blue-700'
                      : 'bg-neutral-50 border-neutral-200 text-neutral-600'
                      }`}>
                      {isGoalMet
                        ? `Goal Met! (${achieved14Days}/${target14Days} days)`
                        : `Falling Behind (${achieved14Days}/${target14Days} days)`}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 p-3 bg-neutral-50 rounded-lg border border-neutral-200 min-h-[64px] items-center justify-center">
                    {daysList.map((dayObj, index) => {
                      const hasWorkout = history.some(log => log?.date === dayObj.dateString);
                      return (
                        <div
                          key={index}
                          title={`Date: ${dayObj.displayLabel}`}
                          className={`w-11 h-12 rounded-lg flex flex-col items-center justify-center text-[10px] font-medium border transition ${hasWorkout
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white border-neutral-200 text-neutral-500'
                            }`}
                        >
                          <span className="text-[9px]">{dayObj.displayLabel}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="bg-white rounded-xl shadow-sm p-4 border border-neutral-200">
                  <h2 className="text-base font-semibold">Workout Log History</h2>
                  <p className="mt-1 mb-3 text-xs text-neutral-500">Showing the last 14 days</p>
                  <div className="overflow-x-auto">
                    {recentHistory.length === 0 ? (
                      <p className="p-4 text-center text-neutral-500 text-xs">No workout logs in the last 14 days.</p>
                    ) : (
                      <div className="space-y-3">
                        {Object.entries(
                          recentHistory.reduce((acc, log) => {
                            const d = log.date || 'Today';
                            if (!acc[d]) acc[d] = [];
                            acc[d].push(log);
                            return acc;
                          }, {})
                        )
                          .sort(([dateA], [dateB]) => new Date(dateB) - new Date(dateA))
                          .map(([date, logs]) => (
                            <div key={date} className="bg-white rounded-lg overflow-hidden border border-neutral-200">
                              <div className="bg-neutral-50 px-4 py-2 border-b border-neutral-200 flex justify-between items-center">
                                <span className="text-sm font-semibold">{date}</span>
                                <span className="text-xs text-neutral-500">{logs.length} Exercises</span>
                              </div>
                              <table className="w-full text-left text-xs text-neutral-700">
                                <thead className="bg-neutral-50 text-neutral-500 uppercase">
                                  <tr>
                                    <th className="p-2">Exercise</th>
                                    <th className="p-2">Weight (kg)</th>
                                    <th className="p-2">Sets</th>
                                    <th className="p-2">Reps</th>
                                    <th className="p-2 text-right">Delete</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-200">
                                  {logs.map((log) => (
                                    <tr key={log.id} className="hover:bg-neutral-50 transition">
                                      <td className="p-2 font-medium text-neutral-900">{log?.exercise?.name || 'Unknown'}</td>
                                      <td className="p-2">{log?.workingWeight}</td>
                                      <td className="p-2 font-medium">{log?.sets || 0}</td>
                                      <td className="p-2">{log?.reps}</td>
                                      <td className="p-2 text-right">
                                        <button
                                          onClick={() => handleDeleteLog(log.id)}
                                          title="Delete Log"
                                          className="text-neutral-600 hover:text-neutral-900 transition text-xs px-2 py-1 rounded border border-neutral-300"
                                        >
                                          Delete
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}

            <footer className="pt-8 text-center text-xs text-neutral-500">
              Muscle images: BodyParts3D, (c) The Database Center for Life Science,{' '}
              <a
                href="https://creativecommons.org/licenses/by-sa/4.0/"
                target="_blank"
                rel="noopener noreferrer"
              >
                CC BY-SA
              </a>
            </footer>

          </>
        )}
      </div>
    </div>
  );
}

export default App;