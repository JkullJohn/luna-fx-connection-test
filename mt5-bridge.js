(function(){
"use strict";
var endpoint="/.netlify/functions/mt5-quote";
var panel,tokenInput,statusEl,bidEl,askEl,timeEl,connectBtn,disconnectBtn;
var timer=null,activeToken="",lastComparedQuoteTime=0,lastComparedPublicSequence=0,inFlight=false;
var $=function(id){return document.getElementById(id)};
function status(message,good){statusEl.textContent=message;statusEl.className="bridge-status "+(good?"good":"");}
function addPanel(){
 if($("lunaMt5Bridge"))return;
 panel=document.createElement("section");panel.id="lunaMt5Bridge";panel.className="panel wide";
 panel.innerHTML='<h2>Live MT5 bridge · read-only</h2>'+
 '<p class="note">Connect the Windows MT5 Expert Advisor to this dashboard. The bridge reads EURUSD Bid/Ask only; it cannot place orders or access account funds. Your pairing token is kept in this browser tab session and is never sent to ChatGPT.</p>'+
 '<div class="formgrid"><label><span class="k">Private pairing token</span><input id="lunaBridgeToken" type="password" autocomplete="off" spellcheck="false" placeholder="Paste the same token configured in Netlify and MT5"></label>'+
 '<div style="display:flex;align-items:end;gap:8px;flex-wrap:wrap"><button id="lunaBridgeGenerate" type="button">Generate token</button><button id="lunaBridgeCopy" type="button" style="background:#26384d;border-color:#465c75">Copy token</button><button id="lunaBridgeConnect" type="button">Connect bridge</button><button id="lunaBridgeDisconnect" type="button" style="background:#26384d;border-color:#465c75">Disconnect</button></div></div>'+
 '<div class="comparegrid"><div class="metric"><div class="k">Bridge status</div><strong id="lunaBridgeStatus" class="bridge-status">Not connected</strong></div>'+
 '<div class="metric"><div class="k">MT5 symbol</div><strong id="lunaBridgeSymbol">—</strong></div>'+
 '<div class="metric"><div class="k">MT5 Bid</div><strong id="lunaBridgeBid">—</strong></div>'+
 '<div class="metric"><div class="k">MT5 Ask</div><strong id="lunaBridgeAsk">—</strong></div>'+
 '<div class="metric"><div class="k">MT5 spread</div><strong id="lunaBridgeSpread">—</strong></div>'+
 '<div class="metric"><div class="k">Last MT5 update</div><strong id="lunaBridgeTime">—</strong></div></div>'+
 '<p class="note" id="lunaBridgeHelp" style="margin-bottom:0">First configure the private LUNA_BRIDGE_TOKEN in Netlify and enter the same token in the MT5 Expert Advisor. Do not post or share the token.</p>';
 var anchor=$("mt5Compare");if(anchor)anchor.after(panel);else document.querySelector("main").appendChild(panel);
 tokenInput=$("lunaBridgeToken");statusEl=$("lunaBridgeStatus");bidEl=$("lunaBridgeBid");askEl=$("lunaBridgeAsk");timeEl=$("lunaBridgeTime");connectBtn=$("lunaBridgeConnect");disconnectBtn=$("lunaBridgeDisconnect");
 $("lunaBridgeGenerate").addEventListener("click",function(){var bytes=new Uint8Array(32);crypto.getRandomValues(bytes);tokenInput.value=Array.from(bytes).map(function(b){return b.toString(16).padStart(2,"0")}).join("");status("New token generated — add it privately to Netlify and MT5",false);});
 $("lunaBridgeCopy").addEventListener("click",function(){if(!tokenInput.value){status("Generate or enter a token first",false);return;}navigator.clipboard.writeText(tokenInput.value).then(function(){status("Token copied — keep it private",true);}).catch(function(){status("Copy unavailable; select and copy the token manually",false);});});
 var saved=sessionStorage.getItem("lunaMt5BridgeToken");if(saved)tokenInput.value=saved;
 connectBtn.addEventListener("click",connect);disconnectBtn.addEventListener("click",disconnect);
}
function connect(){
 var token=tokenInput.value.trim();
 if(token.length<32){status("Token must be at least 32 characters",false);return;}
 activeToken=token;sessionStorage.setItem("lunaMt5BridgeToken",token);
 if(timer)clearInterval(timer);
 status("Checking secure connection…",false);poll();timer=setInterval(poll,1000);
}
function disconnect(){
 if(timer)clearInterval(timer);timer=null;activeToken="";sessionStorage.removeItem("lunaMt5BridgeToken");
 tokenInput.value="";status("Disconnected",false);$("lunaBridgeHelp").textContent="Bridge disconnected in this browser tab. The MT5 Expert Advisor can be stopped separately in the terminal.";
}
async function poll(){
 if(!activeToken||inFlight)return;inFlight=true;
 try{
  var response=await fetch(endpoint,{method:"GET",headers:{Authorization:"Bearer "+activeToken},cache:"no-store"});
  var data=await response.json();
  if(response.status===401){status("Authentication failed — check pairing token",false);clearInterval(timer);timer=null;inFlight=false;return;}
  if(!response.ok)throw new Error(data.error||("HTTP "+response.status));
  if(!data.quote){status(data.status==="stale"?"MT5 quote is stale":"Waiting for first MT5 quote",false);inFlight=false;return;}
  var q=data.quote,age=Math.max(0,data.serverNow-q.receivedAt);
  $("lunaBridgeSymbol").textContent=q.symbol;
  bidEl.textContent=Number(q.bid).toFixed(5);askEl.textContent=Number(q.ask).toFixed(5);
  $("lunaBridgeSpread").textContent=((q.ask-q.bid)/0.0001).toFixed(1)+" pips";
  timeEl.textContent=new Date(q.receivedAt).toLocaleTimeString("en-GB",{timeZone:"Africa/Lagos",hour12:false})+" WAT · "+Math.round(age)+"s old";
  var fresh=age<=2500;
  status(fresh?"Live · read-only":"Quote is "+Math.ceil(age/1000)+"s old",fresh);
  if(fresh&&window.lunaLastPublicTickReceivedAt&&Date.now()-window.lunaLastPublicTickReceivedAt<=2500){
   var publicSeq=window.lunaPublicTickSequence||0;
   if(q.time_msc!==lastComparedQuoteTime&&publicSeq!==lastComparedPublicSequence){
    var bidInput=$("mt5Bid"),askInput=$("mt5Ask"),compare=$("compareBtn");
    if(bidInput&&askInput&&compare){
     bidInput.value=Number(q.bid).toFixed(5);askInput.value=Number(q.ask).toFixed(5);
     compare.click();lastComparedQuoteTime=q.time_msc;lastComparedPublicSequence=publicSeq;
     $("lunaBridgeHelp").textContent="Fresh MT5 and public-feed updates paired automatically. Samples are saved in this browser's comparison history. Keep MT5 running to continue collecting.";
    }
   }
  }
 }catch(error){status("Bridge error: "+error.message,false);}
 finally{inFlight=false;}
}
function start(){addPanel();if(activeToken)return;if(sessionStorage.getItem("lunaMt5BridgeToken"))connect();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
