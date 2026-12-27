import {useMemo,useState} from 'react';
import {api} from './api.js';

export function createPeriodSave(period,updatePeriod){
  const pending=new Set();
  const failures=new Map();
  function track(field,write){
    const task=write.then(()=>failures.delete(field),error=>{
      failures.set(field,error);
      window.alert?.('تعذر حفظ التعديل. أعد إدخال القيمة قبل حفظ الإقرار.');
    }).finally(()=>pending.delete(task));
    pending.add(task);
    return task;
  }
  async function finish(){
    await Promise.all(pending);
    if(failures.size)throw failures.values().next().value;
    if(period.status==='paid'&&Number(period.is_locked)!==1){
      return updatePeriod({id:period.id,isLocked:true});
    }
  }
  return {track,finish};
}

export function usePeriodSave(period,setData){
  const session=useMemo(()=>createPeriodSave(period,api.updatePeriod),
    [period?.id,period?.status,period?.is_locked]);
  const [saving,setSaving]=useState(null);
  const [saved,setSaved]=useState(null);
  async function saveAndLock(){
    if(saving===session)return;
    document.activeElement?.blur?.();
    setSaving(session);
    try{
      const snapshot=await session.finish();
      if(snapshot)setData(snapshot);
      setSaved(session);
    }catch{
      window.alert('لم يكتمل الحفظ. الإقرار ما زال مفتوحًا، راجع التعديلات وحاول مرة أخرى.');
    }finally{
      setSaving(null);
    }
  }
  return {editing:Number(period?.is_locked)!==1&&saved!==session,
    saving:saving===session,edit:()=>setSaved(null),saveAndLock,track:session.track};
}
