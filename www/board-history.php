<?php
declare(strict_types=1);
// Historical data is accepted only from an authenticated club administrator.
// This file contains no member/flight data; the uploaded CSV stays in private state.
function ppqHistoryNorm(string $s): string {
 $s=strtr($s,['œ'=>'oe','Œ'=>'OE','æ'=>'ae','Æ'=>'AE','’'=>"'",'‑'=>'-','–'=>'-']);
 $s=strtr($s,array_combine(preg_split('//u','ÀÁÂÄÃÅàáâäãåÈÉÊËèéêëÌÍÎÏìíîïÒÓÔÖÕòóôöõÙÚÛÜùúûüÇçÑñŸÿ',-1,PREG_SPLIT_NO_EMPTY),str_split('AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNnYy')));
 $ascii=false;
 return strtoupper(trim(preg_replace('/\s+/u',' ',$ascii!==false?$ascii:$s)??$s));
}
function ppqHistoryNameMap(array $users): array {
 $map=[];foreach($users as $m){if(!empty($m['demo_stage_member'])||!empty($m['pack_pool_hidden'])||in_array(strtolower((string)($m['username']??'')),['admin','webmaster','traiteur'],true))continue;
 $first=trim((string)($m['prenom']??''));$last=trim((string)($m['nom']??''));if($first===''||$last==='')continue;
 foreach(array_unique([ppqHistoryNorm($last.' '.$first),ppqHistoryNorm($first.' '.$last)]) as $k)$map[$k][(int)$m['id']]=!empty($m['active'])&&empty($m['pending_approval']);}
 return $map;
}
function ppqHistoryAccount(array $map,string $name): int {
 if($name==='')return 0;$ids=$map[ppqHistoryNorm($name)]??[];if(count($ids)!==1)return 0;$id=(int)array_key_first($ids);return $ids[$id]?$id:0;
}
function ppqHistoryLink(array &$db): int {
 if(empty($db['givav_history']))return 0;$map=ppqHistoryNameMap($db['users']??[]);$linked=0;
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
 $r=['givav_key'=>$key,'givav_planche'=>(int)$v['planche_source'],'date'=>$day,'aircraft'=>$reg,'model'=>$v['type_machine'],'departure'=>$dep.':00','arrival'=>$arr.':00','type'=>$type,'launch'=>$launch,'tow_aircraft'=>$launch==='Remorqué'?$tow:'','hundredths'=>$launch==='Remorqué'&&$c!==''?(int)$c:'','passenger'=>'','vi_id'=>0,'pilot_id'=>0,'second_id'=>0,'operator_id'=>0,'givav_crew_source'=>$v['equipage_source'],'givav_launch_source'=>$v['lancement_source'],'givav_type_source'=>$v['type_vol'],'history_supervisor'=>$v['instructeur_superviseur_givav']??'','history_tow_supervisor'=>$v['superviseur_remorque_givav']??''];
 foreach(['pilot'=>'pilote_1','second'=>'pilote_2','operator'=>'operateur_lancement'] as $field=>$csvField){$r['history_'.$field.'_label']=$v[$csvField.'_givav'];$status=$field==='operator'?'operateur_correspondance':$csvField.'_correspondance';$r['history_'.$field.'_full']=$v[$status]==='Unique dans le trombinoscope'?$v[$csvField.'_nom_complet']:'';}
 // Passenger names are literal historic labels, not account claims or reservation links.
 if(in_array($type,['VI','VI perso','Vol cadeau'],true)){$r['passenger']=$v['passager_ou_precision'];if($type==='VI')$r['vi_id']=-2;$r['history_second_label']='';$r['history_second_full']='';}
 elseif(in_array($type,['Instruction','À deux'],true)&&$r['history_second_label']===''&&$v['passager_ou_precision']!=='')$r['history_second_label']=$v['passager_ou_precision'];
 $out[]=$r;
 }fclose($fh);if(!$out)bad('CSV vide.');return $out;
}
function ppqHistoryImport(array &$db,string $csv,int $uid,bool $preview):array {
 $rows=ppqHistoryCsv($csv);$work=$db['flight_board']??[];$seq=max((int)($db['flight_board_seq']??0),...array_merge([0],array_column($work,'id')));$map=ppqHistoryNameMap($db['users']??[]);$byKey=[];$byDay=[];$byOrigin=[];
 foreach($work as $i=>$r){if(!empty($r['demo']))continue;if(!empty($r['givav_key']))$byOrigin[$r['givav_key']]=$i;if(empty($r['departure']))continue;$key=($r['date']??'').'|'.($r['aircraft']??'');$byKey[$key.'|'.substr($r['departure'],0,5)][]=$i;$byDay[$key][]=$i;}
 $result=['total'=>count($rows),'added'=>0,'updated'=>0,'skipped'=>0,'conflicts'=>0,'unlinked'=>0,'linked'=>0,'types'=>[],'examples'=>[]];
 foreach($rows as $r){$key=$r['givav_key'];$type=$r['type'];$result['types'][$type]=($result['types'][$type]??0)+1;foreach(['pilot','second','operator'] as $role){$r[$role.'_id']=ppqHistoryAccount($map,$r['history_'.$role.'_full']);if($r[$role.'_id'])$result['linked']++;elseif($r['history_'.$role.'_label']!=='')$result['unlinked']++;}if($r['pilot_id']&&$r['pilot_id']===$r['second_id'])$r['second_id']=0;
 if(isset($byOrigin[$key])){$result['skipped']++;continue;}$exact=$byKey[$key]??[];$match=null;$conflict=false;
 if(count($exact)===1)$match=$exact[0];elseif(count($exact)>1)$conflict=true;else{ // A near OGN detection must be unambiguous and agree on arrival.
  $near=[];foreach($byDay[$r['date'].'|'.$r['aircraft']]??[] as $i){$old=$work[$i];if(abs(minutes($old['departure'])-minutes($r['departure']))<=2)$near[]=$i;}
  if(count($near)===1){$i=$near[0];$old=$work[$i];if(!empty($old['ogn_key'])&&empty($old['ogn_manual'])&&(empty($old['arrival'])||abs(minutes($old['arrival'])-minutes($r['arrival']))<=2))$match=$i;else $conflict=true;}elseif($near)$conflict=true;
 }
 if($match!==null&&!$conflict){$old=$work[$match];if(!empty($old['givav_key']))$conflict=true;if(!empty($old['arrival'])&&abs(minutes($old['arrival'])-minutes($r['arrival']))>2)$conflict=true;if(!empty($old['type'])&&$old['type']!=='non renseigné'&&$old['type']!==$r['type'])$conflict=true;foreach(['pilot','second','operator'] as $role)if(!empty($old[$role.'_id'])&&!empty($r[$role.'_id'])&&(int)$old[$role.'_id']!==$r[$role.'_id'])$conflict=true;}
 if($conflict){$result['conflicts']++;if(count($result['examples'])<12)$result['examples'][]=$key;continue;}
 $r['updated_at']=date('c');$r['updated_by']=$uid;$r['source']='Import GIVAV';$r['launch_manual']=true;
 if($match!==null){$old=$work[$match];foreach($r as $k=>$v){if(in_array($k,['date','aircraft','departure','id','updated_at','updated_by'],true))continue;if($k==='type'&&($old[$k]??'')==='non renseigné'){$old[$k]=$v;continue;}if(!isset($old[$k])||$old[$k]===''||$old[$k]===0||$old[$k]===null)$old[$k]=$v;}if($r['launch']!==''&&empty($work[$match]['launch_manual'])&&!empty($work[$match]['launch_inferred'])){$old['launch']=$r['launch'];$old['launch_inferred']=false;}$old['updated_at']=$r['updated_at'];$old['updated_by']=$uid;$work[$match]=$old;$byOrigin[$key]=$match;$result['updated']++;}
 else{$r['id']=++$seq;$work[]=$r;$i=array_key_last($work);$byOrigin[$key]=$i;$byKey[$key][]=$i;$byDay[$r['date'].'|'.$r['aircraft']][]=$i;$result['added']++;}}
 if(!$preview){$db['flight_board']=$work;$db['flight_board_seq']=$seq;$db['givav_history']=true;ppqHistoryLink($db);}return $result;
}
