"use client";
import { useState, useEffect } from "react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ScatterChart, Scatter, CartesianGrid } from "recharts";
import { saveResponse, loadAllResponses } from "../lib/firebase";

// ─── DATA ───
const QUESTIONS = [
  {id:"q1",block:"demo",text:"Скільки тобі років?",type:"choice",options:["17–19","20–22","23–25","26–34","35+"]},
  {id:"q2",block:"demo",text:"Яка твоя стать?",type:"choice",options:["Жінка","Чоловік","Небінарна особа","Не хочу вказувати"]},
  {id:"q3",block:"demo",text:"На якому курсі ти навчаєшся?",type:"choice",options:["1 курс","2 курс","3 курс","4 курс","Магістратура","Курси підвищення кваліфікації"]},
  {id:"q4",block:"demo",text:"У якому форматі ти навчаєшся зараз?",type:"choice",options:["Очно","Дистанційно","Змішаний формат"]},
  {id:"q5",block:"demo",text:"Чи перебуваєш ти зараз в Україні?",type:"choice",options:["Так, в Україні","Ні, за кордоном"]},
  {id:"q6",block:"sit",text:"Я відчуваю спокій.",reverse:true},
  {id:"q7",block:"sit",text:"Я відчуваю напругу."},
  {id:"q8",block:"sit",text:"Я відчуваю занепокоєння."},
  {id:"q9",block:"sit",text:"Я відчуваю себе розслабленим(ою).",reverse:true},
  {id:"q10",block:"sit",text:"Я відчуваю тривогу."},
  {id:"q11",block:"sit",text:"Я відчуваю внутрішнє задоволення.",reverse:true},
  {id:"q12",block:"sit",text:"Я відчуваю страх."},
  {id:"q13",block:"sit",text:"Я впевнений(а) у собі.",reverse:true},
  {id:"q14",block:"trait",text:"Я схильний(а) засмучуватись через дрібниці."},
  {id:"q15",block:"trait",text:"Я відчуваю себе задоволеним(ою) та щасливим(ою).",reverse:true},
  {id:"q16",block:"trait",text:"Я турбуюся про можливі невдачі."},
  {id:"q17",block:"trait",text:"Я відчуваю внутрішній спокій.",reverse:true},
  {id:"q18",block:"trait",text:"Мені важко впоратись із тривожними думками."},
  {id:"q19",block:"trait",text:"Я відчуваю себе безпечно.",reverse:true},
  {id:"q20",block:"trait",text:"Я легко стаю нервовим(ою) та неспокійним(ою)."},
  {id:"q21",block:"trait",text:"Я почуваюся бадьорим(ою) та повним(ою) сил.",reverse:true},
  {id:"q22",block:"res",text:"Я здатний(а) адаптуватись до змін."},
  {id:"q23",block:"res",text:"Я маю принаймні одну близьку людину, яка мене підтримує."},
  {id:"q24",block:"res",text:"Коли ситуація здається безнадійною, я не здаюся."},
  {id:"q25",block:"res",text:"Я вірю, що можу впоратись зі стресовими ситуаціями."},
  {id:"q26",block:"res",text:"Успіх додає мені сил та впевненості."},
  {id:"q27",block:"res",text:"Після важких подій я відновлююся досить швидко."},
  {id:"q28",block:"res",text:"Труднощі роблять мене сильнішим(ою)."},
];

const SIT_SCALE=[{value:1,label:"Зовсім ні"},{value:2,label:"Мабуть, так"},{value:3,label:"Вірно"},{value:4,label:"Цілком вірно"}];
const TRAIT_SCALE=[{value:1,label:"Майже ніколи"},{value:2,label:"Іноді"},{value:3,label:"Часто"},{value:4,label:"Майже завжди"}];
const RES_SCALE=[{value:0,label:"Зовсім не так"},{value:1,label:"Рідко"},{value:2,label:"Іноді"},{value:3,label:"Часто"},{value:4,label:"Завжди так"}];

const BLOCK_META={
  demo:{label:"Про тебе",emoji:"👋",color:"#8b5cf6",hint:null},
  sit:{label:"Ситуативна тривожність",emoji:"⚡",color:"#f43f5e",hint:"Як ти себе почуваєш прямо зараз?"},
  trait:{label:"Особистісна тривожність",emoji:"🌀",color:"#f97316",hint:"Як ти зазвичай себе почуваєш?"},
  res:{label:"Резильєнтність",emoji:"🌱",color:"#10b981",hint:null},
};

const sitIds=["q6","q7","q8","q9","q10","q11","q12","q13"];
const sitReverse=["q6","q9","q11","q13"];
const traitIds=["q14","q15","q16","q17","q18","q19","q20","q21"];
const traitReverse=["q15","q17","q19","q21"];
const resIds=["q22","q23","q24","q25","q26","q27","q28"];

function calcScore(ans,ids,rev,maxV){return ids.reduce((s,id)=>{const v=ans[id];if(v==null)return s;return s+(rev.includes(id)?(maxV+1)-v:v);},0);}
function getScale(b){return b==="sit"?SIT_SCALE:b==="trait"?TRAIT_SCALE:b==="res"?RES_SCALE:[];}
function getLevel(score,max,type){
  const p=score/max;
  if(type==="anxiety"){
    if(p<=0.4)return{label:"Низька",color:"#10b981",desc:"Тривога не домінує."};
    if(p<=0.65)return{label:"Помірна",color:"#f59e0b",desc:"Тривога відчутна, але керована."};
    return{label:"Висока",color:"#f43f5e",desc:"Тривога забирає багато енергії."};
  }
  if(p<=0.4)return{label:"Низька",color:"#f43f5e",desc:"Стресостійкість знижена."};
  if(p<=0.65)return{label:"Помірна",color:"#f59e0b",desc:"Непогано, але є куди рости."};
  return{label:"Висока",color:"#10b981",desc:"Сильний внутрішній ресурс."};
}

const F="'DM Sans',sans-serif";
const FM="'Space Mono',monospace";
const PIE_COLORS=["#6366f1","#a78bfa","#f472b6","#fbbf24","#34d399","#60a5fa","#f97316","#e879f9"];
const LEVEL_COLORS={Низька:"#10b981",Помірна:"#f59e0b",Висока:"#f43f5e"};

// ─── UI COMPONENTS ───
function ProgressBar({current,total}){
  return<div style={{width:"100%",height:4,background:"rgba(255,255,255,0.08)",borderRadius:2,overflow:"hidden"}}><div style={{width:`${(current/total)*100}%`,height:"100%",background:"linear-gradient(90deg,#6366f1,#a78bfa)",transition:"width .5s",borderRadius:2}}/></div>;
}
function ScaleBtn({value,label,selected,onClick,accent}){
  const a=selected===value;
  return<button onClick={()=>onClick(value)} style={{flex:1,minWidth:0,padding:"14px 2px",background:a?`${accent}22`:"rgba(255,255,255,0.03)",border:a?`2px solid ${accent}`:"2px solid rgba(255,255,255,0.07)",borderRadius:12,color:a?"#fff":"rgba(255,255,255,0.85)",fontSize:10,fontWeight:a?700:500,cursor:"pointer",transition:"all .2s",fontFamily:F,lineHeight:1.3,textAlign:"center"}}><div style={{fontSize:18,marginBottom:3}}>{value}</div><div style={{fontSize:9,opacity:.85,padding:"0 2px"}}>{label}</div></button>;
}
function ChoiceBtn({text,selected,onClick,accent}){
  const a=selected===text;
  return<button onClick={()=>onClick(text)} style={{padding:"12px 18px",background:a?`${accent}22`:"rgba(255,255,255,0.03)",border:a?`2px solid ${accent}`:"2px solid rgba(255,255,255,0.07)",borderRadius:12,color:a?"#fff":"rgba(255,255,255,0.9)",fontSize:14,fontWeight:a?600:400,cursor:"pointer",transition:"all .2s",fontFamily:F}}>{text}</button>;
}
function ResultBar({label,score,max,color,level}){
  return<div style={{marginBottom:28}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:8}}><span style={{fontSize:13,color:"rgba(255,255,255,0.9)",fontFamily:F}}>{label}</span><span style={{fontSize:26,fontWeight:800,color,fontFamily:FM}}>{score}<span style={{fontSize:13,fontWeight:400,color:"rgba(255,255,255,0.7)"}}>/{max}</span></span></div><div style={{width:"100%",height:8,background:"rgba(255,255,255,0.05)",borderRadius:4,overflow:"hidden"}}><div style={{width:`${(score/max)*100}%`,height:"100%",background:color,borderRadius:4,transition:"width 1s"}}/></div><div style={{marginTop:8,display:"flex",alignItems:"center",gap:8}}><span style={{fontSize:11,fontWeight:700,color,background:`${color}18`,padding:"2px 10px",borderRadius:20,fontFamily:F}}>{level.label}</span><span style={{fontSize:11,color:"rgba(255,255,255,0.75)",fontFamily:F}}>{level.desc}</span></div></div>;
}

// ─── DASHBOARD ───
function Dashboard({onBack}){
  const[data,setData]=useState(null);
  const[loading,setLoading]=useState(true);
  useEffect(()=>{loadAllResponses().then(d=>{setData(d);setLoading(false);});},[]);

  if(loading)return<div style={{textAlign:"center",color:"#fff",padding:40,fontFamily:F}}>Завантаження...</div>;
  if(!data?.length)return<div style={{textAlign:"center",padding:40,fontFamily:F}}><div style={{fontSize:40,marginBottom:12}}>📭</div><p style={{color:"#fff",fontSize:16}}>Поки що немає відповідей</p><button onClick={onBack} style={{marginTop:20,padding:"10px 24px",background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:12,color:"#fff",fontSize:14,cursor:"pointer",fontFamily:F}}>← Назад</button></div>;

  const n=data.length;
  const demoCounts=qId=>{const c={};data.forEach(r=>{const v=r.answers?.[qId];if(v)c[v]=(c[v]||0)+1;});return Object.entries(c).map(([name,value])=>({name,value}));};
  const scoreDist=key=>{const b={Низька:0,Помірна:0,Висока:0};data.forEach(r=>{const s=r.scores?.[key];if(s==null)return;const max=key==="res"?28:32;const p=s/max;if(p<=0.4)b["Низька"]++;else if(p<=0.65)b["Помірна"]++;else b["Висока"]++;});return Object.entries(b).map(([name,value])=>({name,value}));};
  const scatterData=data.filter(r=>r.scores).map(r=>({anxiety:Math.round(((r.scores.sit||0)/32+(r.scores.trait||0)/32)/2*100),resilience:Math.round((r.scores.res||0)/28*100)}));
  const avg=key=>{const v=data.filter(r=>r.scores?.[key]!=null).map(r=>r.scores[key]);return v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1):"—";};
  const correlation=()=>{const p=data.filter(r=>r.scores?.sit!=null&&r.scores?.trait!=null&&r.scores?.res!=null).map(r=>({x:(r.scores.sit/32+r.scores.trait/32)/2,y:r.scores.res/28}));if(p.length<3)return"—";const nn=p.length;const sx=p.reduce((a,pp)=>a+pp.x,0)/nn;const sy=p.reduce((a,pp)=>a+pp.y,0)/nn;let num=0,dx=0,dy=0;p.forEach(pp=>{const a=pp.x-sx;const b=pp.y-sy;num+=a*b;dx+=a*a;dy+=b*b;});const d=Math.sqrt(dx*dy);return d===0?"—":(num/d).toFixed(2);};

  const sec={marginBottom:32,padding:20,background:"rgba(255,255,255,0.03)",borderRadius:16,border:"1px solid rgba(255,255,255,0.06)"};
  const h3s={color:"#fff",fontSize:15,fontWeight:700,margin:"0 0 16px",fontFamily:F};

  const PieBlock=({title,qId})=>{const d=demoCounts(qId);return<div style={sec}><h3 style={h3s}>{title}</h3><ResponsiveContainer width="100%" height={180}><PieChart><Pie data={d} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={65} label={({name,percent})=>`${name} ${(percent*100).toFixed(0)}%`} fontSize={10} stroke="none">{d.map((_,i)=><Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]}/>)}</Pie><Tooltip contentStyle={{background:"#1a1a2e",border:"none",borderRadius:8,color:"#fff",fontSize:12}}/></PieChart></ResponsiveContainer></div>;};
  const BarBlock=({title,dataArr,colors})=><div style={sec}><h3 style={h3s}>{title}</h3><ResponsiveContainer width="100%" height={140}><BarChart data={dataArr} barSize={32}><XAxis dataKey="name" tick={{fill:"rgba(255,255,255,0.7)",fontSize:11}} axisLine={false} tickLine={false}/><YAxis tick={{fill:"rgba(255,255,255,0.5)",fontSize:10}} axisLine={false} tickLine={false} allowDecimals={false}/><Tooltip contentStyle={{background:"#1a1a2e",border:"none",borderRadius:8,color:"#fff",fontSize:12}}/><Bar dataKey="value" radius={[6,6,0,0]}>{dataArr.map((e,i)=><Cell key={i} fill={colors?.[e.name]||PIE_COLORS[i]}/>)}</Bar></BarChart></ResponsiveContainer></div>;

  return<div style={{maxWidth:480,margin:"0 auto",padding:"20px 16px"}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
      <button onClick={onBack} style={{background:"none",border:"none",color:"rgba(255,255,255,0.7)",fontSize:14,cursor:"pointer",fontFamily:F}}>← Назад</button>
    </div>
    <div style={{textAlign:"center",marginBottom:28}}><div style={{fontSize:36,marginBottom:8}}>📊</div><h1 style={{color:"#fff",fontSize:22,fontWeight:800,margin:"0 0 4px",fontFamily:F}}>Дашборд дослідження</h1><p style={{color:"rgba(255,255,255,0.7)",fontSize:13,margin:0,fontFamily:F}}>Всього відповідей: <span style={{color:"#a78bfa",fontWeight:700,fontFamily:FM}}>{n}</span></p></div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:24}}>
      {[{label:"Сит. тривожність",val:avg("sit"),max:"/32",color:"#f43f5e"},{label:"Особ. тривожність",val:avg("trait"),max:"/32",color:"#f97316"},{label:"Резильєнтність",val:avg("res"),max:"/28",color:"#10b981"},{label:"Кореляція T↔R",val:correlation(),max:"",color:"#818cf8"}].map(c=><div key={c.label} style={{padding:14,background:"rgba(255,255,255,0.03)",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",textAlign:"center"}}><div style={{fontSize:11,color:"rgba(255,255,255,0.7)",marginBottom:6,fontFamily:F}}>{c.label}</div><div style={{fontSize:22,fontWeight:800,color:c.color,fontFamily:FM}}>{c.val}<span style={{fontSize:11,fontWeight:400,color:"rgba(255,255,255,0.5)"}}>{c.max}</span></div></div>)}
    </div>
    <PieBlock title="📅 Вік" qId="q1"/>
    <PieBlock title="👤 Стать" qId="q2"/>
    <PieBlock title="🎓 Курс" qId="q3"/>
    <PieBlock title="💻 Формат навчання" qId="q4"/>
    <PieBlock title="📍 Локація" qId="q5"/>
    <BarBlock title="⚡ Ситуативна тривожність" dataArr={scoreDist("sit")} colors={LEVEL_COLORS}/>
    <BarBlock title="🌀 Особистісна тривожність" dataArr={scoreDist("trait")} colors={LEVEL_COLORS}/>
    <BarBlock title="🌱 Резильєнтність" dataArr={scoreDist("res")} colors={{Низька:"#f43f5e",Помірна:"#f59e0b",Висока:"#10b981"}}/>
    {scatterData.length>=2&&<div style={sec}><h3 style={h3s}>🔬 Тривожність × Резильєнтність</h3><ResponsiveContainer width="100%" height={220}><ScatterChart margin={{top:10,right:10,bottom:20,left:0}}><CartesianGrid stroke="rgba(255,255,255,0.05)"/><XAxis dataKey="anxiety" name="Тривожність %" tick={{fill:"rgba(255,255,255,0.7)",fontSize:10}} axisLine={false}/><YAxis dataKey="resilience" name="Резильєнтність %" tick={{fill:"rgba(255,255,255,0.7)",fontSize:10}} axisLine={false}/><Tooltip contentStyle={{background:"#1a1a2e",border:"none",borderRadius:8,color:"#fff",fontSize:12}}/><Scatter data={scatterData} fill="#818cf8" opacity={0.8}/></ScatterChart></ResponsiveContainer></div>}
    <div style={sec}><h3 style={h3s}>📋 Таблиця відповідей</h3><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:11,fontFamily:FM,color:"#fff"}}><thead><tr style={{borderBottom:"1px solid rgba(255,255,255,0.1)"}}>{["#","Вік","Стать","Курс","Сит.Т","Особ.Т","Резил."].map(h=><th key={h} style={{padding:"8px 6px",textAlign:"left",color:"rgba(255,255,255,0.7)",fontWeight:600,fontSize:10,fontFamily:F,whiteSpace:"nowrap"}}>{h}</th>)}</tr></thead><tbody>{data.map((r,i)=><tr key={i} style={{borderBottom:"1px solid rgba(255,255,255,0.04)"}}><td style={{padding:"6px",color:"rgba(255,255,255,0.5)"}}>{i+1}</td><td style={{padding:"6px"}}>{r.answers?.q1||"—"}</td><td style={{padding:"6px"}}>{r.answers?.q2||"—"}</td><td style={{padding:"6px"}}>{r.answers?.q3||"—"}</td><td style={{padding:"6px",color:"#f43f5e"}}>{r.scores?.sit??"—"}</td><td style={{padding:"6px",color:"#f97316"}}>{r.scores?.trait??"—"}</td><td style={{padding:"6px",color:"#10b981"}}>{r.scores?.res??"—"}</td></tr>)}</tbody></table></div></div>
  </div>;
}

// ─── MAIN SURVEY ───
export default function Survey(){
  const[step,setStep]=useState(-1);
  const[answers,setAnswers]=useState({});
  const[done,setDone]=useState(false);
  const[fadeIn,setFadeIn]=useState(true);
  const[blockHintShown,setBlockHintShown]=useState({});
  const[showAdmin,setShowAdmin]=useState(false);
  const[tapCount,setTapCount]=useState(0);
  const[saved,setSaved]=useState(false);

  const q=step>=0?QUESTIONS[step]:null;
  const block=q?BLOCK_META[q.block]:null;
  const total=QUESTIONS.length;
  const prevBlock=step>0?QUESTIONS[step-1].block:null;
  const showBlockHint=q&&block?.hint&&q.block!==prevBlock&&!blockHintShown[q.block];

  useEffect(()=>{setFadeIn(false);const t=setTimeout(()=>setFadeIn(true),30);return()=>clearTimeout(t);},[step,done]);

  const handleTitleTap=()=>{const c=tapCount+1;setTapCount(c);if(c>=5){setShowAdmin(true);setTapCount(0);}setTimeout(()=>setTapCount(0),2000);};

  const handleAnswer=val=>{setAnswers(p=>({...p,[q.id]:val}));setTimeout(()=>{if(step<total-1)setStep(step+1);else setDone(true);},350);};

  useEffect(()=>{
    if(done&&!saved){
      const sit=calcScore(answers,sitIds,sitReverse,4);
      const trait=calcScore(answers,traitIds,traitReverse,4);
      const res=resIds.reduce((s,id)=>s+(answers[id]||0),0);
      saveResponse(answers,{sit,trait,res});
      setSaved(true);
    }
  },[done,saved,answers]);

  const sitScore=calcScore(answers,sitIds,sitReverse,4);
  const traitScore=calcScore(answers,traitIds,traitReverse,4);
  const resScore=resIds.reduce((s,id)=>s+(answers[id]||0),0);
  const scale=q?getScale(q.block):[];

  if(showAdmin)return<div style={{minHeight:"100vh",background:"#0a0a12",fontFamily:F}}><Dashboard onBack={()=>setShowAdmin(false)}/></div>;

  return<div style={{minHeight:"100vh",background:"#0a0a12",display:"flex",alignItems:"center",justifyContent:"center",padding:16,fontFamily:F}}>
    <div style={{width:"100%",maxWidth:440,opacity:fadeIn?1:0,transform:fadeIn?"translateY(0)":"translateY(10px)",transition:"all .4s cubic-bezier(0.4,0,0.2,1)"}}>

      {step===-1&&!done&&<div style={{textAlign:"center"}}>
        <div style={{fontSize:44,marginBottom:12,cursor:"pointer",userSelect:"none"}} onClick={handleTitleTap}>🧠</div>
        <h1 style={{color:"#fff",fontSize:24,fontWeight:800,margin:"0 0 16px",lineHeight:1.25}}>Тривожність × Резильєнтність</h1>
        <p style={{color:"rgba(255,255,255,0.85)",fontSize:13,lineHeight:1.7,margin:"0 auto 12px",maxWidth:340}}>Привіт! Я Катя Гайдут — студентка психологічного факультету КНУ імені Тараса Шевченка і ведуча подкасту «Людині потрібна людина».</p>
        <p style={{color:"rgba(255,255,255,0.75)",fontSize:13,lineHeight:1.7,margin:"0 auto 28px",maxWidth:340}}>Зараз я пишу курсову про тривожність та резильєнтність студентів і хочу провести власне дослідження. Анкета анонімна, займає 5–7 хвилин. Дякую!</p>
        <div style={{display:"flex",gap:16,justifyContent:"center",marginBottom:28}}>
          {[["28","питань"],["5–7","хвилин"],["100%","анонімно"]].map(([n,l])=><div key={l} style={{textAlign:"center"}}><div style={{fontSize:22,fontWeight:800,color:"#a78bfa",fontFamily:FM}}>{n}</div><div style={{fontSize:11,color:"rgba(255,255,255,0.75)"}}>{l}</div></div>)}
        </div>
        <button onClick={()=>setStep(0)} style={{padding:"15px 44px",background:"linear-gradient(135deg,#6366f1,#818cf8)",border:"none",borderRadius:14,color:"#fff",fontSize:16,fontWeight:700,cursor:"pointer",fontFamily:F,boxShadow:"0 4px 24px rgba(99,102,241,0.3)"}}>Почати →</button>
      </div>}

      {step>=0&&!done&&showBlockHint&&<div style={{textAlign:"center"}}>
        <div style={{fontSize:40,marginBottom:12}}>{block.emoji}</div>
        <h2 style={{color:"#fff",fontSize:20,fontWeight:700,margin:"0 0 8px"}}>{block.label}</h2>
        <p style={{color:"rgba(255,255,255,0.85)",fontSize:14,margin:"0 0 28px",lineHeight:1.6}}>{block.hint}</p>
        <button onClick={()=>setBlockHintShown(p=>({...p,[q.block]:true}))} style={{padding:"13px 36px",background:`${block.color}22`,border:`2px solid ${block.color}`,borderRadius:14,color:block.color,fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:F}}>Зрозуміло →</button>
      </div>}

      {step>=0&&!done&&!showBlockHint&&q&&<div>
        <ProgressBar current={step+1} total={total}/>
        <div style={{display:"flex",alignItems:"center",gap:8,marginTop:20,marginBottom:20}}>
          <span style={{fontSize:10,fontWeight:600,color:block.color,background:`${block.color}15`,padding:"3px 10px",borderRadius:20}}>{block.emoji} {block.label}</span>
          <span style={{fontSize:11,color:"rgba(255,255,255,0.7)",fontFamily:FM}}>{step+1}/{total}</span>
        </div>
        <h2 style={{color:"#fff",fontSize:19,fontWeight:700,margin:"0 0 22px",lineHeight:1.4}}>{q.text}</h2>
        {q.type==="choice"
          ?<div style={{display:"flex",flexWrap:"wrap",gap:8}}>{q.options.map(o=><ChoiceBtn key={o} text={o} selected={answers[q.id]} onClick={handleAnswer} accent={block.color}/>)}</div>
          :<div style={{display:"flex",gap:5}}>{scale.map(s=><ScaleBtn key={s.value} value={s.value} label={s.label} selected={answers[q.id]} onClick={handleAnswer} accent={block.color}/>)}</div>}
        {step>0&&<button onClick={()=>setStep(step-1)} style={{marginTop:24,background:"none",border:"none",color:"rgba(255,255,255,0.7)",fontSize:13,cursor:"pointer",fontFamily:F}}>← назад</button>}
      </div>}

      {done&&<div>
        <div style={{textAlign:"center",marginBottom:28}}><div style={{fontSize:40,marginBottom:8}}>📊</div><h2 style={{color:"#fff",fontSize:22,fontWeight:800,margin:0}}>Твої результати</h2></div>
        <ResultBar label="⚡ Ситуативна тривожність" score={sitScore} max={32} color="#f43f5e" level={getLevel(sitScore,32,"anxiety")}/>
        <ResultBar label="🌀 Особистісна тривожність" score={traitScore} max={32} color="#f97316" level={getLevel(traitScore,32,"anxiety")}/>
        <ResultBar label="🌱 Резильєнтність" score={resScore} max={28} color="#10b981" level={getLevel(resScore,28,"resilience")}/>
        <div style={{marginTop:24,padding:16,background:"rgba(255,255,255,0.025)",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)"}}><p style={{color:"rgba(255,255,255,0.75)",fontSize:11,lineHeight:1.7,margin:0}}>⚠️ Це не клінічна діагностика. Результати дають загальне уявлення і не замінюють консультацію психолога.</p></div>
        <button onClick={()=>{setStep(-1);setDone(false);setAnswers({});setBlockHintShown({});setSaved(false);}} style={{marginTop:16,width:"100%",padding:"14px",background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:14,color:"rgba(255,255,255,0.85)",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:F}}>Пройти ще раз</button>
      </div>}
    </div>
  </div>;
}