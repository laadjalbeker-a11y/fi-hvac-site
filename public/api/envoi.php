<?php
// Reçoit les formulaires du site et les envoie par e-mail. Aucun message n'est enregistré sur le serveur.
declare(strict_types=1);

const DESTINATAIRE = 'bs@france-hvac.com';
const EXPEDITEUR   = 'site@france-hvac.com'; // à créer dans cPanel, sur le même domaine que le site

$json = strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;
$langue = in_array($_POST['langue'] ?? 'fr', ['en', 'ar'], true) ? $_POST['langue'] : 'fr';

function repondre(int $code, bool $ok): void {
    global $json, $langue;
    http_response_code($code);
    header('X-Robots-Tag: noindex');
    header('Cache-Control: no-store');
    if ($json) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok]);
        exit;
    }
    $t = [
        'fr' => ['Votre demande est envoyée.', 'La demande n’est pas partie. Revenez en arrière et vérifiez les champs.', 'Retour au site'],
        'en' => ['Your request has been sent.', 'Your request was not sent. Go back and check the fields.', 'Back to the site'],
        'ar' => ['تم إرسال طلبك.', 'لم يُرسل الطلب. ارجع إلى الخلف وتحقق من الحقول.', 'العودة إلى الموقع'],
    ][$langue];
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="' . $langue . '" dir="' . ($langue === 'ar' ? 'rtl' : 'ltr') . '"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>FI HVAC</title>'
        . '<body style="font:18px/1.6 sans-serif;max-width:34rem;margin:15vh auto;padding:0 1.25rem;color:#131c33"><h1>' . ($ok ? $t[0] : $t[1]) . '</h1><a href="/' . $langue . '/">' . $t[2] . '</a></body></html>';
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') repondre(405, false);

// Anti-spam : même site, champ piège vide, au moins 3 secondes de saisie
$origine = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origine !== '' && parse_url($origine, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '')) repondre(403, false);
if (trim((string)($_POST['site_web'] ?? '')) !== '') repondre(400, false);
$duree = (string)($_POST['duree'] ?? '');
if ($duree !== '' && (int)$duree < 3000) repondre(400, false);

function champ(string $nom, int $max = 160): string {
    $v = $_POST[$nom] ?? '';
    if (!is_string($v)) return '';
    $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $v) ?? '';
    if ($max <= 160) $v = preg_replace('/\s+/u', ' ', $v) ?? '';
    return trim(function_exists('mb_substr') ? mb_substr($v, 0, $max, 'UTF-8') : substr($v, 0, $max));
}

$types = [
    'devis'      => ['Demande de devis', ['nom', 'societe', 'profil', 'wilaya', 'telephone', 'email', 'modele', 'quantite']],
    'contact'    => ['Message', ['nom', 'email', 'sujet', 'message']],
    'assistance' => ['Demande d’assistance', ['nom', 'telephone', 'email', 'modele', 'message']],
];
$type = champ('formulaire');
if (!isset($types[$type])) repondre(400, false);
[$titre, $obligatoires] = $types[$type];

$libelles = ['nom' => 'Nom', 'societe' => 'Société', 'profil' => 'Profil', 'wilaya' => 'Wilaya', 'telephone' => 'Téléphone', 'email' => 'E-mail', 'modele' => 'Modèle', 'energie' => 'Énergie', 'puissance' => 'Puissance de la chaudière (kW)', 'quantite' => 'Quantité', 'sujet' => 'Sujet', 'message' => 'Message'];
$v = [];
foreach ($libelles as $cle => $_) $v[$cle] = champ($cle, $cle === 'message' ? 4000 : 160);
foreach ($obligatoires as $cle) if ($v[$cle] === '') repondre(422, false);
if (!filter_var($v['email'], FILTER_VALIDATE_EMAIL)) repondre(422, false);

$lignes = [$titre . ' reçue depuis le site (' . ['fr' => 'version française', 'en' => 'version anglaise', 'ar' => 'version arabe'][$langue] . ')', ''];
foreach ($libelles as $cle => $libelle) if ($v[$cle] !== '') $lignes[] = $libelle . ' : ' . ($cle === 'message' ? "\n" . $v[$cle] : $v[$cle]);

$sujet = $titre . ' : ' . ($v['societe'] ?: $v['nom']) . ($v['modele'] !== '' && $v['modele'] !== 'inconnu' ? ' (' . $v['modele'] . ')' : '');
$entetes = implode("\r\n", [
    'From: FI HVAC <' . EXPEDITEUR . '>',
    'Reply-To: ' . $v['email'],
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
]);
$envoye = @mail(DESTINATAIRE, '=?UTF-8?B?' . base64_encode($sujet) . '?=', chunk_split(base64_encode(implode("\n", $lignes))), $entetes, '-f' . EXPEDITEUR);
repondre($envoye ? 200 : 500, $envoye);
