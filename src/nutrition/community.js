// One private membership per account/group, plus an aggregate without account IDs.
const { collection, doc, getDocsFromServer, runTransaction } = require('firebase/firestore');
const allowed = /^(club[0-4]|[a-f0-9-]{36})$/;
async function participate(db, uid, group, join, checked) {
  if (!allowed.test(group)) throw Error('Invalid group');
  const member = doc(db, 'users', uid, 'memberships', group);
  const total = doc(db, 'challenges', group);
  return runTransaction(db, async (tx) => {
    const day = Math.floor(Date.now() / 86400000);
    const before = await tx.get(member),
      current = await tx.get(total);
    const previous = current.data();
    const members = (previous?.members || 0) + Number(join) - Number(before.exists());
    const checkins =
      (previous?.day === day ? previous.checkins : 0) +
      Number(join && checked) -
      Number(before.data()?.day === day);
    const result = { day, members, checkins };
    if (join) tx.set(member, { day: checked ? day : -1 });
    else if (before.exists()) tx.delete(member);
    else return result;
    tx.set(total, result);
    return result;
  });
}
async function publishGroups(db, uid, groups, today) {
  const memberships = await getDocsFromServer(collection(db, 'users', uid, 'memberships'));
  for (const m of memberships.docs)
    if (!groups.some((g) => g.id === m.id)) await participate(db, uid, m.id, false, false);
  return Promise.all(groups.map((g) => participate(db, uid, g.id, true, g.dates.includes(today))));
}
module.exports = { participate, publishGroups };
