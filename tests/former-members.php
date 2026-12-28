<?php
require __DIR__.'/../www/board-history.php';
require __DIR__.'/../www/former-members.php';
class ApiError extends RuntimeException {}
function bad($msg,$status=400){throw new ApiError($msg,$status);}
function findrow($rows,$id){foreach($rows as $r)if($r['id']===$id)return $r;return null;}
function ok($x,$m){if(!$x)throw new RuntimeException($m);}
function member($id,$first,$last,$more=[]){return $more+['id'=>$id,'username'=>'m'.$id.'@example.invalid','prenom'=>$first,'nom'=>$last,'active'=>1,'birth_date'=>'1980-01-01'];}
function remove(&$d,$id){ppqFormerRemember($d,findrow($d['users'],$id));$d['users']=array_values(array_filter($d['users'],fn($m)=>$m['id']!==$id));}
$start=['users'=>[member(1,'Éric','Noël'),member(2,'Anne','Test'),member(3,'Sans','Vol')],'flight_board'=>[['id'=>1,'pilot_id'=>2,'second_id'=>1,'operator_id'=>0],['id'=>2,'pilot_id'=>2,'operator_id'=>1]],'challes_board'=>['flight_board'=>[['id'=>1,'pilot_id'=>1]]]];
$d=$start;remove($d,3);ok(empty($d['former_members'])&&$d['seq']['users']===3,'no flight, nothing kept, identifier reserved');
remove($d,1);ok($d['flight_board']===$start['flight_board'],'flights untouched');ok(ppqFormerNames($d,ppqFormerCrew($d['flight_board']))===[['id'=>1,'name'=>'Éric Noël']],'name kept');
ok(ppqFormerSync($d)===0,'nobody to link');
$gone=$d;
$d['users'][]=member(9,'ERIC','NOEL',['active'=>0,'pending_approval'=>true]);ok(ppqFormerSync($d)===0,'not before approval');
$d['users'][1]['active']=1;$d['users'][1]['pending_approval']=false;ok(ppqFormerSync($d)===3,'all flights recovered');
ok($d['flight_board'][0]['second_id']===9&&$d['flight_board'][1]['operator_id']===9&&$d['challes_board']['flight_board'][0]['pilot_id']===9&&$d['flight_board'][0]['pilot_id']===2&&$d['former_members']===[],'only their flights');
$d=$gone;$d['users'][]=member(9,'Eric','Noel',['birth_date'=>'1999-01-01']);ok(ppqFormerSync($d)===0&&count($d['former_members'])===1,'other birth date blocked');
$d=$gone;$d['users'][]=member(9,'Eric','Noel');$d['users'][]=member(10,'Eric','Noel');ok(ppqFormerSync($d)===0,'two candidates blocked');
$d=$start;$d['users'][]=member(9,'Eric','Noel');remove($d,1);ok(ppqFormerSync($d)===0,'existing homonym blocked');
$d=$start;$d['users'][0]['history_profile']=true;$d['users'][0]['active']=0;$d['users'][0]['birth_date']='';$d['users'][]=member(9,'Eric','Noel');remove($d,1);ok(ppqFormerSync($d)===3,'record without account merges into the real one');
// Deleted before the feature: name recovered from the activity log or from GIVAV.
$d=$start;array_shift($d['users']);$d['activity_log']=[['action'=>'Suppression membre','target'=>'Éric Noël (#1)']];ppqFormerSync($d);ok(ppqFormerNames($d,[1=>true])[0]['name']==='Éric Noël','recovered from log');
$d=$start;array_shift($d['users']);$d['flight_board'][0]['history_second_full']='NOEL Eric';ppqFormerSync($d);$d['users'][]=member(9,'Éric','Noël');ok(ppqFormerSync($d)===3,'recovered from GIVAV');
echo "Anciens membres OK\n";
