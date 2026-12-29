const assert=require('node:assert/strict'),sdk='../../node_modules/firebase/'
const {initializeApp}=require(sdk+'app'),{getAuth,createUserWithEmailAndPassword,connectAuthEmulator}=require(sdk+'auth'),{getFirestore,connectFirestoreEmulator,getDoc,getDocs,collection,doc,setDoc,deleteDoc,serverTimestamp}=require(sdk+'firestore')
process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9099'
const admin=require('../../backend/node_modules/firebase-admin')
admin.initializeApp({projectId:'demo-mfit'})
const denied=promise=>assert.rejects(promise,e=>e.code==='permission-denied')
async function user(id){
 const app=initializeApp({projectId:'demo-mfit',apiKey:'demo-key'},id),auth=getAuth(app),db=getFirestore(app)
 connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8089)
 const email=id+Date.now()+'@example.com',password='emulator-only'
 const {user}=await createUserWithEmailAndPassword(auth,email,password)
 const path='users/'+user.uid+'/plannerRecords'
 const verify=async()=>{await admin.auth().updateUser(user.uid,{emailVerified:true});await user.getIdToken(true)}
 return {db,path,verify,email,password,uid:user.uid,auth}
}
module.exports={user,admin}
if(require.main===module)(async()=>{
 const a=await user('owner'),b=await user('other')
 const ref=doc(a.db,a.path+'/pref_example'),data={v:1,data:'42',updatedAt:serverTimestamp()}
 await denied(setDoc(ref,data));await denied(getDoc(ref))
 await a.verify();await b.verify()
 await setDoc(ref,data);assert.equal((await getDoc(ref)).data().data,'42')
 await denied(setDoc(ref,{...data,extra:true}))
 const other=doc(b.db,ref.path)
 await denied(getDoc(other));await denied(getDocs(collection(b.db,a.path)));await denied(setDoc(other,data));await denied(deleteDoc(other))
 await deleteDoc(ref);await b.auth.signOut();await denied(getDoc(other))
 console.log('Rules OK: verified owner read/write/delete, rejected unverified, malformed, other user, signed out')
 process.exit()
})().catch(e=>{console.log(e.message.slice(0,180));process.exit(1)})
