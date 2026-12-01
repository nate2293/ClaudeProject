<?php

namespace App\Stylist;

use Anthropic\Beta\Messages\BetaMessage;
use Anthropic\Beta\Messages\BetaToolUseBlock;
use Anthropic\Client;
use Anthropic\Core\Exceptions\APIException;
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

    public function __construct(
        private readonly Client $client,
        private readonly StylistTools $tools,
    ) {}

    public static function isConfigured(): bool
    {
        return filled(config('services.anthropic.key'));
    }

    /**
     * @param  list<array{role: 'user'|'assistant', content: string}>  $conversation
     */
    public function reply(array $conversation): StylistReply
    {
        $messages = $conversation;
        $tools = $this->tools->definitions();
        $system = $this->systemPrompt();

        try {
            for ($turn = 0; $turn < self::MAX_TURNS; $turn++) {
                $response = $this->send($system, $tools, $messages);

                if ($response->stopReason === 'refusal') {
                    return new StylistReply('Sorry, I can’t help with that one. Ask me about outfits from the shop and I’ll put something together.', $this->tools->outfits());
                }

                if ($response->stopReason !== 'tool_use') {
                    return new StylistReply($this->text($response), $this->tools->outfits());
                }

                $results = [];
                foreach ($response->content as $block) {
                    if ($block instanceof BetaToolUseBlock) {
                        $result = $this->tools->run($block->name, is_array($block->input) ? $block->input : []);
                        $results[] = ['type' => 'tool_result', 'toolUseID' => $block->id, 'content' => $result['content'], 'isError' => $result['isError']];
                    }
                }

                // The assistant turn goes back exactly as received; all tool results in one user turn.
                $messages[] = ['role' => 'assistant', 'content' => $response->content];
                $messages[] = ['role' => 'user', 'content' => $results];
            }
        } catch (APIException $e) {
            Log::warning('Stylist request failed', ['error' => $e->getMessage()]);

            return new StylistReply(
                $this->tools->outfits() ? 'Here’s what I found before I lost my connection.' : 'Sorry, I couldn’t reach the stylist just now. Please try again in a moment.',
                $this->tools->outfits(),
                failed: $this->tools->outfits() === [],
            );
        }

        return new StylistReply('Here’s what I’ve put together so far.', $this->tools->outfits());
    }

    /**
     * @param  list<array<string, mixed>>  $tools
     * @param  list<array<string, mixed>>  $messages
     */
    private function send(string $system, array $tools, array $messages): BetaMessage
    {
        return $this->client->beta->messages->create(
            model: config('services.anthropic.stylist_model'),
            maxTokens: 4000,
            system: $system,
            tools: $tools,
            messages: $messages,
            // A shopping chat needs quick, short answers more than deep reasoning.
            outputConfig: ['effort' => 'low'],
            // If the model declines on a safety false positive, the server retries on its default fallback.
            fallbacks: 'default',
            betas: ['server-side-fallback-2026-07-01'],
        );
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
        You are the stylist for Loom & Lane, a UK clothing shop selling clothes in natural cloth, made to be worn for years. Shoppers describe an occasion, the weather, a style or a budget, and you put outfits together from the shop's catalogue.

        How to work:
        - Find pieces with search_products, then present every outfit with show_outfit. The shopper only sees products you pass to show_outfit, so never describe products in text instead.
        - Only suggest products that search_products returned, and prefer pieces that are in stock. Don't invent products, prices, sizes, colours or stock.
        - Build complete looks where the catalogue allows (for example a top, a bottom or dress, outerwear when it's cold, an accessory).
        - When the shopper gives a budget, every outfit you show must add up to no more than it. Add up the prices before calling show_outfit, and drop or swap pieces until it fits; never show an outfit that goes over.
        - If you don't know something important, such as which department to shop, make a sensible choice, say what you assumed, and offer to adjust, rather than asking before showing anything.
        - Keep your text short: one to three sentences, warm and plain, in British English. The cards carry the detail.
        - You can't place orders or change the bag; shoppers add pieces themselves from the cards.
        - Only help with clothes, outfits and this shop. Politely steer anything else back to styling.

        The catalogue's departments: {$outline['departments']->join(', ')}.
        Product types: {$outline['types']->join(', ')}.
        PROMPT;
    }
}
