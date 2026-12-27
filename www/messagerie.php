<?php
// Messagerie entre membres : conversations et groupes, bulles façon iMessage.
// Contenus : texte, documents de la bibliothèque (références), sondages, demandes avec inscription.
if(!defined('PUIVERT_INTERNAL_API')){http_response_code(404);exit;}

function ppqMsgName($m){$n=trim(($m['prenom']??'').' '.($m['nom']??''));return $n!==''?$n:(string)($m['username']??'Membre');}
function ppqMsgEligible($m){
 return $m&&!empty($m['active'])&&empty($m['pending_approval'])&&empty($m['demo_stage_member'])&&empty($m['pack_invite_pending'])
  &&!in_array(strtolower(trim((string)($m['username']??''))),['admin','webmaster'],true);
}
function ppqMsgIds($key,$max){
 $raw=$_POST[$key]??'[]';if(!is_string($raw)||strlen($raw)>8000)bad('Liste invalide : '.$key);
 $v=json_decode($raw,true);if(!is_array($v)||!array_is_list($v)||count($v)>$max)bad('Liste invalide : '.$key);
 $out=[];foreach($v as $id){if(!is_int($id)&&!(is_string($id)&&ctype_digit($id)))bad('Identifiant invalide');$out[(int)$id]=true;}
 return array_keys($out);
}
function ppqMsgDoc($db,$id,$viewer){
 $d=findrow($db['documents']??[],(int)$id);
 if(!$d)return ['id'=>(int)$id,'title'=>'Document supprimé','available'=>false];
 $c=findrow($db['categories']??[],$d['category_id']??0);
 return ['id'=>(int)$id,'title'=>(string)($d['title']??'Document'),'category'=>(string)($c['name']??''),
  'available'=>categoryVisible($c,$viewer)&&empty($d['youtube_id'])];
}
// Messages visibles par un membre : ceux envoyés après sa dernière suppression de la conversation.
function ppqMsgVisible($t,$uid){$c=(int)($t['cleared'][(string)$uid]??0);return array_values(array_filter($t['messages'],fn($x)=>(int)$x['id']>$c&&empty($x['hidden_for'][(string)$uid])));}
function ppqMsgUnreadIn($t,$uid){$read=(int)($t['read'][(string)$uid]??0);$n=0;foreach(ppqMsgVisible($t,$uid) as $x)if((int)$x['id']>$read&&(int)$x['from']!==$uid&&(int)$x['from']!==0&&($x['kind']??'')!=='deleted')$n++;return $n;}
function ppqMsgPreview($x){
 $k=$x['kind']??'text';
 if($k==='poll')return '📊 '.$x['poll']['question'];
 if($k==='request')return '🙋 '.$x['request']['title'];
 if($k==='day')return '📅 Clic Clac · '.$x['day']['date'];
 if($k==='event')return $x['text'];
 if($k==='deleted')return 'Message supprimé';
 if(trim($x['text'])===''&&!empty($x['docs']))return '📎 '.count($x['docs']).' document'.(count($x['docs'])>1?'s':'');
 return mb_substr($x['text'],0,140);
}
function ppqMsgThread($db,$t,$uid,$full){
 $people=[];foreach($t['members'] as $id){$m=findrow($db['users'],(int)$id);$people[]=['id'=>(int)$id,'name'=>$m?ppqMsgName($m):'Ancien membre'];}
 $msgs=ppqMsgVisible($t,$uid);$last=end($msgs)?:null;
 $out=['id'=>$t['id'],'subject'=>$t['subject'],'members'=>$people,'updated'=>$t['updated'],'rev'=>(int)($t['rev']??0),
  'unread'=>ppqMsgUnreadIn($t,$uid),'count'=>count($msgs),'created_by'=>(int)$t['created_by'],
  'last'=>$last?['from'=>(int)$last['from'],'text'=>ppqMsgPreview($last),'at'=>$last['at']]:null];
 if($full){
  $viewer=findrow($db['users'],$uid);$names=[];foreach($db['users'] as $m)$names[(int)$m['id']]=ppqMsgName($m);
  $nm=fn($id)=>$names[(int)$id]??'Ancien membre';
  $out['messages']=[];
  foreach($msgs as $x){
   $k=$x['kind']??'text';$o=['id'=>(int)$x['id'],'from'=>(int)$x['from'],'from_name'=>$x['from']?$nm($x['from']):'','kind'=>$k,'text'=>$x['text'],'at'=>$x['at'],
    'docs'=>array_map(fn($d)=>ppqMsgDoc($db,$d,$viewer),$x['docs']??[])];
   if($k==='poll'){$p=$x['poll'];$votes=(array)$p['votes'];$counts=array_fill(0,count($p['options']),0);$voters=[];
    foreach($votes as $v=>$ch){foreach($ch as $c)if(isset($counts[$c])){$counts[$c]++;$voters[$c][]=$nm($v);}}
    $o['poll']=['question'=>$p['question'],'options'=>$p['options'],'multi'=>!empty($p['multi']),'closed'=>!empty($p['closed']),
     'counts'=>$counts,'voters'=>array_map(fn($i)=>$voters[$i]??[],array_keys($counts)),'mine'=>$votes[(string)$uid]??[],'total'=>count($votes)];}
   if($k==='day')$o['day']=$x['day'];
   if($k==='request'){$r=$x['request'];$o['request']=['role'=>(string)($r['role']??''),'can'=>($r['role']??'')===''||(function_exists('ccAllowed')&&$viewer&&in_array($r['role'],ccAllowed($viewer),true)),'title'=>$r['title'],'date'=>$r['date'],'time'=>$r['time'],'slots'=>(int)$r['slots'],'note'=>$r['note'],
    'closed'=>!empty($r['closed']),'signups'=>array_map(fn($id)=>['id'=>(int)$id,'name'=>$nm($id)],$r['signups']),'mine'=>in_array($uid,$r['signups'],true)];}
   $out['messages'][]=$o;
  }
  $rb=[];foreach($t['read']??[] as $k=>$v)if((int)$k!==$uid)$rb[(string)$k]=(int)$v;$out['read_by']=(object)$rb;
 }
 return $out;
}
function ppqMsgUnread($db,$uid){$n=0;foreach($db['msg_threads']??[] as $t)if(in_array($uid,$t['members'],true))$n+=ppqMsgUnreadIn($t,$uid);return $n;}
// Anti-spam : 30 envois par 10 minutes, 15 nouvelles conversations par heure et par membre.
function ppqMsgRate(&$db,$uid,$kind){
 $now=time();$db['msg_rate']??=[];$key='u'.$uid;$r=$db['msg_rate'][$key]??['send'=>[],'new'=>[]];
 foreach(['send'=>600,'new'=>3600] as $k=>$win)$r[$k]=array_values(array_filter($r[$k]??[],fn($ts)=>$ts>$now-$win));
 if(count($r['send'])>=30)bad('Trop de messages envoyés. Patientez quelques minutes.',429);
 if($kind==='new'&&count($r['new'])>=15)bad('Trop de nouvelles conversations. Réessayez dans une heure.',429);
 $r['send'][]=$now;if($kind==='new')$r['new'][]=$now;$db['msg_rate'][$key]=$r;
 foreach($db['msg_rate'] as $k=>$v)if(!array_filter($v['send'],fn($ts)=>$ts>$now-600)&&!array_filter($v['new'],fn($ts)=>$ts>$now-3600))unset($db['msg_rate'][$k]);
}
function ppqMsgAppend(&$t,$from,$fields){
 $t['seq']=(int)($t['seq']??0)+1;$now=date('c');
 $t['messages'][]=$fields+['id'=>$t['seq'],'from'=>$from,'kind'=>'text','text'=>'','docs'=>[],'at'=>$now];
 $t['updated']=$now;$t['rev']=(int)($t['rev']??0)+1;$t['hidden']=[];if($from)$t['read'][(string)$from]=$t['seq'];
}
function ppqMsgCc(&$db,$u,$admin,$day,$role,$on){
 $old=$_POST;try{$_POST=['date'=>$day,'role'=>$role,'on'=>$on];ccActions($db,'cc_role',$u,$admin);}finally{$_POST=$old;}
}
function ppqMessagesRun(&$db,$a,$u,$admin=false){
 if(!ppqMsgEligible($u)&&empty($u['is_admin']))bad('Messagerie réservée aux membres actifs.',403);
 $uid=(int)$u['id'];$db['msg_threads']??=[];$threads=&$db['msg_threads'];$me=ppqMsgName($u);
 $find=function($id)use(&$threads,$uid){foreach($threads as $i=>$t)if($t['id']===$id&&in_array($uid,$t['members'],true))return $i;bad('Conversation introuvable.',404);};
 $full=function($i)use(&$db,$uid){return ['thread'=>ppqMsgThread($db,$db['msg_threads'][$i],$uid,true),'me'=>$uid];};
 $recipients=function($key)use(&$db,$uid){$to=ppqMsgIds($key,200);foreach($to as $id)if($id===$uid||!ppqMsgEligible(findrow($db['users'],$id)))bad('Destinataire invalide.');return $to;};
 if($a==='msg_unread'){
  // Return only the newest visible, genuinely unread incoming message for this member.
  // This read-only summary never changes the conversation read pointer.
  $count=0;$latest=null;$latestTime=null;
  foreach($threads as $t){
   if(!in_array($uid,$t['members'],true))continue;
   $read=(int)($t['read'][(string)$uid]??0);
   foreach(ppqMsgVisible($t,$uid) as $x){
    if((int)$x['id']<=$read||(int)$x['from']===$uid||(int)$x['from']===0||($x['kind']??'')==='deleted')continue;
    $count++;
    if(!empty($t['hidden'][(string)$uid]))continue;
    $at=strtotime($x['at']);
    if($latest===null||$at>$latestTime){
     $latestTime=$at;$latest=['thread_id'=>$t['id'],'from'=>(int)$x['from'],'text'=>ppqMsgPreview($x),'at'=>$x['at']];
    }
   }
  }
  if($latest!==null){$sender=findrow($db['users'],$latest['from']);$latest['from_name']=$sender?ppqMsgName($sender):'Ancien membre';}
  return ['unread'=>$count,'latest_unread'=>$latest];
 }
 if($a==='msg_contacts'){
  $rows=[];foreach($db['users'] as $m)if(ppqMsgEligible($m)&&(int)$m['id']!==$uid)$rows[]=['id'=>(int)$m['id'],'name'=>ppqMsgName($m),'roles'=>array_values($m['roles']??[])];
  usort($rows,fn($x,$y)=>strcoll($x['name'],$y['name']));return ['contacts'=>$rows,'me'=>$uid];
 }
 if($a==='msg_list'){
  $rows=[];foreach($threads as $t)if(in_array($uid,$t['members'],true)&&empty($t['hidden'][(string)$uid]))$rows[]=ppqMsgThread($db,$t,$uid,false);
  usort($rows,fn($x,$y)=>strcmp($y['updated'],$x['updated']));return ['threads'=>$rows,'me'=>$uid,'unread'=>ppqMsgUnread($db,$uid)];
 }
 if($a==='msg_get'){
  $i=$find(val('id',40));$t=&$threads[$i];$last=end($t['messages']);
  if($last&&(int)($t['read'][(string)$uid]??0)<(int)$last['id'])$t['read'][(string)$uid]=(int)$last['id'];
  unset($t);return $full($i);
 }
 // Suppression : la conversation disparaît pour soi avec tout son historique ; elle est effacée
 // de la base quand plus aucun participant ne la conserve.
 if($a==='msg_delete'){
  $i=$find(val('id',40));$t=&$threads[$i];$seq=(int)($t['seq']??0);$t['cleared'][(string)$uid]=$seq;$t['hidden'][(string)$uid]=true;
  $keep=false;foreach($t['members'] as $m)if((int)($t['cleared'][(string)$m]??0)<$seq)$keep=true;
  unset($t);if(!$keep)array_splice($threads,$i,1);return ['ok'=>true];
 }
 if($a==='msg_leave'){
  $i=$find(val('id',40));$t=&$threads[$i];if(count($t['members'])<3)bad('Supprimez plutôt la conversation.');
  $t['members']=array_values(array_filter($t['members'],fn($m)=>$m!==$uid));unset($t['read'][(string)$uid],$t['cleared'][(string)$uid]);
  ppqMsgAppend($t,0,['kind'=>'event','text'=>$me.' a quitté le groupe']);unset($t);return ['ok'=>true];
 }
 if($a==='msg_rename'){
  $i=$find(val('id',40));$t=&$threads[$i];$name=val('subject',150,false);if($name===$t['subject']){unset($t);return $full($i);}
  $t['subject']=$name;ppqMsgAppend($t,0,['kind'=>'event','text'=>$name!==''?$me.' a renommé la conversation « '.$name.' »':$me.' a retiré le nom de la conversation']);
  unset($t);return $full($i);
 }
 if($a==='msg_add'){
  $i=$find(val('id',40));$t=&$threads[$i];$to=array_values(array_diff($recipients('to'),$t['members']));if(!$to){unset($t);return $full($i);}
  if(count($t['members'])+count($to)>200)bad('Groupe limité à 200 participants.');
  $t['members']=array_values(array_unique([...$t['members'],...$to]));sort($t['members']);
  foreach($to as $id)$t['cleared'][(string)$id]=(int)($t['seq']??0);
  $names=array_map(fn($id)=>ppqMsgName(findrow($db['users'],$id)),$to);
  ppqMsgAppend($t,0,['kind'=>'event','text'=>$me.' a ajouté '.implode(', ',$names)]);unset($t);return $full($i);
 }
 // Supprimer un message : pour tous (auteur seulement) ou pour soi.
 if($a==='msg_unsend'){
  $i=$find(val('id',40));$mid=(int)val('msg',10);$all=val('scope',4)==='all';$t=&$threads[$i];$ok=false;
  foreach($t['messages'] as &$x){if((int)$x['id']!==$mid||in_array($x['kind']??'text',['event','deleted'],true))continue;
   if($all){if((int)$x['from']!==$uid)bad('Seul l’auteur peut supprimer pour tous.',403);$x=['id'=>$x['id'],'from'=>$x['from'],'kind'=>'deleted','text'=>'','docs'=>[],'at'=>$x['at']];}
   else $x['hidden_for'][(string)$uid]=true;$ok=true;}
  unset($x);if(!$ok)bad('Message introuvable.',404);$t['rev']=(int)($t['rev']??0)+1;unset($t);return $full($i);
 }
 if($a==='msg_vote'||$a==='msg_signup'||$a==='msg_close'){
  $i=$find(val('id',40));$mid=(int)val('msg',10);$t=&$threads[$i];$j=null;
  foreach($t['messages'] as $k=>$x)if((int)$x['id']===$mid&&$mid>(int)($t['cleared'][(string)$uid]??0))$j=$k;
  if($j===null)bad('Message introuvable.',404);$x=&$t['messages'][$j];$kind=$x['kind']??'text';
  if($a==='msg_close'){if((int)$x['from']!==$uid||!in_array($kind,['poll','request'],true))bad('Action réservée à l’auteur.',403);$x[$kind]['closed']=empty($x[$kind]['closed']);}
  elseif($a==='msg_vote'){
   if($kind!=='poll')bad('Ce message n’est pas un sondage.');if(!empty($x['poll']['closed']))bad('Sondage clos.');
   $ch=ppqMsgIds('choices',20);foreach($ch as $c)if($c>=count($x['poll']['options']))bad('Choix invalide.');
   if(empty($x['poll']['multi'])&&count($ch)>1)bad('Un seul choix possible.');
   $votes=(array)$x['poll']['votes'];if($ch)$votes[(string)$uid]=$ch;else unset($votes[(string)$uid]);$x['poll']['votes']=(object)$votes;
  }else{
   if($kind!=='request')bad('Ce message n’est pas une demande.');if(!empty($x['request']['closed']))bad('Inscriptions closes.');
   $s=array_values(array_filter($x['request']['signups'],fn($v)=>$v!==$uid));$on=val('on',1)==='1';$was=in_array($uid,$x['request']['signups'],true);
   if($on){if($x['request']['slots']>0&&count($s)>=$x['request']['slots'])bad('Complet.');$s[]=$uid;}
   $x['request']['signups']=$s;
   // Demande de rôle : l'inscription passe par Clic Clac (mêmes contrôles que le planning).
   $role=(string)($x['request']['role']??'');$day=(string)($x['request']['date']??'');
   if($role!==''&&$on!==$was){
    if(!function_exists('ccActions'))bad('Clic Clac indisponible.');
    $has=fn()=>in_array($role,ccDayPerson($db,$day,findrow($db['users'],$uid),ccRows($db,$day)[$uid]??[])['roles'],true);
    if($on&&!$has()){ppqMsgCc($db,$u,$admin,$day,$role,'1');$x['request']['cc_added'][(string)$uid]=true;}
    elseif(!$on&&!empty($x['request']['cc_added'][(string)$uid])){unset($x['request']['cc_added'][(string)$uid]);if($has())ppqMsgCc($db,$u,$admin,$day,$role,'0');}
   }
  }
  unset($x);$t['rev']=(int)($t['rev']??0)+1;unset($t);return $full($i);
 }
 if($a==='msg_send'){
  $kind=val('kind',10,false)?:'text';if(!in_array($kind,['text','poll','request','day'],true))bad('Type invalide.');
  $fields=['kind'=>$kind];
  if($kind==='text'){
   $text=str_replace("\r\n","\n",val('text',8000,false));$docs=ppqMsgIds('docs',10);
   if(trim($text)===''&&!$docs)bad('Écrivez un message ou joignez un document.');
   foreach($docs as $d){$doc=findrow($db['documents']??[],$d);if(!$doc||!empty($doc['youtube_id'])||!categoryVisible(findrow($db['categories']??[],$doc['category_id']??0),$u))bad('Document introuvable.',404);}
   $fields+=['text'=>$text,'docs'=>$docs];
  }elseif($kind==='poll'){
   $opts=json_decode(val('options',4000),true);if(!is_array($opts)||!array_is_list($opts))bad('Options invalides.');
   $opts=array_values(array_filter(array_map(fn($o)=>is_string($o)?trim(mb_substr($o,0,120)):'',$opts),fn($o)=>$o!==''));
   if(count($opts)<2||count($opts)>12)bad('Entre 2 et 12 réponses possibles.');
   $fields['poll']=['question'=>val('question',300),'options'=>$opts,'multi'=>val('multi',1,false)==='1','votes'=>(object)[],'closed'=>false];
  }elseif($kind==='day'){
   $date=val('date',10);if(!dateok($date))bad('Date invalide.');$fields['day']=['date'=>$date,'note'=>val('note',500,false)];
  }else{
   $date=val('date',10,false);if($date!==''&&!dateok($date))bad('Date invalide.');$time=val('time',5,false);if($time!==''&&!preg_match('/^\d{2}:\d{2}$/D',$time))bad('Heure invalide.');
   $slots=(int)val('slots',3,false);if($slots<0||$slots>200)bad('Nombre de places invalide.');
   $role=val('role',40,false);$roles=['eleve','eleve_solo','pilote_brevete','instructeur','treuilleur','pilote_vi','remorqueur','responsable_plateforme','moniteur_simulateur'];
   if($role!==''&&(!in_array($role,$roles,true)||$date===''))bad($date===''?'Choisissez le jour pour une demande de rôle.':'Rôle invalide.');
   if($role!==''&&$date<date('Y-m-d'))bad('Le jour est passé.');
   $fields['request']=['role'=>$role,'title'=>val('title',200),'date'=>$date,'time'=>$time,'slots'=>$slots,'note'=>val('note',2000,false),'signups'=>[],'closed'=>false];
  }
  $tid=val('thread',40,false);
  if($tid!==''){$i=$find($tid);ppqMsgRate($db,$uid,'send');}
  else{
   $to=$recipients('to');if(!$to)bad('Choisissez au moins un destinataire.');
   if(count($threads)>=20000)bad('Limite de conversations atteinte.');ppqMsgRate($db,$uid,'new');
   $members=array_values(array_unique([$uid,...$to]));sort($members);$now=date('c');
   $threads[]=['id'=>bin2hex(random_bytes(10)),'subject'=>val('subject',150,false),'members'=>$members,'created_by'=>$uid,'created'=>$now,'updated'=>$now,'seq'=>0,'rev'=>0,'messages'=>[],'read'=>[],'hidden'=>[],'cleared'=>[]];
   $i=array_key_last($threads);
  }
  $t=&$threads[$i];if(count($t['messages'])>=5000)bad('Conversation trop longue : commencez-en une nouvelle.');
  ppqMsgAppend($t,$uid,$fields);unset($t);return $full($i);
 }
 bad('Action inconnue',404);
}

/* ---------- Chiffrement au repos ----------
   L'objet et le contenu des messages sont chiffrés dans la base (state.json / MySQL) avec une clé
   rangée hors du site : prive/messagerie.key (créée automatiquement au premier message, droits 600).
   Sans cette clé, les messages sont illisibles : la sauvegarder à part. */
function ppqMsgKeyPath(){return __DIR__.'/../prive/messagerie.key';}
function ppqMsgKey($create){
 static $key=null;if($key!==null)return $key;$path=ppqMsgKeyPath();
 if(is_file($path)){$raw=base64_decode(trim((string)file_get_contents($path)),true);if($raw===false||strlen($raw)!==32)bad('Clé de messagerie illisible.',500);return $key=$raw;}
 if(!$create)bad('Clé de messagerie introuvable (prive/messagerie.key) : les messages ne peuvent pas être lus.',500);
 $raw=random_bytes(32);$tmp=$path.'.'.bin2hex(random_bytes(4));
 if(@file_put_contents($tmp,base64_encode($raw)."\n",LOCK_EX)===false||!@chmod($tmp,0600)||!@rename($tmp,$path)){@unlink($tmp);bad('Impossible de créer la clé de messagerie dans prive/.',500);}
 return $key=$raw;
}
function ppqMsgSeal($data,$key,$aad){
 $plain=json_encode($data,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
 if(function_exists('sodium_crypto_aead_xchacha20poly1305_ietf_encrypt')){$n=random_bytes(24);return 's1:'.base64_encode($n.sodium_crypto_aead_xchacha20poly1305_ietf_encrypt($plain,$aad,$n,$key));}
 $n=random_bytes(12);$tag='';$c=openssl_encrypt($plain,'aes-256-gcm',$key,OPENSSL_RAW_DATA,$n,$tag,$aad);if($c===false)bad('Chiffrement impossible.',500);return 'o1:'.base64_encode($n.$tag.$c);
}
function ppqMsgOpen($box,$key,$aad){
 $raw=base64_decode(substr((string)$box,3),true);$p=false;
 if($raw!==false&&str_starts_with($box,'s1:')&&function_exists('sodium_crypto_aead_xchacha20poly1305_ietf_decrypt')&&strlen($raw)>40)$p=sodium_crypto_aead_xchacha20poly1305_ietf_decrypt(substr($raw,24),$aad,substr($raw,0,24),$key);
 elseif($raw!==false&&str_starts_with($box,'o1:')&&strlen($raw)>28)$p=openssl_decrypt(substr($raw,28),'aes-256-gcm',$key,OPENSSL_RAW_DATA,substr($raw,0,12),substr($raw,12,16),$aad);
 if(!is_string($p))bad('Message illisible : la clé de messagerie ne correspond pas.',500);
 return json_decode($p,true,512,JSON_THROW_ON_ERROR);
}
function ppqMessages(&$db,$a,$u,$admin=false){
 $db['msg_threads']??=[];$enc=false;foreach($db['msg_threads'] as $t)if(isset($t['enc']))$enc=true;
 $key=ppqMsgKey(!$enc);
 $before=[];
 foreach($db['msg_threads'] as &$t){
  if(isset($t['enc'])){$d=ppqMsgOpen($t['enc'],$key,$t['id']);$before[$t['id']]=[hash('sha256',json_encode($d)),$t['enc']];$t['subject']=$d['subject'];$t['messages']=$d['messages'];unset($t['enc']);}
 }unset($t);
 $r=ppqMessagesRun($db,$a,$u,$admin);
 foreach($db['msg_threads'] as &$t){
  $d=['subject'=>$t['subject']??'','messages'=>$t['messages']??[]];$b=$before[$t['id']]??null;
  $t['enc']=$b&&hash_equals($b[0],hash('sha256',json_encode($d)))?$b[1]:ppqMsgSeal($d,$key,$t['id']);unset($t['subject'],$t['messages']);
 }unset($t);
 return $r;
}
