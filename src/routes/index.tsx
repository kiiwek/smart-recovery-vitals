import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Droplets, HeartPulse, Thermometer, Activity } from "lucide-react";
import { DataState, PageHeader, Panel } from "@/components/sr/ui";
import { TrendChart } from "@/components/sr/trend-chart";
import { usePrefs } from "@/hooks/use-prefs";
import { useSensorData } from "@/hooks/use-sensor-data";
import { pageHead } from "@/lib/head";
import { fmt, latestRow, type SensorRow } from "@/lib/sensor";
import { computeHrr } from "@/lib/hrr";
export const Route = createFileRoute("/")({head: () => pageHead("Tổng quan", "Smart Recovery"), component: Overview});
const scenarios = [
 {name:"Bình thường lúc nghỉ",hr:[76,75,74,75,74],sp:98,tip:"Tiếp tục sinh hoạt và theo dõi định kỳ."},
 {name:"Phục hồi sau vận động",hr:[145,130,115,103,94],sp:98,tip:"Nghỉ ngơi, theo dõi xu hướng giảm nhịp tim. HRR chỉ là chỉ số tham khảo."},
 {name:"Phục hồi chậm",hr:[145,143,142,141,140],sp:97,tip:"Dừng vận động, nghỉ và theo dõi. Nếu nhịp tim vẫn cao khi nghỉ hoặc có triệu chứng, liên hệ nhân viên y tế."},
 {name:"Nhịp tim chậm",hr:[48,46,44,43,42],sp:97,tip:"Đo lại khi giữ yên. Nếu vẫn thấp bất thường, liên hệ nhân viên y tế."},
 {name:"SpO₂ thấp",hr:[85,86,88,89,90],sp:89,tip:"Kiểm tra vị trí cảm biến và đo lại ngay. Nếu vẫn thấp, cần được đánh giá y tế khẩn."},
 {name:"Mất tín hiệu",hr:[null,null,null,null,null],sp:null,tip:"Đặt lại ngón tay, giữ yên và kiểm tra kết nối. Không suy diễn nhịp tim từ tín hiệu thiếu."},
];
const fastBpm = [142,137,132,128,123,118,113,108,99,94,90];
function RecoveryTimer({remaining, hr, fresh, local, active}: {remaining:number; hr:number|null|undefined; fresh:boolean; local:boolean; active:boolean}) {
 const valid = fresh && hr != null && Number.isFinite(hr) && hr > 0;
 const green = valid && hr >= 60 && hr <= 100 && remaining <= 2;
 const color = !valid ? "#94a3b8" : green ? "#35965a" : hr < 60 || hr >= 130 || remaining >= 7 ? "#dc4545" : "#ea932e";
 const title = !valid ? "Chưa có tín hiệu hợp lệ" : green ? "Đạt vùng mục tiêu thử nghiệm" : hr < 60 ? "Nhịp tim thấp — đo lại" : color === "#dc4545" ? "Cần nghỉ ngơi và theo dõi" : "Tiếp tục theo dõi phục hồi";
 return <Panel className="mt-5"><h2 className="text-2xl font-bold">Theo dõi phục hồi trực tiếp</h2><p className="mt-2 font-bold" style={{color}}>{title}</p><p className="mt-1 text-sm">{!valid ? "Giữ yên ngón tay, kiểm tra cảm biến và kết nối." : green ? "Tiếp tục nghỉ nếu còn mệt; không xác nhận đã phục hồi hoàn toàn." : "Dừng vận động, ngồi nghỉ và tiếp tục theo dõi."}</p><div className="my-4 text-center"><p className="text-sm">{active ? "Thời gian nghỉ đề xuất ban đầu" : "Theo dõi nhịp tim"}</p><p className="text-4xl font-bold tabular-nums" style={{color}}>00:{String(remaining).padStart(2,"0")}</p></div><div role="progressbar" aria-label="Thời gian nghỉ còn lại" aria-valuemin={0} aria-valuemax={10} aria-valuenow={remaining} className="h-4 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full transition-all duration-700" style={{width:`${remaining*10}%`,backgroundColor:color}}/></div><p className="mt-3 text-sm">{local ? "Demo tại trình duyệt, không ghi database." : "Màu dựa trên dữ liệu đo mới và thời gian; hết 10 giây không đồng nghĩa đã hồi phục."}</p></Panel>;
}
function Overview(){
 const {deviceId}=usePrefs(); const q=useSensorData(); const [scenario,setScenario]=useState(-1);
 const [fast,setFast]=useState(false); const [started,setStarted]=useState(0); const [now,setNow]=useState(0); const [realStart,setRealStart]=useState<number|null>(null);
 useEffect(()=>{const tick=()=>setNow(Date.now());tick();const timer=window.setInterval(tick,250);return ()=>window.clearInterval(timer);},[]);
 useEffect(()=>{setRealStart(null);},[deviceId]);
 const demo=deviceId==="DEMO"; const sample=demo && scenario>=0 ? scenarios[scenario] : null;
 const local=demo && fast; const elapsed=Math.min(10,Math.max(0,Math.floor((now-started)/1000)));
 const rows:SensorRow[]=local ? fastBpm.slice(0,elapsed+1).map((hr,i)=>({id:i,device_id:"DEMO",session_id:"fast-local",heart_rate:hr,spo2:i<5?96:98,temperature:35.8-i*.03,red_raw:null,ir_raw:null,sampling_interval:1000,recovery_time:i,created_at:new Date(started+i*1000).toISOString()})) : sample ? sample.hr.map((hr,i)=>({id:i,device_id:"DEMO",session_id:"local-example",heart_rate:hr,spo2:sample.sp,temperature:hr===null?null:35.5,red_raw:null,ir_raw:null,sampling_interval:30000,recovery_time:i*30,created_at:new Date(i*30000).toISOString()})) : q.sessionRows;
 const last=latestRow(rows);
 const timestamp=last ? Date.parse(last.created_at) : NaN;
 const period=last?.sampling_interval ?? 1000;
 const timeout=Math.max(5000, Number.isFinite(period) && period>0 ? period*3 : 5000);
 const stale=!local && !sample && !!last && now>0 && (!Number.isFinite(timestamp) || now-timestamp>=timeout);
 const fresh=!!last && !stale && (local || !!sample || (!q.isError && !q.notConfigured && (demo || (now>0 && Number.isFinite(timestamp)))));
 // Keep historical rows for charts; never present stale REAL readings as live.
 const liveLast=demo ? last : fresh ? last : null;
 const hr=liveLast?.heart_rate;
 useEffect(()=>{if(demo || !fresh || hr==null || hr<60){setRealStart(null);return;} if(hr>=130)setRealStart(v=>v??Date.now()); else if(hr<=100 && realStart!==null && Date.now()-realStart>=10000)setRealStart(null);},[demo,fresh,hr,realStart,now]);
 const remaining=local?10-elapsed:realStart===null?0:Math.min(10,Math.max(0,10-Math.floor((now-realStart)/1000)));
 const valid=hr!=null && Number.isFinite(hr) && hr>0;
 const status=!valid?"Chưa có nhịp tim hợp lệ":hr!<60?"Nhịp tim chậm":hr!>100?"Nhịp tim nhanh":"Trong khoảng bình thường lúc nghỉ";
 const advice=sample?.tip ?? (!valid?"Kiểm tra cảm biến, giữ yên ngón tay và chờ dữ liệu hợp lệ.":hr!<60?"Đo lại khi nghỉ. Nếu vẫn thấp bất thường, liên hệ nhân viên y tế.":hr!>100?"Nếu vừa vận động, hãy nghỉ và theo dõi. Nếu vẫn cao khi nghỉ, liên hệ nhân viên y tế.":"Tiếp tục theo dõi; kết quả không loại trừ vấn đề sức khỏe.");
 const h=computeHrr(rows.map(r=>({t:r.recovery_time??NaN,hr:r.heart_rate})));
 return <><PageHeader title="Smart Recovery" subtitle="NHÓM 11 · Theo dõi sức khỏe và phục hồi"/>
 {demo && <Panel className="mb-5"><h2 className="text-2xl font-bold">Chọn thử nghiệm</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Dữ liệu DEMO từ Supabase",...scenarios.map(s=>s.name)].map((name,i)=><button key={name} aria-pressed={scenario===i-1} onClick={()=>{setFast(false);setScenario(i-1);}} className={`rounded-xl border p-3 text-left font-bold ${scenario===i-1?"bg-primary text-primary-foreground":"bg-card"}`}>{name}</button>)}</div><button className="mt-3 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground" onClick={()=>{const t=Date.now();setNow(t);setStarted(t);setScenario(-1);setFast(true);}}>Bắt đầu Demo phục hồi 10s</button><p className="mt-3 text-sm">Kịch bản dựng sẵn chỉ hiển thị tại trình duyệt, không ghi vào database.</p></Panel>}
 {!local && !sample && <DataState isLoading={q.isLoading} isError={q.isError} notConfigured={q.notConfigured} empty={!q.isLoading&&!q.isError&&!q.notConfigured&&!rows.length}/>}
 <p className="mb-4 text-base font-bold">{local?"MÔ PHỎNG · Demo trực tiếp 10s":sample?"MÔ PHỎNG · Kịch bản dựng sẵn":demo?"MÔ PHỎNG · Supabase":"THIẾT BỊ THẬT"} {!local&&!sample&&last?` · ${new Date(last.created_at).toLocaleString("vi-VN")}`:""} {!demo && !fresh ? " · Đang chờ dữ liệu mới từ thiết bị" : stale ? " · Dữ liệu cũ, không phải đo trực tiếp" : ""}</p>
 <div className="grid gap-4 md:grid-cols-3">{[{label:"Nhịp tim",value:fmt(hr),unit:"BPM",cls:"metric-heart",icon:HeartPulse,color:"text-coral"},{label:"SpO₂",value:fmt(liveLast?.spo2),unit:"%",cls:"metric-oxygen",icon:Droplets,color:"text-sky"},{label:"Nhiệt độ da",value:fmt(liveLast?.temperature,1),unit:"°C",cls:"metric-temp",icon:Thermometer,color:"text-amber"}].map(m=><Panel key={m.label} className={m.cls}><m.icon className={`h-9 w-9 ${m.color}`}/><p className="mt-3 text-xl font-bold">{m.label}</p><p className="mt-2 text-5xl font-extrabold">{m.value} <span className="text-lg">{m.unit}</span></p></Panel>)}</div>
 {(local || !demo) && <RecoveryTimer remaining={remaining} hr={hr} fresh={fresh} local={local} active={local || realStart!==null}/> }
 <Panel className="mt-5"><h2 className="text-2xl font-bold"><Activity className="mr-2 inline"/>{!demo && !fresh ? "Đang chờ dữ liệu mới" : status}</h2><p className="mt-2 text-lg font-semibold">{advice}</p>{liveLast?.spo2!=null&&liveLast.spo2<92&&<p className="mt-2 font-bold text-destructive">SpO₂ thấp: kiểm tra lại ngay; nếu vẫn thấp, cần đánh giá y tế khẩn.</p>}<p className="mt-3 text-sm">Tham chiếu người trưởng thành lúc nghỉ: 60–100 BPM. Nếu đau ngực, khó thở nghiêm trọng, ngất hoặc lú lẫn, gọi cấp cứu 115.</p></Panel>
 <Panel className="mt-5"><h2 className="mb-3 text-2xl font-bold">Xu hướng nhịp tim</h2><TrendChart rows={rows.slice(-100).map(r=>!demo && r.recovery_time==null ? {...r,recovery_time:Math.max(0,(Date.parse(r.created_at)-Date.parse(rows[0]?.created_at??r.created_at))/1000)} : r)} metric="heart_rate" height={280}/><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-xl bg-muted p-4 font-bold">HRR60 <p className="text-3xl">{fmt(h.hrr60)} BPM</p></div><div className="rounded-xl bg-muted p-4 font-bold">HRR120 <p className="text-3xl">{fmt(h.hrr120)} BPM</p></div></div>{!local&&!sample&&<Link to="/recovery" className="mt-4 block rounded-full bg-primary p-3 text-center font-bold text-primary-foreground">Chi tiết phục hồi</Link>}</Panel><p className="mt-4 text-sm">Nguyên mẫu học tập, không dùng để chẩn đoán. HRR chỉ có ý nghĩa khi phiên đo bắt đầu ngay sau vận động; tín hiệu chưa được kiểm định.</p></>;
}
