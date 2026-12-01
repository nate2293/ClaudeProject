<?php

namespace App\Http\Requests\Shop;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * A stylist chat, as the browser holds it: alternating plain-text turns,
 * starting and ending with the shopper. Limits keep requests (and cost) small.
 */
class StylistMessageRequest extends FormRequest
{
    public const MAX_TURNS = 20;

    public const MAX_LENGTH = 1000;

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'messages' => ['required', 'array', 'min:1', 'max:'.self::MAX_TURNS],
            'messages.*.role' => ['required', 'string', 'in:user,assistant'],
            'messages.*.content' => ['required', 'string', 'max:'.self::MAX_LENGTH * 2],
            'messages.*.outfits' => ['sometimes', 'array', 'max:3'],
            'messages.*.outfits.*.title' => ['required', 'string', 'max:80'],
            'messages.*.outfits.*.productIds' => ['required', 'array', 'max:6'],
            'messages.*.outfits.*.productIds.*' => ['integer'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $messages = $this->input('messages', []);
                if (! is_array($messages) || $messages === []) {
                    return;
                }

                $last = end($messages);
                if (($last['role'] ?? null) !== 'user') {
                    $validator->errors()->add('messages', 'The conversation must end with your message.');
                } elseif (mb_strlen((string) ($last['content'] ?? '')) > self::MAX_LENGTH) {
                    $validator->errors()->add('messages', 'Please keep your message under '.self::MAX_LENGTH.' characters.');
                }

                if ((reset($messages)['role'] ?? null) !== 'user') {
                    $validator->errors()->add('messages', 'The conversation must start with your message.');
                }
            },
        ];
    }

    /**
     * The conversation for the model: plain text, with the outfits an earlier
     * reply showed noted by product id so follow-ups ("swap the coat") work.
     *
     * @return list<array{role: 'user'|'assistant', content: string}>
     */
    public function conversation(): array
    {
        return collect($this->validated('messages'))->map(function (array $message) {
            $content = trim($message['content']);

            foreach ($message['outfits'] ?? [] as $outfit) {
                $content .= "\n\n[Shown outfit \"{$outfit['title']}\": product ids ".implode(', ', array_map('intval', $outfit['productIds'])).']';
            }

            return ['role' => $message['role'], 'content' => $content];
        })->values()->all();
    }
}
