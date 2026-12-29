<?php
declare(strict_types=1);
// Only loaded by the club API; credentials never leave the server.
if(!defined('PUIVERT_INTERNAL_API')){http_response_code(404);exit;}
function ppqGivavConfig(): array {
 $file=__DIR__.'/../prive/givav.php';
 if(!is_file($file)||!is_readable($file))bad('GIVAV non configuré : ajoutez prive/givav.php.',503);
 try{ob_start();try{$c=require $file;}finally{ob_end_clean();}}catch(Throwable $e){bad('Configuration GIVAV illisible.',503);}
 if(!is_array($c)||!preg_match('/^\d{1,12}$/D',(string)($c['assoc']??''))||!is_string($c['username']??null)||trim($c['username'])===''||!is_string($c['password']??null)||$c['password']==='')bad('Configuration GIVAV incomplète.',503);
 return $c;
}
function ppqGivavHttp(array $c,string $action,array $fields): mixed {
 if(!in_array($action,['getPilote','getAeronef','getTypeVol','getTreuil','getTypeRemo','setVol'],true)||!function_exists('curl_init'))throw new RuntimeException('Transport GIVAV indisponible.');
 $ch=curl_init('https://club.givav.fr/givav.php/gvsw/vol/'.$action);
 try{
  curl_setopt_array($ch,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>http_build_query(['assoc'=>$c['assoc'],'utilisateur'=>$c['username'],'mot_de_passe'=>$c['password']]+$fields,'','&',PHP_QUERY_RFC3986),CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>4,CURLOPT_TIMEOUT=>12,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_HTTPHEADER=>['Accept: application/json','Content-Type: application/x-www-form-urlencoded']]);
  $raw=curl_exec($ch);$status=(int)curl_getinfo($ch,CURLINFO_HTTP_CODE);
  if(!is_string($raw)||$status!==200||strlen($raw)>5000000)throw new RuntimeException('Réponse GIVAV indisponible.');
  return json_decode($raw,true,512,JSON_THROW_ON_ERROR);
 }finally{curl_close($ch);}
}
function ppqGivavList(array $c,string $action,array $fields=[]):array{
 try{$r=ppqGivavHttp($c,$action,$fields);}catch(Throwable $e){bad('Impossible de lire '.$action.' dans GIVAV. Vérifiez le compte et ses droits.',502);}
 if(!is_array($r)||array_filter($r,fn($x)=>!is_array($x)))bad('GIVAV a refusé la consultation '.$action.'. Vérifiez les droits Service Web des vols.',502);
 return array_values($r);
}
function ppqGivavNorm(string $v):string{
 $t=function_exists('iconv')?iconv('UTF-8','ASCII//TRANSLIT//IGNORE',$v):$v;
 return strtoupper(trim(preg_replace('/[^a-zA-Z0-9]+/',' ',is_string($t)?$t:$v)));
}
function ppqGivavPilot(array $db,array $list,int $id,array $c):array{
 $m=findrow($db['users']??[],$id);
 if(!$m||empty($m['prenom'])||empty($m['nom']))bad('Identité du membre à compléter avant envoi.');
 $fullname=trim($m['prenom'].' '.$m['nom']);
 $explicit=$c['pilot_codes'][$id]??null;
 $names=[ppqGivavNorm($m['nom'].' '.$m['prenom']),ppqGivavNorm($fullname)];
 $matches=array_values(array_filter($list,fn($p)=>!empty($p['actif'])&&preg_match('/^P\d+$/D',(string)($p['code']??''))&&($explicit!==null?($p['code']===$explicit):in_array(ppqGivavNorm((string)($p['nom_prenom']??'')),$names,true))));
 if(count($matches)!==1)bad('Correspondance GIVAV non unique ou absente pour '.$fullname.'. Renseignez son code GIVAV dans la configuration privée.');
 return ['code'=>$matches[0]['code'],'name'=>$fullname,'remote'=>(string)($matches[0]['nom_prenom']??'')];
}
function ppqGivavPlanche(string $aircraft):int{return strtoupper($aircraft)==='F-CHCB'?12:10;}
function ppqGivavPick(array $list,string $field,mixed $configured,callable $filter,string $message):array{
 $matches=array_values(array_filter($list,fn($p)=>isset($p[$field])&&filter_var($p[$field],FILTER_VALIDATE_INT)!==false&&((int)$p[$field])>0&&$filter($p)&&($configured===null||(int)$configured===(int)$p[$field])));
 if(count($matches)!==1)bad($message);
 return $matches[0];
}
function ppqGivavFlightHash(array $r):string{return hash('sha256',json_encode($r,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));}
function ppqGivavSlotKey(array $p):string{return $p['date_vol'].'|'.$p['planche'].'|'.$p['no_ligne'];}
function ppqGivavBuild(array $db,array $r,array $c,array $lists,int $line):array{
 $air=strtoupper((string)($r['aircraft']??''));$day=(string)($r['date']??'');
 if(!dateok($day)||$day>date('Y-m-d')||$line<1||$line>999999||!preg_match('/^[A-Z0-9-]{2,20}$/D',$air))bad('Vol ou numéro de ligne invalide.');
 if(!empty($r['givav_key']))bad('Ce vol provient déjà de GIVAV. Ne créez pas de doublon.');
 foreach(['departure','arrival'] as $k)if(!preg_match('/^(?:[01][0-9]|2[0-3]):[0-5][0-9](?::[0-5][0-9])?$/D',(string)($r[$k]??'')))bad('Le vol doit être terminé avec ses deux horaires.');
 if(substr($r['arrival'],0,5)<substr($r['departure'],0,5))bad('Horaires incohérents.');
 $machines=array_values(array_filter($lists['aircraft'],fn($m)=>!empty($m['actif'])&&strtoupper((string)($m['immatriculation']??''))===$air));
 if(count($machines)!==1)bad('Aéronef absent ou ambigu dans GIVAV.');
 $machine=$machines[0];$category=match($machine['categorie']??''){'P'=>'planeur','A'=>'avion','U'=>'ulm','T'=>'tmg',default=>null};
 if(!$category)bad('Catégorie GIVAV de cet aéronef non prise en charge.');
 $type=(string)($r['type']??'');$char=match($type){'Solo','CDB'=>1,'À deux'=>2,'Instruction','DC'=>3,'VI'=>4,'VI perso'=>5,default=>null};
 $override=$c['type_ids'][$air][$type]??$c['type_ids'][$type]??null;
 if($char===null&&$override===null)bad('Configurez le type tarifaire GIVAV exact pour « '.$type.' » avant envoi.');
 $tarif=ppqGivavPick($lists['types'],'id_tarif_type_vol',$override,fn($p)=>!empty($p[$category])&&($char===null||(int)($p['caracteristique']??0)===$char),'Type de vol GIVAV ambigu ou absent pour « '.$type.' ». Configurez son identifiant tarifaire.');
 $pilot=ppqGivavPilot($db,$lists['pilots'],(int)($r['pilot_id']??0),$c);$second=null;$operator=null;
 $pass=trim((string)($r['passenger']??''));
 if(in_array($type,['Instruction','DC','À deux'],true)||($type==='Vol d’essai'&&!empty($r['second_id']))){$second=ppqGivavPilot($db,$lists['pilots'],(int)($r['second_id']??0),$c);if($second['code']===$pilot['code'])bad('Deux pilotes distincts sont requis.');}
 if(in_array($type,['VI','VI perso','Vol cadeau'],true)&&$pass==='')bad('Renseignez le passager avant envoi.');
 if($type==='CDB'&&$pass!=='')bad('Passagers d’avion : vérifier la saisie manuellement dans GIVAV (format non documenté).');
 $dep=(string)($r['departure_airfield']??'')?:'LFNW';$arr=(string)($r['arrival_airfield']??'')?:'LFNW';
 if(!preg_match('/^[A-Z0-9]{4}$/D',$dep)||!preg_match('/^[A-Z0-9]{4}$/D',$arr))bad('Renseignez les codes aérodrome OACI.');
 // Wiki does not specify how to represent a multi-landing flight; require explicit local certainty.
 $payload=['date_vol'=>$day,'planche'=>ppqGivavPlanche($air),'no_ligne'=>$line,'immatriculation'=>$air,'id_tarif_type_vol'=>(int)$tarif['id_tarif_type_vol'],'decollage'=>$r['departure'],'atterrissage'=>$r['arrival'],'nb_atterrissages'=>1,'place_1'=>$pilot['code'],'place_2'=>$second['code']??null,'passager'=>in_array($type,['VI','VI perso','Vol cadeau'],true)?$pass:null,'lieu_decollage'=>$dep,'lieu_atterrissage'=>$arr,'commentaire'=>(string)($r['remarks']??'')];
 $launch=$r['launch']??'';if($air==='F-CHCB'||$air==='F-GPPQ')$launch='Autonome';
 $cent=(string)($r['hundredths']??'');
 if($launch==='Treuil'){
  $operator=ppqGivavPilot($db,$lists['pilots'],(int)($r['operator_id']??0),$c);
  $treuil=ppqGivavPick($lists['winches'],'id_treuil',$c['treuil_id']??null,fn($p)=>!empty($p['actif'])&&empty($p['exterieur']),'Treuil GIVAV ambigu ou absent. Configurez treuil_id.');
  $payload+=['mode_decollage'=>'T','id_treuil'=>(int)$treuil['id_treuil'],'treuilleur'=>$operator['code']];
 }elseif($launch==='Remorqué'){
  $operator=ppqGivavPilot($db,$lists['pilots'],(int)($r['operator_id']??0),$c);
  $tow=strtoupper((string)($r['tow_aircraft']??''));$tugs=array_values(array_filter($lists['aircraft'],fn($m)=>!empty($m['actif'])&&!empty($m['remorqueur'])&&strtoupper((string)($m['immatriculation']??''))===$tow));
  if(count($tugs)!==1||!ctype_digit($cent)||((int)$cent)>999)bad('Remorqueur ou centièmes de remorquage à compléter.');
  if(($tugs[0]['saisie_remorque']??'')!=='C')bad('Le remorqueur GIVAV n’est pas paramétré en centièmes. Vérifiez le mode de saisie.');
  $rem=ppqGivavPick($lists['towtypes'],'id_remorque',$c['remorque_id']??null,fn($p)=>!empty($p['saisie_temps'])&&(isset($c['remorque_id'])||!empty($p['defaut'])),'Type de remorquage GIVAV à configurer.');
  $payload+=['mode_decollage'=>'R','remorqueur'=>$tow,'pilote_remorqueur'=>$operator['code'],'tps_remorque_cent'=>(int)$cent,'id_remorque'=>(int)$rem['id_remorque']];
 }elseif($launch==='Autonome'){
  $payload['mode_decollage']='M';
  if(!ctype_digit($cent)||((int)$cent)>999||($machine['saisie_moteur']??'')!=='C')bad('Centièmes moteur ou paramétrage GIVAV à vérifier.');
  $payload['tps_moteur_cent']=(int)$cent;
 }else bad('Mode de mise en l’air à renseigner.');
 return ['payload'=>$payload,'summary'=>['pilot'=>$pilot,'second'=>$second,'operator'=>$operator,'type'=>(string)($tarif['nom']??$type),'launch'=>$launch,'passenger'=>$payload['passager'],'aircraft'=>$air]];
}
// Exclusive, private markers survive a process crash after a remote write. Never auto-retry a write.
function ppqGivavMarkers(array $c,int $id,array $p):array{
 $dir=__DIR__.'/../prive/givav-transfers';
 if(!is_dir($dir)&&!@mkdir($dir,0700)&&!is_dir($dir))bad('Impossible de préparer le journal GIVAV.',503);
 if(is_link($dir)||!is_writable($dir))bad('Journal GIVAV non accessible.',503);
 $prefix=hash('sha256',(string)$c['assoc']).'-';
 return [$dir.'/'.$prefix.'vol-'.$id.'.lock',$dir.'/'.$prefix.'slot-'.hash('sha256',ppqGivavSlotKey($p)).'.lock'];
}
function ppqGivavCheckMarkers(array $paths):void{foreach($paths as $path)if(file_exists($path)||is_link($path))bad('Un envoi a déjà été tenté pour ce vol ou cette ligne. Vérifiez GIVAV avant toute nouvelle opération.',409);}
function ppqGivavReserve(array $paths):void{
 ppqGivavCheckMarkers($paths);
 foreach($paths as $path){$f=@fopen($path,'x');if(!$f)bad('Réservation de transfert impossible. Aucun nouvel envoi automatique.',409);@chmod($path,0600);fwrite($f,date(DATE_ATOM));fflush($f);fclose($f);}
}
function ppqGivavAction(array &$db,string $a,array $u): array{
 if(empty($u['is_admin']))bad('Synchronisation réservée aux administrateurs.',403);
 $id=num('id');$r=findrow($db['flight_board']??[],$id);if(!$r)bad('Vol introuvable.',404);
 if(isset($db['givav_transfers'][$id]))bad('Envoi déjà tenté : consultez le statut du vol dans la planche.',409);
 $c=ppqGivavConfig();
 if($a==='board_givav_preview'){
  $line=num('line');if($line>999999)bad('Numéro de ligne invalide.');
  $slot=['date_vol'=>$r['date'],'planche'=>ppqGivavPlanche($r['aircraft']),'no_ligne'=>$line];ppqGivavCheckMarkers(ppqGivavMarkers($c,$id,$slot));
  $flags=['actif'=>1,'planeur'=>1,'avion'=>1,'ulm'=>1,'tmg'=>1,'simulateur'=>0];
  $lists=['aircraft'=>ppqGivavList($c,'getAeronef',$flags),'pilots'=>ppqGivavList($c,'getPilote',['actif'=>1,'planeur'=>1,'avion'=>1,'ulm'=>1]),'types'=>ppqGivavList($c,'getTypeVol',['planeur'=>1,'avion'=>1,'ulm'=>1,'tmg'=>1,'simulateur'=>0]),'winches'=>[],'towtypes'=>[]];
  if(($r['launch']??'')==='Treuil')$lists['winches']=ppqGivavList($c,'getTreuil',['actif'=>1]);
  if(($r['launch']??'')==='Remorqué')$lists['towtypes']=ppqGivavList($c,'getTypeRemo');
  $build=ppqGivavBuild($db,$r,$c,$lists,$line);$token=bin2hex(random_bytes(24));
  $_SESSION['givav_preview']=['token'=>$token,'id'=>$id,'hash'=>ppqGivavFlightHash($r),'config'=>hash('sha256',serialize($c)),'expires'=>time()+600,'payload'=>$build['payload']];
  return $build+['token'=>$token];
 }
 $p=$_SESSION['givav_preview']??[];unset($_SESSION['givav_preview']);
 if(empty($p['token'])||!hash_equals($p['token'],val('token',48))||($p['id']??0)!==$id||($p['expires']??0)<time()||$p['hash']!==ppqGivavFlightHash($r)||$p['config']!==hash('sha256',serialize($c))||val('confirmed',1)!=='1')bad('Aperçu expiré ou vol modifié. Recommencez.',409);
 $payload=$p['payload'];ppqGivavReserve(ppqGivavMarkers($c,$id,$payload));
 $state='uncertain';$message='Réponse GIVAV non confirmée. Vérifiez dans Smart’Glide ; ne renvoyez pas le vol.';
 try{$reply=ppqGivavHttp($c,'setVol',['vol'=>json_encode($payload,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);if($reply==='OK'){$state='sent';$message='Vol accepté par GIVAV.';}elseif(is_string($reply)){$state='rejected';$message='GIVAV a signalé un refus. Vérifiez le vol et le journal GIVAV avant toute nouvelle tentative.';}}catch(Throwable $e){}
 $record=['status'=>$state,'date'=>$payload['date_vol'],'planche'=>$payload['planche'],'line'=>$payload['no_ligne'],'at'=>date(DATE_ATOM),'by'=>(int)$u['id']];
 $db['givav_transfers'][$id]=$record;
 return ['ok'=>$state==='sent','transfer'=>$record,'message'=>$message];
}
