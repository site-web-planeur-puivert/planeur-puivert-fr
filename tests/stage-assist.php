<?php
declare(strict_types=1);
// Isolated: helpers only, no database, no mail sent.
define('PUIVERT_INTERNAL_API',true);define('PUIVERT_CC_API',true);
$source=file_get_contents(__DIR__.'/../www/api.php');
function part($s,$a,$b){$i=strpos($s,$a);return substr($s,$i,strpos($s,$b,$i)-$i);}
eval(part($source,'class ApiError','function initial('));
eval(part($source,'function stageDays(', "require_once __DIR__.'/billing.php'"));
eval(part($source,'function ppqMailPreferenceEnabled','function notifyAdminsNewAccount'));
foreach(['clic-clac','stage-optimizer','stage-assist','stage-mail'] as $f)require __DIR__.'/../www/'.$f.'.php';
eval(part($source,'function moduleRight(','function saveModuleRights'));
function packDayList($db,$d){return [];}
function ppqSiteUrl(){return 'https://example.invalid';}
function ok($x,$label){if(!$x)throw new RuntimeException('FAILED '.$label);echo "OK $label\n";}
function refused($fn,$label){try{$fn();}catch(ApiError $e){echo "OK $label\n";return $e->getMessage();}throw new RuntimeException('FAILED '.$label);}
function person($id,$years,$roles){return ['id'=>$id,'username'=>'m'.$id,'prenom'=>'P'.$id,'nom'=>'N'.$id,'email'=>'m'.$id.'@example.invalid','active'=>true,'birth_date'=>date('Y-m-d',strtotime('-'.$years.' years')),'roles'=>$roles];}
$start=date('Y-m-d',strtotime('next saturday +7 days'));$end=date('Y-m-d',strtotime($start.' +3 days'));
$s=['id'=>1,'title'=>'Test','start'=>$start,'end'=>$end,'open'=>true,'max_participants'=>0];
function req($id,$mid,$roles,$group,$x=[]){global $start,$end;return $x+['id'=>$id,'stage_id'=>1,'member_id'=>$mid,'start'=>$start,'end'=>$end,'lodging'=>true,'status'=>'pending','stay_id'=>null,'note'=>'','meals'=>true,'stage_roles'=>$roles,'room_group'=>$group,'second'=>null,'choice_mode'=>true];}
$db=['users'=>[person(1,40,['instructeur']),person(2,16,['eleve']),person(3,15,['eleve']),person(4,25,['pilote_brevete']),person(5,30,['treuilleur'])],'stages'=>[$s],'roomStays'=>[],'room_capacities'=>array_fill_keys(range(2,11),2),
 'stage_requests'=>[req(1,1,['instructeur'],'garcons'),req(2,2,['eleve'],'garcons'),req(3,3,['eleve'],'filles'),req(4,4,['pilote_brevete'],'garcons',['note'=>'À lire'])]];
$admin=['id'=>9,'is_admin'=>true,'active'=>true];
$contact=['guardian'=>'Parent','phone'=>'06 12 34 56 78','email'=>'parent@example.invalid'];
function act($a,$post,$u=null,$isAdmin=true){global $db,$admin;$_POST=$post+['stage_id'=>'1'];return stageActions($db,$a,$u??$admin,$isAdmin);}
function states($r){return array_column($r['rows'],'state','id');}

$r=act('stage_assist',[]);ok(states($r)===[1=>'ready',2=>'check',3=>'check',4=>'check'],'minors without contact or referent, and notes, go to a human');
ok(count($r['nights'])===3&&$r['peak_minors']===2,'uncovered nights detected');
refused(fn()=>act('stage_settings',['referents'=>'[2]','acm_declared'=>'0']),'minor refused as referent');
refused(fn()=>act('stage_assist',[],$db['users'][3],false),'assistant refused to members');
act('stage_settings',['referents'=>'[1]','acm_declared'=>'0','max_minors'=>'1']);
refused(fn()=>act('stage_minor_save',['guardian'=>json_encode(['email'=>'x']+$contact)],$db['users'][1],false),'invalid guardian mail refused');
act('stage_minor_save',['guardian'=>json_encode($contact)],$db['users'][1],false);
refused(fn()=>act('stage_minor_save',['guardian'=>json_encode($contact)],$db['users'][3],false),'adult has no guardian record');
$r=act('stage_assist',[]);refused(fn()=>act('stage_assist_approve',['snapshot'=>$r['snapshot'],'ids'=>'[4]']),'a request needing a human cannot be validated in bulk');
refused(fn()=>act('stage_assist_approve',['snapshot'=>str_repeat('0',64),'ids'=>'[1]']),'stale list refused');
act('stage_assist_approve',['snapshot'=>$r['snapshot'],'ids'=>'[1]']);ok($db['stage_requests'][0]['status']==='approved'&&empty($db['stage_requests'][3]['waitlisted']),'others stay pending, not wait-listed');
$r=act('stage_assist',[]);$st=states($r);ok($st[2]==='ready'&&$st[3]==='wait','covered minor is ready, minor cap respected');
ok(str_contains($r['rows'][array_search(3,array_column($r['rows'],'id'))]['reasons'][0],'mineurs'),'waiting reason explained');
$before=$db;act('stage_assist_approve',['snapshot'=>$r['snapshot'],'ids'=>'[2]']);$jobs=stageMailJobs($before,$db,'stage_assign');
ok(array_column($jobs,'kind')===['approved','guardian']&&$jobs[1]['member']['email']==='parent@example.invalid'&&count($jobs[1]['missing'])===3,'member and guardian informed on approval');
$before=$db;act('stage_remind',[]);ok(array_column(stageMailJobs($before,$db,'stage_remind'),'kind')===['dossier','dossier'],'reminder reaches member and guardian');
$before=$db;act('stage_call',[]);$jobs=stageMailJobs($before,$db,'stage_call');ok(count($jobs)===1&&$jobs[0]['member']['id']===5&&count($jobs[0]['dates'])===4,'volunteer call targets only missing skills');
foreach($jobs as $j)ok(count(stageMailText($j,fn($d)=>$d)[1])>3,'mail text built');
$d=act('stage_days',[],$db['users'][4],false)['days'];ok($d[0]['need']===true&&$d[0]['minors_full']===true&&!isset($d[0]['people']),'member sees anonymous availability and needs');
// Room options must agree with what stage_assign really accepts.
$db['users'][]=person(6,25,['pilote_brevete']);$db['stage_requests'][]=req(6,6,['pilote_brevete'],'garcons');$db['stage_requests'][]=['id'=>7,'stage_id'=>1,'member_id'=>4,'start'=>$start,'end'=>$end,'lodging'=>true,'status'=>'pending','stay_id'=>null,'note'=>'','meals'=>true];
$db['stage_requests']=array_values(array_filter($db['stage_requests'],fn($r)=>$r['id']!==4));
foreach([1,2,3,6,7] as $rid){$_POST=['request_id'=>(string)$rid];$rooms=(array)saRoomOptions($db,$admin,true)['rooms'];foreach($rooms as $room=>$why){$copy=$db;$_POST=['id'=>(string)$rid,'room'=>(string)$room];try{stageActions($copy,'stage_assign',$admin,true);$real=true;}catch(ApiError $e){$real=false;}if($real!==($why===''))throw new RuntimeException("FAILED room $room for request $rid: $why");}}
ok(true,'room options match the real assignment rules');
$_POST=['request_id'=>'1'];refused(fn()=>saRoomOptions($db,$db['users'][3],false),'room options refused to members');
$db['dietary']=[1=>'Sans porc',2=>'Sans porc',3=>'Sans lait'];$d=stageMeals($db,1);ok((array)$d[1]['diets']['lunch']===['Sans porc'=>2]&&!isset($d[1]['lunch'][0]['member']['dietary']),'diets are anonymous and confirmed only');
$db['stages'][0]['close_on']=date('Y-m-d',strtotime('-1 day'));saAutoClose($db);ok($db['stages'][0]['open']===false,'automatic closing');
$db['stage_requests']=array_values(array_filter($db['stage_requests'],fn($r)=>$r['member_id']!==2));saPrune($db);ok(empty($db['stage_minor_info'][1]),'contact erased on withdrawal');
$db['stage_minor_info'][1][3]=$contact;$db['stages'][0]['end']=date('Y-m-d',strtotime('-31 days'));saPrune($db);ok(!isset($db['stage_minor_info'][1]),'contact erased 30 days after the stage');
