<?php
// Messagerie entre membres : conversations (objet + participants) façon boîte mail,
// messages en bulles façon iMessage, pièces jointes = documents de la bibliothèque du site.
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
  'available'=>categoryVisible($c,$viewer)&&empty($d['youtube_id']),'file'=>(string)($d['filename']??'')];
}
function ppqMsgThread($db,$t,$uid,$full){
 $people=[];foreach($t['members'] as $id){$m=findrow($db['users'],(int)$id);$people[]=['id'=>(int)$id,'name'=>$m?ppqMsgName($m):'Ancien membre'];}
 $msgs=$t['messages'];$last=end($msgs)?:null;$read=(int)($t['read'][(string)$uid]??0);$unread=0;
 foreach($msgs as $x)if((int)$x['id']>$read&&(int)$x['from']!==$uid)$unread++;
 $out=['id'=>$t['id'],'subject'=>$t['subject'],'members'=>$people,'updated'=>$t['updated'],'unread'=>$unread,'count'=>count($msgs),
  'last'=>$last?['from'=>(int)$last['from'],'text'=>mb_substr($last['text'],0,140),'docs'=>count($last['docs']??[]),'at'=>$last['at']]:null];
 if($full){
  $viewer=findrow($db['users'],$uid);$out['messages']=[];
  foreach($msgs as $x)$out['messages'][]=['id'=>(int)$x['id'],'from'=>(int)$x['from'],'text'=>$x['text'],'at'=>$x['at'],
   'docs'=>array_map(fn($d)=>ppqMsgDoc($db,$d,$viewer),$x['docs']??[])];
  $rb=[];foreach($t['read']??[] as $k=>$v)if((int)$k!==$uid)$rb[(string)$k]=(int)$v;$out['read_by']=(object)$rb;
 }
 return $out;
}
function ppqMsgUnread($db,$uid){
 $n=0;foreach($db['msg_threads']??[] as $t){if(!in_array($uid,$t['members'],true))continue;$read=(int)($t['read'][(string)$uid]??0);
  foreach($t['messages'] as $x)if((int)$x['id']>$read&&(int)$x['from']!==$uid)$n++;}
 return $n;
}
function ppqMessages(&$db,$a,$u){
 if(!ppqMsgEligible($u)&&empty($u['is_admin']))bad('Messagerie réservée aux membres actifs.',403);
 $uid=(int)$u['id'];$db['msg_threads']??=[];$threads=&$db['msg_threads'];
 $find=function($id)use(&$threads,$uid){foreach($threads as $i=>$t)if($t['id']===$id&&in_array($uid,$t['members'],true))return $i;bad('Conversation introuvable.',404);};
 if($a==='msg_unread')return ['unread'=>ppqMsgUnread($db,$uid)];
 if($a==='msg_contacts'){
  $rows=[];foreach($db['users'] as $m)if(ppqMsgEligible($m)&&(int)$m['id']!==$uid)$rows[]=['id'=>(int)$m['id'],'name'=>ppqMsgName($m)];
  usort($rows,fn($x,$y)=>strcoll($x['name'],$y['name']));return ['contacts'=>$rows,'me'=>$uid];
 }
 if($a==='msg_list'){
  $rows=[];foreach($threads as $t)if(in_array($uid,$t['members'],true)&&empty($t['hidden'][(string)$uid]))$rows[]=ppqMsgThread($db,$t,$uid,false);
  usort($rows,fn($x,$y)=>strcmp($y['updated'],$x['updated']));return ['threads'=>$rows,'me'=>$uid,'unread'=>ppqMsgUnread($db,$uid)];
 }
 if($a==='msg_get'){
  $i=$find(val('id',40));$t=&$threads[$i];$last=end($t['messages']);
  if($last&&(int)($t['read'][(string)$uid]??0)<(int)$last['id'])$t['read'][(string)$uid]=(int)$last['id'];
  $r=ppqMsgThread($db,$t,$uid,true);unset($t);return ['thread'=>$r,'me'=>$uid];
 }
 if($a==='msg_hide'){$i=$find(val('id',40));$threads[$i]['hidden'][(string)$uid]=true;return ['ok'=>true];}
 if($a==='msg_send'){
  $text=str_replace("\r\n","\n",val('text',8000,false));$docs=ppqMsgIds('docs',10);
  if(trim($text)===''&&!$docs)bad('Écrivez un message ou joignez un document.');
  foreach($docs as $d){$doc=findrow($db['documents']??[],$d);if(!$doc||!empty($doc['youtube_id'])||!categoryVisible(findrow($db['categories']??[],$doc['category_id']??0),$u))bad('Document introuvable.',404);}
  $now=date('c');$tid=val('thread',40,false);
  if($tid!==''){$i=$find($tid);}
  else{
   $to=ppqMsgIds('to',200);if(!$to)bad('Choisissez au moins un destinataire.');
   foreach($to as $id)if($id===$uid||!ppqMsgEligible(findrow($db['users'],$id)))bad('Destinataire invalide.');
   if(count($threads)>=20000)bad('Limite de conversations atteinte.');
   $members=array_values(array_unique([$uid,...$to]));sort($members);
   $threads[]=['id'=>bin2hex(random_bytes(10)),'subject'=>val('subject',150,false),'members'=>$members,'created_by'=>$uid,'created'=>$now,'updated'=>$now,'seq'=>0,'messages'=>[],'read'=>[],'hidden'=>[]];
   $i=array_key_last($threads);
  }
  $t=&$threads[$i];if(count($t['messages'])>=5000)bad('Conversation trop longue : commencez-en une nouvelle.');
  $t['seq']=(int)($t['seq']??0)+1;$t['messages'][]=['id'=>$t['seq'],'from'=>$uid,'text'=>$text,'docs'=>$docs,'at'=>$now];
  $t['updated']=$now;$t['read'][(string)$uid]=$t['seq'];$t['hidden']=[];
  $r=ppqMsgThread($db,$t,$uid,true);unset($t);return ['thread'=>$r,'me'=>$uid];
 }
 bad('Action inconnue',404);
}
