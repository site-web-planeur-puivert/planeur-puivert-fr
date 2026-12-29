<?php
require __DIR__.'/../www/meteo-format.php';
function check($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
$raw='<html><head><title>Source</title><script>hidden</script></head><body><p>FIR LFBB</p><pre>A1234/26 NOTAMN
Q) LFBB / TEST
A) LFBB
E) TEXTE ORIGINAL</pre><table><tr><td>B) 2612290800</td><td>C) 2612291700</td></tr></table><script>malicious</script></body></html>';
$text=wxPlainSource($raw);
check(str_contains($text,"A1234/26 NOTAMN\nQ) LFBB / TEST")&&str_contains($text,"B) 2612290800\nC) 2612291700"),'NOTAM line boundaries not preserved');
check(!str_contains($text,'malicious')&&!str_contains($text,'hidden'),'scripts are stripped');
$imgs=wxThermalImages('<img src="Data/risque.png" alt="Carte thermique"><img src=/briefing_puivert/chart.gif><img src="../secret.png"><img src="https://other.invalid/image.jpg"><img src="Data/../private.png"><img src="http://92.167.97.58:8091/briefing_puivert/Data/same.jpg">');
check(array_column($imgs,'path')===['Data/risque.png','chart.gif','Data/same.jpg'],'only same briefing referenced images allowed');
check($imgs[0]['alt']==='Carte thermique','image caption');
$markers=wxPioupiouMarkers("L.windMarker([42.9, 2.1], { title:'Test', speed:12.5, heading:270 }); L.windMarker([120,2],{heading:45,speed:5,title:\"Invalid\"});");
check(count($markers)===1&&$markers[0]['label']==='Test'&&$markers[0]['speed']===12.5,'robust marker parsing');
echo "Météo : formats NOTAM, thermique et Pioupiou OK\n";
