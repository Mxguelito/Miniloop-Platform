export function summariseDailyOrders(days:readonly {fecha:string;cantidad:number}[]){
 const active=days.filter(day=>day.cantidad>0);
 const peak=active.reduce((m,day)=>Math.max(m,day.cantidad),0);
 return {active,peak,scale:Math.max(3,Math.ceil(peak/3)*3),peakDays:active.filter(day=>day.cantidad===peak).length};
}
export function paretoPriority(rows:readonly {porcentaje_acumulado:number}[],total:number){
 if(total<=0||rows.length===0)return {count:0,concentration:null};
 const cutoff=rows.findIndex(row=>row.porcentaje_acumulado>=80);
 const count=cutoff<0?rows.length:cutoff+1;
 return {count,concentration:rows[count-1].porcentaje_acumulado};
}
