<?php
declare(strict_types=1);
// Flights of the club aeroplane (F-GPPQ): own flight types, up to three passengers as pilot in command.
// Passengers are stored in the usual « passenger » text, separated by commas.
function ppqIsPlane($reg): bool {return strtoupper(trim((string)$reg))==='F-GPPQ';}
function ppqPlaneTypes(): array {return ['Convoyage','CDB','DC','Remorquage'];}
function ppqPlanePassengers(string $s): string {
 $names=array_values(array_filter(array_map(fn($n)=>trim(preg_replace('/\s+/u',' ',$n)??''),explode(',',$s)),fn($n)=>$n!==''));
 if(count($names)>3)bad('Trois passagers au maximum.');
 foreach($names as $n)if(strlen($n)>160)bad('Nom de passager trop long.');
 return implode(', ',$names);
}
// $member checks that an account exists, is active and holds one of the given roles.
function ppqPlaneCrew(array $r,callable $member,bool $strict): array {
 $type=(string)($r['type']??'');$pilot=(int)($r['pilot_id']??0);$second=$type==='DC'?(int)($r['second_id']??0):0;
 $passenger=$type==='CDB'?ppqPlanePassengers((string)($r['passenger']??'')):'';
 $hundredths=trim((string)($r['hundredths']??''));if($hundredths!==''&&(!ctype_digit($hundredths)||(int)$hundredths>999))bad('Centièmes invalides.');
 if($strict){
  if(!$pilot)bad($type==='DC'?'Instructeur obligatoire.':'Pilote obligatoire.');
  if($type==='DC'&&!$second)bad('Élève obligatoire.');
  if($pilot===$second)bad('Deux personnes distinctes requises.');
  $member($pilot,$type==='Remorquage'?['remorqueur']:[]);$member($second);
 }
 return ['type'=>$type,'pilot_id'=>$pilot,'second_id'=>$second,'passenger'=>$passenger,'vi_id'=>0,'launch'=>'Autonome','operator_id'=>0,'hundredths'=>$hundredths,'passenger_override'=>false];
}
