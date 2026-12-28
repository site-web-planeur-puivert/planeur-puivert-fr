<?php
require __DIR__.'/../www/board-history.php';
class ApiError extends RuntimeException {}
function bad($msg,$status=400){throw new ApiError($msg,$status);}
function dateok($d){return preg_match('/^\d{4}-\d{2}-\d{2}$/D',$d)&&checkdate((int)substr($d,5,2),(int)substr($d,8,2),(int)substr($d,0,4));}
function minutes($t){return (int)substr($t,0,2)*60+(int)substr($t,3,2);}
function ok($x,$m){if(!$x)throw new RuntimeException($m);}
function refused($r,$m){global $member;try{ppqPlaneCrew($r,$member,true);}catch(ApiError $e){return;}throw new RuntimeException($m);}
$member=function($id,$roles=[]){if($id===2&&$roles)bad('Qualification');};
$crew=fn($r)=>ppqPlaneCrew($r,$member,true);
$c=$crew(['type'=>'CDB','pilot_id'=>2,'second_id'=>3,'passenger'=>' Anne  Test , ,Éric Noël,Léa']);
ok($c['passenger']==='Anne Test, Éric Noël, Léa'&&$c['second_id']===0&&$c['launch']==='Autonome','CDB with three passengers');
ok($crew(['type'=>'CDB','pilot_id'=>2])['passenger']==='','passengers are optional');
refused(['type'=>'CDB','pilot_id'=>2,'passenger'=>'a,b,c,d'],'four passengers');
ok($crew(['type'=>'Convoyage','pilot_id'=>2,'passenger'=>'a'])['passenger']==='','passengers only as CDB');
ok($crew(['type'=>'DC','pilot_id'=>2,'second_id'=>3])['second_id']===3,'DC');
refused(['type'=>'DC','pilot_id'=>2],'DC without student');refused(['type'=>'DC','pilot_id'=>2,'second_id'=>2],'same person');refused(['type'=>'Convoyage'],'no pilot');
refused(['type'=>'Remorquage','pilot_id'=>2],'tow qualification');ok($crew(['type'=>'Remorquage','pilot_id'=>1])['pilot_id']===1,'tow pilot');
// A GIVAV replay keeps the type chosen on the site.
$h=['date','planche_source','immatriculation','type_machine','heure_decollage','heure_atterrissage','type_vol','pilote_1_givav','pilote_1_nom_complet','pilote_1_correspondance','pilote_2_givav','pilote_2_nom_complet','pilote_2_correspondance','passager_ou_precision','mode_lancement','remorqueur_immatriculation','operateur_lancement_givav','operateur_lancement_nom_complet','operateur_correspondance','centiemes_remorquage','equipage_source','lancement_source'];
$csv=implode(';',$h)."\n".implode(';',['2020-02-01','10','F-GPPQ','RALLYE','10:00','10:40','Vol en Solo','D. TEST','','','','','','','','','','','','','',''])."\n";
$db=['users'=>[],'flight_board'=>[]];ppqHistoryImport($db,$csv,1,false);ok($db['flight_board'][0]['type']==='Solo','import');
$db['flight_board'][0]['type']='CDB';$db['flight_board'][0]['passenger']='Anne, Léa';ppqHistoryImport($db,$csv,1,false);
ok($db['flight_board'][0]['type']==='CDB'&&$db['flight_board'][0]['passenger']==='Anne, Léa','type kept');
echo "Vols avion OK\n";
