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

define('PUIVERT_INTERNAL_API',true);
require __DIR__.'/../www/givav-sync.php';
function findrow($rows,$id){foreach($rows as $r)if($r['id']===$id)return $r;return null;}
$club=['users'=>[['id'=>1,'prenom'=>'François','nom'=>'TEST'],['id'=>2,'prenom'=>'Anne','nom'=>'TEST']]];
$lists=['pilots'=>[['code'=>'P111','nom_prenom'=>'TEST FRANCOIS','actif'=>1],['code'=>'P222','nom_prenom'=>'TEST ANNE','actif'=>1]],'types'=>[['id_tarif_type_vol'=>9,'nom'=>'Solo','caracteristique'=>1,'planeur'=>1,'tmg'=>1],['id_tarif_type_vol'=>10,'nom'=>'Instruction','caracteristique'=>3,'planeur'=>1,'tmg'=>1]],'aircraft'=>[['immatriculation'=>'F-CKAL','categorie'=>'P','actif'=>1],['immatriculation'=>'F-CHCB','categorie'=>'T','actif'=>1,'saisie_moteur'=>'C']],'winches'=>[['id_treuil'=>3,'actif'=>1,'exterieur'=>0]],'towtypes'=>[]];
$flight=['id'=>5,'date'=>'2020-02-01','aircraft'=>'F-CKAL','departure'=>'10:00:00','arrival'=>'10:40:00','type'=>'Solo','pilot_id'=>1,'operator_id'=>2,'launch'=>'Treuil'];
$built=ppqGivavBuild($club,$flight,[],$lists,23);
ok($built['payload']['planche']===10&&$built['payload']['no_ligne']===23&&$built['payload']['place_1']==='P111'&&$built['payload']['treuilleur']==='P222','GIVAV glider and accented matching');
$tmg=ppqGivavBuild($club,array_replace($flight,['aircraft'=>'F-CHCB','launch'=>'Autonome','hundredths'=>'18']),[],$lists,24);
ok($tmg['payload']['planche']===12&&$tmg['payload']['tps_moteur_cent']===18,'GIVAV SF25');
foreach([array_replace($flight,['givav_key'=>'already-imported']),array_replace($flight,['arrival'=>'']),array_replace($flight,['pilot_id'=>0])] as $badFlight){$failed=false;try{ppqGivavBuild($club,$badFlight,[],$lists,25);}catch(ApiError $e){$failed=true;}ok($failed,'GIVAV blocked incomplete or imported flight');}
$ambiguous=$lists;$ambiguous['pilots'][]=['code'=>'P999','nom_prenom'=>'TEST FRANCOIS','actif'=>1];$failed=false;try{ppqGivavBuild($club,$flight,[],$ambiguous,25);}catch(ApiError $e){$failed=true;}ok($failed,'GIVAV blocks ambiguous member');
$dir=sys_get_temp_dir().'/ppq-givav-test-'.bin2hex(random_bytes(6));mkdir($dir,0700);$markers=[$dir.'/flight',$dir.'/slot'];ppqGivavReserve($markers);$failed=false;try{ppqGivavReserve($markers);}catch(ApiError $e){$failed=true;}ok($failed,'GIVAV refuses duplicate marker');foreach($markers as $marker)unlink($marker);rmdir($dir);
echo "GIVAV : routage, équipage, données requises et anti-doublon OK\n";
