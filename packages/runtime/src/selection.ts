/** 只计算显式键集合；调用方拥有候选范围、权限和最终选择。 */
export function selectionState<K extends string|number,R extends string|number=K>(keys:readonly K[],value:readonly R[]){
 const selected=new Set<K|R>(value),range=new Set<K|R>(keys),count=[...range].filter(key=>selected.has(key)).length;
 return {all:range.size>0&&count===range.size,mixed:count>0&&count<range.size,count};
}
/** 增删当前范围，保留范围外的已选身份及原有顺序。 */
export function setSelection<K extends string|number,R extends string|number=K>(value:readonly K[],keys:readonly R[],checked:boolean):(K|R)[]{
 const range=new Set<K|R>(keys);
 return checked?[...new Set<K|R>([...value,...keys])]:value.filter(key=>!range.has(key));
}
