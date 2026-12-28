<?php
declare(strict_types=1);
// Historical member profiles are non-login records until the normal registration and approval flow.
function ppqRosterKey(string $first,string $last): string {
 return ppqHistoryNorm(preg_replace('/\p{Mn}+/u','',$first)??$first).'|'.ppqHistoryNorm(preg_replace('/\p{Mn}+/u','',$last)??$last);
}
function ppqRosterIndex(array $users): array {
 $out=[];foreach($users as $i=>$m){
  if(!empty($m['demo_stage_member'])||!empty($m['pack_pool_hidden'])||in_array(strtolower((string)($m['username']??'')),['admin','webmaster','traiteur'],true))continue;
  $first=trim((string)($m['prenom']??''));$last=trim((string)($m['nom']??''));if($first===''||$last==='')continue;
  $out[ppqRosterKey($first,$last)][]=$i;
 }return $out;
}
function ppqRosterClaimIndex(array $users,string $first,string $last): ?int {
 $matches=ppqRosterIndex($users)[ppqRosterKey($first,$last)]??[];
 if(count($matches)!==1)return null;$i=$matches[0];$m=$users[$i];
 if(empty($m['history_profile'])||!empty($m['history_claim_pending'])||!empty($m['active'])||!empty($m['email'])||!empty($m['is_admin'])||!empty($m['is_superadmin']))return null;
 return $i;
}
function ppqRosterClaim(array &$m,string $email,string $first,string $last,string $tel,string $birth,string $hash): void {
 $m['username']=$email;$m['email']=$email;$m['prenom']=$first;$m['nom']=$last;$m['tel']=$tel;$m['birth_date']=$birth;$m['hash']=$hash;
 $m['active']=0;$m['email_verified']=false;$m['pending_approval']=true;$m['history_claim_pending']=true;$m['requested_roles']=$m['roles']??[];$m['auth_version']=($m['auth_version']??0)+1;
 unset($m['verify_token'],$m['reset_token'],$m['invite_token']);
}
function ppqRosterApprove(array &$m): void {
 if(!empty($m['history_profile'])&&!empty($m['history_claim_pending'])){
  if(empty($m['email_verified'])||empty($m['email']))bad('L’adresse e-mail du membre doit être vérifiée.',409);
  $m['history_profile']=false;$m['history_claim_pending']=false;$m['history_claimed_at']=date('c');
 }
}
function ppqRosterImport(array &$db,string $csv,bool $preview):array {
 if(strlen($csv)>50000||!preg_match('//u',$csv))bad('Liste de fiches invalide.');
 $csv=preg_replace('/^\xEF\xBB\xBF/','',$csv);$lines=preg_split('/\r\n|\n|\r/',trim($csv));
 $header=strtolower(trim(array_shift($lines)??''));
 if($header==='id;prenom;nom;roles')return ppqRosterQualifications($db,$lines,$preview);
 if($header!=='prenom;nom')bad('En-tête attendu : prenom;nom ou id;prenom;nom;roles.');
 $names=[];foreach($lines as $l){if(trim($l)==='')continue;$v=str_getcsv($l,';','"','');if(count($v)!==2)bad('Chaque ligne doit contenir un prénom et un nom.');
  [$f,$n]=array_map('trim',$v);foreach([$f,$n] as $part)if(strlen($part)>100||!preg_match("/^[\\p{L}\\p{M}][\\p{L}\\p{M} .’'\\x{2010}-\\x{2013}-]*$/uD",$part))bad('Prénom ou nom invalide.');
  $key=ppqRosterKey($f,$n);$names[$key]=[$f,$n];if(count($names)>500)bad('500 fiches maximum.');
 }if(!$names)bad('Liste vide.');
 $users=$db['users']??[];$map=ppqRosterIndex($users);$create=[];$existing=0;$conflicts=[];
 foreach($names as $key=>[$f,$n]){$hits=$map[$key]??[];if(count($hits)>1){$conflicts[]=$f.' '.$n;continue;}if(count($hits)===1){$existing++;continue;}$create[]=[$f,$n];}
 if(count($users)+count($create)>1000)bad('Limite de comptes atteinte.');
 if(!$preview){
  foreach($create as [$f,$n]){
   $id=nextid($db,'users');$db['users'][]=['id'=>$id,'username'=>'historique-'.$id,'prenom'=>$f,'nom'=>$n,'email'=>'','tel'=>'','birth_date'=>'','hash'=>password_hash(bin2hex(random_bytes(32)),PASSWORD_DEFAULT),'roles'=>[],'requested_roles'=>[],'is_admin'=>false,'active'=>0,'email_verified'=>false,'pending_approval'=>false,'history_profile'=>true,'history_claim_pending'=>false,'history_source'=>'GIVAV 2026','history_imported_at'=>date('c'),'dues_club'=>'unknown','dues_fed'=>'unknown','access_stages'=>false,'access_directory'=>false,'access_planning'=>false,'access_manage_stages'=>false,'access_meals'=>false,'access_rooms'=>false,'access_blackbook'=>false,'access_mechanics'=>false,'access_documents'=>false,'access_board_manage'=>false];
  }
  // Creating members must not modify the flight ledger. Resume only on a deliberate GIVAV import.
  $db['givav_history_link_paused']=true;
 }
 return ['total'=>count($names),'created'=>count($create),'existing'=>$existing,'conflicts'=>count($conflicts),'conflict_names'=>$conflicts];
}

// Qualifications are imported only for the historical members identified by exact normalized name and ID.
function ppqRosterQualifications(array &$db,array $lines,bool $preview):array {
 $allowed=['pilote_brevete','eleve_solo','eleve','instructeur','treuilleur','remorqueur','pilote_vi','tmg','emport_passager','responsable_plateforme','moniteur_simulateur','responsable_securite'];
 $idx=ppqRosterIndex($db['users']??[]);$plans=[];$conflicts=[];$seen=[];$created=0;$existing=0;$modified=0;$unchanged=0;
 foreach($lines as $l){if(trim($l)==='')continue;$v=str_getcsv($l,';','"','');if(count($v)!==4)bad('Quatre colonnes attendues.');[$id,$f,$n,$raw]=array_map('trim',$v);
  if(!ctype_digit($id)||$f===''||$n===''||strlen($f)>100||strlen($n)>100)bad('Identité invalide.');$key=ppqRosterKey($f,$n);if(isset($seen[$key]))bad('Identité en double.');$seen[$key]=true;
  $roles=$raw===''?[]:array_values(array_unique(explode(',',$raw)));if(array_diff($roles,$allowed))bad('Qualification non reconnue.');
  $hits=$idx[$key]??[];if(count($hits)>1||(!$hits&&(int)$id!==0)){$conflicts[]=$f.' '.$n;continue;}
  if(!$hits){$created++;$modified++;$plans[]=[$f,$n,$roles,null];continue;}
  $i=$hits[0];$m=$db['users'][$i];if(((int)$id!==0&&(int)$m['id']!==(int)$id)||empty($m['history_profile'])||!empty($m['is_admin'])){$conflicts[]=$f.' '.$n;continue;}
  $existing++;$old=$m['roles']??[];$next=array_values(array_unique(array_merge(array_diff($old,$allowed),$roles)));$a=$old;$b=$next;sort($a);sort($b);if($a===$b){$unchanged++;continue;}$modified++;$plans[]=[$f,$n,$next,$i];
 }
 if(!$seen||count($seen)>500)bad('Liste vide ou trop longue.');
 if(!$preview){foreach($plans as [$f,$n,$roles,$i]){if($i===null){ppqRosterImport($db,"prenom;nom\n".$f.';'.$n,false);$hits=ppqRosterIndex($db['users'])[ppqRosterKey($f,$n)]??[];if(count($hits)!==1)bad('Création non confirmée.');$i=$hits[0];}$db['users'][$i]['roles']=$roles;$db['users'][$i]['requested_roles']=$roles;}$db['givav_history_link_paused']=true;}
 return ['total'=>count($seen),'created'=>$created,'existing'=>$existing,'conflicts'=>count($conflicts),'conflict_names'=>$conflicts,'qualified'=>$modified,'unchanged'=>$unchanged];
}

// An administrator may reconcile a registered account with exactly one unclaimed
// historical profile after correcting the identity. Never merge two login accounts.
function ppqRosterMergeCandidate(array $db,array $target): ?array {
 $id=(int)($target['id']??0);
 if(!$id||empty($target['email'])||(!empty($target['history_profile']))||(!empty($target['demo_stage_member']))||!empty($target['pack_invite_pending'])||(!empty($target['is_superadmin']))||(!empty($target['pack_pool_hidden']))||(empty($target['email_verified'])&&empty($target['active'])))return null;
 $first=trim((string)($target['prenom']??''));$last=trim((string)($target['nom']??''));
 if($first===''||$last===''||in_array(strtolower((string)($target['username']??'')),['admin','webmaster','traiteur'],true))return null;
 $users=$db['users']??[];$found=false;
 foreach($users as $i=>$m)if((int)$m['id']===$id){$users[$i]=$target;$found=true;break;}
 if(!$found)return null;
 $hits=ppqRosterIndex($users)[ppqRosterKey($first,$last)]??[];
 if(count($hits)!==2)return null;
 foreach($hits as $i){$m=$users[$i];$mid=(int)$m['id'];if($mid===$id)continue;
  if(empty($m['history_profile'])||!empty($m['history_claim_pending'])||!empty($m['active'])||!empty($m['email'])||!empty($m['email_verified'])||!empty($m['pending_approval'])||!empty($m['is_admin'])||!empty($m['is_superadmin'])||($m['username']??'')!=='historique-'.$mid)return null;
  $count=0;foreach($db['flight_board']??[] as $r)foreach(['pilot_id','second_id','operator_id'] as $k)if((int)($r[$k]??0)===$mid){$count++;break;}
  return ['id'=>$mid,'name'=>trim($m['prenom'].' '.$m['nom']),'flights'=>$count,'roles'=>$m['roles']??[]];
 }
 return null;
}
function ppqRosterMergeCrew(array $r,int $from,int $to):array {
 $fields=['pilot_id','second_id','operator_id'];$hasFrom=false;$hasTo=false;
 foreach($fields as $key){$id=(int)($r[$key]??0);$hasFrom=$hasFrom||$id===$from;$hasTo=$hasTo||$id===$to;}
 if($hasFrom&&$hasTo)bad('Fusion impossible : les deux identités occupent déjà le même équipage. Vérifiez la planche avant de réessayer.',409);
 foreach($fields as $key)if((int)($r[$key]??0)===$from)$r[$key]=$to;
 return $r;
}
function ppqRosterMergeReleases(array $left,array $right):array {
 foreach($right as $key=>$v){
  if(!array_key_exists($key,$left)){$left[$key]=$v;continue;}
  if($left[$key]===$v)continue;
  if(in_array($key,['type','launch'],true)&&is_array($left[$key])&&is_array($v)){
   foreach($v as $model=>$release){
    if(isset($left[$key][$model])&&$left[$key][$model]!==$release)bad('Fusion impossible : des lâchers manuels sont contradictoires. Vérifiez les deux fiches.',409);
    $left[$key][$model]=$release;
   }
  }else bad('Fusion impossible : des lâchers manuels sont contradictoires. Vérifiez les deux fiches.',409);
 }
 return $left;
}
function ppqRosterMergeHasReference(array $row,int $id):bool {
 foreach($row as $k=>$v){
  if(in_array($k,['member_id','user_id','pilot_id','driver_id','author_id','sender_id','recipient_id','operator_id','second_id'],true)&&is_scalar($v)&&ctype_digit((string)$v)&&(int)$v===$id)return true;
  if(in_array($k,['passengers','participants','recipients','member_ids','user_ids'],true)&&is_array($v))foreach($v as $x)if(is_scalar($x)&&ctype_digit((string)$x)&&(int)$x===$id)return true;
  if(is_array($v)&&ppqRosterMergeHasReference($v,$id))return true;
 }
 return false;
}
function ppqRosterMerge(array &$db,array &$target,int $from):array {
 $candidate=ppqRosterMergeCandidate($db,$target);if(!$candidate||$candidate['id']!==$from)bad('La fiche historique ne correspond plus de manière unique. Rechargez la fiche avant de réessayer.',409);
 $to=(int)$target['id'];$source=null;foreach($db['users'] as $m)if((int)$m['id']===$from){$source=$m;break;}
 // Historical profiles cannot book or sign in. Refuse exceptional non-flight
 // data rather than silently deleting it or changing unrelated reservations.
 foreach(['dietary','personal_docs','member_account_profiles'] as $key)if(!empty($db[$key][$from]))bad('Fusion impossible : la fiche provisoire contient des données personnelles à vérifier.',409);
 foreach(['roomStays','stage_requests','reservations','carpools','blackbook','billing_invoices','rex_reports'] as $key)if(ppqRosterMergeHasReference($db[$key]??[],$from))bad('Fusion impossible : la fiche provisoire possède des inscriptions ou dossiers à vérifier.',409);
 // Build all changes in copies first; even a conflict in the last row leaves the ledger intact.
 $next=$db;$member=$target;
 foreach(['flight_board','passenger_history','board_distribution','board_demo_rows'] as $key)if(isset($next[$key]))foreach($next[$key] as $i=>$r)$next[$key][$i]=ppqRosterMergeCrew($r,$from,$to);
 foreach($next['board_queues']??[] as $key=>$rows)foreach($rows as $i=>$r)$next['board_queues'][$key][$i]=ppqRosterMergeCrew($r,$from,$to);
 if(!empty($next['member_releases'][$from])){
  $next['member_releases'][$to]=ppqRosterMergeReleases($next['member_releases'][$to]??[],$next['member_releases'][$from]);
  unset($next['member_releases'][$from]);
 }
 $allowed=['pilote_brevete','eleve_solo','eleve','instructeur','treuilleur','remorqueur','pilote_vi','tmg','emport_passager','responsable_plateforme','moniteur_simulateur','responsable_securite'];
 $member['roles']=array_values(array_unique(array_merge($member['roles']??[],array_intersect($source['roles']??[],$allowed))));
 if(!empty($member['pending_approval']))$member['requested_roles']=$member['roles'];
 foreach(['dues_club','dues_fed'] as $key)if(($member[$key]??'unknown')==='unknown'&&in_array($source[$key]??'', ['yes','no'],true))$member[$key]=$source[$key];
 $member['history_merged_from'][]=['id'=>$from,'source'=>$source['history_source']??'GIVAV','at'=>date('c')];
 $next['users']=array_values(array_filter($next['users'],fn($m)=>(int)$m['id']!==$from));
 $db=$next;$target=$member;
 return $candidate;
}
