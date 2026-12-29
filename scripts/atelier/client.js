import {initializeApp} from 'firebase/app'
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,connectAuthEmulator,onAuthStateChanged,
 createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,sendEmailVerification,sendPasswordResetEmail,reload} from 'firebase/auth'
import {initializeFirestore,connectFirestoreEmulator,doc,collection,onSnapshot,writeBatch,serverTimestamp} from 'firebase/firestore'

const app=initializeApp(MFIT_CONFIG)
const auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence]})
const db=initializeFirestore(app,{experimentalAutoDetectLongPolling:true})
if(EMULATOR){
 connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})
 connectFirestoreEmulator(db,'127.0.0.1',8089)
}
function records(uid){
 if(uid!==auth.currentUser?.uid||!auth.currentUser.emailVerified)throw Error('Sign in again')
 return collection(db,'users',uid,'plannerRecords')
}
window.MfitCloud={
 observe:fn=>onAuthStateChanged(auth,fn),
 async authenticate(action,email,password){
  if(action==='login')return signInWithEmailAndPassword(auth,email,password)
  if(action==='signup')return createUserWithEmailAndPassword(auth,email,password)
  if(action==='reset')return sendPasswordResetEmail(auth,email)
  if(action==='verify')return sendEmailVerification(auth.currentUser)
  if(action==='logout')return signOut(auth)
  if(action==='reload'){
   await reload(auth.currentUser)
   await auth.currentUser.getIdToken(true)
   return auth.currentUser
  }
 },
 watch(uid,update,error){
  return onSnapshot(records(uid),{includeMetadataChanges:true},snap=>{
   if(snap.metadata.hasPendingWrites||snap.metadata.fromCache)return
   const rows=new Map()
   for(const item of snap.docs){
    const {v,data}=item.data()
    if(v!==1||typeof data!=='string')return error({code:'format'})
    rows.set(item.id,data)
   }
   update(rows)
  },error)
 },
 async commit(uid,changes){
  const ref=records(uid),batch=writeBatch(db)
  for(const [k,{value}] of changes){
   const target=doc(ref,k)
   if(value==null)batch.delete(target)
   else batch.set(target,{v:1,data:value,updatedAt:serverTimestamp()})
  }
  await batch.commit()
 }
}
