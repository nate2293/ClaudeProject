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

    /** Claude accepts images up to 5 MB; the browser resizes before sending, so this is a backstop. */
    private const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

    private const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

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
            // A photo on the newest message ("find something like this"); earlier ones just say they had one.
            'messages.*.image' => ['sometimes', 'array'],
            'messages.*.image.data' => ['required_with:messages.*.image', 'string', 'max:'.(int) ceil(self::MAX_IMAGE_BYTES * 4 / 3)],
            'messages.*.image.mediaType' => ['required_with:messages.*.image', 'string', 'in:'.implode(',', self::IMAGE_TYPES)],
            'messages.*.hadImage' => ['sometimes', 'boolean'],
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

                if (isset($last['image']) && ! $this->isRealImage($last['image'])) {
                    $validator->errors()->add('messages', 'That photo couldn’t be read. Try a JPEG or PNG under 5 MB.');
                }
            },
        ];
    }

    /**
     * The conversation for the model: plain text, with the outfits an earlier
     * reply showed noted by product id so follow-ups ("swap the coat") work,
     * and the newest message's photo (if any) as an image block.
     *
     * @return list<array{role: 'user'|'assistant', content: string|list<array<string, mixed>>}>
     */
    public function conversation(): array
    {
        $messages = $this->validated('messages');
        $lastIndex = count($messages) - 1;

        return collect($messages)->map(function (array $message, int $index) use ($lastIndex) {
            $content = trim($message['content']);

            foreach ($message['outfits'] ?? [] as $outfit) {
                $content .= "\n\n[Shown outfit \"{$outfit['title']}\": product ids ".implode(', ', array_map('intval', $outfit['productIds'])).']';
            }

            if ($index === $lastIndex && isset($message['image'])) {
                return ['role' => 'user', 'content' => [
                    ['type' => 'image', 'source' => ['type' => 'base64', 'mediaType' => $message['image']['mediaType'], 'data' => $message['image']['data']]],
                    ['type' => 'text', 'text' => $content],
                ]];
            }

            if (($message['hadImage'] ?? false) || ($index !== $lastIndex && isset($message['image']))) {
                $content = "[The shopper shared a photo with this message.]\n".$content;
            }

            return ['role' => $message['role'], 'content' => $content];
        })->values()->all();
    }

    /** Base64 that decodes to an image of the type it claims, within the size limit. */
    private function isRealImage(mixed $image): bool
    {
        if (! is_array($image) || ! is_string($image['data'] ?? null)) {
            return false;
        }

        $bytes = base64_decode($image['data'], strict: true);
        if ($bytes === false || $bytes === '' || strlen($bytes) > self::MAX_IMAGE_BYTES) {
            return false;
        }

        $info = @getimagesizefromstring($bytes);

        return $info !== false && ($info['mime'] ?? null) === ($image['mediaType'] ?? null) && $info[0] <= 8000 && $info[1] <= 8000;
    }
}
