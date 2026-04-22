<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */
    'finnfast' => [
        'api_key' => env('FINNFAST_API_KEY') ?: env('X_API_KEY'),
        /*
         * When finnfast.fi errors (e.g. 5xx on their side), return sample vocabulary
         * so the flashcard UI still works. Set FINNFAST_FALLBACK=false to surface errors only.
         */
        'fallback_enabled' => env('FINNFAST_FALLBACK', true),
        /** When true, include a short note in API JSON when sample words are used (set FINNFAST_FALLBACK_HINT=false to hide). */
        'fallback_ui_hint' => env('FINNFAST_FALLBACK_HINT', true),
    ],

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
