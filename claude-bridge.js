/* ===== Claude 브리지 v2 — YS LAB 앱 공통 모듈 =====
 * 두 환경에서 모두 돈다.
 *   claude.ai 아티팩트 : 앱 안에서 Claude와 바로 대화(sample) + 아티팩트 db에 저장
 *   Vercel / PWA       : MCP 서버(/api/data)로 데이터를 올림 (접속키 필요)
 *
 * 앱 쪽에서 정의할 것:
 *   window.__YSLAB = {
 *     id: 'electrode' | 'cycle' | 'xrd',
 *     app: '앱 이름',
 *     examples: ['예시 질문', ...],             // 생략 가능
 *     context: function(){ return { summary:'한 줄 요약', data:{...} }; }
 *   }
 */
(function(){
"use strict";
if(window.__ysbLoaded)return;
window.__ysbLoaded=true;

var SERVER="https://ys-lab-mcp.vercel.app";
var KEYSTORE="ysb_server_key";
var ART=!!(window.claude&&window.claude.use);   /* claude.ai 아티팩트 안인가 */

var CSS=[
".ysb-fab{position:fixed;right:18px;bottom:18px;z-index:9000;display:flex;align-items:center;gap:7px;background:var(--accent,#003876);color:var(--on-accent,#fff);border:0;border-radius:999px;padding:11px 17px;font-weight:600;font-size:13.5px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.22);font-family:inherit}",
".ysb-fab:hover{filter:brightness(1.08)}",
".ysb-fab svg{width:15px;height:15px;fill:currentColor}",
".ysb-panel{position:fixed;top:0;right:0;bottom:0;width:min(430px,100vw);z-index:9001;background:var(--surface,#fff);color:var(--ink,#101828);border-left:1px solid var(--line,#d8e0ea);display:flex;flex-direction:column;transform:translateX(101%);transition:transform .22s ease}",
'.ysb-panel[data-open="1"]{transform:none}',
".ysb-head{display:flex;align-items:center;gap:9px;padding:12px 14px;border-bottom:1px solid var(--line2,var(--line,#e3e8f0));flex:none}",
".ysb-head b{font-size:14px}",
".ysb-dot{width:7px;height:7px;border-radius:50%;background:var(--muted,#5a6579);flex:none}",
'.ysb-dot[data-on="1"]{background:var(--accent,#003876)}',
".ysb-x{margin-left:auto;background:none;border:0;color:var(--muted,#5a6579);font-size:20px;line-height:1;cursor:pointer;padding:0 6px}",
".ysb-ctx{padding:9px 14px;background:var(--surface2,#f5f7fb);border-bottom:1px solid var(--line2,var(--line,#e3e8f0));font-size:12px;color:var(--muted,#5a6579);display:flex;gap:8px;align-items:flex-start;flex:none}",
".ysb-ctx span{flex:1;min-width:0}",
".ysb-ctx button{background:none;border:0;color:var(--accent,#003876);cursor:pointer;font-size:12px;font-weight:600;padding:0;flex:none;font-family:inherit}",
".ysb-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:12px}",
".ysb-msg{font-size:13.5px;line-height:1.65;white-space:pre-wrap;word-break:break-word}",
".ysb-msg.me{align-self:flex-end;max-width:85%;background:var(--accent-soft,#eef3f8);border:1px solid var(--line2,var(--line,#e3e8f0));border-radius:12px 12px 3px 12px;padding:8px 11px}",
".ysb-msg.sys{font-size:12px;color:var(--muted,#5a6579)}",
".ysb-hint{font-size:12.5px;color:var(--muted,#5a6579);line-height:1.7}",
".ysb-hint button{display:block;text-align:left;background:var(--surface2,#f5f7fb);border:1px solid var(--line,#d8e0ea);border-radius:7px;padding:7px 10px;margin-top:6px;width:100%;cursor:pointer;font-size:12.5px;color:var(--ink,#101828);font-family:inherit}",
".ysb-hint button:hover{border-color:var(--accent,#003876)}",
".ysb-foot{border-top:1px solid var(--line2,var(--line,#e3e8f0));padding:10px 12px;display:flex;flex-direction:column;gap:8px;flex:none}",
".ysb-row{display:flex;gap:7px;align-items:flex-end}",
".ysb-row textarea{flex:1;resize:none;min-height:38px;max-height:120px;background:var(--surface,#fff);border:1px solid var(--line,#d8e0ea);border-radius:8px;padding:9px 10px;font:inherit;font-size:13.5px;color:var(--ink,#101828)}",
".ysb-send{background:var(--accent,#003876);color:var(--on-accent,#fff);border:0;border-radius:8px;padding:9px 14px;font-weight:600;cursor:pointer;flex:none;font-family:inherit}",
".ysb-send:disabled{opacity:.45;cursor:not-allowed}",
".ysb-hand{background:none;border:1px solid var(--line,#d8e0ea);border-radius:7px;padding:8px 10px;font-size:12.5px;color:var(--ink,#101828);cursor:pointer;font-family:inherit;font-weight:600}",
".ysb-hand:hover{border-color:var(--accent,#003876)}",
".ysb-keyrow{display:flex;gap:6px;align-items:center}",
".ysb-keyrow input{flex:1;min-width:0;background:var(--surface,#fff);border:1px solid var(--line,#d8e0ea);border-radius:7px;padding:7px 9px;font:inherit;font-size:12px;color:var(--ink,#101828)}",
".ysb-keyrow button{background:none;border:1px solid var(--line,#d8e0ea);border-radius:7px;padding:7px 10px;font-size:12px;cursor:pointer;color:var(--ink,#101828);font-family:inherit;flex:none}",
".ysb-note{font-size:11.5px;color:var(--muted,#5a6579);line-height:1.5}",
"@media (max-width:520px){.ysb-panel{width:100vw}}",
"@media (prefers-reduced-motion:reduce){.ysb-panel{transition:none}}"
].join("\n");

var HTML=''+
'<button class="ysb-fab" id="ysbFab" aria-expanded="false" aria-controls="ysbPanel">'+
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C7 3 3 6.3 3 10.4c0 2.3 1.3 4.4 3.3 5.7-.1.8-.5 2-1.6 3.3 1.9-.3 3.4-1.1 4.3-1.8 1 .2 1.9.3 3 .3 5 0 9-3.3 9-7.5S17 3 12 3z"/></svg>'+
  'Claude에게 질문하기'+
'</button>'+
'<aside class="ysb-panel" id="ysbPanel" data-open="0" aria-label="Claude 분석 패널">'+
  '<div class="ysb-head"><span class="ysb-dot" id="ysbDot"></span><b>Claude</b>'+
    '<button class="ysb-x" id="ysbClose" aria-label="패널 닫기">&times;</button></div>'+
  '<div class="ysb-ctx"><span id="ysbCtx">데이터 확인 중...</span>'+
    '<button id="ysbRefresh" type="button">새로고침</button></div>'+
  '<div class="ysb-log" id="ysbLog"></div>'+
  '<div class="ysb-foot" id="ysbFoot"></div>'+
'</aside>';

var FOOT_ART=''+
  '<div class="ysb-row">'+
    '<textarea id="ysbIn" rows="1" placeholder="지금 띄워둔 데이터에 대해 물어보세요" aria-label="Claude에게 보낼 질문"></textarea>'+
    '<button class="ysb-send" id="ysbSend" type="button">보내기</button>'+
  '</div>'+
  '<button class="ysb-hand" id="ysbHand" type="button">채팅의 Claude에게 이 데이터 넘기기</button>'+
  '<div class="ysb-note" id="ysbNote" aria-live="polite" aria-atomic="true"></div>';

var FOOT_SRV=''+
  '<button class="ysb-hand" id="ysbHand" type="button">Claude에 이 데이터 넘기기</button>'+
  '<div class="ysb-keyrow" id="ysbKeyRow" hidden>'+
    '<input id="ysbKey" type="password" placeholder="접속키를 붙여넣으세요" autocomplete="off" aria-label="MCP 서버 접속키">'+
    '<button id="ysbKeySave" type="button">저장</button>'+
  '</div>'+
  '<div class="ysb-note" id="ysbNote" aria-live="polite" aria-atomic="true"></div>';

function boot(){
  var st=document.createElement("style");st.textContent=CSS;document.head.appendChild(st);
  var host=document.createElement("div");host.innerHTML=HTML;
  while(host.firstChild)document.body.appendChild(host.firstChild);
  document.getElementById("ysbFoot").innerHTML=ART?FOOT_ART:FOOT_SRV;

  var $=function(i){return document.getElementById(i);};
  var panel=$("ysbPanel"),log=$("ysbLog"),note=$("ysbNote"),dot=$("ysbDot");
  var inp=$("ysbIn"),send=$("ysbSend");
  var sample=null,db=null,busy=false,history=[],snap=null;

  function appId(){return (window.__YSLAB&&window.__YSLAB.id)||"";}
  function appName(){return (window.__YSLAB&&window.__YSLAB.app)||document.title;}
  function getKey(){try{return localStorage.getItem(KEYSTORE)||"";}catch(e){return "";}}
  function setKey(v){try{localStorage.setItem(KEYSTORE,v);}catch(e){}}

  function grab(){
    try{
      var c=window.__YSLAB&&window.__YSLAB.context?window.__YSLAB.context():null;
      if(!c)return {summary:"앱에서 읽어올 데이터가 아직 없습니다.",data:null};
      return {summary:String(c.summary||""),data:c.data==null?null:c.data};
    }catch(e){return {summary:"데이터를 읽는 중 오류: "+(e.message||e),data:null};}
  }
  function say(cls,text){
    var d=document.createElement("div");
    d.className="ysb-msg "+cls;d.textContent=text;log.appendChild(d);
    log.scrollTop=log.scrollHeight;return d;
  }
  function refresh(){snap=grab();$("ysbCtx").textContent=snap.summary;return snap;}
  function dataText(){
    if(!snap||snap.data==null)return "(수치 데이터 없음)";
    var s;
    try{s=JSON.stringify(snap.data);}catch(e){return "(데이터를 읽을 수 없음)";}
    if(s.length>60000)s=s.slice(0,60000)+"... [이하 생략, 전체 "+s.length+"자]";
    return s;
  }

  /* ---------- 아티팩트 안에서만: 바로 대화 ---------- */
  function ask(q){
    q=String(q||"").trim();
    if(busy||!q||!inp)return;
    if(!sample){say("sys","앱 안에서 바로 묻기를 쓸 수 없습니다. 아래 버튼으로 데이터를 넘기세요.");return;}
    refresh();
    busy=true;send.disabled=true;
    say("me",q);
    inp.value="";inp.style.height="auto";
    var out=say("ai","생각 중...");
    var prompt="당신은 전고체 전지 연구실의 데이터 분석을 돕고 있습니다. 아래는 사용자가 '"+appName()+
      "' 앱에 지금 띄워둔 실제 데이터입니다.\n[요약] "+snap.summary+"\n[데이터] "+dataText()+
      "\n\n이 데이터에 근거해서만 답하세요. 데이터에 없는 값은 추측하지 말고 없다고 말하세요. 한국어로 간결하게, 숫자는 단위와 함께 답하세요.\n\n질문: "+q;
    var msgs=history.slice(-8).concat([{role:"user",content:prompt}]);
    sample(msgs,{onText:function(e){out.textContent=e.text;log.scrollTop=log.scrollHeight;},cache:false})
      .then(function(r){
        out.textContent=r.text||"(빈 응답)";
        history.push({role:"user",content:q});
        history.push({role:"assistant",content:r.text||""});
        if(history.length>16)history=history.slice(-16);
      },function(err){
        var c=err&&err.code;
        out.textContent=c==="rate_limited"?"요청이 많습니다. 잠시 뒤 다시 시도하세요."
          :c==="not_granted"?"이 페이지에서 Claude 호출이 허용되지 않았습니다."
          :"오류: "+((err&&err.message)||"알 수 없음");
      })
      .then(function(){busy=false;send.disabled=false;inp.focus();});
  }

  /* ---------- 데이터 넘기기 ---------- */
  function payload(){
    return {app:appId(),summary:snap.summary,data:snap.data==null?null:snap.data};
  }
  function handArtifact(){
    if(!db){note.textContent="저장소에 연결되지 않아 넘길 수 없습니다. 로그인 상태를 확인하세요.";return;}
    note.textContent="저장 중...";
    var p={app:appName(),savedAt:new Date().toISOString(),summary:snap.summary,data:snap.data};
    var s="";
    try{s=JSON.stringify(p.data);}catch(e){p.data=null;p.truncated="데이터를 읽을 수 없어 요약만 저장";}
    if(s.length>400000){p.data=null;p.truncated="데이터가 너무 커서 요약만 저장 ("+s.length+"자)";}
    db.doc("claude_bridge/latest").set(p).then(function(){
      note.textContent="넘겼습니다. 채팅에서 \u201c앱 데이터 봐줘\u201d라고 하면 바로 읽습니다.";
    },function(err){note.textContent="저장 실패: "+((err&&err.message)||"오류");});
  }
  function handServer(){
    var key=getKey();
    if(!key){
      $("ysbKeyRow").hidden=false;
      note.textContent="처음 한 번만 접속키가 필요합니다. 붙여넣고 저장을 누르세요.";
      $("ysbKey").focus();
      return;
    }
    if(!appId()){note.textContent="이 앱에 id가 지정돼 있지 않습니다.";return;}
    note.textContent="보내는 중...";
    fetch(SERVER+"/api/data",{
      method:"POST",
      headers:{"content-type":"application/json","authorization":"Bearer "+key},
      body:JSON.stringify(payload())
    }).then(function(r){
      return r.json().catch(function(){return {};}).then(function(j){return {status:r.status,j:j};});
    }).then(function(o){
      if(o.status===401){
        setKey("");
        $("ysbKeyRow").hidden=false;
        note.textContent="접속키가 틀렸습니다. 다시 넣어 주세요.";
        return;
      }
      if(o.status!==200){
        note.textContent="보내지 못했습니다 ("+o.status+") "+((o.j&&o.j.error)||"");
        return;
      }
      note.textContent="올렸습니다 ("+(o.j.bytes||0).toLocaleString()+"바이트). 이제 Claude에게 어느 대화에서든 물어보시면 됩니다.";
    }).catch(function(e){
      note.textContent="서버에 닿지 못했습니다: "+((e&&e.message)||e);
    });
  }
  function hand(){refresh();if(ART)handArtifact();else handServer();}

  /* ---------- 패널 ---------- */
  function open(){
    panel.setAttribute("data-open","1");
    $("ysbFab").setAttribute("aria-expanded","true");
    refresh();
    if(!log.childElementCount){
      var h=document.createElement("div");
      h.className="ysb-hint";
      if(ART){
        h.appendChild(document.createTextNode("지금 앱에 올라와 있는 데이터를 그대로 읽고 있습니다. 예를 들면:"));
        var qs=(window.__YSLAB&&window.__YSLAB.examples)||["이 데이터에서 이상한 값이 있나?","표로 정리해줘"];
        qs.forEach(function(q){
          var b=document.createElement("button");b.type="button";b.textContent=q;
          b.onclick=function(){ask(q);};h.appendChild(b);
        });
      }else{
        h.appendChild(document.createTextNode(
          "이 화면에서는 앱 안에서 바로 대화할 수 없습니다. 대신 아래 버튼으로 지금 데이터를 Claude 쪽에 올려두면, 휴대폰이든 다른 대화에서든 그 데이터를 두고 물어보실 수 있습니다."));
      }
      log.appendChild(h);
    }
    if(inp)setTimeout(function(){inp.focus();},230);
  }
  function close(){panel.setAttribute("data-open","0");$("ysbFab").setAttribute("aria-expanded","false");}

  $("ysbFab").onclick=open;
  $("ysbClose").onclick=close;
  $("ysbRefresh").onclick=function(){refresh();note.textContent="데이터를 다시 읽었습니다.";};
  $("ysbHand").onclick=hand;
  if(send)send.onclick=function(){ask(inp.value);};
  if(inp){
    inp.addEventListener("input",function(){this.style.height="auto";this.style.height=Math.min(120,this.scrollHeight)+"px";});
    inp.addEventListener("keydown",function(e){
      if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(this.value);}});
  }
  if($("ysbKeySave")){
    $("ysbKeySave").onclick=function(){
      var v=($("ysbKey").value||"").trim();
      if(!v){note.textContent="키가 비어 있습니다.";return;}
      setKey(v);$("ysbKey").value="";$("ysbKeyRow").hidden=true;
      note.textContent="키를 이 브라우저에 저장했습니다. 다시 눌러 주세요.";
    };
    $("ysbKey").addEventListener("keydown",function(e){
      if(e.key==="Enter"){e.preventDefault();$("ysbKeySave").click();}});
  }
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&panel.getAttribute("data-open")==="1")close();});

  refresh();
  if(ART){
    window.claude.use("sample").then(function(s){
      if(s){sample=s;dot.setAttribute("data-on","1");}
      else note.textContent="앱 안에서 바로 묻기는 쓸 수 없습니다. 아래 버튼으로 데이터를 넘기세요.";
    },function(){});
    window.claude.use("db").then(function(d){if(d)db=d;},function(){});
  }else{
    dot.setAttribute("data-on",getKey()?"1":"0");
    note.textContent=getKey()?"" : "접속키를 넣으면 데이터를 올릴 수 있습니다.";
  }
}

if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);
else boot();
})();
