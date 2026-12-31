<?php
if(!defined('PUIVERT_INTERNAL_API')){http_response_code(404);exit;}
// Only flight-board entries, not distribution/queues. A reservation is linked by its exact ID.
function ppqViBoardFlights($db,$today=null,$now=null){
 $today??=date('Y-m-d');$now??=date('H:i:s');$out=[];
 $validTime=fn($v)=>is_string($v)&&preg_match('/^(?:[01][0-9]|2[0-3]):[0-5][0-9](?::[0-5][0-9])?$/D',$v);
 foreach($db['flight_board']??[] as $r){
  $id=(int)($r['vi_id']??0);$day=$r['date']??'';if($id<=0||($r['type']??'')!=='VI'||!empty($r['demo'])||!is_string($day)||!dateok($day)||$day>$today||empty($r['id']))continue;
  $dep=$r['departure']??'';$arr=$r['arrival']??'';$dep=$validTime($dep)?(strlen($dep)===5?$dep.':00':$dep):'';$arr=$validTime($arr)?(strlen($arr)===5?$arr.':00':$arr):'';
  if($day===$today){if($dep>$now)$dep='';if($arr>$now)$arr='';}if(!$dep&&!$arr)continue;
  $time=$dep?:$arr;$key=$day.'|'.strtoupper(trim($r['aircraft']??'')).'|'.$time;
  $v=['id'=>(int)$r['id'],'date'=>$day,'departure'=>$dep,'arrival'=>$arr,'pilot_id'=>(int)($r['pilot_id']??0)?:null,'aircraft'=>$r['aircraft']??''];
  if(!isset($out[$id][$key])||(!empty($arr)&&empty($out[$id][$key]['arrival'])))$out[$id][$key]=$v;
 }
 foreach($out as &$rows){ksort($rows);$rows=array_values($rows);}unset($rows);return $out;
}
function ppqViBoardComplete($r){return count($r['board_vi_flights']??[])>=max(1,(int)($r['nombre']??1));}
function ppqViBoardSync(&$db,$today=null,$now=null){
 $flights=ppqViBoardFlights($db,$today,$now);
 foreach($db['reservations']??[] as $i=>$booking){
  $x=&$db['reservations'][$i];$status=$x['statut']??'';$pay=$x['paiement']??'';
  if($status==='Annulé'||$pay==='Remboursé'){unset($x['board_vi_flights'],$x['board_vi_auto']);unset($x);continue;}
  $rows=$flights[(int)$x['id']]??[];if($rows)$x['board_vi_flights']=$rows;else unset($x['board_vi_flights']);
  $complete=ppqViBoardComplete($x);
  if($complete&&$pay==='Payé'&&$status!=='Effectué'){$x['board_vi_auto']=$status;$x['statut']='Effectué';}
  elseif(!$complete&&isset($x['board_vi_auto'])&&$status==='Effectué'){$x['statut']=$x['board_vi_auto'];unset($x['board_vi_auto']);}
  elseif($status!=='Effectué')unset($x['board_vi_auto']);
  unset($x);
 }
}
// Display a real completed flight even if no administrative slot had been scheduled.
function ppqViBoardPlanning($booking){
 $p=$booking['planning']??null;if(!ppqViBoardComplete($booking))return $p;
 $last=end($booking['board_vi_flights']);$time=substr($last['departure']?:$last['arrival'],0,5);$duration=0;
 if($last['departure']&&$last['arrival']){$seconds=strtotime($last['date'].' '.$last['arrival'])-strtotime($last['date'].' '.$last['departure']);$duration=max(0,(int)round($seconds/60));}
 return ['date'=>$last['date'],'time'=>$time,'duration'=>$duration,'pilot_id'=>$last['pilot_id'],'actual_departure'=>$last['departure'],'actual_arrival'=>$last['arrival'],'board_completed'=>true];
}
