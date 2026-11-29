<?php
/*Install Midtrans PHP Library (https://github.com/Midtrans/midtrans-php)
composer require midtrans/midtrans-php
                              
Alternatively, if you are not using **Composer**, you can download midtrans-php library 
(https://github.com/Midtrans/midtrans-php/archive/master.zip), and then require 
the file manually.   

require_once dirname(__FILE__) . '/pathofproject/Midtrans.php'; */

require_once dirname(__FILE__) . '/midtrans-php-master/Midtrans.php';

//SAMPLE REQUEST START HERE

// Load local configuration or environment variable for Midtrans Server Key
$configPath = dirname(__FILE__) . '/config.php';
$midtransConfig = file_exists($configPath) ? require $configPath : [];
$serverKey = $midtransConfig['server_key'] ?? (getenv('MIDTRANS_SERVER_KEY') ?: '');

// Set your Merchant Server Key
\Midtrans\Config::$serverKey = $serverKey;
// Set to Development/Sandbox Environment (default). Set to true for Production Environment (accept real transaction).
\Midtrans\Config::$isProduction = (bool) ($midtransConfig['is_production'] ?? false);
// Set sanitization on (default)
\Midtrans\Config::$isSanitized = true;
// Set 3DS transaction for credit card to true
\Midtrans\Config::$is3ds = true;

$params = array(
    'transaction_details' => array(
        'order_id' => rand(),
        'gross_amount' => $_POST['total'],
    ),
    'customer_details' => array(
        'first_name' => $_POST['name'],
        'email' => $_POST['email'],
        'phone' => $_POST['phone'],
    ),

'item_details' => json_decode($_POST['items'], true),
);

$snapToken = \Midtrans\Snap::getSnapToken($params);
echo $snapToken;
?>