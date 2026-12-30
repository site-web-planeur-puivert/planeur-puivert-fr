<?php
if(!defined('PUIVERT_INTERNAL_API')){http_response_code(404);exit;}
function stageMailEligible($m){return (!empty($m['is_admin'])||($m['access_stages']??true))&&!empty($m['active'])&&empty($m['demo_stage_member'])&&empty($m['pending_approval'])&&empty($m['pack_invite_pending'])&&filter_var($m['email']??'',FILTER_VALIDATE_EMAIL);}
function stageMailReal($s){return $s&&empty($s['club_day'])&&empty($s['demo_christmas']);}
function stageMailJobs($before,$db,$a){
 $jobs=[];
 if(in_array($a,['stage_create','stage_toggle'],true)){
  foreach($db['stages'] as $s){$old=findrow($before['stages']??[],$s['id']);if(!stageMailReal($s)||empty($s['open'])||!empty($old['open'])||$s['end']<date('Y-m-d'))continue;$seen=[];foreach($db['users'] as $m){if(!stageMailEligible($m))continue;$email=strtolower($m['email']);if(isset($seen[$email]))continue;$seen[$email]=true;$jobs[]=['kind'=>'open','member'=>$m,'stage'=>$s];}}
 }
 if(in_array($a,['stage_request','stage_assign'],true)){
  $groups=[];foreach($db['stage_requests']??[] as $r){$s=findrow($db['stages'],$r['stage_id']);if(!stageMailReal($s)||stageStatus($db,$r)!=='approved')continue;$old=findrow($before['stage_requests']??[],$r['id']);if($old&&stageStatus($before,$old)==='approved'&&$old['start']===$r['start']&&$old['end']===$r['end'])continue;$m=findrow($db['users'],$r['member_id']);if(!stageMailEligible($m))continue;$k=$r['stage_id'].':'.$r['member_id'];$groups[$k]??=['kind'=>'approved','member'=>$m,'stage'=>$s,'periods'=>[]];$groups[$k]['periods'][]=[$r['start'],$r['end']];}foreach($groups as $j){$jobs[]=$j;$g=stageMailGuardian($db,$j['stage'],$j['member']);if($g)$jobs[]=array_replace($j,['kind'=>'guardian','member'=>$g,'child'=>$j['member'],'missing'=>saMissing(stageAcmDossier($db,$j['stage'],$j['member']))]);}
 }
 if($a==='stage_remind')foreach($db['stage_reminders']??[] as $sid=>$rows)foreach($rows as $mid=>$v){
  if($v===($before['stage_reminders'][$sid][$mid]??null))continue;$s=findrow($db['stages'],(int)$sid);$m=findrow($db['users'],(int)$mid);if(!stageMailReal($s)||!$m)continue;
  $j=['kind'=>'dossier','member'=>$m,'child'=>$m,'stage'=>$s,'missing'=>saMissing(stageAcmDossier($db,$s,$m)),'contact'=>(bool)saContact($db,$s['id'],$m['id'])];if(stageMailEligible($m))$jobs[]=$j;$g=stageMailGuardian($db,$s,$m);if($g)$jobs[]=array_replace($j,['member'=>$g]);
 }
 if($a==='stage_call')foreach($db['stage_calls']??[] as $sid=>$v){
  if($v===($before['stage_calls'][$sid]??null))continue;$s=findrow($db['stages'],(int)$sid);if(!stageMailReal($s))continue;$needs=saNeeds($db,$s);
  foreach(saCallTargets($db,$s,$needs) as $id){$m=findrow($db['users'],$id);$mine=[];foreach($needs as $n)if((in_array('instructor',$n['needs'],true)&&in_array('instructeur',$m['roles'],true))||(in_array('launch',$n['needs'],true)&&array_intersect(['treuilleur','remorqueur'],$m['roles'])))$mine[]=$n['date'];if($mine)$jobs[]=['kind'=>'call','member'=>$m,'stage'=>$s,'dates'=>$mine];}
 }
 return $jobs;
}
// A guardian has no account: id 0 keeps member mail preferences out of the way.
function stageMailGuardian($db,$s,$m){$c=saContact($db,$s['id'],$m['id']);return $c&&saMinor($m,$s)&&filter_var($c['email'],FILTER_VALIDATE_EMAIL)&&strcasecmp($c['email'],$m['email']??'')!==0?['id'=>0,'email'=>$c['email'],'prenom'=>$c['guardian']]:null;}
function stageMailText($j,$fmt){
 $s=$j['stage'];$period='du '.$fmt($s['start']).' au '.$fmt($s['end']);
 if($j['kind']==='call')return ['Un coup de main pour le stage '.$s['title'].' ?',['Bonjour '.($j['member']['prenom']?:$j['member']['username']).',','Pour que tout le monde vole pendant le stage '.$s['title'].' ('.$period.'), il nous manque encore du monde à l’encadrement ou à la mise en l’air.',"Les jours où tu nous aiderais le plus :\n".implode("\n",array_map($fmt,$j['dates'])),'Même une seule journée compte. Si tu es disponible, inscris-toi depuis ton espace membre.','Merci et à bientôt à Puivert !']];
 $child=trim(($j['child']['prenom']??'').' '.($j['child']['nom']??''))?:$j['child']['username'];$paras=['Bonjour,'];
 if($j['kind']==='guardian'){$dates=[];foreach($j['periods'] as [$a,$b])$dates[]=$a===$b?$fmt($a):'Du '.$fmt($a).' au '.$fmt($b);$paras[]='L’inscription de '.$child.' au stage '.$s['title'].' est validée.';$paras[]="Dates retenues :\n".implode("\n",$dates);}
 else $paras[]='Le stage '.$s['title'].' ('.$period.') approche et le dossier de '.$child.' n’est pas encore complet.';
 if(empty($j['contact'])&&$j['kind']==='dossier')$paras[]='Merci de renseigner les coordonnées du responsable légal dans l’espace membre, à la page du stage.';
 if($j['missing'])$paras[]="Il nous manque :\n".implode("\n",array_map(fn($x)=>'- '.$x,$j['missing']));
 if($j['missing'])$paras[]='La fiche à remplir s’imprime depuis l’espace membre, à la page du stage. Merci de remettre les pièces au responsable du stage, sous enveloppe fermée. N’envoyez pas de document médical par mail.';
 $paras[]='Une question ? Répondez simplement à ce message.';
 return [($j['kind']==='guardian'?'Séjour de '.$child.' confirmé – ':'Dossier de '.$child.' à compléter – ').$s['title'],$paras];
}
function stageMailSend($j){
 $m=$j['member'];$s=$j['stage'];$url=ppqSiteUrl().'/#membres';$fmt=fn($d)=>(new DateTimeImmutable($d))->format('d/m/Y');$e=fn($v)=>htmlspecialchars((string)$v,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');
 if(in_array($j['kind'],['call','guardian','dossier'],true))[$subject,$paras]=stageMailText($j,$fmt);elseif($j['kind']==='open'){$subject='Ouverture des inscriptions – '.$s['title'];$paras=['Bonjour à tous,','Les inscriptions au stage '.$s['title'].', qui se déroulera du '.$fmt($s['start']).' au '.$fmt($s['end']).', sont ouvertes.','Vous pouvez dès à présent renseigner vos dates de présence ainsi que vos besoins en repas et en hébergement depuis votre espace membre.','À bientôt sur la plateforme !'];}else{$subject='Confirmation de votre inscription – '.$s['title'];$dates=[];foreach($j['periods'] as [$start,$end])$dates[]=$start===$end?$fmt($start):'Du '.$fmt($start).' au '.$fmt($end);$paras=['Bonjour '.($m['prenom']?:$m['username']).',','Tes dates de présence pour le stage '.$s['title'].' ont été validées.',"Dates retenues :\n".implode("\n",$dates),'Tu peux retrouver le détail de ton inscription, de tes repas et de tes nuitées dans ton espace membre.','À bientôt à Puivert !'];}
 $plain=implode("\n\n",$paras)."\n\nLes Planeurs de Puivert\n\nAccéder à mon espace membre : $url";
 $html='<html lang="fr"><body style="background:#fff;color:#222;font:16px Arial,sans-serif"><table role="presentation" style="width:100%;max-width:600px;margin:auto"><tr><td style="padding:24px"><img src="'.ppqSiteUrl().'/logo-mail.png" width="120" alt="Les Planeurs de Puivert" style="display:block;margin-bottom:24px">';foreach($paras as $p)$html.='<p style="line-height:1.55;margin:0 0 16px">'.nl2br($e($p)).'</p>';$html.='<p>Les Planeurs de Puivert</p><p><a href="'.$url.'" style="display:inline-block;background:#176a9c;color:#fff;padding:12px 18px;border-radius:5px;text-decoration:none">Accéder à mon espace membre</a></p></td></tr></table></body></html>';
 $b='ppq_'.bin2hex(random_bytes(16));$body='--'.$b."\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n".chunk_split(base64_encode($plain)).'--'.$b."\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n".chunk_split(base64_encode($html)).'--'.$b."--\r\n";
 try{return ppqMail($m['email'],'=?UTF-8?B?'.base64_encode($subject).'?=',$body,['From'=>'Les Planeurs de Puivert <'.ppqMailAddress().'>','Reply-To'=>ppqMailAddress(),'MIME-Version'=>'1.0','Content-Type'=>'multipart/alternative; boundary="'.$b.'"']);}catch(Throwable $ex){return false;}
}
