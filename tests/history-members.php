<?php
require __DIR__.'/../www/board-history.php';
require __DIR__.'/../www/history-members.php';
class ApiError extends RuntimeException {}
function bad($msg,$status=400){throw new ApiError($msg,$status);}
function nextid(&$db,$key){$db['seq'][$key]??=max([0,...array_column($db[$key],'id')]);return ++$db['seq'][$key];}
function ok($x,$m){if(!$x)throw new RuntimeException($m);}
$old=['id'=>1,'prenom'=>'Éric','nom'=>'Noël','roles'=>['instructeur'],'active'=>1,'username'=>'member@example.invalid','email'=>'member@example.invalid'];
$d=['users'=>[$old],'flight_board'=>[['id'=>1,'pilot_id'=>1]],'givav_history'=>true];
$src="prenom;nom\nEric;NOEL\nAnaïs;DE TEST\nAnais;De Test\nJean-Pierre;D'Exemple\n";
$before=$d;$p=ppqRosterImport($d,$src,true);ok($before===$d&&$p['created']===2&&$p['existing']===1,'preview');
$p=ppqRosterImport($d,$src,false);ok(count($d['users'])===3&&$d['flight_board']===$before['flight_board']&&$d['givav_history_link_paused'],'create without touching board');
ok($d['users'][0]===$old,'existing member unchanged');
$i=ppqRosterClaimIndex($d['users'],'ANAÏS','de test');ok($i===1,'accent insensitive match');$m=&$d['users'][$i];ok(!$m['active']&&!$m['email']&&!$m['roles']&&!$m['pending_approval'],'historical only');$m['roles']=['pilote_brevete'];
ppqRosterClaim($m,'claim@example.invalid','Anaïs','De Test','0123456789','2000-01-01','hash');
ok($m['id']===2&&!$m['active']&&$m['pending_approval']&&$m['requested_roles']===['pilote_brevete'],'registration keeps identity and roles without access');
ok(ppqRosterClaimIndex($d['users'],'Anais','de test')===null,'no repeated claim');
try{ppqRosterApprove($m);throw new Exception('approved unverified');}catch(ApiError $e){}
$m['email_verified']=true;ppqRosterApprove($m);ok(!$m['history_profile']&&!$m['history_claim_pending']&&$m['roles']===['pilote_brevete'],'approved record retains roles');unset($m);
$p=ppqRosterImport($d,$src,false);ok($p['created']===0&&$p['existing']===3,'replay no duplicates');
$d['users'][]=['id'=>9,'prenom'=>'Jean-Pierre','nom'=>"D'Exemple",'active'=>1,'username'=>'another@example.invalid'];
ok(ppqRosterClaimIndex($d['users'],'Jean-Pierre',"D'Exemple")===null,'homonyms blocked');$p=ppqRosterImport($d,$src,true);ok($p['conflicts']===1,'homonym reported');echo "Fiches historiques OK\n";
