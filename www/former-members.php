<?php
declare(strict_types=1);
// Deleted members keep their name on the flights already logged. If the same person registers again,
// the flights are handed over to the new account, once the club has approved it.
const PPQ_CREW_FIELDS=['pilot_id','second_id','operator_id'];
function ppqFormerCrew(array $rows): array {
 $ids=[];foreach($rows as $r)foreach(PPQ_CREW_FIELDS as $k)if(!empty($r[$k]))$ids[(int)$r[$k]]=true;return $ids;
}
function ppqFormerFlightIds(array $db): array {
 return ppqFormerCrew($db['flight_board']??[])+ppqFormerCrew($db['challes_board']['flight_board']??[]);
}
function ppqFormerNames(array $db,array $ids): array {
 $out=[];foreach($db['former_members']??[] as $f)if(isset($ids[(int)$f['id']]))$out[]=['id'=>$f['id'],'name'=>$f['name']];return $out;
}
function ppqFormerRemember(array &$db,array $m): void {
 // A deleted identifier still used by flights must never be given to somebody else.
 $db['seq']['users']??=max([0,...array_column($db['users'],'id')]);
 $id=(int)$m['id'];if(!isset(ppqFormerFlightIds($db)[$id]))return;
 $name=trim(trim((string)($m['prenom']??'')).' '.trim((string)($m['nom']??'')));
 // Another account with the same name: impossible to tell whose flights they are, so never hand them over.
 // A record without an account is only a name, so its flights may go to the one real account of that name.
 $others=ppqHistoryNameMap($db['users'])[ppqHistoryNorm($name)]??[];unset($others[$id]);
 $db['former_members'][]=['id'=>$id,'name'=>$name?:'Ancien membre','birth_date'=>(string)($m['birth_date']??''),'relink'=>$name!==''&&empty($m['demo_stage_member'])&&(!$others||!empty($m['history_profile'])),'deleted_at'=>date('c')];
}
// Members deleted before this file existed: recover their name from the activity log or the GIVAV import.
function ppqFormerRecover(array &$db): void {
 if(!empty($db['former_members_recovered']))return;$db['former_members_recovered']=true;
 $missing=array_diff_key(ppqFormerFlightIds($db),array_flip(array_column($db['users'],'id')),array_flip(array_column($db['former_members']??[],'id')));if(!$missing)return;
 $names=[];
 foreach($db['flight_board']??[] as $r)foreach(['pilot','second','operator'] as $role){$id=(int)($r[$role.'_id']??0);$full=(string)($r['history_'.$role.'_full']??'');if(isset($missing[$id])&&$full!==''&&empty($r['history_manual_'.$role]))$names[$id]=$full;}
 foreach($db['activity_log']??[] as $e)if(($e['action']??'')==='Suppression membre'&&preg_match('/^(.+) \(#(\d+)\)$/uD',(string)($e['target']??''),$v)&&isset($missing[(int)$v[2]])&&!str_contains($v[1],'@'))$names[(int)$v[2]]=$v[1];
 $map=ppqHistoryNameMap($db['users']);
 // An account already bearing that name may be somebody else: keep the name only.
 foreach($names as $id=>$name)$db['former_members'][]=['id'=>$id,'name'=>$name,'birth_date'=>'','relink'=>empty($map[ppqHistoryNorm($name)]),'deleted_at'=>''];
}
function ppqFormerSync(array &$db): int {
 ppqFormerRecover($db);if(empty($db['former_members']))return 0;
 $map=ppqHistoryNameMap($db['users'],true);$count=array_count_values(array_map(fn($f)=>ppqHistoryNorm($f['name']),$db['former_members']));$moves=[];
 foreach($db['former_members'] as $i=>$f){
  if(empty($f['relink'])||$count[ppqHistoryNorm($f['name'])]>1)continue; // Two former members with one name: undecidable.
  $id=ppqHistoryAccount($map,$f['name']);if(!$id)continue;$m=findrow($db['users'],$id);
  if($f['birth_date']!==''&&!empty($m['birth_date'])&&$m['birth_date']!==$f['birth_date'])continue; // Homonym.
  $moves[(int)$f['id']]=$id;unset($db['former_members'][$i]);
 }
 if(!$moves)return 0;$db['former_members']=array_values($db['former_members']);$linked=0;
 $move=function(array &$rows)use($moves,&$linked){foreach($rows as &$r)foreach(PPQ_CREW_FIELDS as $k)if(isset($moves[(int)($r[$k]??0)])){$r[$k]=$moves[(int)$r[$k]];$linked++;}unset($r);};
 if(isset($db['flight_board']))$move($db['flight_board']);if(isset($db['challes_board']['flight_board']))$move($db['challes_board']['flight_board']);
 return $linked;
}
