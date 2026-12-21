// Yönetici hesaplarının yanına "Admin" rozeti koyar.
var ADMINLER = {};
async function adminleriYukle(db) {
  if (!db) return;
  try {
    var r = await db.rpc('yonetici_idleri');
    (r.data || []).forEach(function (id) { ADMINLER[id] = true; });
  } catch (e) { console.error(e); }
}
function rozet(id) {
  if (!ADMINLER[id]) return null;
  var s = document.createElement('span');
  s.className = 'rozet';
  s.textContent = 'Admin';
  return s;
}
