import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase, ref, get, set, update, push, onValue, off, runTransaction, query, orderByChild, limitToLast, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";

const firebaseConfig = {
  apiKey: "AIzaSyBe2h7MOymvd_tW-ixy6ywhPGRRKaUFYh0",
  authDomain: "porka-4e7d7.firebaseapp.com",
  databaseURL: "https://porka-4e7d7-default-rtdb.firebaseio.com",
  projectId: "porka-4e7d7",
  storageBucket: "porka-4e7d7.firebasestorage.app",
  messagingSenderId: "935287075185",
  appId: "1:935287075185:web:bd02b48c700447cdc146d0",
  measurementId: "G-RQ77B4WHNC"
};

const $ = id => document.getElementById(id);
const authScreen=$("authScreen"), appScreen=$("appScreen"), tableScreen=$("tableScreen");
let app,auth,db,functions,currentUser=null,profile=null,authMode="login",activeRoom=null,roomUnsub=null,roomData=null;
let toastTimer;
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2800)}
function money(n){return Number(n||0).toLocaleString("ja-JP")}
function configReady(){return !firebaseConfig.apiKey.startsWith("YOUR_")&&!firebaseConfig.projectId.startsWith("YOUR_")}
function showAuth(){authScreen.hidden=false;appScreen.hidden=true;tableScreen.hidden=true}
function showLobby(){authScreen.hidden=true;appScreen.hidden=false;tableScreen.hidden=true}
function showTable(){authScreen.hidden=true;appScreen.hidden=true;tableScreen.hidden=false}
function setMode(mode){authMode=mode;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.dataset.tab===mode));$("nameField").hidden=mode!=="register";$("authSubmit").textContent=mode==="login"?"ログイン":"アカウントを作成"}
document.querySelectorAll(".tab").forEach(x=>x.addEventListener("click",()=>setMode(x.dataset.tab)));
$("authForm").addEventListener("submit",async e=>{e.preventDefault();if(!auth){toast("Firebaseの初期化ができていません。設定とブラウザのエラーを確認してください。");return}const email=$("email").value.trim(),password=$("password").value;try{if(authMode==="register"){const name=$("displayName").value.trim();if(!name)throw Error("プレイヤー名を入力してください");const cred=await createUserWithEmailAndPassword(auth,email,password);await updateProfile(cred.user,{displayName:name});await ensureProfile(cred.user,name)}else{await signInWithEmailAndPassword(auth,email,password)}}catch(err){toast(errorMessage(err))}});
$("resetPassword").onclick=async()=>{if(!$("email").value.trim())return toast("先にメールアドレスを入力してください");try{await sendPasswordResetEmail(auth,$("email").value.trim());toast("再設定メールを送信しました")}catch(e){toast(errorMessage(e))}};
$("logoutBtn").onclick=()=>signOut(auth);
$("dailyBtn").onclick=claimDaily;
$("publicRoomBtn").onclick=()=>createRoom(false);
$("privateRoomBtn").onclick=()=>createRoom(true);
$("joinRoomBtn").onclick=()=>joinRoom($("roomCodeInput").value.trim().toUpperCase());
$("refreshRooms").onclick=loadPublicRooms;
$("backLobby").onclick=leaveRoom;
$("copyCode").onclick=()=>navigator.clipboard?.writeText(activeRoom).then(()=>toast("ルームコードをコピーしました")).catch(()=>toast("コード: "+activeRoom));
$("startHandBtn").onclick=startHand;
$("checkCallBtn").onclick=()=>playerAction("call");
$("raiseBtn").onclick=()=>playerAction("raise",Number($("raiseAmount").value));
$("foldBtn").onclick=()=>playerAction("fold");

function errorMessage(e){const map={"auth/email-already-in-use":"このメールアドレスは既に登録されています","auth/invalid-email":"メールアドレスの形式が正しくありません","auth/weak-password":"パスワードは6文字以上にしてください","auth/invalid-credential":"メールアドレスまたはパスワードが違います","auth/network-request-failed":"ネットワーク接続を確認してください"};return map[e.code]||e.message||"エラーが発生しました"}
async function ensureProfile(user,name){await httpsCallable(functions,"ensureProfile")({displayName:name||user.displayName||"Player"})}
async function loadProfile(){const snap=await get(ref(db,`users/${currentUser.uid}`));profile=snap.val();if(!profile){await ensureProfile(currentUser);return loadProfile()}renderProfile()}
function renderProfile(){if(!profile)return;$("topName").textContent=profile.displayName||currentUser.displayName||"Player";$("topCoins").textContent=money(profile.coins);$("walletCoins").textContent=money(profile.coins);$("statWins").textContent=profile.wins||0;$("statLosses").textContent=profile.losses||0;$("statGames").textContent=profile.games||0;const last=new Date(profile.lastDaily||0);const today=new Date();$("dailyBtn").disabled=last.toDateString()===today.toDateString();$("dailyBtn").textContent=$("dailyBtn").disabled?"本日の受け取り済み":"500コインを受け取る"}
async function claimDaily(){try{const fn=httpsCallable(functions,"claimDailyBonus");const result=await fn();await loadProfile();toast(`500コインを受け取りました（残高 ${money(result.data.coins)}）`)}catch(e){toast(errorMessage(e))}}
async function createRoom(isPrivate){try{const fn=httpsCallable(functions,"createRoom");const result=await fn({isPrivate});await loadProfile();await openRoom(result.data.roomId)}catch(e){toast(errorMessage(e))}}
async function joinRoom(code){if(!/^[A-Z0-9]{4,6}$/.test(code))return toast("4～6文字のルームコードを入力してください");try{const fn=httpsCallable(functions,"joinRoom");const result=await fn({roomId:code});await openRoom(result.data.roomId)}catch(e){toast(errorMessage(e))}}
async function loadPublicRooms(){const box=$("publicRooms");try{const snap=await get(ref(db,"rooms"));const rooms=snap.val()||{};const list=Object.entries(rooms).filter(([_,r])=>!r.isPrivate&&r.status==="waiting"&&(r.players?Object.keys(r.players).length:0)<9).slice(0,20);box.innerHTML="";if(!list.length){box.innerHTML='<p class="muted">現在、参加できる公開テーブルはありません。</p>';return}for(const [id,r] of list){const div=document.createElement("div");div.className="room-row";const left=document.createElement("b");left.textContent=`TABLE ${id}`;const count=document.createElement("span");count.textContent=`${Object.keys(r.players||{}).length}/9 人`;const btn=document.createElement("button");btn.className="button button-outline small";btn.textContent="参加";btn.onclick=()=>joinRoom(id);div.append(left,count,btn);box.append(div)}}catch(e){box.innerHTML='<p class="muted">公開ルームを読み込めません。Firebase設定を確認してください。</p>'}}
async function loadLeaderboard(){const box=$("leaderboard");try{const snap=await get(query(ref(db,"publicProfiles"),orderByChild("wins"),limitToLast(10)));const rows=Object.values(snap.val()||{}).sort((a,b)=>(b.wins||0)-(a.wins||0));box.innerHTML="";if(!rows.length){box.innerHTML='<p class="muted">まだランキングデータがありません。</p>';return}rows.forEach((p,i)=>{const d=document.createElement("div");d.className="rank-row";d.innerHTML=`<span class="rank-num">#${i+1}</span><b></b><span>${p.wins||0} 勝</span>`;d.querySelector("b").textContent=p.displayName||"Player";box.append(d)})}catch(e){box.innerHTML='<p class="muted">ランキングを読み込めません。</p>'}}
async function loadHistory(){const box=$("historyList");try{const snap=await get(query(ref(db,`history/${currentUser.uid}`),orderByChild("createdAt"),limitToLast(8)));const rows=Object.values(snap.val()||{}).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));box.innerHTML="";if(!rows.length){box.innerHTML='<p class="muted">対戦履歴はまだありません。</p>';return}rows.forEach(r=>{const d=document.createElement("div");d.className="history-row";d.innerHTML=`<b></b><span></span>`;d.children[0].textContent=r.result==="win"?"勝利":"対戦終了";d.children[1].textContent=new Date(r.createdAt||Date.now()).toLocaleString("ja-JP");box.append(d)})}catch(e){box.innerHTML='<p class="muted">履歴を読み込めません。</p>'}}
async function openRoom(id){activeRoom=id;$("tableCode").textContent=id;showTable();$("hostActions").hidden=true;if(roomUnsub)roomUnsub();const roomRef=ref(db,`rooms/${id}`);const callback=snap=>{roomData=snap.val();if(!roomData){toast("ルームが終了しました");showLobby();return}renderRoom()};onValue(roomRef,callback);roomUnsub=()=>off(roomRef,"value",callback)}
function renderRoom(){if(!roomData)return;const players=Object.values(roomData.players||{});$("potValue").textContent=money(roomData.pot||0);$("roundLabel").textContent=roomData.round==="waiting"?"プレイヤーを待っています":({preflop:"プリフロップ",flop:"フロップ",turn:"ターン",river:"リバー",showdown:"ショーダウン",complete:"ハンド終了"}[roomData.round]||roomData.round);$("hostActions").hidden=roomData.host!==currentUser.uid||players.length<2||roomData.status==="playing";const board=roomData.communityCards||[];$("communityCards").innerHTML=Array.from({length:5},(_,i)=>board[i]?cardHTML(board[i]):'<span class="card back">♠</span>').join("");const seats=$("seatList");seats.innerHTML="";players.forEach((p,i)=>{const el=document.createElement("div");el.className="seat"+(p.uid===currentUser.uid?" me":"");const angle=(i/Math.max(players.length,2))*Math.PI*2-Math.PI/2;const x=50+Math.cos(angle)*39,y=50+Math.sin(angle)*39;el.style.left=`${x}%`;el.style.top=`${y}%`;el.style.transform="translate(-50%,-50%)";el.innerHTML=`<strong></strong><span></span><div class="hole"></div>`;el.querySelector("strong").textContent=p.displayName+(p.uid===currentUser.uid?" (YOU)":"");el.querySelector("span").textContent=`${money(p.stack||0)} chips`;if(p.uid===currentUser.uid&&(p.holeCards||[]).length){el.querySelector(".hole").innerHTML=p.holeCards.map(cardHTML).join("")}seats.append(el)});const myTurn=roomData.currentTurn===currentUser.uid&&roomData.status==="playing";["checkCallBtn","raiseBtn","foldBtn"].forEach(id=>$(id).disabled=!myTurn);$("turnMessage").textContent=myTurn?"あなたの番です":roomData.status==="playing"?"他のプレイヤーのアクションを待っています":"ゲーム開始を待っています"}
function cardHTML(c){const red=c.suit==="♥"||c.suit==="♦";return `<span class="card ${red?"red":""}">${c.rank}${c.suit}</span>`}
async function startHand(){try{await httpsCallable(functions,"startHand")({roomId:activeRoom})}catch(e){toast(errorMessage(e))}}
async function playerAction(action,amount){try{await httpsCallable(functions,"playerAction")({roomId:activeRoom,action,amount})}catch(e){toast(errorMessage(e))}}
async function leaveRoom(){if(roomUnsub){roomUnsub();roomUnsub=null}if(activeRoom){try{await httpsCallable(functions,"leaveRoom")({roomId:activeRoom})}catch(e){}}activeRoom=null;roomData=null;showLobby();await loadProfile();loadPublicRooms()}
async function boot(){if(!configReady()){toast("app.js の Firebase 設定を入力してください");return}try{app=initializeApp(firebaseConfig);auth=getAuth(app);db=getDatabase(app);functions=getFunctions(app,"asia-northeast1");onAuthStateChanged(auth,async user=>{currentUser=user;if(user){try{await ensureProfile(user);await loadProfile();showLobby();$("topUser").hidden=false;loadPublicRooms();loadLeaderboard();loadHistory();onValue(ref(db,"rooms"),loadPublicRooms)}catch(e){toast(errorMessage(e))}}else{$("topUser").hidden=true;showAuth()}})}catch(e){toast("Firebase初期化エラー: "+e.message)}}
boot();
