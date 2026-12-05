import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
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
function Overview(){
 const {deviceId}=usePrefs(); const q=useSensorData(); const [scenario,setScenario]=useState(-1);
 const demo=deviceId==="DEMO"; const sample=demo && scenario>=0 ? scenarios[scenario] : null;
 const rows:SensorRow[]=sample ? sample.hr.map((hr,i)=>({id:i,device_id:"DEMO",session_id:"local-example",heart_rate:hr,spo2:sample.sp,temperature:hr===null?null:35.5,red_raw:null,ir_raw:null,sampling_interval:30000,recovery_time:i*30,created_at:new Date(i*30000).toISOString()})) : q.sessionRows;
 const last=latestRow(rows); const hr=last?.heart_rate; const stale=!sample && !!last && Date.now()-Date.parse(last.created_at)>30000;
 const valid=hr!=null && Number.isFinite(hr) && hr>0;
 const status=!valid?"Chưa có nhịp tim hợp lệ":hr!<60?"Nhịp tim chậm":hr!>100?"Nhịp tim nhanh":"Trong khoảng bình thường lúc nghỉ";
 const advice=sample?.tip ?? (!valid?"Kiểm tra cảm biến, giữ yên ngón tay và chờ dữ liệu hợp lệ.":hr!<60?"Đo lại khi nghỉ. Nếu vẫn thấp bất thường, liên hệ nhân viên y tế.":hr!>100?"Nếu vừa vận động, hãy nghỉ và theo dõi. Nếu vẫn cao khi nghỉ, liên hệ nhân viên y tế.":"Tiếp tục theo dõi; kết quả không loại trừ vấn đề sức khỏe.");
 const h=computeHrr(rows.map(r=>({t:r.recovery_time??NaN,hr:r.heart_rate})));
 return <><PageHeader title="Smart Recovery" subtitle="NHÓM 11 · Theo dõi sức khỏe và phục hồi"/>
 {demo && <Panel className="mb-5"><h2 className="text-2xl font-bold">Chọn thử nghiệm</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Dữ liệu DEMO từ Supabase",...scenarios.map(s=>s.name)].map((name,i)=><button key={name} aria-pressed={scenario===i-1} onClick={()=>setScenario(i-1)} className={`rounded-xl border p-3 text-left font-bold ${scenario===i-1?"bg-primary text-primary-foreground":"bg-card"}`}>{name}</button>)}</div><p className="mt-3 text-sm">Kịch bản dựng sẵn chỉ hiển thị tại trình duyệt, không ghi vào database.</p></Panel>}
 {!sample && <DataState isLoading={q.isLoading} isError={q.isError} notConfigured={q.notConfigured} empty={!q.isLoading&&!q.isError&&!q.notConfigured&&!rows.length}/>}
 <p className="mb-4 text-base font-bold">{sample?"MÔ PHỎNG · Kịch bản dựng sẵn":demo?"MÔ PHỎNG · Supabase":"THIẾT BỊ THẬT"} {!sample&&last?` · ${new Date(last.created_at).toLocaleString("vi-VN")}`:""} {stale?" · Dữ liệu cũ, không phải đo trực tiếp":""}</p>
 <div className="grid gap-4 md:grid-cols-3">{[{label:"Nhịp tim",value:fmt(hr),unit:"BPM",cls:"metric-heart",icon:HeartPulse,color:"text-coral"},{label:"SpO₂",value:fmt(last?.spo2),unit:"%",cls:"metric-oxygen",icon:Droplets,color:"text-sky"},{label:"Nhiệt độ da",value:fmt(last?.temperature,1),unit:"°C",cls:"metric-temp",icon:Thermometer,color:"text-amber"}].map(m=><Panel key={m.label} className={m.cls}><m.icon className={`h-9 w-9 ${m.color}`}/><p className="mt-3 text-xl font-bold">{m.label}</p><p className="mt-2 text-5xl font-extrabold">{m.value} <span className="text-lg">{m.unit}</span></p></Panel>)}</div>
 <Panel className="mt-5"><h2 className="text-2xl font-bold"><Activity className="mr-2 inline"/>{stale?"Kết quả lần đo trước: ":""}{status}</h2><p className="mt-2 text-lg font-semibold">{advice}</p>{last?.spo2!=null&&last.spo2<92&&<p className="mt-2 font-bold text-destructive">SpO₂ thấp: kiểm tra lại ngay; nếu vẫn thấp, cần đánh giá y tế khẩn.</p>}<p className="mt-3 text-sm">Tham chiếu người trưởng thành lúc nghỉ: 60–100 BPM. Nếu đau ngực, khó thở nghiêm trọng, ngất hoặc lú lẫn, gọi cấp cứu 115.</p></Panel>
 <Panel className="mt-5"><h2 className="mb-3 text-2xl font-bold">Xu hướng nhịp tim</h2><TrendChart rows={rows.slice(-100)} metric="heart_rate" height={280}/><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-xl bg-muted p-4 font-bold">HRR60 <p className="text-3xl">{fmt(h.hrr60)} BPM</p></div><div className="rounded-xl bg-muted p-4 font-bold">HRR120 <p className="text-3xl">{fmt(h.hrr120)} BPM</p></div></div>{!sample&&<Link to="/recovery" className="mt-4 block rounded-full bg-primary p-3 text-center font-bold text-primary-foreground">Chi tiết phục hồi</Link>}</Panel><p className="mt-4 text-sm">Nguyên mẫu học tập, không dùng để chẩn đoán. HRR chỉ có ý nghĩa khi phiên đo bắt đầu ngay sau vận động; tín hiệu chưa được kiểm định.</p></>;
}
