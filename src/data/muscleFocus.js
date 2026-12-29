// Standalone target views use the same region keys as the exercise renderer.
const targets = {
  'abdominals': require('../../assets/muscle-focus/abdominals.jpg'),
  'abductors': require('../../assets/muscle-focus/abductors.jpg'),
  'adductors': require('../../assets/muscle-focus/adductors.jpg'),
  'biceps': require('../../assets/muscle-focus/biceps.jpg'),
  'brachialis': require('../../assets/muscle-focus/brachialis.jpg'),
  'calves': require('../../assets/muscle-focus/calves.jpg'),
  'chest': require('../../assets/muscle-focus/chest.jpg'),
  'feet': require('../../assets/muscle-focus/feet.jpg'),
  'forearms': require('../../assets/muscle-focus/forearms.jpg'),
  'front delts': require('../../assets/muscle-focus/front-delts.jpg'),
  'glutes': require('../../assets/muscle-focus/glutes.jpg'),
  'hamstrings': require('../../assets/muscle-focus/hamstrings.jpg'),
  'hip flexors': require('../../assets/muscle-focus/hip-flexors.jpg'),
  'it band': require('../../assets/muscle-focus/it-band.jpg'),
  'lats': require('../../assets/muscle-focus/lats.jpg'),
  'lower back': require('../../assets/muscle-focus/lower-back.jpg'),
  'middle back': require('../../assets/muscle-focus/middle-back.jpg'),
  'neck': require('../../assets/muscle-focus/neck.jpg'),
  'obliques': require('../../assets/muscle-focus/obliques.jpg'),
  'palms': require('../../assets/muscle-focus/palms.jpg'),
  'quadriceps': require('../../assets/muscle-focus/quadriceps.jpg'),
  'rear delts': require('../../assets/muscle-focus/rear-delts.jpg'),
  'rotator cuff': require('../../assets/muscle-focus/rotator-cuff.jpg'),
  'serratus': require('../../assets/muscle-focus/serratus.jpg'),
  'shoulders': require('../../assets/muscle-focus/shoulders.jpg'),
  'side delts': require('../../assets/muscle-focus/side-delts.jpg'),
  'soleus': require('../../assets/muscle-focus/soleus.jpg'),
  'tibialis': require('../../assets/muscle-focus/tibialis.jpg'),
  'traps': require('../../assets/muscle-focus/traps.jpg'),
  'triceps': require('../../assets/muscle-focus/triceps.jpg'),
};
const groups = require('./exerciseTargets.json');
function focusViews(id) {
  return (groups[id] || []).map((name) => ({ name, source: targets[name] }));
}
module.exports = { focusViews };
