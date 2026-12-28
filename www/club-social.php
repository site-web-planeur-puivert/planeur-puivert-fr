<?php
if(!defined('PUIVERT_INTERNAL_API')){http_response_code(404);exit;}
// Authenticated club social features. Called inside the existing state transaction.
function clubPhone($m){if(array_key_exists('tel',$m))return (string)$m['tel'];foreach(array_reverse($m['discovery_packs']??[]) as $p)if(!empty($p['tel']))return (string)$p['tel'];return '';}
function clubName($m){return trim(($m['prenom']??'').' '.($m['nom']??''))?:($m['username']??'Membre');}
function clubReasons(){return ['Lâché','Lâché solo','Lâché machine','Lâché mode de lancement','Lâché treuil','Lâché remorquage','Théorique','Brevet','Campagne','Qualification TMG','Qualification remorquage','Autre'];}
function clubContact(&$db,$u,$admin){
 $id=num('id');$i=idx($db['users'],$id);if($i===null)bad('Membre introuvable',404);$m=&$db['users'][$i];
 if(!$admin||($id!==$u['id']&&!empty($m['is_admin'])&&empty($u['is_superadmin'])))bad('Droits insuffisants',403);
 $email=strtolower(val('email',190,false));$phone=val('tel',40,false);if($email!==''&&!filter_var($email,FILTER_VALIDATE_EMAIL))bad('Adresse e-mail invalide.');if($phone!=='')$phone=normalizeViPhone($phone);
 $old=$m['email']??'';$changed=strcasecmp($old,$email)!==0;
 if($changed){if($email===''&&($old!==''||filter_var($m['username'],FILTER_VALIDATE_EMAIL)))bad('Une adresse e-mail est nécessaire pour ce compte.');foreach($db['users'] as $x)if($x['id']!==$id&&$email!==''&&(strcasecmp($x['email']??'',$email)===0||strcasecmp($x['username'],$email)===0))bad('Adresse e-mail déjà utilisée.',409);
 if($email!==''&&(strcasecmp($m['username'],$old)===0||filter_var($m['username'],FILTER_VALIDATE_EMAIL)))$m['username']=$email;
 $m['email']=$email;unset($m['reset_token'],$m['verify_token'],$m['invite_token'],$m['pack_invitation_sent_at']);$m['auth_version']=($m['auth_version']??0)+1;if($id===$u['id'])$_SESSION['auth_version']=$m['auth_version'];
 // An admin explicitly verifies the new contact for already approved accounts only.
 $m['email_verified']=!empty($m['active'])&&empty($m['pending_approval']);
 }
 if(array_key_exists('prenom',$_POST))$m['prenom']=val('prenom',100,false);if(array_key_exists('nom',$_POST))$m['nom']=val('nom',100,false);$m['tel']=$phone;return ['ok'=>true];
}
function clubSocialActions(&$db,$a,$u,$admin){
 $db['carpools']??=[];$db['blackbook']??=[];$uid=(int)$u['id'];$today=date('Y-m-d');
 if($a==='user_contact')return clubContact($db,$u,$admin);
 if($a==='my_phone')bad('Contactez un administrateur pour modifier votre téléphone.',403);
 if($a==='carpool_list'){
  $out=[];foreach($db['carpools'] as $r){$driver=findrow($db['users'],$r['driver_id']);if(!$driver||empty($driver['active'])||$r['date']<$today)continue;$pass=[];foreach($r['passengers'] as $pid){$m=findrow($db['users'],$pid);if($m&&!empty($m['active']))$pass[]=['id'=>$pid,'name'=>clubName($m)];}
  $out[]=array_intersect_key($r,array_flip(['id','date','time','origin','destination','seats','note','driver_id']))+['driver'=>clubName($driver),'phone'=>clubPhone($driver),'passengers'=>$pass,'free'=>max(0,$r['seats']-count($pass)),'mine'=>$r['driver_id']===$uid,'joined'=>in_array($uid,array_column($pass,'id'),true)];}
  usort($out,fn($x,$y)=>strcmp($x['date'].' '.$x['time'],$y['date'].' '.$y['time']));return ['rides'=>$out,'phone'=>clubPhone($u)];
 }
 if($a==='carpool_save'){
  $id=val('id',20,false);$i=$id===''?null:requireidx($db['carpools']);$old=$i===null?null:$db['carpools'][$i];if($old&&$old['driver_id']!==$uid&&!$admin)bad('Droits insuffisants',403);$driver=$old?findrow($db['users'],$old['driver_id']):$u;if(!$driver||empty($driver['active'])||clubPhone($driver)==='')bad('Le téléphone du conducteur doit être renseigné par un administrateur.');
  $date=val('date',10);$time=$old['time']??'';if(!dateok($date)||$date<$today||$date>date('Y-m-d',strtotime('+1 year')))bad('Choisissez une date valide à venir.');
  $seats=num('seats');if($seats>8)bad('Choisissez entre 1 et 8 places passagers.');$pass=[];foreach($old['passengers']??[] as $pid){$m=findrow($db['users'],$pid);if($m&&!empty($m['active']))$pass[]=$pid;}if(count($pass)>$seats)bad('Impossible de réduire le nombre de places sous le nombre de passagers inscrits.');
  $r=['driver_id'=>$driver['id'],'date'=>$date,'time'=>$time,'origin'=>val('origin',150),'destination'=>val('destination',150),'seats'=>$seats,'note'=>val('note',500,false),'passengers'=>$pass];if($i===null){if(count($db['carpools'])>=3000)bad('Limite de trajets atteinte.');$db['carpools'][]=$r+['id'=>nextid($db,'carpools')];}else{$db['carpools'][$i]=array_replace($old,$r);}return ['ok'=>true];
 }
 if(in_array($a,['carpool_join','carpool_leave','carpool_delete'],true)){
  $i=requireidx($db['carpools']);$r=&$db['carpools'][$i];if($a==='carpool_delete'){if($r['driver_id']!==$uid&&!$admin)bad('Droits insuffisants',403);array_splice($db['carpools'],$i,1);return ['ok'=>true];}
  if($a==='carpool_leave'){$r['passengers']=array_values(array_filter($r['passengers'],fn($id)=>$id!==$uid));return ['ok'=>true];}
  $driver=findrow($db['users'],$r['driver_id']);if(!$driver||empty($driver['active'])||$r['date']<$today||$r['driver_id']===$uid)bad('Ce trajet n’est pas disponible.');$r['passengers']=array_values(array_filter($r['passengers'],fn($id)=>!empty(findrow($db['users'],$id)['active'])));if(in_array($uid,$r['passengers'],true))return ['ok'=>true];if(count($r['passengers'])>=$r['seats'])bad('Ce trajet est complet.',409);$r['passengers'][]=$uid;return ['ok'=>true];
 }
 if(str_starts_with($a,'blackbook_')&&!$admin)bad('Droits insuffisants',403);
 if($a==='blackbook_list'){
  $out=[];foreach($db['blackbook'] as $e){$m=findrow($db['users'],$e['member_id']);if(!$m)continue;$out[]=array_intersect_key($e,array_flip(['id','member_id','reason','detail','date','done_at','automatic']))+['name'=>clubName($m)];}
  usort($out,fn($x,$y)=>strcasecmp($x['name'],$y['name'])?:strcmp($x['date'],$y['date'])?:($x['id']<=>$y['id']));$members=[];if($admin)foreach($db['users'] as $m)if(empty($m['demo_stage_member']))$members[]=['id'=>$m['id'],'name'=>clubName($m)];return ['entries'=>$out,'members'=>$members,'reasons'=>clubReasons(),'release_cutoff'=>function_exists('ppqReleaseCutoff')?ppqReleaseCutoff($db):null,'release_automation'=>function_exists('ppqReleaseCutoff')];
 }
 if(str_starts_with($a,'blackbook_')){
  if(!$admin)bad('Droits insuffisants',403);
  if(in_array($a,['blackbook_add','blackbook_edit'],true)){
   $i=$a==='blackbook_edit'?requireidx($db['blackbook']):null;$member=num('member_id');$m=findrow($db['users'],$member);if(!$m||!empty($m['demo_stage_member']))bad('Membre invalide.');$reason=val('reason',100);if(!in_array($reason,clubReasons(),true))bad('Motif invalide.');$detail=val('detail',250,false);if($reason==='Autre'&&$detail==='')bad('Précisez le motif.');$date=val('date',10);if(!dateok($date)||$date>$today)bad('Date invalide.');$r=['member_id'=>$member,'reason'=>$reason,'detail'=>$detail,'date'=>$date];if($i===null){if(count($db['blackbook'])>=10000)bad('Limite du carnet atteinte.');$db['blackbook'][]=$r+['id'=>nextid($db,'blackbook'),'done_at'=>null];}else{$db['blackbook'][$i]=array_replace($db['blackbook'][$i],$r);unset($db['blackbook'][$i]['automatic'],$db['blackbook'][$i]['release_key']);}return ['ok'=>true];
  }
  $i=requireidx($db['blackbook']);if($a==='blackbook_done')$db['blackbook'][$i]['done_at']=date('Y-m-d');elseif($a==='blackbook_reopen')$db['blackbook'][$i]['done_at']=null;elseif($a==='blackbook_delete')array_splice($db['blackbook'],$i,1);else bad('Action inconnue',404);return ['ok'=>true];
 }
 bad('Action inconnue',404);
}
