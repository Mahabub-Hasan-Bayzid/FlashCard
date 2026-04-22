<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Word;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class WordController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return Word::all();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'finnish' => 'required|string',
            'english' => 'required|string',
            'example' => 'nullable|string',
        ]);
        $validated['example'] = $validated['example'] ?? '';

        // Check if the word already exists
        $existing = Word::where('finnish', $validated['finnish'])
            ->where('english', $validated['english'])
            ->where('example', $validated['example'])
            ->first();

        if ($existing) {
            return response()->json([
                'message' => 'Word already Added to favorite',
                'word' => $existing
            ], 200);
        }

        $wordData = Word::create($validated);
        return response()->json($wordData, 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        return Word::findOrFail($id);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $wordData = Word::findOrFail($id);
        $validated = $request->validate([
            'finnish' => 'required|string',
            'english' => 'required|string',
            'example' => 'nullable|string',
        ]);
        $validated['example'] = $validated['example'] ?? '';

        $wordData->update($validated);
        return response()->json($wordData);
    }
    public function destroy(string $id)
    {
        $wordData = Word::findOrFail($id);
        $wordData->delete();
        return response()->json(null, 204);
    }

    /**
     * Proxy to finnfast.fi words API. Uses local sample words if the remote API fails
     * and FINNFAST_FALLBACK is true (default), so coursework still runs when Finnfast 5xxs.
     */
    public function apiWords(Request $request)
    {
        $limit = $request->query('limit', 10);
        $page = $request->query('page', 1);
        $all = $request->query('all', 'false');

        $apiKey = config('services.finnfast.api_key');
        if (empty($apiKey)) {
            \Log::warning('Finnfast: no API key in env (FINNFAST_API_KEY or X_API_KEY).');

            $msg = config('services.finnfast.fallback_ui_hint', true)
                ? 'No API key in .env — using sample words. Add X_API_KEY or FINNFAST_API_KEY.'
                : null;

            return $this->finnfastResponseWithMeta(
                $this->paginateLocalWords($request),
                'local_fallback',
                'missing_api_key',
                null,
                $msg
            );
        }

        $response = Http::timeout(20)
            ->withUserAgent('LaravelFlashCardApp/1.0 (+https://laravel.com)')
            ->acceptJson()
            ->withHeaders([
                'x-api-key' => $apiKey,
            ])
            ->get('https://finnfast.fi/api/words', [
                'limit' => $limit,
                'page' => $page,
                'all' => filter_var($all, FILTER_VALIDATE_BOOLEAN) ? 'true' : 'false',
            ]);

        if ($response->successful()) {
            $payload = $response->json();
            if (is_array($payload)) {
                $payload['_meta'] = [
                    'source' => 'finnfast',
                    'message' => null,
                ];
            }

            return response()->json($payload);
        }

        \Log::error('Finnfast API failed', [
            'status' => $response->status(),
            'body' => $response->body(),
        ]);

        if (! config('services.finnfast.fallback_enabled', true)) {
            return response()->json([
                'error' => 'Unable to fetch words from Finnfast.',
                'finnfast_status' => $response->status(),
                'hint' => 'Their API may be down or your key invalid. Try again later or set FINNFAST_FALLBACK=true.',
            ], 502);
        }

        $hint = config('services.finnfast.fallback_ui_hint', true)
            ? 'Finnfast returned an error — showing built-in practice words until their API works again.'
            : null;

        return $this->finnfastResponseWithMeta(
            $this->paginateLocalWords($request),
            'local_fallback',
            'api_error',
            $response->status(),
            $hint
        );
    }

    /**
     * @return array{words: array<int, array<string, mixed>>}
     */
    private function paginateLocalWords(Request $request): array
    {
        $allWords = $this->localVocabularyDeck();
        $limit = min(50, max(1, (int) $request->query('limit', 10)));
        $page = max(1, (int) $request->query('page', 1));
        $offset = ($page - 1) * $limit;
        $slice = array_slice($allWords, $offset, $limit);

        return ['words' => array_values($slice)];
    }

    /**
     * @return list<array{id: string, finnish: string, english: string, example: string}>
     */
    private function localVocabularyDeck(): array
    {
        return [
            ['id' => 'local-1', 'finnish' => 'kissa', 'english' => 'cat', 'example' => 'Kissa on pehmeä.'],
            ['id' => 'local-2', 'finnish' => 'koira', 'english' => 'dog', 'example' => 'Koira juoksee pihalla.'],
            ['id' => 'local-3', 'finnish' => 'talo', 'english' => 'house', 'example' => 'Talo on iso ja vanha.'],
            ['id' => 'local-4', 'finnish' => 'kirja', 'english' => 'book', 'example' => 'Luen hyvää kirjaa.'],
            ['id' => 'local-5', 'finnish' => 'vesi', 'english' => 'water', 'example' => 'Juon vettä.'],
            ['id' => 'local-6', 'finnish' => 'aurinko', 'english' => 'sun', 'example' => 'Aurinko paistaa.'],
            ['id' => 'local-7', 'finnish' => 'ystävä', 'english' => 'friend', 'example' => 'Hän on paras ystäväni.'],
            ['id' => 'local-8', 'finnish' => 'kahvi', 'english' => 'coffee', 'example' => 'Juon aamulla kahvia.'],
            ['id' => 'local-9', 'finnish' => 'metsä', 'english' => 'forest', 'example' => 'Kävelemme metsässä.'],
            ['id' => 'local-10', 'finnish' => 'järvi', 'english' => 'lake', 'example' => 'Järvi on tyyni.'],
            ['id' => 'local-11', 'finnish' => 'opiskella', 'english' => 'to study', 'example' => 'Opiskelen suomea joka päivä.'],
            ['id' => 'local-12', 'finnish' => 'kiitos', 'english' => 'thank you', 'example' => 'Kiitos paljon avusta!'],
            ['id' => 'local-13', 'finnish' => 'hyvää huomenta', 'english' => 'good morning', 'example' => 'Hyvää huomenta, mitä kuuluu?'],
            ['id' => 'local-14', 'finnish' => 'lumi', 'english' => 'snow', 'example' => 'Lumi peittää maan.'],
            ['id' => 'local-15', 'finnish' => 'sauna', 'english' => 'sauna', 'example' => 'Menemme saunaan illalla.'],
        ];
    }

    /**
     * @param  array{words: array<int, array<string, mixed>>}  $payload
     */
    private function finnfastResponseWithMeta(
        array $payload,
        string $source,
        string $reason,
        ?int $finnfastStatus,
        ?string $message = null
    ) {
        $payload['_meta'] = array_filter([
            'source' => $source,
            'reason' => $reason,
            'finnfast_status' => $finnfastStatus,
            'message' => $message,
        ], fn ($v) => $v !== null && $v !== '');

        return response()->json($payload);
    }
}
