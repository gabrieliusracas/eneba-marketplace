<?php

return [
    'cart' => [
        'max_offers' => 20,
        'max_keys_per_offer' => 10,
    ],

    'checkout' => [
        'max_total_minor' => 100_000,
    ],

    'catalog' => [
        'default_per_page' => 12,
        'max_per_page' => 100,
        'max_page' => 10_000,
        'max_search_length' => 100,
    ],

    'order_history' => [
        'default_per_page' => 20,
        'max_per_page' => 100,
        'max_page' => 10_000,
    ],

    'homepage' => [
        'best_sellers_limit' => 12,
        'deals_limit' => 5,
        'platform_labels' => [
            'steam' => 'Steam',
            'xbox' => 'Xbox',
            'playstation' => 'PlayStation',
            'nintendo_switch' => 'Nintendo Switch',
        ],
    ],

    'registration' => [
        'min_password_length' => 8,
    ],

    'rate_limits' => [
        'registration' => [
            'per_minute_per_ip' => 5,
        ],
        'login' => [
            'per_minute_per_ip' => 30,
            'per_minute_per_email_and_ip' => 5,
        ],
    ],
];
