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
