<?php
// Pure parsing helpers for the club's authenticated weather relay.
// Never return remote scripts, HTML, external image URLs or executable data.
function wxSourceUtf8(string $s): string {
 if(preg_match('//u',$s))return $s;
 if(function_exists('iconv')){$v=@iconv('Windows-1252','UTF-8',$s);if(is_string($v))return $v;}
 return $s;
}
function wxPlainSource(string $html): string {
 $html=preg_replace('/<(script|style|head)\b[^>]*>.*?<\/\1\s*>/is','',$html)??$html;
 if(preg_match('/<body\b[^>]*>(.*?)<\/body\s*>/is',$html,$m))$html=$m[1];
 // Treat each field and line as a boundary, including the content of <pre>.
 $html=preg_replace('/<br\b[^>]*>|<\/?(?:p|div|tr|li|h[1-6]|pre|section|article)\b[^>]*>|<\/t[dh]\s*>/i',"\n",$html)??$html;
 $text=html_entity_decode(strip_tags($html),ENT_QUOTES|ENT_HTML5,'UTF-8');
 $text=str_replace(["\r\n","\r","\xc2\xa0"],["\n","\n"," "],$text);
 $text=preg_replace('/[ \t]+\n/',"\n",$text)??$text;
 return trim(preg_replace('/\n{3,}/',"\n\n",$text)??$text);
}
function wxHtmlAttribute(string $tag,string $name): string {
 if(!preg_match('/\b'.preg_quote($name,'/').'\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))/i',$tag,$m))return '';
 return html_entity_decode(($m[1]??'')!==''?$m[1]:(($m[2]??'')!==''?$m[2]:($m[3]??'')),ENT_QUOTES|ENT_HTML5,'UTF-8');
}
function wxThermalImages(string $html): array {
 $images=[];preg_match_all('/<img\b[^>]*>/i',$html,$matches);
 foreach($matches[0] as $tag){
  $src=trim(wxHtmlAttribute($tag,'src'));
  if(preg_match('~^data:image/(png|jpeg|gif|webp);base64,([A-Za-z0-9+/=\r\n]+)$~iD',$src,$data)&&strlen($data[2])<=12000000){
   $decoded=base64_decode($data[2],true);$info=is_string($decoded)?@getimagesizefromstring($decoded):false;
   if($info&&in_array($info['mime'],['image/png','image/jpeg','image/gif','image/webp'],true))$images['inline-'.hash('sha256',$decoded)]=['bytes'=>$decoded,'alt'=>trim(wxHtmlAttribute($tag,'alt'))];
   if(count($images)>=12)break;
   continue;
  }
  $src=preg_replace('~^http://92\.167\.97\.58:8091/briefing_puivert/~','',$src);

  // Relative names or an absolute path within this same briefing directory.
  // Request only images actually referenced by the fixed canicule document.
  $src=preg_replace('~^(?:\./|/briefing_puivert/)~','',$src);
  if(!preg_match('~^(?:Data/)?[A-Za-z0-9][A-Za-z0-9_.-]{0,160}\.(?:png|jpe?g|gif|webp)$~iD',$src)||str_contains($src,'..'))continue;
  $images[$src]=['path'=>$src,'alt'=>trim(wxHtmlAttribute($tag,'alt'))];
  if(count($images)>=12)break;
 }
 return array_values($images);
}
function wxPioupiouMarkers(string $html): array {
 $markers=[];preg_match_all('/L\.windMarker\s*\(\s*\[\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\]\s*,\s*\{([^}]{1,2500})\}/s',$html,$matches,PREG_SET_ORDER);
 foreach($matches as $m){
  if(!preg_match('/\bheading\s*:\s*(-?[\d.]+)/i',$m[3],$h)||!preg_match('/\bspeed\s*:\s*([\d.]+)/i',$m[3],$v)||!preg_match('/\btitle\s*:\s*(?:"([^"\r\n]*)"|\'([^\'\r\n]*)\')/i',$m[3],$t))continue;
  [$lat,$lon,$heading,$speed]=[(float)$m[1],(float)$m[2],(float)$h[1],(float)$v[1]];
  if(abs($lat)>90||abs($lon)>180||$heading<0||$heading>360||$speed<0)continue;
  $markers[]=['lat'=>$lat,'lon'=>$lon,'heading'=>$heading,'speed'=>$speed,'label'=>html_entity_decode(($t[1]??'')!==''?$t[1]:($t[2]??''),ENT_QUOTES|ENT_HTML5,'UTF-8')];
 }
 return $markers;
}
