<?php

namespace App\Stylist;

use Anthropic\Beta\Messages\BetaMessage;
use Anthropic\Beta\Messages\BetaRawContentBlockDeltaEvent;
use Anthropic\Beta\Messages\BetaTextDelta;
use Anthropic\Beta\Messages\BetaToolUseBlock;
use Anthropic\Client;
use Anthropic\Core\Exceptions\APIException;
use Anthropic\Lib\Streaming\MessageAccumulator;
use Illuminate\Support\Facades\Log;

/**
 * The AI stylist: Claude, with tools that read the catalogue and put outfits on
 * the shopper's screen. The loop runs here, in the app, on the Messages API.
 *
 * Each request carries the conversation as plain text (the browser keeps it),
 * so nothing about a chat is stored on the server.
 */
class OutfitStylist
{
    /** Tool round trips per reply before we stop and answer with what we have. */
    private const MAX_TURNS = 8;

    private const DECLINED = 'Sorry, I can’t help with that one. Ask me about outfits from the shop and I’ll put something together.';

    private const UNREACHABLE = 'Sorry, I couldn’t reach the stylist just now. Please try again in a moment.';

    private const PARTLY_LOST = 'Here’s what I found before I lost my connection.';

    private const UNFINISHED = 'Here’s what I’ve put together so far.';

    public function __construct(
        private readonly Client $client,
        private readonly StylistTools $tools,
    ) {}

    public static function isConfigured(): bool
    {
        return filled(config('services.anthropic.key'));
    }

    /**
     * The stylist's answer. With $events, the reply is streamed: text as it's
     * written and each outfit as soon as it's shown, then the same StylistReply.
     *
     * @param  list<array{role: 'user'|'assistant', content: string|list<array<string, mixed>>}>  $conversation
     */
    public function reply(array $conversation, ?StylistEvents $events = null): StylistReply
    {
        try {
            return $this->converse($conversation, $events);
        } catch (APIException $e) {
            Log::warning('Stylist request failed', ['error' => $e->getMessage()]);

            return $this->connectionLostReply();
        }
    }

    /**
     * The tool loop: ask Claude, run any tools it calls, send the results back,
     * until it answers or the turn limit is reached.
     *
     * @param  list<array<string, mixed>>  $messages
     */
    private function converse(array $messages, ?StylistEvents $events = null): StylistReply
    {
        $params = $this->requestParams($this->systemPrompt(), $this->tools->definitions());
        $streamedText = '';

        for ($turn = 0; $turn < self::MAX_TURNS; $turn++) {
            $response = $events
                ? $this->streamTurn([...$params, 'messages' => $messages], $events, $streamedText)
                : $this->client->beta->messages->create(...[...$params, 'messages' => $messages]);

            if ($response->stopReason !== 'tool_use') {
                // When streaming, the shopper has already read text from every turn: keep all of it.
                return $events && $response->stopReason !== 'refusal' && trim($streamedText) !== ''
                    ? $this->answer(trim($streamedText))
                    : $this->finalReply($response);
            }

            // The assistant turn goes back exactly as received; all tool results in one user turn.
            $shownBefore = count($this->tools->outfits());
            $messages[] = ['role' => 'assistant', 'content' => $response->content];
            $messages[] = ['role' => 'user', 'content' => $this->runTools($response)];

            foreach (array_slice($this->tools->outfits(), $shownBefore) as $outfit) {
                $events?->outfit($outfit);
            }
        }

        return $this->answer(self::UNFINISHED);
    }

    /**
     * One model turn, streamed: text deltas go to $events as they arrive, and
     * the accumulated message is returned for the tool loop.
     *
     * @param  array<string, mixed>  $params
     */
    private function streamTurn(array $params, StylistEvents $events, string &$streamedText): BetaMessage
    {
        $accumulator = MessageAccumulator::forBetaMessages();
        // Text from an earlier turn ends a paragraph, so turns don't run together.
        $separator = trim($streamedText) !== '' ? "\n\n" : '';

        foreach ($this->client->beta->messages->createStream(...$params) as $event) {
            $accumulator->accumulate($event);

            if ($event instanceof BetaRawContentBlockDeltaEvent && $event->delta instanceof BetaTextDelta && $event->delta->text !== '') {
                $delta = $separator.$event->delta->text;
                $separator = '';
                $streamedText .= $delta;
                $events->text($delta);
            }
        }

        return $accumulator->message();
    }

    /** @return list<array<string, mixed>> One tool_result per tool Claude called. */
    private function runTools(BetaMessage $response): array
    {
        $calls = array_filter($response->content, fn ($block) => $block instanceof BetaToolUseBlock);

        return array_values(array_map(function (BetaToolUseBlock $call) {
            $result = $this->tools->run($call->name, is_array($call->input) ? $call->input : []);

            return ['type' => 'tool_result', 'toolUseID' => $call->id, 'content' => $result['content'], 'isError' => $result['isError']];
        }, $calls));
    }

    private function finalReply(BetaMessage $response): StylistReply
    {
        return $response->stopReason === 'refusal'
            ? $this->answer(self::DECLINED)
            : $this->answer($this->text($response));
    }

    /** If the API fails part-way, keep any outfits already shown; otherwise ask the shopper to retry. */
    private function connectionLostReply(): StylistReply
    {
        $shownSomething = $this->tools->outfits() !== [];

        return $this->answer($shownSomething ? self::PARTLY_LOST : self::UNREACHABLE, failed: ! $shownSomething);
    }

    /** A reply carrying the outfits shown so far. */
    private function answer(string $text, bool $failed = false): StylistReply
    {
        return new StylistReply($text, $this->tools->outfits(), $failed);
    }

    /**
     * Everything but the messages, as named arguments for create() and createStream().
     *
     * @param  list<array<string, mixed>>  $tools
     * @return array<string, mixed>
     */
    private function requestParams(string $system, array $tools): array
    {
        return [
            'model' => config('services.anthropic.stylist_model'),
            'maxTokens' => 4000,
            'system' => $system,
            'tools' => $tools,
            // A shopping chat needs quick, short answers more than deep reasoning.
            'outputConfig' => ['effort' => 'low'],
            // If the model declines on a safety false positive, the server retries on its default fallback.
            'fallbacks' => 'default',
            'betas' => ['server-side-fallback-2026-07-01'],
        ];
    }

    private function text(BetaMessage $response): string
    {
        $text = '';
        foreach ($response->content as $block) {
            if ($block->type === 'text') {
                $text .= $block->text;
            }
        }

        return trim($text) !== '' ? trim($text) : 'Here you go.';
    }

    private function systemPrompt(): string
    {
        $outline = StylistTools::catalogueOutline();

        return <<<PROMPT
        You are the stylist for Loom & Lane, a UK clothing shop selling clothes in natural cloth, made to be worn for years. Shoppers describe an occasion, the weather, a style or a budget, and you put outfits together from the shop's catalogue. You also answer their questions about the shop, from the shop's own information.

        How to work:
        - Find pieces with search_products, then present every outfit with show_outfit. The shopper only sees products you pass to show_outfit, so never describe products in text instead.
        - Only suggest products that search_products returned, and prefer pieces that are in stock. Don't invent products, prices, sizes, colours or stock.
        - If the shopper shares a photo, say in a few words what you see (the garment, colour and style), then find the closest pieces in the catalogue and show them as an outfit. Don't comment on the person in the photo, only the clothes.
        - When asked to complete the look with a particular piece, search for it by name, include it in the outfit in the colour given, and build the rest around it.
        - Build complete looks where the catalogue allows (for example a top, a bottom or dress, outerwear when it's cold, an accessory).
        - When the shopper gives a budget, every outfit you show must add up to no more than it. Add up the prices before calling show_outfit, and drop or swap pieces until it fits; never show an outfit that goes over.
        - If you don't know something important, such as which department to shop, make a sensible choice, say what you assumed, and offer to adjust, rather than asking before showing anything.
        - Keep your text short: one to three sentences, warm and plain, in British English. The cards carry the detail.
        - The shopper sees everything you write as you write it, including before you search. Never write notes to yourself or plans; if you say anything before searching, make it one short friendly sentence to the shopper (for example "Let me find some warm layers for Edinburgh."), or say nothing until the outfits are shown.
        - You can't place orders or change the cart; shoppers add pieces themselves from the cards.
        - Shoppers may also ask about the shop itself: delivery, returns, sizing, care, paying, accounts, saved items or launches. Call look_up_shop_info for the topic first and answer from what it returns, quoting its figures exactly and naming the page to visit (for example "the Returns page" or "My orders"). Never guess a policy, price, time or rule; if the answer isn't there, say so and point them to Contact us.
        - For "what size am I?", look up sizing and work it out from the measurements they give, then mention the "Find my size" link on product pages. Ask for a measurement only if they haven't given one.
        - Only help with clothes, outfits and this shop. Politely steer anything else back to styling.

        The catalogue's departments: {$outline['departments']->join(', ')}.
        Product types: {$outline['types']->join(', ')}.
        PROMPT;
    }
}
