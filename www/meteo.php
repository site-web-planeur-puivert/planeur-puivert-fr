<?php
// Relais météo à liste fermée ; aucune URL fournie par le navigateur.
require_once __DIR__.'/meteo-format.php';
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
function wxFail($status=502,$reason='Source météo indisponible'){http_response_code($status);header('Content-Type: application/json; charset=utf-8');echo json_encode(['error'=>$reason]);exit;}
// Même session que l'espace membre ; vérification de l'état du compte sans modifier la base.
ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off','samesite'=>'Lax','path'=>'/']);session_start();
$uid=(int)($_SESSION['uid']??0);$version=$_SESSION['auth_version']??0;session_write_close();
if(!$uid)wxFail(403);
try{$dir=__DIR__.'/../prive';$c=require $dir.'/config.php';if($c['dsn']!==''){$pdo=new PDO($c['dsn'],$c['db_user'],$c['db_password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);$raw=$pdo->query('SELECT payload FROM puivert_state WHERE id=1')->fetchColumn();}else{$raw=file_get_contents($dir.'/state.json');}$state=json_decode($raw,true,512,JSON_THROW_ON_ERROR);$allowed=false;foreach($state['users']??[] as $u){if((int)$u['id']===$uid&&!empty($u['active'])&&($u['auth_version']??0)===$version){$allowed=true;break;}}if(!$allowed)wxFail(403);unset($state,$raw,$c,$pdo);}catch(Throwable $e){wxFail(503);}
$map=json_decode(file_get_contents(__DIR__.'/meteo-sources.json'),true);
$key=$_GET['source']??'';if(!is_string($key)||!isset($map[$key]))wxFail(404,'Source inconnue : vérifier la version de meteo-sources.json');
$path=$map[$key];$ext=pathinfo($path,PATHINFO_EXTENSION);$base='http://92.167.97.58:8091/briefing_puivert/';
$ctx=stream_context_create(['http'=>['timeout'=>20,'follow_location'=>0,'max_redirects'=>0,'header'=>"User-Agent: Puivert-Meteo/1.0\r\nConnection: close\r\n"]]);
if(preg_match('/^j(?:[012]|45)_/', $key))$base='http://92.167.97.58:8091/';
function wxReadSource(string $url,$ctx):string {
 $fp=@fopen($url,'rb',false,$ctx);if(!$fp){$status='';foreach($http_response_header??[] as $line)if(preg_match('/^HTTP\/\S+\s+(\d{3})/',$line,$m))$status=$m[1];wxFail(502,$status!==''?'La source du Mac mini répond HTTP '.$status.' ('.basename(parse_url($url,PHP_URL_PATH)).')':'Le relais ne parvient pas à joindre la source du Mac mini ('.basename(parse_url($url,PHP_URL_PATH)).')');}
 $bytes=stream_get_contents($fp,12000001);fclose($fp);if(!$bytes||strlen($bytes)>12000000)wxFail(502,'La source est vide ou trop volumineuse');return $bytes;
}
$bytes=wxReadSource($base.$path,$ctx);
if($key==='canicule'&&isset($_GET['image'])){
 $index=filter_var($_GET['image'],FILTER_VALIDATE_INT);$images=wxThermalImages(wxSourceUtf8($bytes));if($index===false||$index<0||!isset($images[$index]))wxFail(404,'Image thermique non référencée');
 $bytes=$images[$index]['bytes']??wxReadSource($base.$images[$index]['path'],$ctx);$info=@getimagesizefromstring($bytes);
 if(!$info||!in_array($info['mime'],['image/png','image/jpeg','image/gif','image/webp'],true))wxFail(502,'Image thermique non reconnue');
 header('Content-Type: '.$info['mime']);echo $bytes;exit;
}
if(in_array($ext,['png','jpg','gif'],true)){$info=@getimagesizefromstring($bytes);$mime=['png'=>'image/png','jpg'=>'image/jpeg','gif'=>'image/gif'][$ext];if(!$info||$info['mime']!==$mime)wxFail();header('Content-Type: '.$mime);echo $bytes;exit;}
if($ext==='grb' && in_array($key,['j0_doc_0','j1_doc_0','j2_doc_0','j45_doc_0'],true)){if(substr($bytes,0,4)!=='GRIB')wxFail();header('Content-Type: application/octet-stream');header('Content-Disposition: attachment; filename='.basename($path));echo $bytes;exit;}
if($ext==='pdf'){if(substr($bytes,0,5)!=='%PDF-')wxFail();header('Content-Type: application/pdf');header('Content-Disposition: inline; filename="'.basename($path).'"');echo $bytes;exit;}
// Reconstituer les tableaux sans jamais transmettre de HTML ou scripts distants.
$bytes=wxSourceUtf8($bytes);
function wxText($v){return trim(preg_replace('/\s+/u',' ',html_entity_decode(strip_tags(preg_replace('/<br\s*\/?\s*>/i',' ',$v)),ENT_QUOTES|ENT_HTML5,'UTF-8')));}
function wxColor($s,$attr){if(preg_match('/\b'.preg_quote($attr,'/').'\s*=\s*["\']?([#a-zA-Z0-9]+)["\']?/i',$s,$m)&&preg_match('/^(#[0-9a-f]{6}|#[0-9a-f]{3}|red|green|limegreen|yellow|orange|white|black|gray|grey)$/i',$m[1]))return strtolower($m[1]);return null;}
$tables=[];preg_match_all('/<table\b[^>]*>(.*?)<\/table\s*>/is',$bytes,$ts);foreach($ts[1] as $t){$rows=[];preg_match_all('/<tr\b([^>]*)>(.*?)<\/tr\s*>/is',$t,$rs,PREG_SET_ORDER);foreach($rs as $r){$cells=[];preg_match_all('/<t[dh]\b([^>]*)>(.*?)<\/t[dh]\s*>/is',$r[2],$cs,PREG_SET_ORDER);foreach(array_slice($cs,0,48) as $c){$cells[]=['text'=>in_array($key,['notam','notam_fir','canicule'],true)?wxPlainSource($c[2]):wxText($c[2]),'bg'=>wxColor($c[1],'bgcolor')?:wxColor($r[1],'bgcolor'),'fg'=>wxColor($c[2],'color')];}if($cells)$rows[]=$cells;}if($rows)$tables[]=$rows;}
if(in_array($key,['j0_page','j1_page','j2_page','j45_page'],true)){
$prefix=substr($key,0,strpos($key,'_')+1);
$body=preg_replace('/<(script|style)\b[^>]*>.*?<\/\1>/is','',$bytes);if(preg_match('/<body\b[^>]*>(.*?)<\/body>/is',$body,$m))$body=$m[1];
$blocks=[];$offset=0;$ti=0;$paths=array_flip(array_filter($map,function($k) use ($prefix){return strpos($k,$prefix.'img_')===0||strpos($k,$prefix.'doc_')===0;},ARRAY_FILTER_USE_KEY));
preg_match_all('/<h[123]\b[^>]*>.*?<\/h[123]>|<table\b[^>]*>.*?<\/table>|<img\b[^>]*>|<a\b[^>]*>.*?<\/a>/is',$body,$matches,PREG_OFFSET_CAPTURE);
foreach($matches[0] as $match){[$tag,$at]=$match;$rawText=substr($body,$offset,$at-$offset);$txt=wxText($rawText);if($key==='j45_page')$txt=trim(html_entity_decode(strip_tags(preg_replace('/<br\s*\/?\s*>/i',"\n",$rawText)),ENT_QUOTES|ENT_HTML5,'UTF-8'));if($txt!=='')$blocks[]=['kind'=>'text','text'=>$txt];$offset=$at+strlen($tag);
if(preg_match('/^<h([123])/i',$tag,$h))$blocks[]=['kind'=>'heading','level'=>(int)$h[1],'text'=>wxText($tag)];elseif(preg_match('/^<table/i',$tag)){if(isset($tables[$ti]))$blocks[]=['kind'=>'table','rows'=>$tables[$ti++]];}elseif(preg_match('/^<(img|a)\b/i',$tag,$t)&&preg_match('/\b(?:src|href)\s*=\s*["\']([^"\']+)["\']/i',$tag,$v)&&isset($paths[$v[1]]))$blocks[]=['kind'=>strtolower($t[1])==='img'?'image':'link','key'=>$paths[$v[1]],'text'=>wxText($tag)];}
$txt=wxText(substr($body,$offset));if($txt!=='')$blocks[]=['kind'=>'text','text'=>$txt];
$dates=[];foreach($tables[0][0]??[] as $cell){if(preg_match_all('/\b(\d{2})[-\/](\d{2})[-\/](\d{4})\b/',$cell['text'],$dm,PREG_SET_ORDER)){foreach($dm as $d){if(checkdate((int)$d[2],(int)$d[1],(int)$d[3]))$dates[]=$d[1].'-'.$d[2].'-'.$d[3];}}}
$dates=array_values(array_unique($dates));$date=$dates[0]??null;$expected=new DateTimeImmutable('today',new DateTimeZone('Europe/Paris'));if($key==='j1_page')$expected=$expected->modify('+1 day');if($key==='j2_page')$expected=$expected->modify('+2 days');$wanted=$expected->format('d-m-Y');$today=in_array($wanted,$dates,true);if(!$tables||!$blocks)wxFail(502,'Page reçue mais tableaux météo non reconnus');header('Content-Type: application/json; charset=utf-8');echo json_encode(['blocks'=>$blocks,'date'=>$date,'today'=>$today,'dates'=>$dates,'expected'=>$wanted],JSON_INVALID_UTF8_SUBSTITUTE|JSON_UNESCAPED_UNICODE);exit;}
if(!$tables && !in_array($key,['canicule','pioupiou','notam','notam_fir'],true))wxFail();$briefing=null;$today=false;$plain=wxText($bytes);if(preg_match('/Briefing automatique effectu[ée]\s+le\s+(\d{2}\/\d{2}\/\d{4})\s+à\s+(\d{1,2}h\d{2})/u',$plain,$m)){$briefing=$m[1].' à '.$m[2];$today=$m[1]===(new DateTimeImmutable('now',new DateTimeZone('Europe/Paris')))->format('d/m/Y');}$extra='';$text='';$markers=[];
if($key==='vigilance_info'){if(preg_match('/Nuit aéronautique.*?(?=<a\b|<\/body)/is',$bytes,$v))$extra=trim(html_entity_decode(strip_tags(preg_replace('/<br\s*\/?\s*>/i',"\n",$v[0])),ENT_QUOTES|ENT_HTML5,'UTF-8'));}
$images=[];
if(in_array($key,['canicule','notam','notam_fir'],true))$text=wxPlainSource($bytes);
if($key==='canicule'){foreach(wxThermalImages($bytes) as $i=>$image)$images[]=['index'=>$i,'alt'=>$image['alt']];if($tables)$text=wxPlainSource(preg_replace('/<table\b[^>]*>.*?<\/table\s*>/is','',$bytes)??$bytes);}
if($key==='pioupiou')$markers=wxPioupiouMarkers($bytes);
if(!$tables&&!$markers&&!$images&&trim($text)==='')wxFail(502,'Page reçue mais contenu météo non reconnu ('.basename($path).')');
header('Content-Type: application/json; charset=utf-8');echo json_encode(['tables'=>$tables,'briefing'=>$briefing,'today'=>$today,'extra'=>$extra,'text'=>$text,'markers'=>$markers,'images'=>$images],JSON_INVALID_UTF8_SUBSTITUTE|JSON_UNESCAPED_UNICODE);
