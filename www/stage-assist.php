<?php
if(!defined('PUIVERT_INTERNAL_API')){http_response_code(404);exit;}
// Stage assistant: prepares decisions and explains them. Nothing is validated and no mail leaves without a click.
const SA_DECLARE_FROM=7; // Mineurs hébergés simultanément : seuil des séjours à déclarer (CASF R227-1).
function saMinor($m,$s){return stageAcmAge($m,$s)==='minor';}
function saContact($db,$sid,$mid){return $db['stage_minor_info'][$sid][$mid]??null;}
function saContactClean($v){
 if(!is_array($v))bad('Renseignez le responsable légal.');
 $out=[];foreach(['guardian'=>[160,'le nom du responsable légal'],'phone'=>[30,'le téléphone du responsable légal'],'email'=>[190,'l’e-mail du responsable légal'],'travel'=>[400,null],'pickup'=>[300,null]] as $k=>[$max,$need]){
  $x=$v[$k]??'';if(!is_string($x)||strlen($x)>$max)bad('Coordonnées du responsable légal invalides.');
  $x=trim(preg_replace('/[\x00-\x1F\x7F]+/u',' ',$x)??'');if($need&&$x==='')bad('Renseignez '.$need.'.');$out[$k]=$x;
 }
 if(!filter_var($out['email'],FILTER_VALIDATE_EMAIL))bad('E-mail du responsable légal invalide.');
 if(strlen(preg_replace('/\D/','',$out['phone']))<9)bad('Téléphone du responsable légal invalide.');
 return $out;
}
function saContactSave(&$db,$s,$mid,$v){$db['stage_minor_info'][$s['id']][$mid]=saContactClean($v)+['updated_at'=>date(DATE_ATOM)];}
// Called with every request: contacts live no longer than the paper-file checks.
function saPrune(&$db){
 foreach(['stage_minor_info','stage_reminders'] as $key)foreach($db[$key]??[] as $sid=>$rows){
  $s=findrow($db['stages']??[],(int)$sid);if(!$s||$s['end']<date('Y-m-d',strtotime('-30 days'))){unset($db[$key][$sid]);continue;}
  foreach($rows as $mid=>$_)if(!findrow($db['users']??[],(int)$mid)||!stageAcmParticipant($db,$s,(int)$mid))unset($db[$key][$sid][$mid]);
 }
 foreach($db['stage_calls']??[] as $sid=>$_)if(!findrow($db['stages']??[],(int)$sid))unset($db['stage_calls'][$sid]);
}
function saAutoClose(&$db){if(empty($db['stages']))return;foreach($db['stages'] as &$s)if(!empty($s['open'])&&!empty($s['close_on'])&&$s['close_on']<date('Y-m-d')){$s['open']=false;unset($s['close_on']);}unset($s);}
function saMissing($d){$out=[];foreach(['parental'=>'autorisation parentale signée','vaccinations'=>'justificatif de vaccination','sanitary'=>'fiche sanitaire'] as $k=>$t)if(empty($d[$k]))$out[]=$t;return $out;}
// Per night: minors sleeping on site (validated, then with pending) and designated adults sleeping there.
function saNights($db,$s){
 $people=array_column($db['users'],null,'id');$out=[];$refs=$s['referents']??[];
 foreach(stageDays($s['start'],$s['end']) as $d)$out[$d]=['minors'=>[],'forecast'=>[],'referents'=>[]];
 foreach($db['roomStays']??[] as $x){
  $mid=(int)$x['member_id'];$m=$people[$mid]??null;if(!$m||empty($m['active']))continue;
  foreach($out as $d=>&$n){if($d<$x['start']||$d>=$x['end'])continue;$age=spAge($m,$d);if($age!==null&&$age<18){$n['minors'][$mid]=true;$n['forecast'][$mid]=true;}elseif(in_array($mid,$refs,true))$n['referents'][$mid]=true;}unset($n);
 }
 foreach($db['stage_requests']??[] as $r){
  if($r['stage_id']!==$s['id']||stageStatus($db,$r)!=='pending'||empty($r['lodging']))continue;$m=$people[$r['member_id']]??null;if(!$m||empty($m['active']))continue;
  foreach($out as $d=>&$n)if($r['start']<=$d&&$d<stageNightEnd($r)){$age=spAge($m,$d);if($age!==null&&$age<18)$n['forecast'][(int)$r['member_id']]=true;}unset($n);
 }
 return $out;
}
function saReferentsNeeded($minors){return $minors<=0?0:($minors>=SA_DECLARE_FROM?2:1);}
// Days still short of an instructor or a launch crew, from validated registrations only.
function saNeeds($db,$s,$report=null){
 $out=[];foreach($report??stageReport($db,$s,[]) as $day){
  if($day['date']<date('Y-m-d'))continue;$c=$day['confirmed'];$need=[];
  if($c['launch']<1)$need[]='launch';if($c['instructors']<1||$c['students']>$c['capacity'])$need[]='instructor';
  if($need)$out[]=['date'=>$day['date'],'needs'=>$need];
 }return $out;
}
// Say which limit is hit, day by day, instead of a generic refusal.
function saWaitReason($s,$state,$m,$r,$default){
 if(!spEligible($m)||spAge($m,$r['start'])===null)return $default;$roles=spRoles($r,$m);$student=in_array('eleve',$roles,true)&&!array_intersect(['instructeur','eleve_solo','pilote_brevete'],$roles);$minor=spAge($m,$r['start'])<18;$why=[];
 foreach(stageDays($r['start'],$r['end']) as $d){$v=$state['days'][$d]??null;if(!$v)continue;
  if(!empty($s['max_participants'])&&$v['total']>=$s['max_participants'])$why['Nombre maximum de participants atteint'][]=$d;
  if($minor&&!empty($s['max_minors'])&&$v['minors']>=$s['max_minors'])$why['Nombre maximum de mineurs atteint'][]=$d;
  if($student&&$v['student']>=$v['cap'])$why['Pas assez d’instructeurs'][]=$d;
 }
 $out=[];foreach($why as $t=>$l)$out[]=$t.' : '.implode(', ',array_map(fn($d)=>date('d/m',strtotime($d)),$l));return $out?implode(' · ',$out):$default;
}
function saTriage($db,$s,$nights){
 $plan=spPlan($db,$s);$people=array_column($db['users'],null,'id');$byId=array_column($plan['rows'],null,'id');$state=spBase($db,$s);$out=[];
 foreach(spSort($db,spPending($db,$s)) as $r){
  $p=$byId[$r['id']];$m=$people[$r['member_id']]??[];$why=[];$minor=$m&&saMinor($m,$s);
  $row=['id'=>$r['id'],'member_id'=>$r['member_id'],'minor'=>$minor,'wish'=>$p['wish'],'room'=>$p['room'],'start'=>$p['start']??$r['start'],'end'=>$p['end']??$r['end'],'freed'=>!empty($r['waitlisted'])&&$p['wish']>0];
  if(!$p['wish']){$out[]=$row+['state'=>'wait','reasons'=>[saWaitReason($s,$state,$m,$r,$p['reason']??'Pas de place compatible pour le moment')]];continue;}
  if(trim($r['note']??'')!=='')$why[]='Remarque à lire : « '.trim($r['note']).' »';
  if($minor){
   if(!saContact($db,$s['id'],$r['member_id']))$why[]='Responsable légal non renseigné';
   if(!empty($r['lodging'])){$bare=0;foreach(stageDays($row['start'],stageNightEnd(array_replace($r,['end'=>$row['end']])),false) as $d){$n=$nights[$d]??null;if($n&&count($n['referents'])<saReferentsNeeded(count($n['minors']+[(int)$r['member_id']=>true])))$bare++;}if($bare)$why[]=$bare.' nuit(s) sans assez d’adultes référents sur place';}
  }
  if(!$why){
   // Replay without the requests left to a human, so that a ready row never relies on one of them.
   $c=spChoices($r)[$p['wish']-1];$next=spPlace($db,$s,$state,$r,$m,$c,$p['room']);
   if($next===null)$why[]='Dépend d’une autre demande à valider d’abord (encadrement ou places)';else{$state=$next;if($minor&&!empty($r['lodging']))foreach(stageDays($row['start'],stageNightEnd(array_replace($r,['end'=>$row['end']])),false) as $d)if(isset($nights[$d]))$nights[$d]['minors'][(int)$r['member_id']]=true;}
  }
  $out[]=$row+['state'=>$why?'check':'ready','reasons'=>$why];
 }
 return [$out,$plan['snapshot']];
}
function saDossiers($db,$s){
 $out=[];$seen=[];foreach($db['stage_requests']??[] as $r){$mid=(int)$r['member_id'];if($r['stage_id']!==$s['id']||isset($seen[$mid])||stageStatus($db,$r)!=='approved')continue;$seen[$mid]=true;
  $m=findrow($db['users'],$mid);if(!$m||!spEligible($m)||!saMinor($m,$s))continue;$missing=saMissing(stageAcmDossier($db,$s,$m));$contact=saContact($db,$s['id'],$mid);
  if($missing||!$contact)$out[]=['member_id'=>$mid,'missing'=>$missing,'contact'=>(bool)$contact,'reminded'=>$db['stage_reminders'][$s['id']][$mid]['at']??null];
 }return $out;
}
function saCallTargets($db,$s,$needs){
 $want=array_unique(array_merge(...(array_column($needs,'needs')?:[[]])));$roles=[];if(in_array('instructor',$want,true))$roles[]='instructeur';if(in_array('launch',$want,true))array_push($roles,'treuilleur','remorqueur');
 $busy=[];foreach($db['stage_requests']??[] as $r)if($r['stage_id']===$s['id']&&$r['status']!=='rejected')$busy[$r['member_id']]=true;
 $out=[];foreach($db['users'] as $m)if(array_intersect($roles,$m['roles']??[])&&!isset($busy[$m['id']])&&stageMailEligible($m)&&ppqMailPreferenceEnabled($m,'stage_open'))$out[]=(int)$m['id'];return $out;
}
function saAssist($db,$s){
 $nights=saNights($db,$s);[$rows,$snapshot]=saTriage($db,$s,$nights);$today=date('Y-m-d');$bare=[];$peak=0;
 foreach($nights as $d=>$n){$peak=max($peak,count($n['forecast']));if($d>=$today&&count($n['forecast'])&&count($n['referents'])<saReferentsNeeded(count($n['forecast'])))$bare[]=['date'=>$d,'minors'=>count($n['forecast']),'referents'=>count($n['referents']),'needed'=>saReferentsNeeded(count($n['forecast']))];}
 $needs=saNeeds($db,$s);
 return ['rows'=>$rows,'snapshot'=>$snapshot,'dossiers'=>saDossiers($db,$s),'needs'=>$needs,'call_targets'=>count(saCallTargets($db,$s,$needs)),'called_at'=>$db['stage_calls'][$s['id']]['at']??null,'nights'=>$bare,'peak_minors'=>$peak,'declare_from'=>SA_DECLARE_FROM,'declared'=>!empty($s['acm_declared']),'days_left'=>(int)(new DateTimeImmutable($today))->diff(new DateTimeImmutable($s['start']))->format('%r%a')];
}
// Anonymous availability shown in the registration form.
function saDays($db,$s,$u){
 $base=spBase($db,$s);$lits=0;foreach(range(2,11) as $room)$lits+=roomCap($db,$room);$out=[];$roles=$u['roles']??[];
 foreach($base['days'] as $d=>$v){
  if($d<date('Y-m-d'))continue;$used=0;foreach($base['rooms'] as $room)$used+=count($room[$d]??[]);
  $out[]=['date'=>$d,'beds'=>max(0,$lits-$used),'students'=>max(0,$v['cap']-$v['student']),'full'=>!empty($s['max_participants'])&&$v['total']>=$s['max_participants'],'minors_full'=>!empty($s['max_minors'])&&$v['minors']>=$s['max_minors'],
  'need'=>(in_array('instructeur',$roles,true)&&($v['cap']<1||$v['student']>$v['cap']))||(array_intersect(['treuilleur','remorqueur'],$roles)&&$v['launch']<1)];
 }return $out;
}
function saSettings(&$db,$s){
 $n=[];foreach(['max_participants','max_minors'] as $k){$v=val($k,3,false);if($v!==''&&(!ctype_digit($v)||(int)$v>200))bad('Capacité invalide.');$n[$k]=(int)$v;}
 $close=val('close_on',10,false);if($close!==''&&(!dateok($close)||$close<date('Y-m-d')||$close>$s['end']))bad('La clôture doit être comprise entre aujourd’hui et la fin du stage.');
 $refs=json_decode(val('referents',2000),true);if(!is_array($refs)||!array_is_list($refs)||count($refs)>30)bad('Référents invalides.');
 foreach($refs as $id){$m=is_int($id)?findrow($db['users'],$id):null;if(!$m||!spEligible($m))bad('Référent introuvable ou inactif.');$age=spAge($m,$s['start']);if($age===null)bad(ccName($m).' : date de naissance à renseigner avant de le désigner référent.');if($age<18)bad(ccName($m).' est mineur et ne peut pas être référent.');}
 $declared=val('acm_declared',1);if(!in_array($declared,['0','1'],true))bad('Choix invalide.');
 $i=idx($db['stages'],$s['id']);$db['stages'][$i]=array_replace($db['stages'][$i],$n,['referents'=>array_values(array_unique($refs)),'acm_declared'=>$declared==='1']);
 if($close==='')unset($db['stages'][$i]['close_on']);else $db['stages'][$i]['close_on']=$close;return ['ok'=>true];
}
function saAction(&$db,$a,$u,$admin){
 $s=findrow($db['stages'],num('stage_id'));if(!$s||!empty($s['club_day'])||!empty($s['demo_christmas'])||$s['end']<date('Y-m-d'))bad('Stage indisponible.');
 if($a==='stage_days'){if(!$admin&&(($u['access_stages']??true)===false||empty($s['open'])))bad('Stage indisponible.',403);return ['days'=>saDays($db,$s,$u)];}
 if($a==='stage_minor_save'){
  $mid=$admin&&isset($_POST['member_id'])?num('member_id'):(int)$u['id'];$m=findrow($db['users'],$mid);
  if(!$m||!saMinor($m,$s)||!stageAcmParticipant($db,$s,$mid))bad('Inscription de mineur introuvable.',404);
  saContactSave($db,$s,$mid,json_decode(val('guardian',3000),true));return ['ok'=>true];
 }
 if(!$admin)bad('Droits insuffisants.',403);
 if($a==='stage_assist')return saAssist($db,$s);
 if($a==='stage_settings')return saSettings($db,$s);
 if($a==='stage_assist_approve'){
  [$rows,$snapshot]=saTriage($db,$s,saNights($db,$s));if(!hash_equals($snapshot,val('snapshot',64)))bad('Les données ont changé. La liste vient d’être recalculée, vérifiez-la.',409);
  $ids=json_decode(val('ids',5000),true);if(!is_array($ids)||!array_is_list($ids)||!$ids)bad('Sélectionnez au moins une demande.');
  $ready=[];foreach($rows as $r)if($r['state']==='ready')$ready[$r['id']]=true;foreach($ids as $id)if(!is_int($id)||!isset($ready[$id]))bad('Une demande sélectionnée doit être vérifiée une par une.',409);
  $result=spApply($db,$s,array_map(fn($r)=>in_array($r['id'],$ids,true)?['id'=>$r['id'],'wish'=>$r['wish'],'room'=>$r['room']]:['id'=>$r['id'],'wish'=>0,'room'=>null],$rows),false);return $result;
 }
 if($a==='stage_remind'){
  $rows=saDossiers($db,$s);$n=0;foreach($rows as $d){$old=$db['stage_reminders'][$s['id']][$d['member_id']]??[];$db['stage_reminders'][$s['id']][$d['member_id']]=['at'=>date(DATE_ATOM),'n'=>($old['n']??0)+1];$n++;}
  if(!$n)bad('Tous les dossiers sont complets.');return ['ok'=>true,'count'=>$n];
 }
 if($a==='stage_call'){
  $needs=saNeeds($db,$s);if(!$needs)bad('Aucun jour à renforcer.');if(!saCallTargets($db,$s,$needs))bad('Tous les membres qualifiés sont déjà inscrits ou ne reçoivent pas ces mails.');
  $db['stage_calls'][$s['id']]=['at'=>date(DATE_ATOM),'n'=>($db['stage_calls'][$s['id']]['n']??0)+1];return ['ok'=>true];
 }
 bad('Action inconnue.',404);
}

// Où cette personne peut-elle dormir sur tout son séjour ? Lecture seule, mêmes règles que stage_assign et room_save.
function saRoomOptions($db,$u,$admin){
 $stages=$admin||moduleRight($u,'access_manage_stages');$plan=$admin||moduleRight($u,'access_rooms');$r=null;$old=null;
 if(isset($_POST['request_id'])){
  if(!$stages)bad('Droits insuffisants.',403);
  $r=findrow($db['stage_requests']??[],num('request_id'));if(!$r||empty($r['lodging'])||$r['status']==='rejected')bad('Séjour introuvable.',404);$old=stageStay($db,$r);
  $stay=['member_id'=>(int)$r['member_id'],'start'=>$r['start'],'end'=>stageNightEnd($r)];
 }else{
  if(!$plan)bad('Droits insuffisants.',403);
  $old=findrow($db['roomStays'],num('stay_id'));if(!$old)bad('Séjour introuvable.',404);
  foreach($db['stage_requests']??[] as $x)if((int)($x['stay_id']??0)===(int)$old['id'])$r=$x;
  $stay=['member_id'=>(int)$old['member_id'],'start'=>$old['start'],'end'=>$old['end']];
  if($r)$r=array_replace($r,$stay,['night_end_inclusive'=>false]);
 }
 $m=findrow($db['users'],$stay['member_id']);if(!$m)bad('Membre introuvable.',404);
 $grouped=$r&&(!empty($r['choice_mode'])||!empty($r['room_group']));$reserved=[];
 if(!$grouped)foreach($db['stage_requests']??[] as $x){if(empty($x['choice_mode'])&&empty($x['room_group']))continue;$y=stageStay($db,$x);if($y&&(!$old||$y['id']!==$old['id'])&&$y['start']<$stay['end']&&$stay['start']<$y['end'])$reserved[(int)$y['room']]=true;}
 $twice=false;foreach($db['roomStays'] as $x)if((!$old||$x['id']!==$old['id'])&&(int)$x['member_id']===$stay['member_id']&&$x['start']<$stay['end']&&$stay['start']<$x['end'])$twice=true;
 $out=[];foreach(range(2,11) as $room){
  $full=null;foreach(stageDays($stay['start'],$stay['end'],false) as $d){$n=0;foreach($db['roomStays'] as $x)if((!$old||$x['id']!==$old['id'])&&(int)$x['room']===$room&&$x['start']<=$d&&$d<$x['end'])$n++;if($n>=roomCap($db,$room)){$full=$d;break;}}
  $why=$twice?'cette personne a déjà un autre séjour sur ces dates.':($full?'complète la nuit du '.date('d/m',strtotime($full)).'.':(isset($reserved[$room])?'réservée à un groupe de stage.':''));
  if($why===''&&$grouped)try{spRoomGuard($db,$r,$m,$room,$old);}catch(ApiError $e){$why=spClass($db,$m,$r)==='unknown'?'âge ou groupe de chambre à renseigner dans la fiche.':'âge ou groupe incompatible avec les occupants.';}
  $out[$room]=$why;
 }
 return ['rooms'=>(object)$out];
}
