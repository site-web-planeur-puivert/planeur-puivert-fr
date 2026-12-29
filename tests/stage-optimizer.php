<?php
declare(strict_types=1);
define('PUIVERT_INTERNAL_API',true);
$source=file_get_contents(__DIR__.'/../www/api.php');
function part($s,$a,$b){$i=strpos($s,$a);return substr($s,$i,strpos($s,$b,$i)-$i);}
eval(part($source,'class ApiError','function initial('));
eval(part($source,'function stageDays(', "require_once __DIR__.'/billing.php'"));
define('PUIVERT_CC_API',true);
require __DIR__.'/../www/clic-clac.php';
require __DIR__.'/../www/stage-optimizer.php';
function packDayList($db,$d){return [];}
function ok($x,$label){if(!$x)throw new RuntimeException('FAILED '.$label);echo "OK $label\n";}
function person($id,$years,$roles){return ['id'=>$id,'active'=>true,'birth_date'=>date('Y-m-d',strtotime('-'.$years.' years')),'roles'=>$roles];}
$start=date('Y-m-d',strtotime('next saturday +7 days'));$end=date('Y-m-d',strtotime($start.' +3 days'));$alt=date('Y-m-d',strtotime($start.' +4 days'));$last=date('Y-m-d',strtotime($alt.' +3 days'));
$s=['id'=>1,'title'=>'Test','start'=>$start,'end'=>$last,'open'=>true,'max_participants'=>0];
$m=[person(1,40,['instructeur']),person(2,17,['eleve']),person(3,16,['eleve']),person(4,21,['pilote_brevete']),person(5,20,['pilote_brevete']),person(6,35,['pilote_brevete'])];
$db=['users'=>$m,'stages'=>[$s],'stage_requests'=>[],'roomStays'=>[],'room_capacities'=>array_fill_keys(range(2,11),2)];
function req($id,$start,$end,$roles,$group,$second=null){return ['id'=>$id,'stage_id'=>1,'member_id'=>$id,'start'=>$start,'end'=>$end,'lodging'=>true,'status'=>'pending','stay_id'=>null,'note'=>'','meals'=>true,'stage_roles'=>$roles,'room_group'=>$group,'second'=>$second,'choice_mode'=>true];}
$db['stage_requests']=[req(1,$start,$last,['instructeur'],'garcons'),req(2,$start,$end,['eleve'],'garcons'),req(3,$start,$end,['eleve'],'filles'),req(4,$start,$end,['pilote_brevete'],'garcons'),req(5,$start,$end,['pilote_brevete'],'garcons'),req(6,$start,$end,['pilote_brevete'],'garcons')];
$before=$db;$p=spPlan($db,$s);ok($db===$before,'preview does not mutate');$rows=array_column($p['rows'],null,'id');ok(count($rows)===6&&array_sum(array_column($rows,'wish'))===6,'all six accepted');
ok($rows[1]['room']!==$rows[2]['room']&&$rows[2]['room']!==$rows[3]['room']&&$rows[2]['room']!==$rows[4]['room'],'single / age / group separated');
ok($rows[4]['room']===$rows[5]['room'],'compatible adults packed');
ok($rows[6]['room']!==$rows[4]['room']&&$rows[6]['room']!==$rows[1]['room'],'over 30 exclusive');
$bad=$p['rows'];foreach($bad as &$r)if($r['id']===3)$r['room']=$rows[2]['room'];unset($r);try{spApply($db,$s,$bad);throw new Exception('expected rejection');}catch(ApiError $e){ok($db===$before,'invalid proposal rejected without changes');}
$res=spApply($db,$s,$p['rows']);ok($res['approved']===6&&count($db['roomStays'])===6,'atomic acceptance');
ok(spClass($db,$m[1],$before['stage_requests'][1])==='minor-garcons','minor group');
try{spChoice($s,$m[1],$start,date('Y-m-d',strtotime($start.' +2 days')),true);throw new Exception('expected refusal');}catch(ApiError $e){ok(true,'minor three days refused');}
spChoice($s,$m[1],$start,$end,true);ok(true,'minor four days starting Saturday accepted');
$other=$before;$other['stage_requests']=[$before['stage_requests'][0],req(4,$start,$end,['pilote_brevete'],'garcons',['start'=>$alt,'end'=>$last])];$other['stages'][0]['max_participants']=1;
$other['stage_requests'][0]['end']=$end;$p=spPlan($other,$other['stages'][0]);$r=array_column($p['rows'],null,'id');ok($r[1]['wish']===1&&$r[4]['wish']===2,'second wish chosen under capacity and instructor priority');
$other['stage_requests'][1]['second']=null;$p=spPlan($other,$other['stages'][0]);$r=array_column($p['rows'],null,'id');ok($r[4]['wish']===0,'waitlist when no feasible alternative');
$csv="member_id;start;end;second_start;second_end;lodging;room_group;roles;meal_choice;training_module;training_goal;note\n4;$start;$end;;;0;;pilote_brevete;none;;;";
$empty=$before;$empty['stage_requests']=[];ok(count(spCsv($empty,$s,$csv))===1,'CSV dry import');
