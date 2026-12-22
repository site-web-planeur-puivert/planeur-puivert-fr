<?php
declare(strict_types=1);
// Isolated regression test: executable helpers only, no API startup, DB or I/O.
$source=file_get_contents(__DIR__.'/../www/api.php');
if($source===false)throw new RuntimeException('API missing');
function extractHelpers($source,$first,$last){$start=strpos($source,$first);$end=strpos($source,$last,$start);if($start===false||$end===false)throw new RuntimeException('Helper boundary missing');return substr($source,$start,$end-$start);}
eval(extractHelpers($source,'class ApiError','function initial('));
eval(extractHelpers($source,'function stageDays(', "require_once __DIR__.'/billing.php'"));
function check($b,$msg){if(!$b)throw new Exception('FAILED '.$msg);echo "OK $msg\n";}
$start=date('Y-m-d',strtotime('+2 days'));$end=date('Y-m-d',strtotime('+5 days'));$later=date('Y-m-d',strtotime('+7 days'));
$u=['id'=>1,'active'=>true,'is_admin'=>false];$admin=['id'=>2,'active'=>true,'is_admin'=>true];
$r=['id'=>10,'stage_id'=>1,'member_id'=>1,'start'=>$start,'end'=>$end,'status'=>'approved','lodging'=>false,'stay_id'=>null,'note'=>'','meals'=>false,'stage_roles'=>[]];
$db=['users'=>[$u,$admin],'stages'=>[['id'=>1,'title'=>'Test','start'=>$start,'end'=>$later,'open'=>true]],'stage_requests'=>[$r],'roomStays'=>[]];
$_POST=['id'=>'10','revision'=>stageRevision($r),'start'=>$start,'end'=>$end,'lodging'=>'1'];stageActions($db,'stage_resize',$u,false);
check($db['stage_requests'][0]['extension']['lodging']===true&&$db['stage_requests'][0]['status']==='approved'&&!$db['roomStays'],'lodging change pending, dates retained');
$_POST=['id'=>'10','revision'=>stageRevision($db['stage_requests'][0]),'decision'=>'accept','room'=>'2'];stageActions($db,'stage_extension',$admin,true);
check($db['stage_requests'][0]['lodging']&&count($db['roomStays'])===1&&$db['roomStays'][0]['room']===2,'approve new lodging');
$_POST=['id'=>'10','start'=>$start,'end'=>$end,'lodging'=>'1','room'=>'3','meal_choice'=>'both'];stageActions($db,'stage_assign',$admin,true);
check(count($db['roomStays'])===1&&$db['roomStays'][0]['room']===3,'admin change room');
$_POST=['id'=>'10','revision'=>stageRevision($db['stage_requests'][0]),'start'=>$start,'end'=>$end,'lodging'=>'0'];stageActions($db,'stage_resize',$u,false);
check(count($db['roomStays'])===1&&$db['stage_requests'][0]['extension']['lodging']===false,'keep old room until approved');
$_POST=['id'=>'10','revision'=>stageRevision($db['stage_requests'][0]),'decision'=>'accept'];stageActions($db,'stage_extension',$admin,true);
check(!$db['roomStays']&&!$db['stage_requests'][0]['lodging']&&$db['stage_requests'][0]['status']==='approved','remove accommodation on acceptance');
$db['stage_requests'][0]['status']='pending';
$_POST=['id'=>'10','start'=>$start,'end'=>$end,'lodging'=>'1','meal_choice'=>'both'];stageActions($db,'stage_edit',$admin,true);
check($db['stage_requests'][0]['lodging']&&$db['stage_requests'][0]['status']==='pending'&&!$db['roomStays'],'pending edit does not approve');
