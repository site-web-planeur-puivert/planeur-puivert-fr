<?php
declare(strict_types=1);
require_once __DIR__.'/plane-flights.php';
// Historical data is accepted only from an authenticated club administrator.
// This file contains no member/flight data; the uploaded CSV stays in private state.
function ppqHistoryNorm(string $s): string {
 $s=strtr($s,['œ'=>'oe','Œ'=>'OE','æ'=>'ae','Æ'=>'AE','’'=>"'",'‑'=>'-','–'=>'-']);
 $s=strtr($s,array_combine(preg_split('//u','ÀÁÂÄÃÅàáâäãåÈÉÊËèéêëÌÍÎÏìíîïÒÓÔÖÕòóôöõÙÚÛÜùúûüÇçÑñŸÿ',-1,PREG_SPLIT_NO_EMPTY),str_split('AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNnYy')));
 $ascii=false;
 return strtoupper(trim(preg_replace('/\s+/u',' ',$ascii!==false?$ascii:$s)??$s));
}
function ppqHistoryNameMap(array $users,bool $includeHistorical=false): array {
 $map=[];foreach($users as $m){if(!empty($m['demo_stage_member'])||!empty($m['pack_pool_hidden'])||in_array(strtolower((string)($m['username']??'')),['admin','webmaster','traiteur'],true))continue;
 $first=trim((string)($m['prenom']??''));$last=trim((string)($m['nom']??''));if($first===''||$last==='')continue;
 foreach(array_unique([ppqHistoryNorm($last.' '.$first),ppqHistoryNorm($first.' '.$last)]) as $k)$map[$k][(int)$m['id']]=(!empty($m['active'])&&empty($m['pending_approval']))||($includeHistorical&&!empty($m['history_profile']));}
 return $map;
}
function ppqHistoryAccount(array $map,string $name): int {
 if($name==='')return 0;$ids=$map[ppqHistoryNorm($name)]??[];if(count($ids)!==1)return 0;$id=(int)array_key_first($ids);return $ids[$id]?$id:0;
}
function ppqHistoryLink(array &$db): int {
 if(empty($db['givav_history'])||!empty($db['givav_history_link_paused']))return 0;$map=ppqHistoryNameMap($db['users']??[],true);$linked=0;
 foreach($db['flight_board']??[] as $i=>$r){if(empty($r['givav_key']))continue;foreach(['pilot','second','operator'] as $role){if(!empty($r[$role.'_id'])||!empty($r['history_manual_'.$role]))continue;$id=ppqHistoryAccount($map,(string)($r['history_'.$role.'_full']??''));if(!$id||($role==='second'&&$id===(int)($db['flight_board'][$i]['pilot_id']??0))||($role==='pilot'&&$id===(int)($db['flight_board'][$i]['second_id']??0)))continue;$db['flight_board'][$i][$role.'_id']=$id;$linked++;}}
 return $linked;
}
function ppqHistoryType(string $s): string {return match(ppqHistoryNorm($s)){
 'VOL EN SOLO','VOL SOLO','SOLO'=>'Solo','VOL D\'INSTRUCTION','INSTRUCTION'=>'Instruction','VOL A DEUX'=>'À deux','VI PERSO'=>'VI perso','VOL CADEAU'=>'Vol cadeau','VOL D\'ESSAIS','VOL D\'ESSAI'=>'Vol d’essai','VOL DECOUVERTE','VOL D\'INITIATION','VI CLUB','VI JEUNE','VI CA PLANE POUR ELLE (FEMININE)'=>'VI',default=>throw new ApiError('Type de vol GIVAV inconnu : '.$s,400)};}
function ppqHistoryCsv(string $csv): array {
 if(strlen($csv)>1500000||!preg_match('//u',$csv))bad('CSV UTF-8 invalide ou trop volumineux.');$csv=preg_replace('/^\xEF\xBB\xBF/','',$csv);$fh=fopen('php://temp','w+');fwrite($fh,$csv);rewind($fh);$head=fgetcsv($fh,0,';','"','');
 $required=['date','planche_source','immatriculation','type_machine','heure_decollage','heure_atterrissage','type_vol','pilote_1_givav','pilote_1_nom_complet','pilote_1_correspondance','pilote_2_givav','pilote_2_nom_complet','pilote_2_correspondance','passager_ou_precision','mode_lancement','remorqueur_immatriculation','operateur_lancement_givav','operateur_lancement_nom_complet','operateur_correspondance','centiemes_remorquage','equipage_source','lancement_source'];
 if(!is_array($head)||count($head)!==count(array_unique($head))||array_diff($required,$head))bad('En-têtes GIVAV incomplets.');$out=[];$seen=[];$n=1;
 while(($v=fgetcsv($fh,0,';','"',''))!==false){$n++;if($v===[null])continue;if(count($v)!==count($head)||count($out)>=3500)bad('CSV invalide à la ligne '.$n);$v=array_combine($head,$v);foreach($v as $k=>$x){if(strlen((string)$x)>1000||preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F]/',(string)$x))bad('Champ CSV invalide ligne '.$n);$v[$k]=trim((string)$x);}
 $day=$v['date'];$reg=strtoupper($v['immatriculation']);$dep=$v['heure_decollage'];$arr=$v['heure_atterrissage'];$time='/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/D';if(!dateok($day)||$day>date('Y-m-d')||!in_array($v['planche_source'],['10','12'],true)||!preg_match('/^[A-Z0-9][A-Z0-9 -]{0,19}$/D',$reg)||!preg_match($time,$dep)||!preg_match($time,$arr)||$arr<$dep)bad('Date, machine ou horaires invalides à la ligne '.$n);
 $key=$day.'|'.$reg.'|'.$dep;if(isset($seen[$key]))bad('Doublon dans le CSV à la ligne '.$n);$seen[$key]=true;
 $type=ppqHistoryType($v['type_vol']);$launch=$v['mode_lancement'];if(!in_array($launch,['','Treuil','Remorqué','Autonome'],true))bad('Mode de lancement invalide ligne '.$n);$tow=$v['remorqueur_immatriculation'];if($tow!==''&&!preg_match('/^[A-Z0-9][A-Z0-9 -]{0,19}$/D',$tow))bad('Remorqueur invalide ligne '.$n);$c=$v['centiemes_remorquage'];if($c!==''&&(!ctype_digit($c)||(int)$c>999))bad('Centièmes invalides ligne '.$n);
 $r=['givav_key'=>$key,'givav_planche'=>(int)$v['planche_source'],'date'=>$day,'aircraft'=>$reg,'model'=>$v['type_machine'],'departure'=>$dep.':00','arrival'=>$arr.':00','type'=>$type,'launch'=>$launch,'tow_aircraft'=>$launch==='Remorqué'?$tow:'','hundredths'=>$launch==='Remorqué'&&$c!==''?(int)$c:'','passenger'=>'','vi_id'=>0,'pilot_id'=>0,'second_id'=>0,'operator_id'=>0,'givav_crew_source'=>$v['equipage_source'],'givav_launch_source'=>$v['lancement_source'],'givav_type_source'=>$v['type_vol'],'history_supervisor'=>($v['instructeur_superviseur_nom_complet']??'')?:($v['instructeur_superviseur_givav']??''),'history_tow_supervisor'=>($v['superviseur_remorque_nom_complet']??'')?:($v['superviseur_remorque_givav']??'')];
 foreach(['pilot'=>'pilote_1','second'=>'pilote_2','operator'=>'operateur_lancement'] as $field=>$csvField){$r['history_'.$field.'_label']=$v[$csvField.'_givav'];$status=$field==='operator'?'operateur_correspondance':$csvField.'_correspondance';$r['history_'.$field.'_full']=in_array($v[$status],['Unique dans le trombinoscope','Confirmé manuellement (Google Sheets)','Déduit du remorqueur confirmé et du vol d’instruction'],true)?$v[$csvField.'_nom_complet']:'';}
 // Passenger names are literal historic labels, not account claims or reservation links.
 if(in_array($type,['VI','VI perso','Vol cadeau'],true)){$r['passenger']=$v['passager_ou_precision'];if($type==='VI')$r['vi_id']=-2;$r['history_second_label']='';$r['history_second_full']='';}
 elseif(in_array($type,['Instruction','À deux'],true)&&$r['history_second_label']===''&&$v['passager_ou_precision']!=='')$r['history_second_label']=$v['passager_ou_precision'];
 $out[]=$r;
 }fclose($fh);if(!$out)bad('CSV vide.');return $out;
}
// Same flight: departures within two minutes, or an overlap of more than half of the shorter flight.
function ppqHistoryOverlap(array $a,array $b): bool {
 $as=minutes($a['departure']);$bs=minutes($b['departure']);if(abs($as-$bs)<=2)return true;if(empty($a['arrival'])||empty($b['arrival']))return false;
 $ae=minutes($a['arrival']);$be=minutes($b['arrival']);$common=min($ae,$be)-max($as,$bs);
 return $common>0&&2*$common>min($ae-$as,$be-$bs);
}
// Reconciliation uses source identity or a unique date/aircraft/time match. No name-only match.
function ppqHistoryImport(array &$db,string $csv,int $uid,bool $preview):array {
 $rows=ppqHistoryCsv($csv);$work=$db['flight_board']??[];$seq=max((int)($db['flight_board_seq']??0),...array_merge([0],array_column($work,'id')));$map=ppqHistoryNameMap($db['users']??[],true);$byKey=[];$byDay=[];$byOrigin=[];$sourceByDay=[];
 foreach($rows as $r)$sourceByDay[$r['date'].'|'.$r['aircraft']][]=$r;
 foreach($work as $i=>$r){if(!empty($r['demo']))continue;if(!empty($r['givav_key']))$byOrigin[$r['givav_key']][]=$i;if(empty($r['departure']))continue;$key=($r['date']??'').'|'.($r['aircraft']??'');$byKey[$key.'|'.substr($r['departure'],0,5)][]=$i;$byDay[$key][]=$i;}
 $result=['total'=>count($rows),'added'=>0,'updated'=>0,'skipped'=>0,'conflicts'=>0,'resolved'=>0,'replaced'=>0,'unlinked'=>0,'linked'=>0,'types'=>[],'examples'=>[],'unlinked_people'=>0];$unlinkedPeople=[];
 foreach($rows as $r){$key=$r['givav_key'];$dayKey=$r['date'].'|'.$r['aircraft'];$type=$r['type'];$result['types'][$type]=($result['types'][$type]??0)+1;
  foreach(['pilot','second','operator'] as $role)$r[$role.'_id']=ppqHistoryAccount($map,$r['history_'.$role.'_full']);if($r['pilot_id']&&$r['pilot_id']===$r['second_id'])$r['second_id']=0;
  $match=null;$reason='';$candidates=[];$origin=$byOrigin[$key]??[];$exact=array_values(array_filter($byDay[$dayKey]??[],fn($i)=>substr($work[$i]['departure']??'',0,5)===substr($r['departure'],0,5)));
  if(count($origin)===1)$match=$origin[0];elseif(count($origin)>1){$reason='Plusieurs vols portent déjà le même identifiant GIVAV';$candidates=$origin;}
  elseif(count($exact)===1){$i=$exact[0];$old=$work[$i];$candidates=$exact;
   if(!empty($old['givav_key']))$reason='Le vol à la même heure est déjà associé à un autre vol GIVAV';
   else { // Exact departure and registration: authority is GIVAV unless another plausible flight contradicts identity.
    $other=[];foreach($byDay[$dayKey]??[] as $j){if($j===$i||!empty($work[$j]['givav_key']))continue;$o=$work[$j];if(abs(minutes($o['departure'])-minutes($r['departure']))<=5&&!empty($o['arrival'])&&abs(minutes($o['arrival'])-minutes($r['arrival']))<=2)$other[]=$j;}
    if($other&&!empty($old['arrival'])&&abs(minutes($old['arrival'])-minutes($r['arrival']))>5){$reason='Un autre vol proche correspond mieux à l’arrivée';$candidates=array_merge($exact,$other);}else $match=$i;
   }
  }elseif(count($exact)>1){$reason='Plusieurs vols à la même minute';$candidates=$exact;}
  else{
   $near=[];$possible=[];foreach($byDay[$dayKey]??[] as $i){$old=$work[$i];if(abs(minutes($old['departure'])-minutes($r['departure']))>5)continue;$near[]=$i;if(!empty($old['givav_key']))continue;$ds=abs(minutes($old['departure'])-minutes($r['departure']));$da=empty($old['arrival'])?null:abs(minutes($old['arrival'])-minutes($r['arrival']));if(($da===null&&$ds<=2)||($da!==null&&$da<=5))$possible[]=$i;}
   if(count($possible)===1){$i=$possible[0];$old=$work[$i];$others=0;foreach($sourceByDay[$dayKey] as $q){if($q['givav_key']===$key||isset($byOrigin[$q['givav_key']]))continue;if(abs(minutes($old['departure'])-minutes($q['departure']))<=5&&(empty($old['arrival'])||abs(minutes($old['arrival'])-minutes($q['arrival']))<=5))$others++;}
    if($others===0)$match=$i;else{$reason='Le même vol du site correspond à plusieurs lignes GIVAV';$candidates=$near;}
   }elseif($near){$reason=count($possible)>1?'Plusieurs vols proches possibles':'Horaires trop différents ou vol proche déjà rattaché';$candidates=$near;}
  }
  if($reason!==''){ // GIVAV is authoritative: complete the closest free flight, otherwise add the GIVAV flight. The sweep below removes leftovers.
   $free=$origin?:array_values(array_filter($candidates,fn($i)=>empty($work[$i]['givav_key'])));
   $gap=fn($i)=>abs(minutes($work[$i]['departure'])-minutes($r['departure']))+(empty($work[$i]['arrival'])?0:abs(minutes($work[$i]['arrival'])-minutes($r['arrival'])));
   usort($free,fn($x,$y)=>$gap($x)<=>$gap($y)?:$x<=>$y);$match=$free[0]??null;$result['resolved']++;
  }
  $r['source']='Import GIVAV';$r['launch_manual']=true;$r['launch_inferred']=false;
  if($match!==null){
   $before=$work[$match];$old=$before;
   // GIVAV wins for verified times, type and nonempty recorded data, regardless of earlier OGN inference.
   foreach(['givav_key','givav_planche','givav_crew_source','givav_launch_source','givav_type_source','history_supervisor','history_tow_supervisor','model','departure','arrival','type'] as $k)$old[$k]=$r[$k];
   foreach(['pilot','second','operator'] as $role){
    $label=$r['history_'.$role.'_label'];$full=$r['history_'.$role.'_full'];$id=$r[$role.'_id'];$old['history_'.$role.'_label']=$label;$old['history_'.$role.'_full']=$full;
    if($id){$old[$role.'_id']=$id;unset($old['history_manual_'.$role]);}
    elseif($full!==''){ // A known full name without an approved unique account remains historical, not attached to an unrelated account.
     if(empty($old['history_manual_'.$role]))$old[$role.'_id']=0;
    }elseif($label!==''){ // Preserve deliberate prior manual assignment only; never auto-attach an ambiguous name.
     if(empty($old['history_manual_'.$role])&&empty($before['ogn_manual']))$old[$role.'_id']=0;
    }elseif($role==='second'&&!in_array($type,['Instruction','À deux'],true))$old[$role.'_id']=0;
    elseif($role==='operator'&&$r['launch']==='Autonome')$old[$role.'_id']=0;
   }
   if(!empty($old['pilot_id'])&&($old['pilot_id']===$old['second_id']))$old['second_id']=0;
   if(in_array($type,['VI','VI perso','Vol cadeau'],true)){
    if($r['passenger']!==''){if($type==='VI'&&((int)($old['vi_id']??0)<=0||ppqHistoryNorm((string)($old['passenger']??''))!==ppqHistoryNorm($r['passenger'])))$old['vi_id']=-2;$old['passenger']=$r['passenger'];}
    if($type!=='VI')$old['vi_id']=0;elseif(empty($old['vi_id']))$old['vi_id']=-2;
   }else{$old['vi_id']=0;if(!in_array($type,['Instruction','À deux'],true))$old['passenger']='';}
   // GIVAV has no aeroplane flight types: keep those chosen on the site.
   if(ppqIsPlane($old['aircraft']??'')&&in_array($before['type']??'',ppqPlaneTypes(),true)){$old['type']=$before['type'];$old['passenger']=$before['passenger']??'';}
   if($r['launch']!==''){$old['launch']=$r['launch'];$old['launch_manual']=true;$old['launch_inferred']=false;if($r['launch']!=='Remorqué'){$old['tow_aircraft']='';$old['hundredths']='';}else{if($r['tow_aircraft']!=='')$old['tow_aircraft']=$r['tow_aircraft'];if($r['hundredths']!=='')$old['hundredths']=$r['hundredths'];}}
   $old['source']='Import GIVAV';$old['ogn_manual']=true;
   // Avoid changing a row's audit metadata on a replay which makes no actual changes.
   if($old===$before){$result['skipped']++;}else{$old['updated_at']=date('c');$old['updated_by']=$uid;$work[$match]=$old;$result['updated']++;}
   $byOrigin[$key]=[$match];$actual=$old;
  }else{$r['id']=++$seq;$r['updated_at']=date('c');$r['updated_by']=$uid;$r['ogn_manual']=true;$work[]=$r;$i=array_key_last($work);$byOrigin[$key]=[$i];$byKey[$key][]=$i;$byDay[$dayKey][]=$i;$result['added']++;$actual=$r;}
  foreach(['pilot','second','operator'] as $role){if(!empty($actual[$role.'_id']))$result['linked']++;elseif($r['history_'.$role.'_label']!==''){$result['unlinked']++;$unlinkedPeople[ppqHistoryNorm($r['history_'.$role.'_full']?:$r['history_'.$role.'_label'])]=true;}}
 }
 $result['unlinked_people']=count($unlinkedPeople);
 // One aircraft cannot fly twice at once: a site flight overlapping a GIVAV flight is a duplicate. It is archived, not lost.
 $sourceKeys=array_flip(array_column($rows,'givav_key'));$kept=[];$replaced=[];$owner=[];
 foreach($work as $i=>$o){
  $k=(string)($o['givav_key']??'');$duplicate=$k!==''&&isset($sourceKeys[$k])&&isset($owner[$k]);if($k!=='')$owner[$k]=true;
  if($k===''&&empty($o['demo'])&&!empty($o['departure']))foreach($sourceByDay[($o['date']??'').'|'.($o['aircraft']??'')]??[] as $q)if(ppqHistoryOverlap($o,$q)){$duplicate=true;break;}
  if($duplicate)$replaced[]=$o;else $kept[]=$o;
 }
 $result['replaced']=count($replaced);foreach($replaced as $o)$result['examples'][]=['date'=>$o['date'],'aircraft'=>$o['aircraft'],'departure'=>$o['departure'],'arrival'=>$o['arrival']??'','reason'=>'Doublon du site, remplacé par GIVAV','candidates'=>[]];
 if(!$preview){
  foreach($replaced as $o){$o['replaced_at']=date('c');$db['givav_replaced'][]=$o;if(!empty($o['ogn_key']))$db['board_ogn_deleted'][$o['ogn_key']]=true;}
  $db['flight_board']=$kept;$db['flight_board_seq']=$seq;$db['givav_history']=true;$db['givav_history_link_paused']=false;ppqHistoryLink($db);}return $result;
}
