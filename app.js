(function(){
'use strict';
var PAST={};
var D, S, TAGS, TH, AC, DN, COURSES, ACOURSES, DCOURSES, byCode={};
var F={sem:0,yr:0,cls:'',track:''};
var VIEW={comp:'core',course:'',};
var TRACKS=['이론','제작','창작·연출','디자인·기술','교육','연기','신체','소리·화술','노래·뮤지컬','무용 실기','안무·창작'];
var TCOL={'이론':'--t1','제작':'--t2','창작·연출':'--t3','디자인·기술':'--t4','교육':'--t5','연기':'--t6','신체':'--t7','소리·화술':'--t8','노래·뮤지컬':'--t9','무용 실기':'--t10','안무·창작':'--t11','기타':'--t9'};
var TABS=[['path','학생 이수 경로'],['table','교육과정표'],['faculty','교수'],['operations','운영'],['majors','전공 간 비교'],['simulator','개편 시뮬레이션']];
var $=function(id){return document.getElementById(id)};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function sum(a,f){var t=0;for(var i=0;i<a.length;i++)t+=f?f(a[i]):a[i];return t}
function uniq(a){return a.filter(function(x,i){return a.indexOf(x)===i})}
function fmt(n,d){return (Math.round(n*Math.pow(10,d||0))/Math.pow(10,d||0)).toLocaleString('ko-KR')}
function tc(t){return 'var('+(TCOL[t]||'--t9')+')'}
function heat(v,max){if(!v||v<=0)return 'var(--h0)';var k=Math.min(6,Math.max(1,Math.ceil(v/max*6)));return 'var(--h'+k+')'}
function semLabel(y,s){return y+'학년 '+s+'학기'}

function buildCourses(list){
  var m={},out=[];
  list.forEach(function(s){
    var c=m[s.code];
    if(!c){c=m[s.code]={code:s.code,name:s.name,yr:s.yr,sem:s.sem,cls:s.cls,cr:s.cr,hr:s.hr,lv:s.lv,track:s.track,ser:s.ser,num:s.num,mj:s.mj,secs:[]};out.push(c)}
    c.secs.push(s);
  });
  out.forEach(function(c){
    c.xl=c.secs.some(function(s){return s.xl});
    // 핵심역량 평균 비율
    var core={};c.secs.forEach(function(s){s.core.forEach(function(k){var key=k[0]+'|'+k[1];core[key]=(core[key]||0)+k[2]/c.secs.length})});
    c.core=core;
    var comp={};c.secs.forEach(function(s){uniq(s.comp.map(function(k){return k[1]+'|'+k[2]})).forEach(function(key){comp[key]=(comp[key]||0)+1/c.secs.length})});
    c.comp=comp;
    // 주제 태그: 계획서(고유) 단위 평균 주차 수
    var plans={};c.secs.forEach(function(s){plans[s.fp]=s});
    var pl=Object.keys(plans).map(function(k){return plans[k]});
    c.plans=pl;
    var tg=TAGS.map(function(){return 0});
    pl.forEach(function(s){s.weeks.forEach(function(w){w.g.forEach(function(g){tg[g]+=1/pl.length})})});
    c.tags=tg;
  });
  out.sort(function(a,b){return a.yr-b.yr||a.sem-b.sem||TRACKS.indexOf(a.track)-TRACKS.indexOf(b.track)||a.name.localeCompare(b.name,'ko')});
  return out;
}
function pass(c){return (!F.sem||c.sem===F.sem)&&(!F.yr||c.yr===F.yr)&&(!F.cls||c.cls===F.cls)&&(!F.track||c.track===F.track)}
function fc(){return COURSES.filter(pass)}
function fs(){return TH.filter(pass)}
// 같은 교수, 같은 시간, 같은 계획서로 묶이는 수업 단위
function groups(list){var m={},o=[];list.forEach(function(s){if(!m[s.gid]){m[s.gid]={gid:s.gid,prof:s.prof,sem:s.sem,secs:[],hr:0,slots:s.slots};o.push(m[s.gid])}m[s.gid].secs.push(s);m[s.gid].hr=Math.max(m[s.gid].hr,s.hr)});return o}

/* ---------- 공통 UI ---------- */
function seg(key,opts){return '<div class="seg" role="group">'+opts.map(function(o){return '<button type="button" data-f="'+key+'" data-v="'+esc(o[0])+'" aria-pressed="'+(String(F[key])===String(o[0]))+'">'+esc(o[1])+'</button>'}).join('')+'</div>'}
function renderFilters(){
  $('filters').innerHTML=
   '<div class="fgroup"><span>학기</span>'+seg('sem',[[0,'전체'],[1,'1학기'],[2,'2학기']])+'</div>'+
   '<div class="fgroup"><span>학년</span>'+seg('yr',[[0,'전체'],[1,'1'],[2,'2'],[3,'3']])+'</div>'+
   '<div class="fgroup"><span>이수구분</span>'+seg('cls',[['','전체'],['전공필수','필수'],['전공선택','선택']])+'</div>'+
   '<div class="fgroup"><span>계열</span>'+seg('track',[['','전체']].concat(TRACKS.slice(0,5).map(function(t){return [t,t]})))+'</div>';
}
function renderTabs(){var cur=route();$('tabs').innerHTML=TABS.map(function(t){return '<a href="#'+t[0]+'"'+(t[0]===cur?' aria-current="page"':'')+'>'+t[1]+'</a>'}).join('')}
function route(){var h=(location.hash||'').slice(1);if(h==='competency'||h==='content'){VIEW.ops=h;h='operations';try{history.replaceState(null,'','#operations')}catch(e){}}return TABS.some(function(t){return t[0]===h})?h:'path'}
function render(){
  renderFilters();renderTabs();
  var r=route();
  $('filters').style.display=(r==='majors'||r==='simulator'||r==='students')?'none':'';
  $('main').innerHTML=({path:vPath,table:vTable,competency:vComp,content:vContent,faculty:vFaculty,operations:vOpsAll,majors:vMajors,simulator:vSim,students:vStudents})[r]();
  if(r==='simulator')simBind();
}
function legendTracks(n){return '<div class="legend">'+TRACKS.slice(0,n||5).map(function(t){return '<span><i class="dot" style="background:'+tc(t)+'"></i>'+t+'</span>'}).join('')+'</div>'}
function bars(rows,max,unit,cls){ // rows: [label,value,(value2),(value3)]
  max=max||Math.max.apply(null,rows.map(function(r){return Math.max.apply(null,r.slice(1))}))||1;
  return rows.map(function(r){var n=r.length-1,vs=r.slice(1),txt=vs.map(function(v){return fmt(v,1)}).join(' / ');
    return '<div class="bar'+(n>1?' bar'+n:'')+'" data-tip="'+esc(r[0]+': '+vs.map(function(v){return fmt(v,1)+(unit||'')}).join(' / '))+'"><span>'+esc(r[0])+'</span><div class="tr">'+vs.map(function(v,i){return '<i'+(i?' class="'+'bc'[i-1]+'"':'')+' style="width:'+(v/max*100)+'%"></i>'}).join('')+'</div><span class="v">'+txt+'</span></div>'}).join('');
}
function profNames(c){return uniq(c.secs.map(function(s){return s.prof})).join(', ')}
function courseCard(c,extra,withProf){
  return '<button type="button" class="card'+(extra||'')+'" style="--tc:'+tc(c.track)+'" data-course="'+c.code+'" data-ser="'+esc(c.ser||'')+'">'+
   '<div class="nm">'+esc(c.name)+'</div><div class="mt">'+
   '<span class="pill'+(c.cls==='전공필수'?' req':'')+'">'+(c.cls==='전공필수'?'필수':'선택')+'</span>'+
   '<span>'+c.cr+'학점 '+c.hr+'시수</span><span>분반 '+c.secs.length+'</span>'+(c.xl?'<span class="pill xl" data-tip="같은 교수, 같은 시간, 같은 계획서로 다른 과목과 함께 운영되는 분반이 있습니다.">합반</span>':'')+'</div>'+(withProf?'<div class="pf">'+esc(profNames(c))+'</div>':'')+'</button>';
}

/* ---------- 1. 학생 이수 경로 ---------- */
function vPath(){
  var all=COURSES, f=fc();
  var cols=[];for(var y=1;y<=3;y++)for(var s=1;s<=2;s++)if((!F.yr||F.yr===y)&&(!F.sem||F.sem===s))cols.push([y,s]);
  var tracks=TRACKS.slice(0,5);
  var gs=groups(fs());
  var h='<h2>학생 이수 경로</h2><p class="lead">학생이 1학년부터 3학년까지 학기별로 만나는 과목을 계열별로 놓았습니다. 과목을 누르면 상세 내용이 열리고, 마우스를 올리면 같은 연계 과목(I~IV)이 함께 표시됩니다.</p>';
  h+='<div class="kpis">'+
   '<div class="kpi"><b>'+f.length+'</b><span>교과목</span></div>'+
   '<div class="kpi"><b>'+sum(f,function(c){return c.secs.length})+'</b><span>분반(강의계획서)</span></div>'+
   '<div class="kpi"><b>'+gs.length+'</b><span>실제 수업 단위</span></div>'+
   '<div class="kpi"><b>'+sum(f.filter(function(c){return c.cls==='전공필수'}),function(c){return c.cr})+'</b><span>전공필수 학점 합</span></div>'+
   '<div class="kpi"><b>'+uniq(fs().map(function(s){return s.prof})).length+'</b><span>담당 교수</span></div></div>';
  h+='<div class="panel"><div class="scroll"><div class="path" style="grid-template-columns:110px repeat('+cols.length+',minmax(150px,1fr))">';
  h+='<div></div>'+cols.map(function(c){return '<div class="hd">'+semLabel(c[0],c[1])+'</div>'}).join('');
  tracks.forEach(function(t){
    if(F.track&&F.track!==t)return;
    h+='<div class="rowhd"><i class="dot" style="background:'+tc(t)+'"></i>'+t+'</div>';
    cols.forEach(function(c){
      var list=all.filter(function(x){return x.track===t&&x.yr===c[0]&&x.sem===c[1]});
      h+='<div class="cell">'+list.map(function(x){return courseCard(x,pass(x)?'':' dim')}).join('')+'</div>';
    });
  });
  h+='<div class="rowhd">학기 합계</div>'+cols.map(function(c){
    var list=all.filter(function(x){return x.yr===c[0]&&x.sem===c[1]});
    var rq=sum(list.filter(function(x){return x.cls==='전공필수'}),function(x){return x.cr});
    var el=sum(list.filter(function(x){return x.cls!=='전공필수'}),function(x){return x.cr});
    var rh=sum(list.filter(function(x){return x.cls==='전공필수'}),function(x){return x.hr});
    return '<div class="foot" data-tip="전공필수 '+rq+'학점('+rh+'시수), 전공선택 개설 '+el+'학점"><div class="stack"><i style="flex:'+rq+';background:var(--ink)"></i><i style="flex:'+el+';background:var(--line)"></i></div>필수 <b>'+rq+'</b>학점 ('+rh+'시수)<br>선택 개설 '+el+'학점</div>';
  }).join('');
  h+='</div></div>'+legendTracks(5)+'<div class="legend"><span><i class="dot" style="background:var(--ink)"></i>전공필수 학점</span><span><i class="dot" style="background:var(--line)"></i>전공선택 개설 학점</span></div></div>';
  // 연계 흐름
  var ser={};all.forEach(function(c){if(c.ser){(ser[c.ser]=ser[c.ser]||[]).push(c)}});
  h+='<div class="cols"><div class="panel"><h3>연계 과목 흐름</h3>';
  Object.keys(ser).sort().forEach(function(k){var l=ser[k].sort(function(a,b){return a.num-b.num});if(l.length<2)return;
    h+='<div style="margin:6px 0"><b>'+esc(k)+'</b><br>'+l.map(function(c){return '<span class="chip" style="border-left:4px solid '+tc(c.track)+'">'+['','I','II','III','IV','V','VI'][c.num]+' · '+c.yr+'-'+c.sem+' · '+(c.cls==='전공필수'?'필수':'선택')+'</span>'}).join(' → ')+'</div>'});
  h+='<p class="note">강의계획서의 선행학습 칸은 138개 모두 비어 있어, 연계는 과목명의 I~IV와 개설 학년에서 추론했습니다.</p></div>';
  // 합반 구조
  var xg=groups(TH).filter(function(g){return uniq(g.secs.map(function(s){return s.code})).length>1});
  h+='<div class="panel"><h3>함께 운영되는 과목 묶음 ('+xg.length+'개)</h3><p class="note" style="margin-top:0">교수, 시간, 15주 계획이 모두 같은 분반입니다. 서류상 다른 과목이지만 실제로는 한 수업(제작팀)으로 보입니다.</p><div class="scroll" style="max-height:340px;overflow-y:auto"><table class="grid"><thead><tr><th>학기</th><th>교수</th><th>묶인 과목</th></tr></thead><tbody>'+
   xg.map(function(g){return '<tr><td>'+g.sem+'학기</td><td>'+esc(g.prof)+'</td><td>'+g.secs.map(function(s){return '<span class="chip">'+esc(s.name.replace('(캡스톤디자인)',''))+' '+s.sec+' ('+s.yr+'학년)</span>'}).join('')+'</td></tr>'}).join('')+'</tbody></table></div></div></div>';
  h+='<div class="panel"><h3>눈에 띄는 점</h3>'+pathFindings()+'</div>';
  return h;
}
function pathFindings(){
  var o=[];
  var prod=TH.filter(function(s){return s.track==='제작'}).length;
  o.push('분반 '+TH.length+'개 중 '+prod+'개('+fmt(prod/TH.length*100)+'%)가 제작 계열입니다. 2, 3학년은 연극제작실습, 제작실습, 제작워크숍이 학기 구조의 중심입니다.');
  var a=byCode['14235'],b=byCode['14237'];
  if(a&&b)o.push('제작실습I은 '+a.cls+'·'+a.lv+'인데 제작실습II는 '+b.cls+'·'+b.lv+'입니다. 같은 2학년 연계 과목인데 이수구분과 난이도가 다르게 적혀 있어 확인이 필요합니다.');
  var r1=sum(COURSES.filter(function(c){return c.sem===1&&c.cls==='전공필수'}),function(c){return c.cr}),r2=sum(COURSES.filter(function(c){return c.sem===2&&c.cls==='전공필수'}),function(c){return c.cr});
  o.push('전공필수 학점은 1학기 합계 '+r1+'학점, 2학기 합계 '+r2+'학점으로 2학기에 더 몰려 있습니다.');
  var th=COURSES.filter(function(c){return c.track==='이론'});
  o.push('이론 계열은 '+th.map(function(c){return c.name+'('+c.yr+'-'+c.sem+')'}).join(', ')+'입니다. 세계연극사는 I이 2학년 2학기, II가 3학년 1학기에 있습니다.');
  return o.map(function(x){return '<div class="find">'+esc(x)+'</div>'}).join('');
}


/* ---------- 교육과정표 (시트 2025-1 탭과 같은 구성) ---------- */
function vTable(){
  var keys=Object.keys(PAST).sort().concat(['2026-1','2026-2']);
  var key=VIEW.tkey&&keys.indexOf(VIEW.tkey)>=0?VIEW.tkey:'2026-'+(F.sem||1);
  var selHtml='<div class="tabsel"><div class="seg" style="flex-wrap:wrap">'+keys.map(function(k){return '<button type="button" data-view="tkey" data-v="'+k+'" aria-pressed="'+(k===key)+'">'+k+'</button>'}).join('')+'</div></div>';
  if(key.indexOf('2026')!==0)return vPast(key,selHtml);
  var sem=+key.slice(5);
  var ORD=['장면만들기','장면제작','창작 스튜디오','연극실습','연극과 상상','연극 구성과 설계','소리와 리듬','첨단미디어','연극개론','희곡분석','극장일반상식','연극제작실습','제작실습','제작워크숍','디자인 스튜디오','디렉터스랩','아동청소년극창작','무대언어','연출과 인물','무대감독','공연영상','작화','조명LAB','공연 SR','공연 Sound','연극교수학습방법','연극교육프로그램개발','연극의 스타일','세계연극사'];
  function ord(s){if(s.mj!=='연극')return 0;for(var i=0;i<ORD.length;i++)if(s.name.indexOf(ORD[i])===0)return i;return 99}
  function tk(s){return s.prof+'|'+s.slots.map(function(x){return x[0]+x[1].join(',')}).join('/')}
  function fam(s){return (s.ser||s.name).replace(/^연극제작/,'제작')}
  var yrs=[1,2,3].filter(function(y){return !F.yr||F.yr===y});
  var h='<h2>교육과정표</h2><p class="lead">[연극전공] 교육과정 시트와 같은 구성으로 2010년부터 2026년까지 학기별로 봅니다. 학년별로 분반을 나란히 놓고 학점, 시수, 담당교수를 적었습니다. 과목명을 누르면 상세 내용이 열립니다.</p>';
  h+=selHtml+'<div class="tabsel"><span class="sub">2026년은 강의계획서에서 만든 표이고 연극전공, 연기전공, 무용전공이 차례로 이어집니다. 같은 교수, 같은 시간으로 함께 운영되는 분반은 학점과 시수를 한 번만 적고 나머지는 비워 두었습니다. 2025년까지는 연극전공만 나옵니다(2010~2021년은 종합포털, 2022~2025년은 시트).</span></div>';
  h+='<div class="panel"><div class="scroll"><table class="grid sheet"><thead><tr>'+yrs.map(function(y){return '<th colspan="5" class="yh">'+y+'학년</th>'}).join('')+'</tr><tr>'+yrs.map(function(){return '<th class="bl">교과목명</th><th class="num">학점</th><th class="num">시수</th><th>담당교수(1안)</th><th>담당교수(2안)</th>'}).join('')+'</tr></thead><tbody>';
  var MJ=[['연극',TH],['연기',AC],['무용',DN]],res=[],gt=yrs.map(function(){return [0,0]});
  MJ.forEach(function(M){
    var all=M[1].filter(function(s){return s.sem===sem});
    // 합반은 묶음의 첫 분반(낮은 학년, 필수 먼저)에만 학점과 시수를 적는다
    // 시트와 같은 규칙: 같은 학기에 교수와 요일·교시가 같으면 합반. 낮은 학년, 연극제작실습 먼저.
    var owner={};all.slice().sort(function(a,b){return a.yr-b.yr||(a.name.indexOf('연극제작실습')===0?0:1)-(b.name.indexOf('연극제작실습')===0?0:1)||a.code.localeCompare(b.code)||a.sec.localeCompare(b.sec)}).forEach(function(s){var k=s.slots.length?tk(s):s.prof+'|'+fam(s);if(!s.slots.length){var m=all.filter(function(x){return x.prof===s.prof&&x.slots.length&&fam(x)===fam(s)})[0];if(m)k=tk(m)}if(!owner[k])owner[k]=s.id;s._own=owner[k]===s.id});
    var cnt={};all.forEach(function(s){cnt[s.code]=(cnt[s.code]||0)+1});
    function nm(s){return s.name.replace('(캡스톤디자인)','').replace(/IV$/,'Ⅳ').replace(/III$/,'Ⅲ').replace(/II$/,'Ⅱ').replace(/I$/,'Ⅰ')+(cnt[s.code]>1?'('+s.sec+')':'')}
    var cols=yrs.map(function(y){return all.filter(function(s){return s.yr===y&&(!F.cls||s.cls===F.cls)&&(!F.track||s.track===F.track)}).sort(function(a,b){return ord(a)-ord(b)||a.code.localeCompare(b.code)||a.sec.localeCompare(b.sec)})});
    var n=Math.max.apply(null,cols.map(function(c){return c.length}).concat([0]));
    var tot=yrs.map(function(){return [0,0]});
    h+='<tr class="mjrow"><th colspan="'+yrs.length*5+'">'+M[0]+'전공</th></tr>';
    if(!n)h+='<tr><td class="bl" colspan="'+yrs.length*5+'" style="color:var(--ink-2)">조건에 맞는 과목이 없습니다.</td></tr>';
    for(var i=0;i<n;i++){h+='<tr>'+cols.map(function(c,j){var s=c[i];if(!s)return '<td class="bl"></td><td></td><td></td><td></td><td></td>';
      var own=s._own;if(own){tot[j][0]+=s.cr;tot[j][1]+=s.hr;gt[j][0]+=s.cr;gt[j][1]+=s.hr}
      return '<td class="bl" style="box-shadow:inset 4px 0 0 '+tc(s.track)+'"><button type="button" class="lnk" data-course="'+s.code+'">'+esc(nm(s))+'</button>'+(s.cls==='전공필수'?' <span class="pill req">필수</span>':'')+'</td><td class="num">'+(own?s.cr:'')+'</td><td class="num">'+(own?s.hr:'')+'</td><td>'+esc(s.prof)+'</td><td>'+esc(s.team?(s.tp?s.tp+'(팀티칭)':'팀티칭'):'')+(own?'':' <span class="pill xl" data-tip="다른 분반과 함께 운영되어 학점과 시수를 따로 세지 않았습니다.">합반</span>')+'</td>'}).join('')+'</tr>'}
    h+='<tr class="subtot">'+tot.map(function(t){return '<td class="bl"><b>'+M[0]+'전공 합계</b></td><td class="num"><b>'+t[0]+'</b></td><td class="num"><b>'+t[1]+'</b></td><td></td><td></td>'}).join('')+'</tr>';
    var ph={};cols.forEach(function(c){c.forEach(function(s){if(s._own)ph[s.prof]=(ph[s.prof]||0)+s.hr})});
    res.push({mj:M[0],cr:sum(tot,function(t){return t[0]}),hr:sum(tot,function(t){return t[1]}),n:sum(cols,function(c){return c.length}),ph:ph});
  });
  h+='</tbody><tfoot><tr>'+gt.map(function(t){return '<td class="bl"><b>세 전공 합계</b></td><td class="num"><b>'+t[0]+'</b></td><td class="num"><b>'+t[1]+'</b></td><td></td><td></td>'}).join('')+'</tr></tfoot></table></div>'+legendTracks(11)+'</div>';
  h+='<div class="panel"><h3>합계</h3><div class="scroll"><table class="grid"><thead><tr><th></th><th class="num">총학점</th><th class="num">총시수</th><th class="num">분반</th></tr></thead><tbody>'+res.map(function(r){return '<tr><td><b>'+r.mj+'전공</b></td><td class="num">'+r.cr+'</td><td class="num">'+r.hr+'</td><td class="num">'+r.n+'</td></tr>'}).join('')+'</tbody></table></div><p class="note">2026 강의계획서에 실린 전공 과목만 넣었습니다. 2025-1 시트에 있던 교양 과목(대학생활과진로설계 등)과 다른 학부 개설 과목은 강의계획서 묶음에 없어 빠져 있습니다.</p></div>';
  h+='<div class="cols">'+res.map(function(r){return '<div class="panel"><h3>'+r.mj+'전공 교수별 시수</h3>'+bars(Object.keys(r.ph).map(function(k){return [k,r.ph[k]]}).sort(function(a,b){return b[1]-a[1]}),null,'시수')+'</div>'}).join('')+'</div>';
  return h;
}

function vPast(key,selHtml){
  var p=PAST[key],yrs=[1,2,3].filter(function(y){return !F.yr||F.yr===y});
  var noCr=!p.foot;
  var h='<h2>교육과정표</h2><p class="lead">[연극전공] 교육과정 시트와 같은 구성으로 2010년부터 2026년까지 학기별로 봅니다. '+(p.portal?'이 학기는 종합포털에 등록된 개설 과목을 옮긴 표입니다.':'2022~2025년은 시트에 적힌 내용을 그대로 옮겼습니다.')+' 과목명을 누르면 교과목 설명이 열립니다.</p>'+selHtml;
  var w=noCr?2:5;
  h+='<div class="panel"><div class="scroll"><table class="grid sheet"><thead><tr>'+yrs.map(function(y){return '<th colspan="'+w+'" class="yh">'+y+'학년</th>'}).join('')+'</tr><tr>'+yrs.map(function(){return '<th class="bl">교과목명</th>'+(noCr?'':'<th class="num">학점</th><th class="num">시수</th>')+'<th>담당교수'+(p.h2==='담당교수(2안)'?'(1안)':'')+'</th>'+(noCr?'':'<th>'+esc(p.h2)+'</th>')}).join('')+'</tr></thead><tbody>';
  p.rows.forEach(function(r){h+='<tr>'+yrs.map(function(y){var b=r[y-1];if(!b)return '<td class="bl"></td>'+(noCr?'<td></td>':'<td></td><td></td><td></td><td></td>');
    return '<td class="bl" style="box-shadow:inset 4px 0 0 '+tc(pastTrack(b[0]))+'"><button type="button" class="lnk" data-past="'+esc(b[0])+'">'+esc(b[0])+'</button></td>'+(noCr?'':'<td class="num">'+esc(b[1])+'</td><td class="num">'+esc(b[2])+'</td>')+'<td>'+esc(b[3])+'</td>'+(noCr?'':'<td>'+esc(b[4])+'</td>')}).join('')+'</tr>'});
  h+='</tbody>';
  if(p.foot)h+='<tfoot><tr>'+yrs.map(function(y){var t=p.foot[y-1];return '<td class="bl"><b>합계</b></td><td class="num"><b>'+t[0]+'</b></td><td class="num"><b>'+t[1]+'</b></td><td></td><td></td>'}).join('')+'</tr></tfoot>';
  h+='</table></div>'+legendTracks(5)+'</div>';
  var tk=Object.keys(p.tot);
  h+='<div class="cols"><div class="panel"><h3>'+(p.portal?'합계':'합계 (시트에 적힌 값)')+'</h3>'+(tk.length?'<div class="kpis" style="margin:0">'+tk.map(function(k){return '<div class="kpi"><b>'+esc(p.tot[k])+'</b><span>'+esc(k)+'</span></div>'}).join('')+'</div>':'')+'<p class="note">'+esc(p.note||'합계와 총학점, 총시수는 다시 계산하지 않고 시트에 적힌 숫자를 그대로 보여 줍니다. 빈 칸과 메모도 시트 그대로입니다.')+' 계열 색은 과목명으로 자동 분류했고, 교양 등 분류되지 않는 과목은 회색입니다.</p></div>';
  // 교수별 분반 수
  var pc={};p.rows.forEach(function(r){yrs.forEach(function(y){var b=r[y-1];if(b&&b[3]&&b[3]!=='-')pc[b[3].replace('(팀티칭)','')]=(pc[b[3].replace('(팀티칭)','')]||0)+1})});
  h+='<div class="panel"><h3>교수별 담당 분반 수 (1안 기준, 합반 포함)</h3>'+bars(Object.keys(pc).map(function(k){return [k,pc[k]]}).sort(function(a,b){return b[1]-a[1]}),null,'개')+'</div></div>';
  return h;
}
function pastTrack(n){
  var m=[['교육',['교육론','교수학습','교육프로그램']],['이론',['연극개론','희곡분석','세계연극사','연극의 스타일']],['제작',['제작실습','제작워크샵','제작워크숍','장면만들기','장면제작','연극실습','창작연계워크샵']],['디자인·기술',['디자인','공연SR','공연 SR','공연영상','무대감독','Sound','조명LAB','작화','극장일반상식','첨단미디어','메이크업','의상장식사','인형극']],['창작·연출',['창작스튜디오','창작 스튜디오','디렉터스','연출','연극과 인물','구성과 설계','아동청소년','아동·청소년','무대언어','소리와 리듬','실험극']]];
  for(var i=0;i<m.length;i++)if(m[i][1].some(function(k){return n.indexOf(k)>=0}))return m[i][0];
  return '기타';
}

/* ---------- 2. 역량 ---------- */
function compCols(kind,list){
  var m={};list.forEach(function(c){Object.keys(c[kind]).forEach(function(k){m[k]=(m[k]||0)+1})});
  // 연극, 연기 전체에서 등장한 열을 모두 보여 빈 역량이 드러나게 한다
  var all={};COURSES.concat(kind==='core'?ACOURSES.concat(DCOURSES):[]).forEach(function(c){Object.keys(c[kind]).forEach(function(k){all[k]=1})});
  var keys=Object.keys(all);
  var order=['예술혼','공감소통성','실험정신','기술준비성','기술선도성','기업가정신','글로벌역량'];
  keys.sort(function(a,b){var ga=a.split('|')[0],gb=b.split('|')[0];
    if(kind==='core'){var d=order.indexOf(ga)-order.indexOf(gb);if(d)return d}else if(ga!==gb)return ga<gb?1:-1;
    return (m[b]||0)-(m[a]||0)});
  return {keys:keys,count:m};
}
function vComp(){
  var kind=VIEW.comp,f=fc(),cc=compCols(kind,f);
  var h='<h2>역량</h2><p class="lead">과목이 어떤 역량을 기른다고 적었는지를 한 표로 봅니다. 색이 진할수록 비중이 큽니다. 위쪽 숫자는 그 역량을 다루는 과목 수입니다.</p>';
  h+='<div class="tabsel"><div class="seg">'+
    '<button type="button" data-view="comp" data-v="core" aria-pressed="'+(kind==='core')+'">대학 핵심역량</button>'+
    '<button type="button" data-view="comp" data-v="comp" aria-pressed="'+(kind==='comp')+'">학과 전공역량</button></div>'+
    '<span class="sub">'+(kind==='core'?'칸의 값은 분반 평균 비율(%)입니다.':'칸의 값은 그 하위역량을 적은 분반의 비율(%)입니다.')+'</span></div>';
  // 요약 막대
  var tot=cc.keys.map(function(k){return [k.split('|')[1],cc.count[k]||0]}).sort(function(a,b){return b[1]-a[1]});
  h+='<div class="cols"><div class="panel"><h3>역량별 과목 수 (선택된 '+f.length+'개 과목 중)</h3>'+bars(tot,f.length,'개')+'</div>';
  h+='<div class="panel"><h3>눈에 띄는 점</h3>'+compFindings(kind,f,cc)+'</div></div>';
  // 히트맵
  var grp=[];cc.keys.forEach(function(k){var g=k.split('|')[0];if(grp.length&&grp[grp.length-1][0]===g)grp[grp.length-1][1]++;else grp.push([g,1])});
  h+='<div class="panel"><div class="scroll"><table class="heat"><thead><tr><th></th>'+grp.map(function(g){return '<th class="grp" colspan="'+g[1]+'">'+esc(g[0])+'</th>'}).join('')+'</tr><tr><th></th>'+
    cc.keys.map(function(k){return '<th class="v">'+esc(k.split('|')[1])+'</th>'}).join('')+'</tr><tr><th class="r" style="color:var(--ink-2);font-size:11.5px">다루는 과목 수</th>'+
    cc.keys.map(function(k){return '<td class="c" style="color:var(--ink-2)">'+(cc.count[k]||0)+'</td>'}).join('')+'</tr></thead><tbody>';
  var last='';
  f.forEach(function(c){
    var key=semLabel(c.yr,c.sem);
    if(key!==last){h+='<tr class="sep"><th colspan="'+(cc.keys.length+1)+'">'+key+'</th></tr>';last=key}
    h+='<tr><th class="r"><i class="dot" style="background:'+tc(c.track)+'"></i> <button type="button" data-course="'+c.code+'">'+esc(c.name)+'</button></th>'+cc.keys.map(function(k){
      var v=c[kind][k]||0,val=kind==='core'?v:v*100;
      return '<td class="c" style="background:'+heat(val,100)+'" data-tip="'+esc(c.name+'\n'+k.replace('|',' > ')+': '+fmt(val,1)+'%')+'"></td>'}).join('')+'</tr>';
  });
  h+='</tbody></table></div><div class="legend"><span>낮음</span>'+[0,1,2,3,4,5,6].map(function(i){return '<i class="dot" style="background:var(--h'+i+')"></i>'}).join('')+'<span>높음</span></div>'+legendTracks(5)+'</div>';
  // 학년별
  h+='<div class="panel"><h3>학년별 역량 분포</h3><div class="scroll"><table class="grid"><thead><tr><th>역량</th><th class="num">1학년</th><th class="num">2학년</th><th class="num">3학년</th></tr></thead><tbody>'+
   cc.keys.map(function(k){return '<tr><td>'+esc(k.replace('|',' > '))+'</td>'+[1,2,3].map(function(y){var n=f.filter(function(c){return c.yr===y&&c[kind][k]}).length,t=f.filter(function(c){return c.yr===y}).length;return '<td class="num" data-tip="'+y+'학년 과목 '+t+'개 중 '+n+'개"><span class="mini"><i style="width:'+(t?n/t*100:0)+'%"></i></span> '+n+' / '+t+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div><p class="note">역량 연결은 강의계획서에 교수가 선택해 적은 내용 그대로입니다. 수업에서 실제로 다루는 정도와는 다를 수 있습니다.</p></div>';
  return h;
}
function compFindings(kind,f,cc){
  var o=[],n=f.length||1;
  var arr=cc.keys.map(function(k){return [k,cc.count[k]||0]}).sort(function(a,b){return b[1]-a[1]});
  o.push('가장 많이 연결된 역량은 '+arr.slice(0,3).map(function(a){return a[0].split('|')[1]+'('+a[1]+'개 과목, '+fmt(a[1]/n*100)+'%)'}).join(', ')+'입니다.');
  var zero=arr.filter(function(a){return a[1]===0}),low=arr.filter(function(a){return a[1]>0&&a[1]<=2});
  if(zero.length)o.push('선택된 과목 중 어디에도 연결되지 않은 역량은 '+zero.map(function(a){return a[0].split('|')[1]}).join(', ')+'입니다.');
  if(low.length)o.push('한두 과목에만 연결된 역량은 '+low.map(function(a){return a[0].split('|')[1]+'('+a[1]+')'}).join(', ')+'입니다.');
  if(kind==='comp'){
    var none=f.filter(function(c){return !Object.keys(c.comp).length});
    if(none.length)o.push('전공역량을 적지 않은 과목은 '+none.map(function(c){return c.name}).join(', ')+'입니다.');
    var top3=arr.slice(0,3).map(function(a){return a[0]});
    var only=f.filter(function(c){var ks=Object.keys(c.comp);return ks.length&&ks.every(function(k){return top3.indexOf(k)>=0})});
    o.push('상위 3개 하위역량만 적은 과목이 '+only.length+'개입니다. 과목 사이의 역량 차이가 계획서에서 잘 드러나지 않습니다.');
  }
  return o.map(function(x){return '<div class="find">'+esc(x)+'</div>'}).join('');
}

/* ---------- 3. 수업 내용 ---------- */
function bigrams(s){var t=s.replace(/\s/g,''),o={};for(var i=0;i<t.length-1;i++)o[t.substr(i,2)]=1;return o}
function jac(a,b){var A=bigrams(a),B=bigrams(b),i=0,u=0,k;for(k in A){u++;if(B[k])i++}for(k in B)if(!A[k])u++;return u?i/u:1}
function planText(s){return s.weeks.map(function(w){return w.c}).join(' ')}
function courseSim(c){var p=c.plans,t=0,n=0;for(var i=0;i<p.length;i++)for(var j=i+1;j<p.length;j++){t+=jac(planText(p[i]),planText(p[j]));n++}return n?t/n:null}
function vContent(){
  var f=fc();
  var h='<h2>수업 내용</h2><p class="lead">15주 주별 계획을 주제 태그로 묶었습니다. 어떤 주제가 여러 과목에 겹치는지, 어떤 주제가 비어 있는지, 같은 과목의 분반끼리 내용이 얼마나 다른지 볼 수 있습니다.</p>';
  var plans={};f.forEach(function(c){c.plans.forEach(function(p){plans[p.gid]=p})});
  var pl=Object.keys(plans).map(function(k){return plans[k]}),wn=pl.length*15||1;
  var tt=TAGS.map(function(t,i){return [t,sum(pl,function(p){return p.weeks.filter(function(w){return w.g.indexOf(i)>=0}).length})/wn*100]}).sort(function(a,b){return b[1]-a[1]});
  var un=sum(pl,function(p){return p.weeks.filter(function(w){return !w.g.length}).length});
  h+='<div class="cols"><div class="panel"><h3>주제별 비중 (전체 주차 중 %)</h3>'+bars(tt,null,'%')+'<p class="note">같은 계획서를 쓰는 분반은 한 번만 셌습니다(수업 단위 '+pl.length+'개). 한 주차에 태그가 여러 개 붙을 수 있습니다. 태그가 붙지 않은 주차는 '+fmt(un/wn*100)+'%입니다.</p></div>';
  // 분반 편차
  var sims=f.map(function(c){return [c,courseSim(c)]}).filter(function(x){return x[1]!==null}).sort(function(a,b){return a[1]-b[1]});
  h+='<div class="panel"><h3>같은 과목 분반 사이의 내용 유사도</h3>'+(sims.length?bars(sims.map(function(x){return [x[0].name.replace('(캡스톤디자인)','')+' ('+x[0].plans.length+'종)',x[1]*100]}),100,'%'):'<p class="note">비교할 분반이 없습니다.</p>')+'<p class="note">주별 계획 문장을 비교한 값입니다. 낮을수록 분반마다 다른 수업입니다. 제작 과목은 작품이 달라 낮게 나오는 것이 자연스럽습니다.</p></div></div>';
  // 히트맵
  h+='<div class="panel"><h3>과목 × 주제 (15주 중 해당 주차 수)</h3><div class="scroll"><table class="heat"><thead><tr><th></th>'+TAGS.map(function(t){return '<th class="v">'+esc(t)+'</th>'}).join('')+'</tr></thead><tbody>';
  var last='';
  f.forEach(function(c){var key=semLabel(c.yr,c.sem);if(key!==last){h+='<tr class="sep"><th colspan="'+(TAGS.length+1)+'">'+key+'</th></tr>';last=key}
    h+='<tr><th class="r"><i class="dot" style="background:'+tc(c.track)+'"></i> <button type="button" data-pick="'+c.code+'">'+esc(c.name)+'</button></th>'+c.tags.map(function(v,i){return '<td class="c" style="background:'+heat(v,15)+'" data-tip="'+esc(c.name+'\n'+TAGS[i]+': 평균 '+fmt(v,1)+'주')+'"></td>'}).join('')+'</tr>'});
  h+='</tbody></table></div><div class="legend"><span>0주</span>'+[0,1,2,3,4,5,6].map(function(i){return '<i class="dot" style="background:var(--h'+i+')"></i>'}).join('')+'<span>15주</span></div><p class="note">태그는 주별 계획 문장의 낱말을 기준으로 자동 분류한 것입니다. 과목명을 누르면 아래에서 분반별 주차 계획을 비교합니다.</p></div>';
  // 분반 비교
  var cur=byCode[VIEW.course]&&pass(byCode[VIEW.course])?byCode[VIEW.course]:f[0];
  if(cur){
    h+='<div class="panel" id="compare"><div class="tabsel"><h3 style="margin:0">분반별 주차 계획 비교</h3><select id="pickCourse" aria-label="과목 선택">'+f.map(function(c){return '<option value="'+c.code+'"'+(c===cur?' selected':'')+'>'+semLabel(c.yr,c.sem)+' · '+esc(c.name)+'</option>'}).join('')+'</select></div>';
    h+='<div class="scroll" style="max-height:620px;overflow-y:auto"><table class="grid wk"><thead><tr><th class="w">주</th>'+cur.plans.map(function(p){var same=cur.secs.filter(function(s){return s.fp===p.fp});return '<th>'+same.map(function(s){return s.sec+'반 '+esc(s.prof)}).join(', ')+'</th>'}).join('')+'</tr></thead><tbody>';
    for(var w=0;w<15;w++){h+='<tr><th class="w">'+(w+1)+'</th>'+cur.plans.map(function(p){var k=p.weeks[w]||{c:'',g:[]};return '<td>'+esc(k.c)+(k.g.length?'<br>'+k.g.map(function(g){return '<span class="chip">'+TAGS[g]+'</span>'}).join(''):'')+'</td>'}).join('')+'</tr>'}
    h+='</tbody></table></div></div>';
  }
  return h;
}

/* ---------- 4. 교수 ---------- */
function vFaculty(){
  var f=fs(),gs=groups(f),m={};
  var acProf={};AC.forEach(function(s){acProf[s.prof]=(acProf[s.prof]||0)+1});
  gs.forEach(function(g){var p=m[g.prof]=m[g.prof]||{prof:g.prof,h1:0,h2:0,g:0,secs:[],team:false};p['h'+g.sem]+=g.hr;p.g++;g.secs.forEach(function(s){p.secs.push(s);if(s.team)p.team=true})});
  var list=Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return (b.h1+b.h2)-(a.h1+a.h2)});
  var mx=Math.max.apply(null,list.map(function(p){return Math.max(p.h1,p.h2)}))||1;
  var h='<h2>교수</h2><p class="lead">교수별 담당 과목과 주당 시수입니다. 같은 시간에 함께 운영되는 과목은 한 번만 세어 실제 수업 시간에 가깝게 계산했습니다.</p>';
  h+='<div class="kpis"><div class="kpi"><b>'+list.length+'</b><span>담당 교수</span></div><div class="kpi"><b>'+gs.length+'</b><span>실제 수업 단위</span></div><div class="kpi"><b>'+f.filter(function(s){return s.team}).length+'</b><span>팀티칭 분반</span></div><div class="kpi"><b>'+list.filter(function(p){return acProf[p.prof]}).length+'</b><span>연기전공도 담당</span></div></div>';
  h+='<div class="panel"><div class="legend"><span><i class="dot" style="background:var(--t1)"></i>1학기 주당 시수</span><span><i class="dot" style="background:var(--t2)"></i>2학기 주당 시수</span></div><div class="scroll"><table class="grid" style="width:100%"><thead><tr><th>교수</th><th style="min-width:200px">주당 시수 (1학기 / 2학기)</th><th class="num">수업</th><th class="num">분반</th><th>담당 과목</th></tr></thead><tbody>';
  list.forEach(function(p){
    var cs={};p.secs.forEach(function(s){var k=s.name.replace('(캡스톤디자인)','');cs[k]=cs[k]||{n:0,t:s.track,code:s.code};cs[k].n++});
    h+='<tr><td style="white-space:nowrap"><b>'+esc(p.prof)+'</b>'+(p.team?' <span class="pill">팀티칭</span>':'')+(acProf[p.prof]?' <span class="pill" data-tip="연기전공 분반 '+acProf[p.prof]+'개도 담당">연기 '+acProf[p.prof]+'</span>':'')+'</td><td>'+bars([['',p.h1,p.h2]],mx,'시수').replace('minmax(90px,170px)','0')+'</td><td class="num">'+p.g+'</td><td class="num">'+p.secs.length+'</td><td>'+Object.keys(cs).map(function(k){return '<span class="chip" style="border-left:4px solid '+tc(cs[k].t)+';cursor:pointer" data-course="'+cs[k].code+'">'+esc(k)+(cs[k].n>1?' ×'+cs[k].n:'')+'</span>'}).join('')+'</td></tr>'});
  h+='</tbody></table></div>'+legendTracks(5)+'</div>';
  // 팀티칭
  var tm=f.filter(function(s){return s.team});
  h+='<div class="panel"><h3>팀티칭 분반</h3>'+(tm.length?'<div class="scroll"><table class="grid"><thead><tr><th>학기</th><th>과목</th><th>대표 교수</th><th>함께 가르치는 교수</th></tr></thead><tbody>'+tm.map(function(s){return '<tr><td>'+s.sem+'학기</td><td>'+esc(s.name)+' '+s.sec+'</td><td>'+esc(s.prof)+'</td><td>'+esc(s.tp||'(이름 미기재)')+'</td></tr>'}).join('')+'</tbody></table></div>':'<p class="note">해당 분반이 없습니다.</p>')+'</div>';
  return h;
}

/* ---------- 5. 운영 ---------- */
function vOps(){
  var f=fs(),gs=groups(f),n=f.length||1;
  var h='<h2>운영</h2><p class="lead">시간표와 공간 사용, 가르치는 방식과 평가 방식, 그리고 강의계획서가 얼마나 채워져 있는지를 봅니다.</p>';
  // 시간표
  var days=['월','화','수','목','금'],grid={},mxP=0,rooms={};
  gs.forEach(function(g){g.slots.forEach(function(sl){sl[1].forEach(function(p){var k=sl[0]+p;(grid[k]=grid[k]||[]).push(g);mxP=Math.max(mxP,p)});rooms[sl[2]]=(rooms[sl[2]]||0)+sl[1].length})});
  var mxc=Math.max.apply(null,Object.keys(grid).map(function(k){return grid[k].length}).concat([1]));
  h+='<div class="cols"><div class="panel"><h3>시간표 밀도 (요일 × 교시, 수업 단위 수)</h3><table class="heat"><thead><tr><th></th>'+days.map(function(d){return '<th style="text-align:center">'+d+'</th>'}).join('')+'</tr></thead><tbody>';
  for(var p=1;p<=mxP;p++){h+='<tr><th class="r" style="color:var(--ink-2)">'+p+'교시</th>'+days.map(function(d){var l=grid[d+p]||[];return ' <td class="c" style="width:52px;background:'+heat(l.length,mxc)+(l.length/mxc>0.5?';color:var(--surface)':'')+'" data-tip="'+esc(d+' '+p+'교시: '+l.length+'개\n'+uniq(l.map(function(g){return g.secs[0].name.replace('(캡스톤디자인)','')+' '+g.prof})).slice(0,10).join('\n'))+'">'+(l.length||'')+'</td>'}).join('')+'</tr>'}
  h+='</tbody></table><p class="note">칸의 숫자는 그 시간에 열리는 수업 단위 수입니다'+(F.sem?'':' (1, 2학기 합산. 학기 필터를 쓰면 한 학기만 봅니다)')+'.</p></div>';
  var rl=Object.keys(rooms).map(function(k){return [k,rooms[k]]}).sort(function(a,b){return b[1]-a[1]}).slice(0,14);
  h+='<div class="panel"><h3>공간별 주당 사용 시수</h3>'+bars(rl,null,'시수')+'</div></div>';
  // 방법, 평가
  var mc={};f.forEach(function(s){s.methods.forEach(function(m){mc[m]=(mc[m]||0)+1})});
  var ec={},ew={};f.forEach(function(s){var seen={};s.evals.forEach(function(e){e.m.forEach(function(x){if(!seen[x]){seen[x]=1;ec[x]=(ec[x]||0)+1}})})});
  h+='<div class="cols"><div class="panel"><h3>교수학습 방법 (표시한 분반 %)</h3>'+bars(Object.keys(mc).map(function(k){return [k,mc[k]/n*100]}).sort(function(a,b){return b[1]-a[1]}),100,'%')+'</div>';
  h+='<div class="panel"><h3>평가 방법 (사용한 분반 %)</h3>'+bars(Object.keys(ec).map(function(k){return [k.replace(/^[A-Z]\./,''),ec[k]/n*100]}).sort(function(a,b){return b[1]-a[1]}),100,'%')+'</div></div>';
  // 평가 구조, 강의유형
  var ne={};f.forEach(function(s){var k=s.evals.length+'회 평가';ne[k]=(ne[k]||0)+1});
  var wt={};f.forEach(function(s){s.weeks.forEach(function(w){wt[w.t]=(wt[w.t]||0)+1})});
  var wtot=n*15;
  h+='<div class="cols"><div class="panel"><h3>평가 횟수 (출석 20% 제외)</h3>'+bars(Object.keys(ne).sort().map(function(k){return [k,ne[k]/n*100]}),100,'%')+'<p class="note">출석 비중은 모든 분반이 20%입니다.</p></div>';
  h+='<div class="panel"><h3>주차별 강의유형 (전체 주차 %)</h3>'+bars(Object.keys(wt).map(function(k){return [k,wt[k]/wtot*100]}).sort(function(a,b){return b[1]-a[1]}),100,'%')+'</div></div>';
  // 빈칸
  var blank=[['선행학습',f.filter(function(s){return !s.prereq}).length/n*100],['교재',f.filter(function(s){return !s.ntext}).length/n*100],['참고문헌',f.filter(function(s){return !s.nref}).length/n*100],['상담시간·장소',f.filter(function(s){return !s.office}).length/n*100],
    ['전공역량',f.filter(function(s){return !s.comp.length}).length/n*100],['피드백 방법 (일부 이상 빈칸)',f.filter(function(s){return s.fb[0]<s.fb[1]}).length/n*100],
    ['주차별 수업활동',sum(f,function(s){return s.weeks.filter(function(w){return !w.a}).length})/wtot*100],['주차별 기자재',sum(f,function(s){return s.weeks.filter(function(w){return !w.e}).length})/wtot*100],['주차별 소모품',sum(f,function(s){return s.weeks.filter(function(w){return !w.s}).length})/wtot*100]];
  h+='<div class="panel"><h3>강의계획서 빈칸 비율 (%)</h3>'+bars(blank,100,'%')+'<p class="note">분반 '+f.length+'개 기준입니다. 주차별 항목은 전체 주차('+wtot+'개) 중 비어 있는 비율입니다. 선행학습이 모두 비어 있어 과목 간 선후 관계가 계획서에 드러나지 않습니다.</p></div>';
  return h;
}

/* ---------- 6. 전공 간 비교 ---------- */
function cos(a,b){var d=0,x=0,y=0;for(var i=0;i<a.length;i++){d+=a[i]*b[i];x+=a[i]*a[i];y+=b[i]*b[i]}return x&&y?d/Math.sqrt(x*y):0}
function vMajors(){
  var MJ=[['연극',TH,COURSES,'--t1'],['연기',AC,ACOURSES,'--t2'],['무용',DN,DCOURSES,'--t3']];
  var mjLegend='<div class="legend">'+MJ.map(function(m){return '<span><i class="dot" style="background:var('+m[3]+')"></i>'+m[0]+'전공</span>'}).join('')+'</div>';
  var h='<h2>전공 간 비교</h2><p class="lead">연극전공, 연기전공, 무용전공의 2026년 과목을 나란히 놓았습니다. 겹치는 지점과 함께 할 수 있는 지점을 찾는 화면입니다.</p>';
  function stat(list,cs){return [cs.length,list.length,groups(list).length,uniq(list.map(function(s){return s.prof})).length,sum(cs.filter(function(c){return c.cls==='전공필수'}),function(c){return c.cr}),sum(cs,function(c){return c.cr})]}
  h+='<div class="panel"><div class="scroll"><table class="grid"><thead><tr><th></th><th class="num">교과목</th><th class="num">분반</th><th class="num">수업 단위</th><th class="num">교수</th><th class="num">전공필수 학점</th><th class="num">개설 학점</th></tr></thead><tbody>'+MJ.map(function(m){return '<tr><td><b>'+m[0]+'전공</b></td>'+stat(m[1],m[2]).map(function(v){return '<td class="num">'+v+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div><p class="note">수업 단위는 같은 교수, 같은 계획서로 묶이는 합반을 하나로 센 수입니다. 개설 학점은 교과목별 학점을 한 번씩 더한 값입니다.</p></div>';
  // 학기별 나란히
  h+='<div class="panel"><h3>학기별 개설 과목</h3><div class="scroll"><div class="path" style="grid-template-columns:70px repeat(6,minmax(150px,1fr))"><div></div>';
  for(var y=1;y<=3;y++)for(var s=1;s<=2;s++)h+='<div class="hd">'+semLabel(y,s)+'</div>';
  MJ.forEach(function(mj){h+='<div class="rowhd">'+mj[0]+'</div>';
    for(var y=1;y<=3;y++)for(var s=1;s<=2;s++)h+='<div class="cell">'+mj[2].filter(function(c){return c.yr===y&&c.sem===s}).map(function(c){return courseCard(c,'',true)}).join('')+'</div>'});
  h+='</div></div>'+legendTracks(11)+'</div>';
  // 계열 구성
  var trs=TRACKS.concat(['기타']);
  h+='<div class="panel"><h3>전공별 계열 구성 (개설 학점 중 %)</h3><div class="scroll"><table class="grid"><thead><tr><th></th>'+trs.map(function(t){return '<th class="num"><i class="dot" style="background:'+tc(t)+'"></i> '+t+'</th>'}).join('')+'</tr></thead><tbody>'+MJ.map(function(m){var tot=sum(m[2],function(c){return c.cr})||1;return '<tr><td><b>'+m[0]+'전공</b></td>'+trs.map(function(t){var v=sum(m[2].filter(function(c){return c.track===t}),function(c){return c.cr})/tot*100;return '<td class="num"'+(v?'':' style="color:var(--ink-3,#999)"')+'>'+(v?fmt(v,0)+'%':'·')+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div><p class="note">계열은 과목명을 기준으로 자동 분류한 것입니다.</p></div>';
  // 공동 교수
  var pm={};MJ.forEach(function(m,i){m[1].forEach(function(s){var o=pm[s.prof]=pm[s.prof]||[[],[],[]];o[i].push(s)})});
  var both=Object.keys(pm).filter(function(p){return pm[p].filter(function(l){return l.length}).length>1});
  var dboth=both.filter(function(p){return pm[p][2].length});
  function names(l){return uniq(l.map(function(s){return s.name.replace('(캡스톤디자인)','')})).map(function(n){return '<span class="chip">'+esc(n)+'</span>'}).join('')}
  h+='<div class="cols"><div class="panel"><h3>둘 이상의 전공을 가르치는 교수 ('+both.length+'명)</h3><div class="scroll"><table class="grid"><thead><tr><th>교수</th><th>연극전공</th><th>연기전공</th><th>무용전공</th></tr></thead><tbody>'+both.map(function(p){return '<tr><td style="white-space:nowrap"><b>'+esc(p)+'</b></td>'+pm[p].map(function(l){return '<td>'+names(l)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'+(dboth.length?'':'<p class="note">무용전공 교수 '+uniq(DN.map(function(s){return s.prof})).length+'명 중 연극전공이나 연기전공 수업을 함께 맡는 교수는 없습니다.</p>')+'</div>';
  // 주제 프로필
  function prof(cs){var t=TAGS.map(function(){return 0}),n=0;cs.forEach(function(c){c.plans.forEach(function(p){n+=15;p.weeks.forEach(function(w){w.g.forEach(function(g){t[g]++})})})});return t.map(function(v){return v/(n||1)*100})}
  var pp=MJ.map(function(m){return prof(m[2])});
  h+='<div class="panel"><h3>수업 내용 주제 비교 (전체 주차 중 %)</h3>'+mjLegend+bars(TAGS.map(function(t,i){return [t,pp[0][i],pp[1][i],pp[2][i]]}).sort(function(x,y){return (y[1]+y[2]+y[3])-(x[1]+x[2]+x[3])}),null,'%')+'</div></div>';
  // 핵심역량 비교
  function coreShare(list){var m={},n=list.length||1;list.forEach(function(s){s.core.forEach(function(k){m[k[1]]=(m[k[1]]||0)+k[2]/n})});return m}
  var cc=MJ.map(function(m){return coreShare(m[1])});
  function ct(k){return (cc[0][k]||0)+(cc[1][k]||0)+(cc[2][k]||0)}
  var ks=uniq(Object.keys(cc[0]).concat(Object.keys(cc[1]),Object.keys(cc[2]))).sort(function(x,y){return ct(y)-ct(x)});
  h+='<div class="cols"><div class="panel"><h3>핵심역량 하위역량 비중 비교 (분반 평균 %)</h3>'+mjLegend+bars(ks.map(function(k){return [k,cc[0][k]||0,cc[1][k]||0,cc[2][k]||0]}),null,'%')+'</div>';
  // 접점 후보
  function chip(c){return '<span class="chip" style="cursor:pointer;border-left:4px solid '+tc(c.track)+'" data-course="'+c.code+'">'+esc(c.name)+' ('+c.yr+'-'+c.sem+')</span><div class="pf" style="margin:1px 0 0 6px">'+esc(profNames(c))+'</div>'}
  function pairTable(A,B,n){var pairs=[];A[2].forEach(function(x){B[2].forEach(function(yv){pairs.push([cos(x.tags,yv.tags),x,yv])})});
    pairs.sort(function(p,q){return q[0]-p[0]});
    var seen={},top=[];pairs.forEach(function(p){var k=(p[1].ser||p[1].name)+'|'+(p[2].ser||p[2].name);if(!seen[k]&&top.length<n){seen[k]=1;top.push(p)}});
    return '<h4 style="margin:10px 0 4px">'+A[0]+'전공 × '+B[0]+'전공</h4><div class="scroll"><table class="grid"><thead><tr><th>'+A[0]+'전공</th><th>'+B[0]+'전공</th><th class="num">유사도</th></tr></thead><tbody>'+top.map(function(p){return '<tr><td>'+chip(p[1])+'</td><td>'+chip(p[2])+'</td><td class="num">'+fmt(p[0]*100)+'</td></tr>'}).join('')+'</tbody></table></div>'}
  h+='<div class="panel"><h3>내용이 가까운 과목 쌍 (접점 후보)</h3>'+pairTable(MJ[0],MJ[1],8)+pairTable(MJ[0],MJ[2],8)+pairTable(MJ[1],MJ[2],8)+'<p class="note">주제 태그 분포가 비슷한 순서입니다(100이면 같은 분포). 자동 계산이므로 실제 협업 가능성은 과목을 눌러 주차 계획을 직접 확인해 주세요.</p></div></div>';
  var aw=ACOURSES.filter(function(c){return c.name.indexOf('창작워크숍')>=0});
  var dp=DCOURSES.filter(function(c){return c.track==='제작'}),dprac=sum(DCOURSES.filter(function(c){return c.track==='무용 실기'}),function(c){return c.cr}),dtot=sum(DCOURSES,function(c){return c.cr})||1;
  var tboth=both.filter(function(p){return pm[p][0].length&&pm[p][1].length});
  h+='<div class="panel"><h3>눈에 띄는 점</h3><div class="find">연기전공에는 제작 전담 과목이 없고 '+esc(aw.map(function(c){return c.name+'('+c.yr+'-'+c.sem+')'}).join(', '))+'이 제작에 가장 가깝습니다. 연극전공은 2, 3학년 제작실습 I~IV가 중심이어서 이 과목들이 두 전공이 만나는 지점으로 보입니다.</div><div class="find">연극전공 교수 중 '+tboth.length+'명이 연기전공 수업도 맡고 있습니다. 공동 운영을 설계할 때 먼저 볼 수 있는 연결 고리입니다.</div><div class="find">무용전공은 개설 학점의 '+fmt(dprac/dtot*100,0)+'%가 실기 계열이고, 제작 계열은 '+esc(uniq(dp.map(function(c){return c.name.replace('(캡스톤디자인)','')})).join(', '))+'입니다. 연극전공 제작실습과 이름과 성격이 같아 공동 제작을 검토할 수 있는 지점입니다.</div><div class="find">무용전공은 교수가 다른 두 전공과 겹치지 않고 합반도 없습니다('+DN.length+'개 분반이 모두 별도 수업). 협업은 교수 공유보다 과목 단위 연결로 설계해야 합니다.</div></div>';
  return h;
}

function vOpsAll(){
  var sub=VIEW.ops||'operations';
  var sel='<div class="tabsel"><div class="seg">'+[['operations','운영 현황'],['competency','역량'],['content','수업 내용']].map(function(o){return '<button type="button" data-view="ops" data-v="'+o[0]+'" aria-pressed="'+(sub===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>';
  return sel+({operations:vOps,competency:vComp,content:vContent})[sub]();
}

/* ---------- 학생 (students.json이 있을 때만) ---------- */
var STU=null,XC={},SECBY=null;
function stuPhoto(s,sz){return s.img?'<img src="'+s.img+'" alt="" loading="lazy" style="width:'+sz+'px;height:'+Math.round(sz*1.25)+'px;object-fit:cover;border-radius:6px;background:var(--h0)">':'<div style="width:'+sz+'px;height:'+Math.round(sz*1.25)+'px;border-radius:6px;background:var(--h0)"></div>'}
function vStudents(){
  var st=VIEW.sst||'',q=(VIEW.sq||'');
  var adm=VIEW.sadm||'',hasAdm=STU.some(function(s){return s.adm});
  function admKind(s){return !s.adm?'':(s.adm.indexOf('일반')>=0?'일반':'특별')}
  var list=STU.filter(function(s){return (!st||s.st===st)&&(!adm||admKind(s)===adm)});
  var coh={};list.forEach(function(s){var k='20'+s.id.slice(0,2);(coh[k]=coh[k]||[]).push(s)});
  var keys=Object.keys(coh).sort().reverse();
  var h='<h2>학생</h2><p class="lead">연극전공 재학생과 휴학생을 학번별로 정리했습니다. 이름을 누르면 기초사항과 시간표가 열립니다. 이 메뉴는 비공개 아티팩트에서만 보입니다.</p>';
  h+='<div class="tabsel"><div class="seg">'+[['','전체'],['재학','재학'],['휴학','휴학']].map(function(o){return '<button type="button" data-view="sst" data-v="'+o[0]+'" aria-pressed="'+(st===o[0])+'">'+o[1]+'</button>'}).join('')+'</div><div class="seg">'+[['','전형 전체'],['일반','일반전형'],['특별','특별전형']].map(function(o){return '<button type="button" '+(hasAdm?'data-view="sadm" data-v="'+o[0]+'"':'disabled style="opacity:.5;cursor:not-allowed"')+' aria-pressed="'+(adm===o[0])+'">'+o[1]+'</button>'}).join('')+'</div>'+(hasAdm?'':'<span class="sub">전형 자료를 아직 가져오지 못해 전형 구분은 꺼져 있습니다.</span>')+'<span class="sub">'+list.length+'명</span></div>';
  h+='<div class="panel"><div class="scroll"><table class="grid"><thead><tr><th>학번</th><th class="num">인원</th>'+(hasAdm?'<th class="num">일반전형</th><th class="num">특별전형</th>':'')+'<th class="num">재학</th><th class="num">휴학</th><th class="num">1학년</th><th class="num">2학년</th><th class="num">3학년</th></tr></thead><tbody>'+keys.map(function(k){var l=coh[k];function n(f){return l.filter(f).length||'·'}return '<tr><td><b><a href="#students" onclick="document.getElementById(\'coh'+k+'\').scrollIntoView({behavior:\'smooth\'});return false">'+k+'학번</a></b></td><td class="num">'+l.length+'</td>'+(hasAdm?'<td class="num">'+n(function(s){return admKind(s)==='일반'})+'</td><td class="num">'+n(function(s){return admKind(s)==='특별'})+'</td>':'')+'<td class="num">'+n(function(s){return s.st==='재학'})+'</td><td class="num">'+n(function(s){return s.st==='휴학'})+'</td><td class="num">'+n(function(s){return s.yr===1})+'</td><td class="num">'+n(function(s){return s.yr===2})+'</td><td class="num">'+n(function(s){return s.yr===3})+'</td></tr>'}).join('')+'</tbody></table></div></div>';
  keys.forEach(function(k){
    h+='<div class="panel" id="coh'+k+'"><h3>'+k+'학번 ('+coh[k].length+'명)</h3><div class="stugrid">'+coh[k].map(function(s){return '<button type="button" class="stu" data-stu="'+s.id+'">'+stuPhoto(s,84)+'<b>'+esc(s.name)+'</b><span>'+s.yr+'학년 · <span class="'+(s.st==='휴학'?'lv':'')+'">'+s.st+'</span></span><span class="sid">'+s.id+'</span>'+(admKind(s)==='특별'?'<span class="adm">'+esc(s.adm)+'</span><span class="sch">'+esc(s.school||'출신학교 미확인')+(s.dept?'<br>'+esc(s.dept):'')+'</span>':'')+'</button>'}).join('')+'</div></div>'});
  return h;
}
function secOf(id){
  if(!SECBY){SECBY={};S.forEach(function(x){SECBY[x.id]=x})}
  if(SECBY[id])return SECBY[id];
  var x=XC[id];if(!x)return null;
  var slots=[],re=/([월화수목금토일])([\d,]+)\(([^,]*?\)?)\)(?=,|$)/g,m;while((m=re.exec(x[2])))slots.push([m[1],m[2].split(',').map(Number),m[3]]);
  if(!slots.length){re=/([월화수목금토일])([\d,]+)/g;while((m=re.exec(x[2])))slots.push([m[1],m[2].split(',').filter(Boolean).map(Number),''])}
  return {id:id,code:id.slice(0,5),sec:id.slice(5),name:x[0],cls:x[1]==='전필'?'전공필수':x[1]==='전선'?'전공선택':x[1],time:x[2],prof:x[3],cr:+x[4]||0,slots:slots,track:'기타',ext:true};
}
function stuSections(s,sem){
  if(s.enroll)return {own:true,list:(s.enroll[sem]||[]).map(secOf).filter(Boolean)};
  return {own:false,list:TH.filter(function(x){return x.sem===sem&&x.yr===s.yr})};
}
function timeGrid(list){
  var days=['월','화','수','목','금'],cell={},mx=9;
  list.forEach(function(x){x.slots.forEach(function(sl){if(days.indexOf(sl[0])<0)days.push(sl[0]);sl[1].forEach(function(p){mx=Math.max(mx,p);(cell[sl[0]+p]=cell[sl[0]+p]||[]).push(x)})})});
  var cnt={};list.forEach(function(x){cnt[x.code]=(cnt[x.code]||0)+1});
  var h='<div class="scroll"><table class="grid tt"><thead><tr><th class="num">교시</th>'+days.map(function(d){return '<th>'+d+'</th>'}).join('')+'</tr></thead><tbody>';
  for(var p=1;p<=mx;p++){h+='<tr><th class="num">'+p+'</th>'+days.map(function(d){var l=cell[d+p]||[];return '<td>'+l.map(function(x){return '<span class="chip" style="cursor:pointer;border-left:4px solid '+tc(x.track)+'" data-course="'+x.code+'" data-tip="'+esc(x.name+' '+x.sec+'분반 · '+x.prof+' · '+x.time)+'">'+esc(x.name.replace('(캡스톤디자인)',''))+(cnt[x.code]>1?' '+x.sec:'')+(x.cls==='전공필수'?' <b>필</b>':'')+'</span>'}).join('')+'</td>'}).join('')+'</tr>'}
  if(!list.length)return '<p class="note">수강 내역이 없습니다.</p>';
  h+='</tbody></table></div>';
  var no=list.filter(function(x){return !x.slots.length});
  if(no.length)h+='<p class="note">시간이 적히지 않은 분반: '+esc(uniq(no.map(function(x){return x.name})).join(', '))+'</p>';
  return h;
}
function openStudent(id){
  var s=STU.filter(function(x){return x.id===id})[0];if(!s)return;
  var h='<button type="button" class="btn x" id="closeDrawer">닫기</button><div style="display:flex;gap:16px;align-items:flex-start">'+stuPhoto(s,120)+'<div><h2>'+esc(s.name)+'</h2><div class="sub">연극전공 '+s.yr+'학년</div>'+
   '<table class="grid" style="margin-top:10px"><tbody><tr><th>학번</th><td>'+s.id+'</td></tr><tr><th>입학</th><td>20'+s.id.slice(0,2)+'학년도</td></tr><tr><th>소속</th><td>공연학부 연극전공</td></tr><tr><th>학년</th><td>'+s.yr+'학년</td></tr><tr><th>학적 상태</th><td>'+s.st+'</td></tr>'+(s.adm?'<tr><th>입학전형</th><td>'+esc(s.adm)+(s.ent&&s.ent!=='신입'?' ('+esc(s.ent)+'학)':'')+'</td></tr>':'')+(s.school?'<tr><th>출신학교</th><td>'+esc(s.school)+'</td></tr>':'')+(s.dept?'<tr><th>출신학과</th><td>'+esc(s.dept)+'</td></tr>':'')+'</tbody></table></div></div>';
  [1,2].forEach(function(sem){var r=stuSections(s,sem);
    h+='<h3>2026학년도 '+sem+'학기 시간표'+(r.own&&r.list.length?' ('+r.list.length+'과목 '+sum(r.list,function(x){return x.cr})+'학점)':'')+'</h3>'+(r.own?'':'<p class="note">학생 개인의 수강 내역이 아직 없어 '+s.yr+'학년에 개설된 연극전공 과목 전체를 보여줍니다. 분반이 여러 개인 과목은 모든 분반이 함께 나옵니다.</p>')+timeGrid(r.list)+(r.own&&r.list.length?'<div class="scroll"><table class="grid"><thead><tr><th>과목</th><th>이수구분</th><th class="num">학점</th><th>교수</th><th>시간·장소</th></tr></thead><tbody>'+r.list.map(function(x){return '<tr><td>'+(x.ext?esc(x.name):'<button type="button" class="lnk" data-course="'+x.code+'">'+esc(x.name)+'</button>')+' <span class="sid">'+x.sec+'</span></td><td>'+esc(x.cls)+'</td><td class="num">'+x.cr+'</td><td>'+esc(x.prof)+'</td><td>'+esc(x.time)+'</td></tr>'}).join('')+'</tbody></table></div>':'')});
  h+='<p class="note">과목을 누르면 과목 상세가 열립니다. 필은 전공필수입니다.</p>';
  $('drawer').innerHTML=h;$('drawer').classList.add('open');$('drawer').scrollTop=0;
}

/* ---------- 7. 개편 시뮬레이션 ---------- */
var SIM={ch:{},add:[]};
function simLoad(){try{var s=JSON.parse(localStorage.getItem('curr-sim-2026')||'null');if(s&&s.ch)SIM=s}catch(e){}}
function simSave(){try{localStorage.setItem('curr-sim-2026',JSON.stringify(SIM))}catch(e){}}
function simCourses(){
  var list=COURSES.map(function(c){var ch=SIM.ch[c.code]||{};return {code:c.code,name:c.name,yr:ch.yr||c.yr,sem:ch.sem||c.sem,cls:ch.cls||c.cls,cr:ch.cr!=null?ch.cr:c.cr,off:!!ch.off,into:ch.into||'',track:c.track,core:Object.assign({},c.core),base:c,chg:Object.keys(ch).length>0}});
  SIM.add.forEach(function(a,i){list.push({code:'new'+i,name:a.name,yr:a.yr,sem:a.sem,cls:a.cls,cr:a.cr,off:false,into:'',track:a.track,core:a.core?(function(){var o={};o[a.core]=100;return o})():{},isNew:true,idx:i,chg:true})});
  // 합치기: 대상 과목이 역량을 물려받는다
  list.forEach(function(c){if(c.into&&!c.off){var t=list.filter(function(x){return x.code===c.into})[0];if(t)Object.keys(c.core).forEach(function(k){if(!t.core[k])t.core[k]=c.core[k]})}});
  return list;
}
function active(l){return l.filter(function(c){return !c.off&&!c.into})}
function vSim(){
  var list=simCourses(),act=active(list);
  var coreKeys=compCols('core',COURSES).keys;
  var h='<h2>개편 시뮬레이션</h2><p class="lead">과목의 학년과 학기, 이수구분, 학점을 바꾸거나 과목을 빼고, 합치고, 새로 넣어 보세요. 학기별 학점과 역량 분포가 바로 다시 계산됩니다. 변경 내용은 이 브라우저에만 저장됩니다.</p>';
  h+='<div class="tabsel"><button type="button" class="btn" id="simReset">처음 상태로 되돌리기</button><button type="button" class="btn pri" id="simCopy">변경 내용 복사</button><span class="sub" id="simMsg"></span></div>';
  // 결과
  h+='<div class="cols"><div class="panel"><h3>학기별 학점 (현재 → 개편안)</h3><div class="scroll"><table class="grid" style="width:100%"><thead><tr><th>학기</th><th class="num">과목 수</th><th class="num">필수 학점</th><th class="num">선택 개설 학점</th></tr></thead><tbody>';
  function dl(a,b){var d=b-a;return a+' → <b>'+b+'</b>'+(d?' <span class="delta '+(d>0?'up':'dn')+'">'+(d>0?'▲ +':'▼ ')+d+'</span>':'')}
  for(var y=1;y<=3;y++)for(var s=1;s<=2;s++){
    var b0=COURSES.filter(function(c){return c.yr===y&&c.sem===s}),b1=act.filter(function(c){return c.yr===y&&c.sem===s});
    var rq=function(l){return sum(l.filter(function(c){return c.cls==='전공필수'}),function(c){return +c.cr})},el=function(l){return sum(l.filter(function(c){return c.cls!=='전공필수'}),function(c){return +c.cr})};
    h+='<tr><td>'+semLabel(y,s)+'</td><td class="num">'+dl(b0.length,b1.length)+'</td><td class="num">'+dl(rq(b0),rq(b1))+'</td><td class="num">'+dl(el(b0),el(b1))+'</td></tr>'}
  h+='</tbody></table></div></div>';
  h+='<div class="panel"><h3>핵심역량을 다루는 과목 수 (현재 → 개편안)</h3><div class="legend"><span><i class="dot" style="background:var(--t1)"></i>현재</span><span><i class="dot" style="background:var(--t2)"></i>개편안</span></div>'+
    bars(coreKeys.map(function(k){return [k.split('|')[1],COURSES.filter(function(c){return c.core[k]}).length,act.filter(function(c){return c.core[k]}).length]}),null,'개')+'</div></div>';
  // 변경 로그
  var log=simLog(list);
  h+='<div class="panel"><h3>변경 내용 ('+log.length+'건)</h3>'+(log.length?log.map(function(x){return '<div class="find">'+esc(x)+'</div>'}).join(''):'<p class="note">아직 바꾼 것이 없습니다. 아래 표에서 값을 바꿔 보세요.</p>')+'</div>';
  // 편집 표
  function sel(code,k,v,opts){return '<select data-sim="'+code+'" data-k="'+k+'" aria-label="'+k+'">'+opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(v)?' selected':'')+'>'+esc(o[1])+'</option>'}).join('')+'</select>'}
  h+='<div class="panel"><h3>과목 편집</h3><div class="scroll"><table class="grid" style="width:100%"><thead><tr><th>과목</th><th>학년</th><th>학기</th><th>이수구분</th><th>학점</th><th>다른 과목에 합치기</th><th>빼기</th></tr></thead><tbody>';
  list.slice().sort(function(a,b){return a.yr-b.yr||a.sem-b.sem||a.name.localeCompare(b.name,'ko')}).forEach(function(c){
    h+='<tr class="'+(c.off||c.into?'off ':'')+(c.chg?'chg':'')+'"><td><i class="dot" style="background:'+tc(c.track)+'"></i> '+esc(c.name)+(c.isNew?' <span class="pill">신설</span>':'')+'</td><td>'+sel(c.code,'yr',c.yr,[[1,'1'],[2,'2'],[3,'3']])+'</td><td>'+sel(c.code,'sem',c.sem,[[1,'1'],[2,'2']])+'</td><td>'+sel(c.code,'cls',c.cls,[['전공필수','필수'],['전공선택','선택']])+'</td><td><input type="number" min="0" max="12" step="1" style="width:56px" value="'+c.cr+'" data-sim="'+c.code+'" data-k="cr" id="cr-'+c.code+'" aria-label="학점"></td><td>'+(c.isNew?'':sel(c.code,'into',c.into,[['','합치지 않음']].concat(COURSES.filter(function(x){return x.code!==c.code}).map(function(x){return [x.code,x.name]}))))+'</td><td>'+(c.isNew?'<button type="button" class="btn" data-del="'+c.idx+'">삭제</button>':'<input type="checkbox" data-sim="'+c.code+'" data-k="off" id="off-'+c.code+'"'+(c.off?' checked':'')+' aria-label="빼기">')+'</td></tr>'});
  h+='</tbody></table></div></div>';
  // 추가
  h+='<div class="panel"><h3>새 과목 넣기</h3><form id="simAdd" class="tabsel"><input type="text" id="n-name" placeholder="과목명" required style="min-width:180px"><select id="n-track" aria-label="계열">'+TRACKS.slice(0,5).map(function(t){return '<option>'+t+'</option>'}).join('')+'</select><select id="n-yr" aria-label="학년"><option value="1">1학년</option><option value="2">2학년</option><option value="3">3학년</option></select><select id="n-sem" aria-label="학기"><option value="1">1학기</option><option value="2">2학기</option></select><select id="n-cls" aria-label="이수구분"><option value="전공선택">선택</option><option value="전공필수">필수</option></select><input type="number" id="n-cr" value="3" min="1" max="12" style="width:56px" aria-label="학점"><select id="n-core" aria-label="핵심역량"><option value="">핵심역량 선택 안 함</option>'+coreKeys.map(function(k){return '<option value="'+esc(k)+'">'+esc(k.replace('|',' > '))+'</option>'}).join('')+'</select><button class="btn pri" type="submit">넣기</button></form></div>';
  return h;
}
function simLog(list){
  var o=[];list.forEach(function(c){
    if(c.isNew){o.push('신설: '+c.name+' ('+c.yr+'학년 '+c.sem+'학기, '+c.cls+', '+c.cr+'학점, '+c.track+')');return}
    var b=c.base;
    if(c.off){o.push('폐지: '+c.name);return}
    if(c.into){o.push('통합: '+c.name+' → '+(byCode[c.into]?byCode[c.into].name:c.into));return}
    if(c.yr!==b.yr||c.sem!==b.sem)o.push('이동: '+c.name+' '+b.yr+'학년 '+b.sem+'학기 → '+c.yr+'학년 '+c.sem+'학기');
    if(c.cls!==b.cls)o.push('이수구분: '+c.name+' '+b.cls+' → '+c.cls);
    if(+c.cr!==+b.cr)o.push('학점: '+c.name+' '+b.cr+' → '+c.cr);
  });return o;
}
function simBind(){
  var m=$('main');
  m.onchange=function(e){var t=e.target,code=t.getAttribute('data-sim');if(!code)return;var k=t.getAttribute('data-k');
    var v=t.type==='checkbox'?t.checked:(k==='yr'||k==='sem'||k==='cr'?+t.value:t.value);
    if(code.indexOf('new')===0){SIM.add[+code.slice(3)][k]=v}
    else{var b=byCode[code],ch=SIM.ch[code]=SIM.ch[code]||{};ch[k]=v;
      if(k==='off'&&!v)delete ch.off;if(k==='into'&&!v)delete ch.into;
      if((k==='yr'||k==='sem'||k==='cls'||k==='cr')&&String(b[k])===String(v))delete ch[k];
      if(!Object.keys(ch).length)delete SIM.ch[code]}
    simSave();render()};
  var f=$('simAdd');if(f)f.onsubmit=function(e){e.preventDefault();var n=$('n-name').value.trim();if(!n)return;SIM.add.push({name:n,track:$('n-track').value,yr:+$('n-yr').value,sem:+$('n-sem').value,cls:$('n-cls').value,cr:+$('n-cr').value,core:$('n-core').value});simSave();render()};
  $('simReset').onclick=function(){SIM={ch:{},add:[]};simSave();render()};
  $('simCopy').onclick=function(){var txt='연극전공 교육과정 개편안\n'+simLog(simCourses()).map(function(x){return '- '+x}).join('\n');
    var done=function(ok){var el=$('simMsg');if(el)el.textContent=ok?'복사했습니다.':'복사하지 못했습니다. 변경 내용 목록을 직접 선택해 복사해 주세요.'};
    try{navigator.clipboard.writeText(txt).then(function(){done(true)},function(){done(false)})}catch(e){done(false)}};
}


function normName(n){return n.replace(/\([A-Z]\)/g,'').replace(/\s*\/\s*(조명|음향|무대|의상)/,'').replace(/\(캡스톤디자인\)/,'').replace(/^(연극|뮤지컬|LAB|아청극)\s+제작실습/,'제작실습').replace(/Ⅰ/g,'I').replace(/Ⅱ/g,'II').replace(/Ⅲ/g,'III').replace(/Ⅳ/g,'IV').replace(/워크샵/g,'워크숍').replace(/연극의 구성/,'연극 구성').replace(/\s/g,'')}
function baseName(n){return n.replace(/(IV|III|II|I)$/,'')}
function findCourse(name){
  var k=normName(name),i,c;
  for(i=0;i<COURSES.length;i++)if(normName(COURSES[i].name)===k)return [COURSES[i],true];
  var b=baseName(k);
  for(i=0;i<COURSES.length;i++){c=COURSES[i];if(baseName(normName(c.name))===b)return [c,false]}
  return null;
}
function openPast(name){
  var f=findCourse(name);
  if(f){openCourse(f[0].code,(f[1]?'2026년 강의계획서의 같은 과목 설명입니다.':'같은 이름의 과목이 2026년에 없어, 이어지는 과목인 "'+f[0].name+'"의 2026년 설명을 보여 줍니다.')+' 당시 수업 내용과는 다를 수 있습니다.');return}
  var d=$('drawer');d.innerHTML='<button type="button" class="btn x" id="closeDrawer">닫기</button><h2>'+esc(name)+'</h2><p class="lead">이 과목은 2026년 강의계획서에 없어 보여 드릴 설명이 없습니다. 교양 과목이거나 지금은 개설되지 않는 과목입니다.</p>';
  d.classList.add('open');$('closeDrawer').focus();
}
/* ---------- 과목 상세 ---------- */
function openCourse(code,note){
  var c=byCode[code];if(!c)return;
  var h='<button type="button" class="btn x" id="closeDrawer">닫기</button><h2>'+esc(c.name)+'</h2><div class="sub">'+esc(c.secs[0].en)+'</div>'+
   (note?'<div class="find" style="margin:10px 0">'+esc(note)+'</div>':'')+
   '<p><span class="pill'+(c.cls==='전공필수'?' req':'')+'">'+c.cls+'</span> <span class="pill">'+c.mj+'전공 '+c.yr+'학년 '+c.sem+'학기</span> <span class="pill">'+c.cr+'학점 '+c.hr+'시수</span> <span class="pill">'+esc(c.lv)+'</span> <span class="pill" style="border-left:5px solid '+tc(c.track)+'">'+c.track+'</span></p>';
  h+='<h3>분반</h3><div class="scroll"><table class="grid"><thead><tr><th>분반</th><th>교수</th><th>시간·장소</th><th>교수학습 방법</th><th>평가</th></tr></thead><tbody>'+c.secs.map(function(s){return '<tr><td>'+s.sec+(s.xl?' <span class="pill xl">합반</span>':'')+'</td><td>'+esc(s.prof)+(s.team?' (팀티칭'+(s.tp?': '+esc(s.tp):'')+')':'')+'</td><td>'+esc(s.time)+'</td><td>'+s.methods.map(function(m){return '<span class="chip">'+esc(m)+'</span>'}).join('')+'</td><td>'+s.evals.map(function(e){return e.pct+'% '+esc(e.m.map(function(x){return x.replace(/^[A-Z]\./,'')}).join(', '))}).join('<br>')+'<br>출석 '+s.att+'%</td></tr>'}).join('')+'</tbody></table></div>';
  c.plans.forEach(function(p,i){
    var same=c.secs.filter(function(s){return s.fp===p.fp}).map(function(s){return s.sec+'반 '+s.prof}).join(', ');
    h+='<h3 style="margin-top:18px">계획서 '+(c.plans.length>1?(i+1)+' ':'')+'· '+esc(same)+'</h3><p><b>개요</b>\n'+esc(p.desc)+'</p><p><b>목표</b>\n'+esc(p.goals)+'</p>';
    h+='<p><b>핵심역량</b> '+p.core.map(function(k){return '<span class="chip">'+esc(k[1])+' '+k[2]+'%</span>'}).join('')+'<br><b>전공역량</b> '+(p.comp.length?p.comp.map(function(k){return '<span class="chip">'+esc(k[1]+' > '+k[2])+'</span>'}).join(''):'적지 않음')+'</p>';
    if(p.texts.length)h+='<p><b>교재</b>\n'+esc(p.texts.join('\n'))+'</p>';
    h+='<div class="scroll"><table class="grid" style="width:100%"><thead><tr><th>주</th><th>유형</th><th>수업내용</th><th>기자재</th></tr></thead><tbody>'+p.weeks.map(function(w,j){return '<tr><td>'+(j+1)+'</td><td style="white-space:nowrap">'+esc(w.t)+'</td><td style="white-space:pre-wrap">'+esc(w.c)+(w.g.length?'<br>'+w.g.map(function(g){return '<span class="chip">'+TAGS[g]+'</span>'}).join(''):'')+'</td><td>'+esc(w.e)+'</td></tr>'}).join('')+'</tbody></table></div>';
  });
  h+='<p class="note">원본: '+c.secs.map(function(s){return esc(s.file)}).join(', ')+'</p>';
  var d=$('drawer');d.innerHTML=h;d.classList.add('open');d.scrollTop=0;$('closeDrawer').focus();
}

/* ---------- 이벤트 ---------- */
document.addEventListener('click',function(e){
  var t=e.target.closest('[data-f],[data-view],[data-course],[data-past],[data-pick],[data-del],[data-stu],#closeDrawer');
  if(!t){if($('drawer').classList.contains('open')&&!e.target.closest('#drawer'))$('drawer').classList.remove('open');return}
  if(t.id==='closeDrawer'){$('drawer').classList.remove('open');return}
  if(t.hasAttribute('data-f')){var k=t.getAttribute('data-f'),v=t.getAttribute('data-v');F[k]=(k==='sem'||k==='yr')?+v:v;try{localStorage.setItem('curr-filter',JSON.stringify(F))}catch(x){}render();return}
  if(t.hasAttribute('data-view')){VIEW[t.getAttribute('data-view')]=t.getAttribute('data-v');render();return}
  if(t.hasAttribute('data-pick')){VIEW.course=t.getAttribute('data-pick');render();var c=$('compare');if(c)c.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(t.hasAttribute('data-del')){SIM.add.splice(+t.getAttribute('data-del'),1);simSave();render();return}
  if(t.hasAttribute('data-stu')){e.stopPropagation();openStudent(t.getAttribute('data-stu'));return}
  if(t.hasAttribute('data-past')){openPast(t.getAttribute('data-past'));return}
  if(t.hasAttribute('data-course')){e.stopPropagation();openCourse(t.getAttribute('data-course'))}
});
document.addEventListener('change',function(e){if(e.target.id==='pickCourse'){VIEW.course=e.target.value;var y=window.scrollY;render();window.scrollTo(0,y)}});
document.addEventListener('keydown',function(e){if(e.key==='Escape')$('drawer').classList.remove('open')});
document.addEventListener('mouseover',function(e){
  var c=e.target.closest('.card[data-ser]');
  document.querySelectorAll('.card.hl').forEach(function(x){x.classList.remove('hl')});
  if(c&&c.getAttribute('data-ser')){var s=c.getAttribute('data-ser');document.querySelectorAll('.card').forEach(function(x){if(x.getAttribute('data-ser')===s)x.classList.add('hl')})}
  var t=e.target.closest('[data-tip]'),tip=$('tip');
  if(t){tip.textContent=t.getAttribute('data-tip');tip.style.display='block'}else tip.style.display='none';
});
document.addEventListener('mousemove',function(e){var tip=$('tip');if(tip.style.display==='block'){var x=e.clientX+14,y=e.clientY+14,w=tip.offsetWidth,hh=tip.offsetHeight;if(x+w>window.innerWidth-8)x=e.clientX-w-10;if(y+hh>window.innerHeight-8)y=e.clientY-hh-10;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px'}});
window.addEventListener('hashchange',function(){render();window.scrollTo(0,0)});

Promise.all([fetch('data.json?v=1796651381').then(function(r){return r.json()}),fetch('past.json?v=1796651381').then(function(r){return r.json()}).catch(function(){return {}}),fetch('students.json').then(function(r){return r.ok?r.json():null}).catch(function(){return null})]).then(function(a){
  var d=a[0];PAST=a[1]||{};STU=a[2]&&a[2].list&&a[2].list.length?a[2].list:null;XC=(a[2]&&a[2].xc)||{};if(STU)TABS.push(['students','학생']);
  D=d;S=d.sections;TAGS=d.tags;
  TH=S.filter(function(s){return s.mj==='연극'});AC=S.filter(function(s){return s.mj==='연기'});DN=S.filter(function(s){return s.mj==='무용'});
  COURSES=buildCourses(TH);ACOURSES=buildCourses(AC);DCOURSES=buildCourses(DN);
  COURSES.concat(ACOURSES,DCOURSES).forEach(function(c){byCode[c.code]=c});
  try{var f=JSON.parse(localStorage.getItem('curr-filter')||'null');if(f)for(var k in F)if(f[k]!=null)F[k]=f[k]}catch(e){}
  simLoad();
  $('subline').textContent='서울예술대학교 공연학부 · 강의계획서 '+S.length+'개(연극 '+TH.length+', 연기 '+AC.length+', 무용 '+DN.length+') 기반';
  render();
}).catch(function(e){$('main').innerHTML='<p class="lead">자료를 불러오지 못했습니다. 페이지를 새로 고쳐 주세요. ('+esc(e.message)+')</p>'});
})();
