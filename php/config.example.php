<?php
// Salin file ini menjadi php/config.php dan isi Server Key Midtrans Anda.
return [
    'server_key' => getenv('MIDTRANS_SERVER_KEY') ?: 'YOUR_MIDTRANS_SERVER_KEY',
    'is_production' => false,
];
