<?php
define('PUIVERT_INTERNAL_API',true);
function dateok($d){return preg_match('/^\d{4}-\d{2}-\d{2}$/D',$d)&&checkdate((int)substr($d,5,2),(int)substr($d,8,2),(int)substr($d,0,4));}
require __DIR__.'/../www/vi-board-status.php';
function check($v,$msg){if(!$v)throw new RuntimeException($msg);echo "OK $msg\n";}
$day='2026-12-29';$at='15:00:00';
$booking=fn($id,$n=1,$pay='Payé',$status='Confirmé')=>['id'=>$id,'nombre'=>$n,'paiement'=>$pay,'statut'=>$status];
$flight=fn($id,$vid,$dep='10:00',$arr='',$type='VI')=>['id'=>$id,'vi_id'=>$vid,'date'=>$day,'departure'=>$dep,'arrival'=>$arr,'type'=>$type,'aircraft'=>'F-CIHG','pilot_id'=>5];
$db=['reservations'=>[$booking(1),$booking(2,2),$booking(3,1,'En attente'),$booking(4,1,'Payé','Effectué'),$booking(5,1,'Remboursé','Annulé')],'board_queues'=>[$day.'|F-CIHG'=>[$flight(100,1)]],'flight_board'=>[]];
ppqViBoardSync($db,$day,$at);check($db['reservations'][0]['statut']==='Confirmé','distribution seul ne change rien');
$db['flight_board']=[$flight(1,1,'',''),$flight(2,1,'16:00'),$flight(3,1,'11:00','','VI perso'),$flight(4,-1)];
ppqViBoardSync($db,$day,$at);check($db['reservations'][0]['statut']==='Confirmé','vol vide, futur, VI perso et extérieur ne valident pas');
$db['flight_board'][]=$flight(5,1,'12:00');ppqViBoardSync($db,$day,$at);check($db['reservations'][0]['statut']==='Effectué','décollage réel suffit');
$p=ppqViBoardPlanning($db['reservations'][0]);check($p['date']===$day&&$p['pilot_id']===5&&$p['actual_departure']==='12:00:00'&&$p['duration']===0,'planning réel sans créneau préalable, sans inventer atterrissage');
$db['flight_board'][]=$flight(6,2,'10:00','10:20');$db['flight_board'][]=$flight(7,2,'10:00','10:20');ppqViBoardSync($db,$day,$at);check($db['reservations'][1]['statut']==='Confirmé'&&count($db['reservations'][1]['board_vi_flights'])===1,'plusieurs vols et doublon');
$db['flight_board'][]=$flight(8,2,'11:00','11:30');$db['flight_board'][]=$flight(9,3,'','12:00');$db['flight_board'][]=$flight(10,5);ppqViBoardSync($db,$day,$at);check($db['reservations'][1]['statut']==='Effectué','deuxième vol effectué');check(ppqViBoardComplete($db['reservations'][2])&&$db['reservations'][2]['paiement']==='En attente'&&$db['reservations'][2]['statut']==='Confirmé','atterrissage réel et paiement séparé');check($db['reservations'][4]['statut']==='Annulé','annulation et remboursement préservés');
$db['flight_board']=[];ppqViBoardSync($db,$day,$at);check($db['reservations'][0]['statut']==='Confirmé'&&$db['reservations'][1]['statut']==='Confirmé','correction de planche annule uniquement validation automatique');check($db['reservations'][3]['statut']==='Effectué','validation manuelle préservée');
