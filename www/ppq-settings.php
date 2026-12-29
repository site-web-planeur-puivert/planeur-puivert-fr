<?php
if(isset($_SERVER['SCRIPT_FILENAME']) && realpath($_SERVER['SCRIPT_FILENAME'])===__FILE__){http_response_code(404);exit;}
// Configuration publique de l'application. Aucun mot de passe ni clé API.
// PPQ_SITE_URL peut être défini dans l'environnement PHP pour un serveur de test.
if (!defined('PPQ_SETTINGS_LOADED')) {
    define('PPQ_SETTINGS_LOADED', true);
    function ppqEnv(string $name): string {
        $v = getenv($name); if (!is_string($v) || trim($v)==='') $v = $_SERVER[$name] ?? '';
        return is_string($v) ? trim($v) : '';
    }
    function ppqSiteUrl(): string {
        $v = rtrim(ppqEnv('PPQ_SITE_URL') ?: 'https://planeur-puivert.fr', '/');
        $p = parse_url($v);
        if (!$p || ($p['scheme']??'')!=='https' || empty($p['host']) || isset($p['user']) || isset($p['pass']) || isset($p['query']) || isset($p['fragment']) || !in_array($p['path']??'', ['', '/'], true) || preg_match('/[\r\n]/',$v)) throw new RuntimeException('PPQ_SITE_URL invalide.');
        return $v;
    }
    function ppqMailAddress(): string { return 'info@planeur-puivert.fr'; }
    function ppqMail(string $to, string $subject, string $body, array $headers, ?array &$diagnostic=null): bool {
        $diagnostic=['ok'=>false,'host'=>'smtp.mail.ovh.net','port'=>465,'steps'=>[]];
        $step=static function($label,$status,$detail)use(&$diagnostic){$diagnostic['steps'][]=['label'=>$label,'status'=>$status,'detail'=>$detail];};
        $fail=static function($label,$detail)use($step){$step($label,'error',$detail);error_log('Puivert SMTP : '.$detail);return false;};
        $from=ppqMailAddress();
        $headers['From']='Les Planeurs de Puivert <'.$from.'>';
        $headers['Reply-To']??=$from;
        // Secret hors du dossier www. Pas de repli silencieux vers mail().
        $file=__DIR__.'/../prive/smtp.php';
        if(!is_file($file))return $fail('Fichier SMTP','Fichier prive/smtp.php introuvable.');
        if(!is_readable($file))return $fail('Fichier SMTP','Fichier prive/smtp.php non lisible par PHP.');
        $step('Fichier SMTP','ok','Fichier présent et lisible.');
        try{ob_start();try{$config=require $file;}finally{ob_end_clean();}}catch(Throwable $e){return $fail('Configuration','Erreur PHP dans smtp.php. Vérifiez sa syntaxe.');}
        $password=is_array($config)?($config['password']??null):null;
        if(!is_string($password)||trim($password)==='')return $fail('Configuration','Mot de passe absent ou vide dans smtp.php.');
        $step('Configuration','ok','Mot de passe renseigné (non affiché).');
        if(!function_exists('curl_init'))return $fail('Extension PHP','Extension cURL indisponible sur cet hébergement.');
        $protocols=curl_version()['protocols']??[];
        if(!in_array('smtps',$protocols,true))return $fail('Extension PHP','cURL ne prend pas en charge SMTPS.');
        $step('Extension PHP','ok','cURL et SMTPS disponibles.');
        $recipients=array_map('trim',explode(',',$to));
        foreach($recipients as $recipient)if(!filter_var($recipient,FILTER_VALIDATE_EMAIL)||preg_match('/[\r\n]/',$recipient))return false;
        if(preg_match('/[\r\n]/',$subject))return false;
        $headers['Date']??=date(DATE_RFC2822);
        $headers['Message-ID']??='<'.bin2hex(random_bytes(16)).'@planeur-puivert.fr>';
        $headers['MIME-Version']??='1.0';
        $headers['Content-Type']??='text/plain; charset=UTF-8';
        $lines=['To: '.implode(', ',$recipients),'Subject: '.$subject];
        foreach($headers as $name=>$value){if(!preg_match('/^[A-Za-z0-9-]+$/D',$name)||!is_string($value)||preg_match('/[\r\n]/',$value))return false;$lines[]=$name.': '.$value;}
        $message=implode("\r\n",$lines)."\r\n\r\n".preg_replace('/\r\n|\r|\n/',"\r\n",$body)."\r\n";
        $stream=fopen('php://temp','w+b');if(!$stream)return false;fwrite($stream,$message);rewind($stream);
        $ch=curl_init('smtps://smtp.mail.ovh.net:465');
        try{
            curl_setopt_array($ch,[CURLOPT_USERNAME=>$from,CURLOPT_PASSWORD=>$password,CURLOPT_MAIL_FROM=>'<'.$from.'>',CURLOPT_MAIL_RCPT=>array_map(fn($v)=>'<'.$v.'>',$recipients),CURLOPT_UPLOAD=>true,CURLOPT_INFILE=>$stream,CURLOPT_INFILESIZE=>strlen($message),CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>8,CURLOPT_TIMEOUT=>25,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2]);
            $ok=curl_exec($ch)!==false;$errno=curl_errno($ch);$code=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);
            $diagnostic['curl_code']=$errno;$diagnostic['smtp_code']=$code;
            if(!$ok){$detail=match($errno){6=>'Résolution DNS du serveur SMTP impossible.',7=>'Connexion au serveur SMTP impossible (port 465).',28=>'Délai SMTP dépassé : réseau ou serveur inaccessible.',35,51,60,77,83,90,91=>'Échec de la vérification TLS ou du certificat.',67=>'Authentification SMTP refusée : vérifier le mot de passe et le compte.',55,56=>'Connexion interrompue pendant le transfert SMTP.',default=>'Échec SMTP : vérifier les codes cURL et SMTP affichés.'};return $fail('Connexion / envoi',$detail.' (cURL '.$errno.', SMTP '.$code.').');}
            $step('Connexion TLS','ok','Connexion chiffrée et certificat vérifié.');
            $step('Authentification et envoi','ok','Message accepté par le serveur SMTP.');
            $diagnostic['ok']=true;return true;
        }catch(Throwable $e){return $fail('Transport SMTP','Erreur interne du transport SMTP.');}finally{curl_close($ch);fclose($stream);}
    }
}
