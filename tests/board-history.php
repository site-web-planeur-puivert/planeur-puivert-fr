<?php
require __DIR__.'/../www/board-history.php';
class ApiError extends RuntimeException {}
function bad($msg,$status=400){throw new ApiError($msg,$status);}
function dateok($d){return preg_match('/^\d{4}-\d{2}-\d{2}$/D',$d)&&checkdate((int)substr($d,5,2),(int)substr($d,8,2),(int)substr($d,0,4));}
function minutes($t){return (int)substr($t,0,2)*60+(int)substr($t,3,2);}
function ok($x,$m){if(!$x)throw new RuntimeException($m);}
function member($id,$first,$last){return ['id'=>$id,'prenom'=>$first,'nom'=>$last,'active'=>true];}
$header=['date','planche_source','immatriculation','type_machine','heure_decollage','heure_atterrissage','type_vol','pilote_1_givav','pilote_1_nom_complet','pilote_1_correspondance','pilote_2_givav','pilote_2_nom_complet','pilote_2_correspondance','passager_ou_precision','mode_lancement','remorqueur_immatriculation','operateur_lancement_givav','operateur_lancement_nom_complet','operateur_correspondance','centiemes_remorquage','equipage_source','lancement_source'];
$fp=fopen('php://temp','w+');fputcsv($fp,$header,';','"','');
foreach(['VI Club','VI Perso','Vol Cadeau',"Vol d'Essais","Vol d'Instruction"] as $i=>$type)fputcsv($fp,['2020-02-01','10','F-TEST','SF 34',sprintf('10:%02d',$i*10),sprintf('10:%02d',$i*10+5),$type,'D. EXEMPLE','Exemple Éric','Unique dans le trombinoscope','A. DOUBLE','Double Anne','Unique dans le trombinoscope','Passager fictif','Treuil','','','','','','',''],';','"','');
rewind($fp);$csv=stream_get_contents($fp);
$db=['users'=>[member(1,'Eric','Exemple'),member(2,'Anne','Double'),member(3,'Anne','Double')],'flight_board'=>[['id'=>1,'date'=>'2020-02-01','aircraft'=>'F-TEST','departure'=>'10:01:00','arrival'=>'10:05:00','ogn_key'=>'test','type'=>'Solo']]];
$before=$db;$p=ppqHistoryImport($db,$csv,1,true);ok($before===$db,'preview changed state');ok($p['added']===4&&$p['updated']===1,'import totals');
ppqHistoryImport($db,$csv,1,false);ok(count($db['flight_board'])===5,'merged count');ok($db['flight_board'][0]['pilot_id']===1&&$db['flight_board'][0]['passenger']==='Passager fictif'&&$db['flight_board'][0]['type']==='VI','VI/identity');ok($db['flight_board'][1]['type']==='VI perso'&&$db['flight_board'][2]['type']==='Vol cadeau'&&$db['flight_board'][3]['type']==='Vol d’essai','types');ok($db['flight_board'][4]['second_id']===0,'homonym');$p=ppqHistoryImport($db,$csv,1,false);ok($p['skipped']===5,'idempotence');ok(ppqHistoryNorm('Éric Noël')===ppqHistoryNorm('Eric Noel'),'accents');array_pop($db['users']);ppqHistoryLink($db);ok($db['flight_board'][4]['second_id']===2,'new unique member');$db['flight_board'][0]['type']='Solo';$p=ppqHistoryImport($db,$csv,1,false);ok($db['flight_board'][0]['type']==='VI'&&$p['updated']>=1,'GIVAV takes priority on known identity');
$amb=['users'=>[],'flight_board'=>[['id'=>1,'date'=>'2020-02-01','aircraft'=>'F-TEST','departure'=>'10:00:00','arrival'=>'10:05:00'],['id'=>2,'date'=>'2020-02-01','aircraft'=>'F-TEST','departure'=>'10:00:30','arrival'=>'10:05:30']]];$amb['flight_board'][]=['id'=>3,'date'=>'2020-02-01','aircraft'=>'F-TEST','departure'=>'12:00:00','arrival'=>'12:05:00'];$amb['flight_board'][1]['ogn_key']='dup';
$p=ppqHistoryImport($amb,$csv,1,false);ok($p['conflicts']===0&&$p['resolved']===1&&$p['replaced']===1,'GIVAV resolves duplicates');
ok(count($amb['flight_board'])===6&&count($amb['givav_replaced'])===1&&!empty($amb['board_ogn_deleted']['dup']),'duplicate archived, unrelated flight kept');
$p=ppqHistoryImport($amb,$csv,1,false);ok($p['skipped']===5&&$p['replaced']===0&&count($amb['givav_replaced'])===1,'idempotent after replacement');
// A confirmed CSV must replace an existing wrong tow pilot without duplicating the flight.
$header2=array_merge($header,['instructeur_superviseur_givav','instructeur_superviseur_nom_complet','superviseur_remorque_givav','superviseur_remorque_nom_complet']);
$fp=fopen('php://temp','w+');fputcsv($fp,$header2,';','"','');
fputcsv($fp,['2020-06-10','10','F-TEST','SF 34','13:53','14:43',"Vol d'Instruction",'D. EXEMPLE','Exemple Éric','Unique dans le trombinoscope','CLAR (F)','CLAR FRANCIS','Déduit du remorqueur confirmé et du vol d’instruction','','Remorqué','F-TOW','CLAR (F)','CLAR FRANCOISE','Confirmé manuellement (Google Sheets)','11','','','CLAR (F)','CLAR FRANCIS','',''],';','"','');
rewind($fp);$clarCsv=stream_get_contents($fp);
$clar=['users'=>[member(1,'Eric','Exemple'),member(4,'Francis','Clar'),member(5,'Françoise','Clar')],'flight_board'=>[['id'=>12,'givav_key'=>'2020-06-10|F-TEST|13:53','date'=>'2020-06-10','aircraft'=>'F-TEST','departure'=>'13:53:00','arrival'=>'14:43:00','operator_id'=>4,'history_manual_operator'=>true]]];
$oldClar=$clar;$p=ppqHistoryImport($clar,$clarCsv,1,true);ok($clar===$oldClar&&$p['updated']===1,'confirmed correction preview');
$p=ppqHistoryImport($clar,$clarCsv,1,false);$f=$clar['flight_board'][0];ok($p['updated']===1&&count($clar['flight_board'])===1&&$f['id']===12&&$f['operator_id']===5&&$f['second_id']===4&&$f['hundredths']===11&&$f['history_supervisor']==='CLAR FRANCIS','confirmed names overwrite existing operator and preserve flight');
$p=ppqHistoryImport($clar,$clarCsv,1,false);ok($p['skipped']===1,'confirmed correction idempotent');
echo "Historique GIVAV OK\n";
