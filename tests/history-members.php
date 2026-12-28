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

$account=['id'=>42,'username'=>'member@example.invalid','email'=>'member@example.invalid','email_verified'=>true,'active'=>1,'prenom'=>'Tema','nom'=>'Exemple','hash'=>'account-password-hash','roles'=>['eleve'],'access_board_manage'=>false,'dues_club'=>'yes'];
$historic=['id'=>17,'username'=>'historique-17','prenom'=>'Témaéva','nom'=>'EXEMPLE','history_profile'=>true,'active'=>0,'email'=>'','roles'=>['eleve_solo','is_admin'],'dues_club'=>'no','dues_fed'=>'yes'];
$db=['users'=>[$historic,$account],'flight_board'=>[['id'=>100,'pilot_id'=>17,'second_id'=>7,'operator_id'=>8,'hundredths'=>15,'departure'=>'12:00:00'],['id'=>101,'pilot_id'=>6,'second_id'=>17],['id'=>102,'pilot_id'=>6,'operator_id'=>17],['id'=>103,'pilot_id'=>42]],'passenger_history'=>[['id'=>100,'pilot_id'=>17]],'board_distribution'=>[['pilot_id'=>17]],'board_queues'=>['2026-06-01|F-TEST'=>[['second_id'=>17]]],'member_releases'=>[17=>['type'=>['ASK21'=>['date'=>'2026-01-01']]],42=>['launch'=>['Treuil'=>['date'=>'2026-02-01']]]]];
ok(ppqRosterMergeCandidate($db,$account)===null,'no fuzzy matching for nickname');
$target=$account;$target['prenom']='TEMAEVA';$target['nom']='exemple';
$c=ppqRosterMergeCandidate($db,$target);ok($c['id']===17&&$c['flights']===3,'corrected exact name finds provisional account');
$already=$db;$already['users'][1]=$target;ok(ppqRosterMergeCandidate($already,$target)['id']===17,'previously corrected account can merge without another rename');
$ambiguous=$db;$ambiguous['users'][]=array_replace($target,['id'=>43]);ok(ppqRosterMergeCandidate($ambiguous,$target)===null,'second real member blocks merge');
$claimed=$db;$claimed['users'][0]['history_claim_pending']=true;ok(ppqRosterMergeCandidate($claimed,$target)===null,'pending claimant not eligible');
$conflict=$db;$conflict['flight_board'][]=['pilot_id'=>17,'second_id'=>42];$before=$conflict;$memberBefore=$target;
try{ppqRosterMerge($conflict,$target,17);throw new Exception('conflicting crew merged');}catch(ApiError $e){ok($e->getCode()===409,'conflict rejected');}
ok($conflict===$before&&$target===$memberBefore,'atomic conflict rejection');
$other=$db;$other['roomStays']=[['member_id'=>17]];$before=$other;
try{ppqRosterMerge($other,$target,17);throw new Exception('unreviewed stay merged');}catch(ApiError $e){ok($e->getCode()===409,'non-flight reference rejected');}
ok($other===$before,'no unrelated data lost');
ppqRosterMerge($db,$target,17);
ok(count($db['users'])===1&&$db['users'][0]['id']===42,'keep actual login account, drop only provisional record');
ok($target['hash']===$account['hash']&&$target['email']===$account['email']&&!$target['access_board_manage']&&$target['roles']===['eleve','eleve_solo'],'preserve account and merge only actual qualifications');
ok($target['dues_club']==='yes'&&$target['dues_fed']==='yes','existing dues take precedence');
ok(array_column($db['flight_board'],'id')===[100,101,102,103]&&$db['flight_board'][0]['pilot_id']===42&&$db['flight_board'][0]['hundredths']===15&&$db['flight_board'][1]['second_id']===42&&$db['flight_board'][2]['operator_id']===42&&$db['flight_board'][3]['pilot_id']===42,'all crew positions reassigned without rewriting flights');
ok($db['passenger_history'][0]['pilot_id']===42&&$db['board_distribution'][0]['pilot_id']===42&&$db['board_queues']['2026-06-01|F-TEST'][0]['second_id']===42,'other flight references preserved');
ok(!isset($db['member_releases'][17])&&isset($db['member_releases'][42]['type']['ASK21'],$db['member_releases'][42]['launch']['Treuil']),'manual releases retained');
$db['users'][0]=$target;ok(ppqRosterMergeCandidate($db,$target)===null,'no repeated merge');
echo "Fusion après correction de l’identité OK\n";
