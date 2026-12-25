const { plan } = require('./training');
function nextPlan(prefs, logs) {
  const provided = prefs.generatedPlan?.workoutPlan?.filter((d) => d.exercises?.length);
  const days = provided?.length && !prefs.localPlan ? provided : plan(prefs);
  const last = logs.find(
    (l) => (!prefs.resetAt || l.id > prefs.resetAt) && days.some((d) => d.title === l.workoutName),
  );
  const next = (days.findIndex((d) => d.title === last?.workoutName) + 1) % days.length;
  return { days, next };
}
function snapshot(prefs, logs, active) {
  const { days, next } = nextPlan(prefs, logs);
  const day = days[next],
    session = active && !logs.some((l) => l.id === active.id) ? active : null;
  const current = session?.exercises[session.index];
  const title = current?.name || day.title;
  const detail = current
    ? current.rows.filter((r) => r.completed).length +
      ' of ' +
      current.rows.length +
      ' sets · ' +
      (session.running ? 'Training' : 'Paused')
    : 'Day ' + (next + 1) + ' · ' + day.exercises.length + ' exercises';
  return {
    widget: prefs.widget ? JSON.stringify({ title, detail }) : '',
    watch: prefs.watch
      ? JSON.stringify({
          title,
          detail,
          restEnd: session?.restEnd || 0,
          exercises: (session || day).exercises
            .slice(0, 30)
            .map(
              (e) =>
                e.name.slice(0, 90) +
                ' · ' +
                (e.rows
                  ? e.rows.filter((r) => r.completed).length + '/' + e.rows.length + ' sets'
                  : e.sets + ' × ' + e.reps),
            ),
        })
      : '',
  };
}
function workoutTimes(entry) {
  const start = Date.parse(entry.id),
    seconds = Math.round(entry.durationSeconds ?? entry.durationMin * 60);
  if (!Number.isFinite(start) || !Number.isFinite(seconds) || seconds < 1 || seconds > 86400)
    throw Error('Check the workout time before exporting.');
  return { start, seconds };
}
function tcx(entry) {
  const { start, seconds } = workoutTimes(entry);
  const stamp = new Date(start).toISOString();
  const point = (t) => '<Trackpoint><Time>' + new Date(t).toISOString() + '</Time></Trackpoint>';
  return (
    '<?xml version="1.0" encoding="UTF-8"?><TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="Other"><Id>' +
    stamp +
    '</Id><Lap StartTime="' +
    stamp +
    '"><TotalTimeSeconds>' +
    seconds +
    '</TotalTimeSeconds><DistanceMeters>0</DistanceMeters><Calories>' +
    Math.min(65535, Math.max(0, Math.round(Number(entry.caloriesBurned) || 0))) +
    '</Calories><Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod><Track>' +
    point(start) +
    point(start + seconds * 1000) +
    '</Track></Lap></Activity></Activities></TrainingCenterDatabase>'
  );
}
module.exports = { snapshot, workoutTimes, nextPlan, tcx };
