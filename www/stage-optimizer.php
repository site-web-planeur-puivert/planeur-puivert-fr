<?php
if(!defined('PUIVERT_INTERNAL_API')){http_response_code(404);exit;}
// Stage planning: choices are alternatives, never additional registrations.
function spAge($m,$date){
 $b=$m['birth_date']??'';if(!is_string($b)||!dateok($b)||$b>$date)return null;
 return (new DateTimeImmutable($b))->diff(new DateTimeImmutable($date))->y;
}
function spLearner($m){return !array_intersect(['pilote_brevete','instructeur'],$m['roles']??[])&&boolval(array_intersect(['eleve','eleve_solo'],$m['roles']??[]));}
function spChoice($s,$m,$start,$end,$bed,$min=null){
 stageSlot($s,$start,$end,$bed,$min);
 $age=spAge($m,$start);if($age===null)bad('Date de naissance à renseigner dans Mon compte.');
 if($age<18&&spLearner($m)&&!in_array('eleve_solo',$m['roles']??[],true)){
  $n=count(stageDays($start,$end));
  if(!in_array($n,[4,8],true)||(!in_array('6',[date('N',strtotime($start)),date('N',strtotime($end))],true)))bad('Pour un mineur non lâché : 4 ou 8 jours, avec arrivée ou départ le samedi.');
 }
}
function spExtras($s,$m,$v,$min,$prior=null){
 $alt=$v['second']??null;if($alt!==null){
  if(!is_array($alt)||!is_string($alt['start']??null)||!is_string($alt['end']??null))bad('Second souhait invalide.');
  spChoice($s,$m,$alt['start'],$alt['end'],$v['lodging'],$min);
  if($alt['start']===$v['start']&&$alt['end']===$v['end'])bad('Le second souhait doit être différent du premier.');
  $alt=['start'=>$alt['start'],'end'=>$alt['end']];
 }
 $group=$v['room_group']??($prior['room_group']??'');if(!is_string($group)||!in_array($group,['','garcons','filles','individuel'],true))bad('Groupe de chambre invalide.');
 if($v['lodging']&&$group==='')bad('Indiquez le groupe de chambre souhaité.');
 $module=$v['training_module']??'';$goal=$v['training_goal']??'';
 if(!is_string($module)||!is_string($goal)||strlen($goal)>1000||!in_array($module,['','1','2','3'],true))bad('Objectif pédagogique invalide.');
 if(spLearner($m)&&($module===''||trim($goal)===''))bad('Renseignez le module et l’objectif du stage.');
 return ['second'=>$alt,'room_group'=>$group,'training_module'=>spLearner($m)?$module:'','training_goal'=>spLearner($m)?trim($goal):'','choice_mode'=>true];
}
function spWarnings($db,$m,$s){
 $out=[];if(($m['dues_club']??'')!=='yes')$out[]='Cotisation club à régulariser.';
 if(($m['dues_fed']??'')!=='yes')$out[]='Cotisation fédérale à régulariser.';
 $medical='';foreach($db['personal_docs'][$m['id']]??[] as $d)if(($d['type']??'')==='medical')$medical=max($medical,$d['valid_until']??'');
 if($medical<$s['end'])$out[]='Certificat médical non renseigné ou expirant avant la fin du stage : à régulariser.';
 if(array_intersect(['pilote_brevete','eleve_solo','instructeur'],$m['roles']??[])){
  $cut=date('Y-m-d',strtotime($s['end'].' -24 months'));$counts=['Treuil'=>0,'Remorqué'=>0];
  foreach($db['flight_board']??[] as $r)if((int)($r['pilot_id']??0)===(int)$m['id']&&empty($r['demo'])&&($r['date']??'')>=$cut&&($r['date']??'')<=date('Y-m-d')&&!empty($r['departure'])&&!empty($r['arrival'])&&in_array($r['type']??'',ppqPicTypes(),true)&&!in_array($r['aircraft']??'',['F-CHCB','F-GPPQ'],true)&&isset($counts[$r['launch']??'']))$counts[$r['launch']]++;
  foreach($counts as $mode=>$n)if($n<5)$out[]='Expérience récente '.$mode.' : '.$n.'/5 vols enregistrés sur 24 mois à la fin du stage. À vérifier avec un instructeur.';
 }
 return $out;
}
// No matching by given name. Age and the lodging group must be explicitly known.
function spClass($db,$m,$r){
 $a=spAge($m,$r['start']);$b=spAge($m,$r['end']);$g=$r['room_group']??'';
 if($a===null||$b===null||($a<18)!==($b<18))return 'unknown';
 if($a>30||$b>30||$g==='individuel')return 'single';
 if(!in_array($g,['garcons','filles'],true))return 'unknown';
 return ($a<18?'minor':'adult').'-'.$g;
}
function spOccupancy($db,$from=null,$to=null){
 $rooms=[];$member=[];$people=array_column($db['users'],null,'id');$linked=[];
 foreach($db['stage_requests']??[] as $r)if(!empty($r['stay_id']))$linked[$r['stay_id']]=$r;
 foreach($db['roomStays']??[] as $stay){
  $mid=(int)$stay['member_id'];$room=(int)$stay['room'];$r=$linked[$stay['id']]??$stay;$class=spClass($db,$people[$mid]??[],array_replace($r,['start'=>$stay['start'],'end'=>$stay['end']]));
  $start=$from?max($from,$stay['start']):$stay['start'];$end=$to?min($to,$stay['end']):$stay['end'];if($start>=$end)continue;foreach(stageDays($start,$end,false) as $day){$rooms[$room][$day][]=$class;$member[$mid][$day]=true;}
 }
 return [$rooms,$member];
}
function spRoomFits($db,$rooms,$member,$r,$class,$room){
 if($class==='unknown'||$room<2||$room>11)return false;
 foreach(stageDays($r['start'],stageNightEnd($r),false) as $d){
  if(!empty($member[$r['member_id']][$d]))return false;
  $in=$rooms[$room][$d]??[];
  if(count($in)>=roomCap($db,$room)||($in&&($class==='single'||array_diff($in,[$class]))))return false;
 }
 return true;
}
function spRoomGuard($db,$r,$m,$room,$old=null){
 $copy=$db;if($old)$copy['roomStays']=array_values(array_filter($copy['roomStays'],fn($x)=>$x['id']!==$old['id']));
 [$rooms,$member]=spOccupancy($copy,$r['start'],stageNightEnd($r));
 if(!spRoomFits($copy,$rooms,$member,$r,spClass($copy,$m,$r),$room))bad('Chambre incompatible sur au moins une nuit (âge, groupe, individuel, place ou séjour existant).',409);
}
function spRoles($r,$m){return array_values(array_intersect($r['stage_roles']??$m['roles']??[],$m['roles']??[],ccAllowed($m)));}
function spPriority($m,$r){
 $roles=spRoles($r,$m);if(in_array('instructeur',$roles,true))return 0;
 if(array_intersect(['treuilleur','remorqueur'],$roles))return 1;
 return (spAge($m,$r['start'])??99)<18?2:3;
}
function spChoices($r){
 $first=['start'=>$r['start'],'end'=>$r['end'],'wish'=>1];
 return [$first,...(!empty($r['second'])?[array_replace($r['second'],['wish'=>2])]:[])];
}
function spBase($db,$s){
 [$rooms,$member]=spOccupancy($db,$s['start'],(new DateTimeImmutable($s['end']))->modify('+1 day')->format('Y-m-d'));$days=[];$present=[];$people=array_column($db['users'],null,'id');
 foreach(stageReport($db,$s,[]) as $day){$d=$day['date'];$c=$day['confirmed'];$days[$d]=['cap'=>$c['capacity'],'student'=>$c['students'],'launch'=>$c['launch'],'total'=>$c['total'],'minors'=>0];foreach($day['confirmed_people']??[] as $p){$present[$p['id']][$d]=true;$age=spAge($people[$p['id']]??[],$d);if($age!==null&&$age<18)$days[$d]['minors']++;}}
 return ['rooms'=>$rooms,'nights'=>$member,'days'=>$days,'present'=>$present,'score'=>[0,0,0,0,0,0,0],'rows'=>[]];
}
function spPlace($db,$s,$state,$r,$m,$choice,$room){
 $v=array_replace($r,$choice);$class=spClass($db,$m,$v);$roles=spRoles($r,$m);$mid=$r['member_id'];
 if($v['start']<date('Y-m-d')||$v['start']<$s['start']||$v['end']>$s['end']||$v['start']>$v['end'])return null;
 if(!empty($v['lodging'])&&!spRoomFits($db,$state['rooms'],$state['nights'],$v,$class,$room))return null;
 if(empty($v['lodging'])&&$room!==null)return null;
 $instructor=in_array('instructeur',$roles,true);$launch=boolval(array_intersect(['treuilleur','remorqueur'],$roles));$student=!$instructor&&in_array('eleve',$roles,true)&&!in_array('eleve_solo',$roles,true)&&!in_array('pilote_brevete',$roles,true);
 $launchGain=0;foreach(stageDays($v['start'],$v['end']) as $d){
  if(!isset($state['days'][$d])||isset($state['present'][$mid][$d]))return null;
  $day=&$state['days'][$d];if($instructor)$day['cap']+=ccInstructorCapacity($db,$d,$mid);
  if($student&&$day['student']+1>$day['cap'])return null;
  if($student)$day['student']++;
  if($launch){if($day['launch']<3)$launchGain++;$day['launch']++;}
  if(!empty($s['max_participants'])&&$day['total']+1>$s['max_participants'])return null;
  if((spAge($m,$d)??99)<18){if(!empty($s['max_minors'])&&$day['minors']+1>$s['max_minors'])return null;$day['minors']++;}
  $day['total']++;$state['present'][$mid][$d]=true;unset($day);
 }
 $packing=0;if(!empty($v['lodging'])){
  foreach(stageDays($v['start'],stageNightEnd($v),false) as $d){
   $before=count($state['rooms'][$room][$d]??[]);$packing+=$before?2:-roomCap($db,$room);if(!$before){$prev=(new DateTimeImmutable($d))->modify('-1 day')->format('Y-m-d');$next=(new DateTimeImmutable($d))->modify('+1 day')->format('Y-m-d');if(in_array($class,$state['rooms'][$room][$prev]??[],true)||in_array($class,$state['rooms'][$room][$next]??[],true))$packing++;}
   $state['rooms'][$room][$d][]=$class;$state['nights'][$mid][$d]=true;
  }
 }
 // Lexicographic score: instructors, technical coverage up to 3/day, minors, adults,
 // then first wishes, occupied days, and compact rooms.
 if($instructor)$state['score'][0]++;
 else {if($launch)$state['score'][1]+=$launchGain;$state['score'][(spAge($m,$v['start'])??99)<18?2:3]++;}
 $state['score'][4]+=(int)($choice['wish']===1);$state['score'][5]+=count(stageDays($v['start'],$v['end']));$state['score'][6]+=$packing;
 $state['rows'][$r['id']]=['id'=>$r['id'],'wish'=>$choice['wish'],'room'=>$room,'start'=>$v['start'],'end'=>$v['end']];
 return $state;
}
function spPending($db,$s){$rows=[];foreach($db['stage_requests'] as $r)if($r['stage_id']===$s['id']&&$r['status']==='pending'&&empty($r['stay_id'])&&empty($r['extension']))$rows[]=$r;return $rows;}
function spSort($db,$rows){$people=array_column($db['users'],null,'id');usort($rows,fn($a,$b)=>spPriority($people[$a['member_id']]??[],$a)<=>spPriority($people[$b['member_id']]??[],$b)?:($a['id']<=>$b['id']));return $rows;}
function spSnapshot($db,$s){return hash('sha256',json_encode([$s,$db['stage_requests'],$db['roomStays'],$db['room_capacities']??[],array_map(fn($m)=>[$m['id'],$m['roles']??[],$m['birth_date']??'',$m['active']??false,$m['pending_approval']??false],$db['users']),spBase($db,$s)['days']]));}
function spEligible($m){return $m&&ccActive($m)&&empty($m['demo_stage_member']);}
function spPlan($db,$s){
 $rows=spSort($db,spPending($db,$s));if(count($rows)>200)bad('Plus de 200 demandes : traitez une partie manuellement avant optimisation.');$people=array_column($db['users'],null,'id');$states=[spBase($db,$s)];$width=count($rows)>60||count(stageDays($s['start'],$s['end']))>45?8:20;
 foreach($rows as $r){
  $m=$people[$r['member_id']]??null;$next=[];
  foreach($states as $state){
   $skip=$state;$skip['rows'][$r['id']]=['id'=>$r['id'],'wish'=>0,'room'=>null];$next[]=$skip;
   if(!spEligible($m))continue;
   foreach(spChoices($r) as $c){
    try{spChoice($s,$m,$c['start'],$c['end'],$r['lodging']);}catch(ApiError $e){continue;}
    foreach($r['lodging']?range(2,11):[null] as $room){
     $x=spPlace($db,$s,$state,$r,$m,$c,$room);if($x!==null)$next[]=$x;if(count($next)>$width*4){usort($next,fn($a,$b)=>$b['score']<=>$a['score']);$next=array_slice($next,0,$width);}
    }
   }
  }
  usort($next,fn($a,$b)=>$b['score']<=>$a['score']);$states=array_slice($next,0,$width);
 }
 $best=$states[0];foreach($rows as $r)if(!$best['rows'][$r['id']]['wish']){$m=$people[$r['member_id']]??[];$best['rows'][$r['id']]['reason']=!spEligible($m)?'Membre inactif':(spAge($m,$r['start'])===null?'Date de naissance manquante':(!empty($r['lodging'])&&spClass($db,$m,$r)==='unknown'?'Groupe de chambre ou changement d’âge à vérifier':'Capacité, autre inscription ou chambre non compatible'));}return ['rows'=>array_values($best['rows']),'score'=>$best['score'],'snapshot'=>spSnapshot($db,$s)];
}
function spApply(&$db,$s,$rows,$markWaiting=true){
 $pending=spSort($db,spPending($db,$s));$people=array_column($db['users'],null,'id');$input=[];
 foreach($rows as $x){if(!is_array($x)||!is_int($x['id']??null)||isset($input[$x['id']])||!is_int($x['wish']??null)||!in_array($x['wish'],[0,1,2],true)||(!is_null($x['room']??null)&&!is_int($x['room'])))bad('Proposition invalide.');$input[$x['id']]=$x;}
 if(count($input)!==count($pending))bad('Les demandes ont changé. Recalculez la proposition.',409);
 $state=spBase($db,$s);$planned=[];
 foreach($pending as $r){
  $x=$input[$r['id']]??null;if(!$x)bad('Demande manquante.');if(!$x['wish'])continue;
  $m=$people[$r['member_id']]??null;if(!spEligible($m))bad('Membre inactif.');
  $c=spChoices($r)[$x['wish']-1]??null;if(!$c)bad('Choix absent.');
  spChoice($s,$m,$c['start'],$c['end'],$r['lodging']);
  $state=spPlace($db,$s,$state,$r,$m,$c,$x['room']??null);if($state===null)bad('Proposition incompatible pour '.ccName($m).' (chambre, chevauchement ou capacité).',409);
  $planned[$r['id']]=[$c,$x['room']??null];
 }
 foreach($pending as $r){
  $i=idx($db['stage_requests'],$r['id']);$v=&$db['stage_requests'][$i];
  if(!isset($planned[$r['id']])){if($markWaiting)$v['waitlisted']=true;unset($v);continue;}
  [$c,$room]=$planned[$r['id']];$v['original_wishes']=spChoices($r);$v['chosen_wish']=$c['wish'];$v['start']=$c['start'];$v['end']=$c['end'];$v['second']=null;unset($v['waitlisted']);$v['status']='approved';
  if($v['lodging']){$id=nextid($db,'roomStays');$db['roomStays'][]=['id'=>$id,'room'=>$room,'member_id'=>$v['member_id'],'start'=>$v['start'],'end'=>stageNightEnd($v),'note'=>'Stage · '.$v['note']];$v['stay_id']=$id;}
  unset($v);
 }
 return ['ok'=>true,'approved'=>count($planned),'waiting'=>count($pending)-count($planned)];
}
function spCsv($db,$s,$csv){
 $f=fopen('php://temp','w+');fwrite($f,preg_replace('/^\xEF\xBB\xBF/','',$csv));rewind($f);$head=fgetcsv($f,0,';','"','');$required=['member_id','start','end','second_start','second_end','lodging','room_group','roles','meal_choice','training_module','training_goal','note'];
 if($head!==$required)bad('En-têtes CSV incorrectes : utilisez le modèle.');
 $out=[];$used=[];$line=1;
 while(($row=fgetcsv($f,0,';','"',''))!==false){$line++;if($row===[null])continue;if(count($row)!==count($head)||count($out)>=200)bad('CSV invalide, ligne '.$line);$v=array_combine($head,$row);$mid=ctype_digit($v['member_id'])?(int)$v['member_id']:0;$m=findrow($db['users'],$mid);
  if(!spEligible($m)||isset($used[$mid]))bad('Membre inconnu, inactif ou répété, ligne '.$line);$used[$mid]=true;
  foreach($db['stage_requests'] as $r)if($r['member_id']===$mid&&$r['stage_id']===$s['id']&&$r['status']!=='rejected')bad('Demande déjà présente, ligne '.$line);
  if(!in_array($v['lodging'],['0','1'],true)||!in_array($v['meal_choice'],['none','lunch','dinner','both'],true)||strlen($v['note'])>800)bad('Logement, repas ou note invalide, ligne '.$line);
  $bed=$v['lodging']==='1';$v['lodging']=$bed;$v['second']=$v['second_start']!==''||$v['second_end']!==''?['start'=>$v['second_start'],'end'=>$v['second_end']]:null;spChoice($s,$m,$v['start'],$v['end'],$bed,date('Y-m-d'));
  $roles=$v['roles']===''?spRoles([],$m):explode('|',$v['roles']);if(array_diff($roles,spRoles([],$m)))bad('Qualification non attribuée, ligne '.$line);
  $extra=spExtras($s,$m,$v,date('Y-m-d'));$out[]=$extra+['stage_id'=>$s['id'],'member_id'=>$mid,'start'=>$v['start'],'end'=>$v['end'],'lodging'=>$bed,'meals'=>$bed||$v['meal_choice']!=='none','stage_meal_choice'=>$bed?'both':$v['meal_choice'],'stage_roles'=>$roles,'note'=>$v['note'],'status'=>'pending','stay_id'=>null];
 }
 fclose($f);if(!$out)bad('CSV vide.');return $out;
}
function spAction(&$db,$a,$u,$admin){
 if(!$admin)bad('Droits insuffisants.',403);
 $s=findrow($db['stages'],num('stage_id'));if(!$s||!empty($s['club_day'])||!empty($s['demo_christmas'])||$s['end']<date('Y-m-d'))bad('Stage indisponible.');
 if($a==='stage_optimize')return spPlan($db,$s);
 if($a==='stage_optimize_apply'){
  if(!hash_equals(spSnapshot($db,$s),val('snapshot',64)))bad('Les données ont changé. Relancez le calcul.',409);
  $rows=json_decode(val('rows',150000),true);if(!is_array($rows)||!array_is_list($rows))bad('Proposition invalide.');return spApply($db,$s,$rows);
 }
 if($a==='stage_csv_preview'||$a==='stage_csv_import'){
  $csv=val('csv',250000);$rows=spCsv($db,$s,$csv);if($a==='stage_csv_preview')return ['rows'=>$rows,'snapshot'=>spSnapshot($db,$s)];
  if(!hash_equals(spSnapshot($db,$s),val('snapshot',64)))bad('Les données ont changé. Vérifiez le CSV à nouveau.',409);
  if(count($db['stage_requests'])+count($rows)>5000)bad('Limite de demandes atteinte.');
  foreach($rows as $r){$r['id']=nextid($db,'stage_requests');$db['stage_requests'][]=$r;}return ['ok'=>true,'count'=>count($rows)];
 }
 bad('Action inconnue.',404);
}
